import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import admin from "npm:firebase-admin@11.10.1"
import { createHmac } from "node:crypto"

// Initialisation Firebase Admin
const serviceAccount = {
    projectId: Deno.env.get("FIREBASE_PROJECT_ID"),
    clientEmail: Deno.env.get("FIREBASE_CLIENT_EMAIL"),
    privateKey: Deno.env.get("FIREBASE_PRIVATE_KEY")?.replace(/\\n/g, '\n'),
}

if (!admin.apps.length) {
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
        databaseURL: `https://${serviceAccount.projectId}.firebaseio.com`
    })
}

const db = admin.firestore()

// ===========================================
// VÉRIFICATION DE SIGNATURE WAVE (HMAC-SHA256)
// ===========================================
function verifyWaveSignature(rawBody: string, waveSignature: string, secret: string): boolean {
    try {
        // Format: t=TIMESTAMP,v1=SIGNATURE
        const parts = waveSignature.split(",")
        const timestamp = parts[0].split("=")[1]

        const signatures: string[] = []
        for (const part of parts.slice(1)) {
            signatures.push(part.split("=")[1])
        }

        // Calculer le HMAC-SHA256 de (timestamp + body)
        const computedHmac = createHmac("sha256", secret)
            .update(timestamp + rawBody)
            .digest("hex")

        const isValid = signatures.includes(computedHmac)

        if (!isValid) {
            console.error('[Wave Webhook] Signature invalide. Computed:', computedHmac, 'Expected one of:', signatures)
        }

        // Vérifier l'horodatage (rejeter si > 5 minutes)
        const eventTime = parseInt(timestamp) * 1000
        const now = Date.now()
        if (Math.abs(now - eventTime) > 5 * 60 * 1000) {
            console.error('[Wave Webhook] Horodatage trop ancien:', new Date(eventTime).toISOString())
            return false
        }

        return isValid
    } catch (error) {
        console.error('[Wave Webhook] Erreur vérification signature:', error)
        return false
    }
}

serve(async (req) => {
    // Wave envoie uniquement des POST
    if (req.method !== 'POST') {
        return new Response('Method not allowed', { status: 405 })
    }

    try {
        // 1. Lire le body brut (IMPORTANT : ne pas parser avant la vérification)
        const rawBody = await req.text()
        const waveSignature = req.headers.get("Wave-Signature") || ""
        const WAVE_WEBHOOK_SECRET = Deno.env.get("WAVE_WEBHOOK_SECRET")

        // 2. Vérifier la signature
        if (WAVE_WEBHOOK_SECRET && waveSignature) {
            const isValid = verifyWaveSignature(rawBody, waveSignature, WAVE_WEBHOOK_SECRET)
            if (!isValid) {
                console.error('[Wave Webhook] Signature invalide — requête rejetée')
                return new Response('Invalid signature', { status: 401 })
            }
        } else if (WAVE_WEBHOOK_SECRET && !waveSignature) {
            // Secret configuré mais pas de signature → suspect
            console.error('[Wave Webhook] Signature manquante — requête rejetée')
            return new Response('Missing signature', { status: 401 })
        }

        // 3. Parser le body (après validation de signature)
        const event = JSON.parse(rawBody)
        const eventId = event.id
        const eventType = event.type
        const data = event.data

        console.log(`[Wave Webhook] Événement reçu: ${eventType} (${eventId})`)

        // 4. Contrôle d'idempotence — vérifier si on a déjà traité cet événement
        const processedRef = db.collection('processed_webhooks').doc(eventId)
        const processedDoc = await processedRef.get()
        if (processedDoc.exists) {
            console.log(`[Wave Webhook] Événement ${eventId} déjà traité — ignoré`)
            return new Response('OK', { status: 200 })
        }

        // 5. Traiter selon le type d'événement
        if (eventType === 'checkout.session.completed') {
            await handleCheckoutCompleted(eventId, data)
        } else if (eventType === 'checkout.session.payment_failed') {
            await handleCheckoutFailed(eventId, data)
        } else {
            console.log(`[Wave Webhook] Type non géré: ${eventType}`)
        }

        // 6. Marquer l'événement comme traité (idempotence)
        await processedRef.set({
            eventType,
            processedAt: admin.firestore.FieldValue.serverTimestamp(),
        })

        // Toujours répondre 200 pour éviter les retries inutiles
        return new Response('OK', { status: 200 })

    } catch (error) {
        console.error('[Wave Webhook] Erreur:', error.message)
        // Répondre 500 pour que Wave retente
        return new Response(JSON.stringify({ error: error.message }), { status: 500 })
    }
})

// ===========================================
// HANDLER : PAIEMENT RÉUSSI
// ===========================================
async function handleCheckoutCompleted(eventId: string, data: any) {
    const sessionId = data.id
    const amount = Number(data.amount)
    const clientReference = data.client_reference
    const transactionId = data.transaction_id

    if (!clientReference) {
        console.error('[Wave Webhook] client_reference manquant dans checkout.session.completed')
        return
    }

    // Extraire uid et txId du client_reference (format: "uid__txId")
    const [uid, txId] = clientReference.split("__")

    if (!uid) {
        console.error('[Wave Webhook] Impossible d\'extraire uid de client_reference:', clientReference)
        return
    }

    console.log(`[Wave Webhook] Paiement réussi: ${amount} FCFA pour user ${uid}, tx: ${txId}`)

    await db.runTransaction(async (transaction) => {
        // 1. Vérifier que l'utilisateur existe
        const userRef = db.collection('users').doc(uid)
        const userDoc = await transaction.get(userRef)
        if (!userDoc.exists) throw new Error(`Utilisateur ${uid} non trouvé`)

        // 2. Créditer le wallet
        transaction.update(userRef, {
            walletBalance: admin.firestore.FieldValue.increment(amount)
        })

        // 3. Mettre à jour la transaction si elle existe
        if (txId) {
            const txRef = db.collection('transactions').doc(txId)
            const txDoc = await transaction.get(txRef)
            if (txDoc.exists && txDoc.data()?.status === 'pending') {
                transaction.update(txRef, {
                    status: 'completed',
                    waveTransactionId: transactionId || null,
                    waveSessionId: sessionId,
                    completedAt: admin.firestore.FieldValue.serverTimestamp(),
                })
            }
        } else {
            // Créer une nouvelle transaction si aucune n'existe
            const newTxRef = db.collection('transactions').doc()
            transaction.set(newTxRef, {
                uid,
                amount,
                type: 'recharge',
                method: 'wave',
                status: 'completed',
                waveTransactionId: transactionId || null,
                waveSessionId: sessionId,
                description: `Recharge Wave confirmée (${amount} FCFA)`,
                createdAt: admin.firestore.FieldValue.serverTimestamp(),
            })
        }
    })

    // 4. Envoyer une notification
    await db.collection('notifications').add({
        userId: uid,
        type: 'payment',
        title: 'Recharge réussie 💰',
        body: `Votre portefeuille a été crédité de ${amount.toLocaleString()} FCFA via Wave.`,
        read: false,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
    })

    console.log(`[Wave Webhook] Wallet crédité: +${amount} FCFA pour ${uid}`)
}

// ===========================================
// HANDLER : PAIEMENT ÉCHOUÉ
// ===========================================
async function handleCheckoutFailed(eventId: string, data: any) {
    const clientReference = data.client_reference
    const errorInfo = data.last_payment_error

    if (!clientReference) {
        console.log('[Wave Webhook] checkout.session.payment_failed sans client_reference')
        return
    }

    const [uid, txId] = clientReference.split("__")

    console.log(`[Wave Webhook] Paiement échoué pour user ${uid}, tx: ${txId}`, errorInfo)

    // Mettre à jour la transaction si elle existe
    if (txId) {
        try {
            await db.collection('transactions').doc(txId).update({
                status: 'failed',
                error: errorInfo ? `${errorInfo.code}: ${errorInfo.message}` : 'Paiement échoué',
                failedAt: admin.firestore.FieldValue.serverTimestamp(),
            })
        } catch (e) {
            console.error('[Wave Webhook] Erreur mise à jour transaction failed:', e)
        }
    }

    // Notifier l'utilisateur de l'échec
    if (uid) {
        await db.collection('notifications').add({
            userId: uid,
            type: 'payment',
            title: 'Paiement échoué ❌',
            body: errorInfo?.message
                ? `Votre recharge a échoué : ${errorInfo.message}. Veuillez réessayer.`
                : 'Votre recharge Wave a échoué. Veuillez réessayer.',
            read: false,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        })
    }
}
