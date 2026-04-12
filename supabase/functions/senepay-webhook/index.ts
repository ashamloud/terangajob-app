// ===========================================
// senepay-webhook — TerangaJob
// Traite les webhooks SenePay (Payin + Payout)
// Vérifie la signature HMAC-SHA256
// Crédite/debite le wallet selon l'événement
// ===========================================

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
// VÉRIFICATION DE SIGNATURE SENEPAY (HMAC-SHA256)
// ===========================================
function verifySenepaySignature(rawBody: string, receivedSignature: string, secret: string): boolean {
    try {
        const expectedSignature = createHmac('sha256', secret)
            .update(rawBody)
            .digest('hex')

        return receivedSignature === expectedSignature
    } catch (error) {
        console.error('[SenePay Webhook] Erreur vérification signature:', error)
        return false
    }
}

serve(async (req) => {
    // SenePay envoie uniquement des POST pour les webhooks
    // Mais on autorise aussi GET pour les redirections successUrl/cancelUrl
    if (req.method === 'GET') {
        // Redirection success/cancel — simplement afficher une page de confirmation
        const url = new URL(req.url)
        const type = url.searchParams.get('type')
        const html = type === 'success'
            ? '<html><body style="font-family:sans-serif;text-align:center;padding:60px"><h2>✅ Paiement réussi !</h2><p>Votre portefeuille sera crédité automatiquement.<br>Vous pouvez fermer cette page.</p></body></html>'
            : '<html><body style="font-family:sans-serif;text-align:center;padding:60px"><h2>❌ Paiement annulé</h2><p>Vous pouvez fermer cette page et réessayer.</p></body></html>'
        return new Response(html, {
            status: 200,
            headers: { 'Content-Type': 'text/html; charset=utf-8' }
        })
    }

    if (req.method !== 'POST') {
        return new Response('Method not allowed', { status: 405 })
    }

    try {
        // 1. Lire le body brut
        const rawBody = await req.text()
        const receivedSignature = req.headers.get("x-senepay-signature") || ""
        const SENEPAY_API_SECRET = Deno.env.get("SENEPAY_API_SECRET")

        // 2. Vérifier la signature si le secret est configuré
        if (SENEPAY_API_SECRET) {
            if (!receivedSignature) {
                console.error('[SenePay Webhook] Signature manquante — requête rejetée')
                return new Response('Missing signature', { status: 401 })
            }
            const isValid = verifySenepaySignature(rawBody, receivedSignature, SENEPAY_API_SECRET)
            if (!isValid) {
                console.error('[SenePay Webhook] Signature invalide — requête rejetée')
                return new Response('Invalid signature', { status: 401 })
            }
        }

        // 3. Parser le body
        const payload = JSON.parse(rawBody)
        const event = payload.event || payload.type // Gestion des deux cas selon la version de l'API
        const sessionToken = payload.sessionToken || payload.data?.internalId || payload.id

        console.log(`[SenePay Webhook] Événement reçu: ${event}`)

        // 4. Contrôle d'idempotence
        const idempotencyKey = sessionToken || `${event}_${payload.transactionId || payload.data?.externalId || Date.now()}`
        const processedRef = db.collection('processed_webhooks').doc(idempotencyKey)
        const processedDoc = await processedRef.get()
        if (processedDoc.exists) {
            console.log(`[SenePay Webhook] Événement ${idempotencyKey} déjà traité — ignoré`)
            return new Response(JSON.stringify({ received: true }), { status: 200 })
        }

        // 5. Traiter selon le type d'événement
        switch (event) {
            // === PAYIN (Checkout) ===
            case 'checkout.session.completed':
            case 'payment.succeeded':
                await handleCheckoutCompleted(payload)
                break

            case 'checkout.session.failed':
            case 'checkout.session.expired':
            case 'checkout.session.canceled':
            case 'payment.failed':
            case 'payment.canceled':
                await handleCheckoutFailed(payload)
                break

            // === PAYOUT ===
            case 'payout.completed':
            case 'transfer.succeeded':
                await handlePayoutCompleted(payload)
                break

            case 'payout.failed':
            case 'payout.canceled':
            case 'payout.rejected':
            case 'transfer.failed':
            case 'transfer.canceled':
            case 'transfer.rejected':
                await handlePayoutFailed(payload)
                break

            default:
                console.log(`[SenePay Webhook] Type d'événement non géré: ${event}`)
        }

        // 6. Marquer comme traité (idempotence)
        await processedRef.set({
            event,
            processedAt: admin.firestore.FieldValue.serverTimestamp(),
        })

        return new Response(JSON.stringify({ received: true }), { status: 200 })

    } catch (error) {
        console.error('[SenePay Webhook] Erreur:', error.message)
        return new Response(JSON.stringify({ error: error.message }), { status: 500 })
    }
})

// ===========================================
// HANDLER : CHECKOUT RÉUSSI (Payin)
// ===========================================
async function handleCheckoutCompleted(payload: any) {
    const amount = Number(payload.amount)
    const netAmount = Number(payload.netAmount || payload.amount)
    const metadata = payload.metadata || {}
    const uid = metadata.uid
    const txId = metadata.transactionId

    if (!uid) {
        console.error('[SenePay Webhook] uid manquant dans metadata pour checkout.session.completed')
        return
    }

    console.log(`[SenePay Webhook] Checkout réussi: ${amount} FCFA pour user ${uid}, tx: ${txId}`)

    await db.runTransaction(async (transaction) => {
        // 1. Vérifier que l'utilisateur existe
        const userRef = db.collection('users').doc(uid)
        const userDoc = await transaction.get(userRef)
        if (!userDoc.exists) throw new Error(`Utilisateur ${uid} non trouvé`)

        // 2. Créditer le wallet (montant brut envoyé par le client)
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
                    senepayTransactionId: payload.transactionId || null,
                    senepaySessionToken: payload.sessionToken || null,
                    senepayOperator: payload.payment?.operator || null,
                    completedAt: admin.firestore.FieldValue.serverTimestamp(),
                })
            }
        } else {
            // Créer une nouvelle transaction
            const newTxRef = db.collection('transactions').doc()
            transaction.set(newTxRef, {
                uid,
                amount,
                type: 'recharge',
                method: 'senepay',
                status: 'completed',
                senepayTransactionId: payload.transactionId || null,
                senepaySessionToken: payload.sessionToken || null,
                description: `Recharge SenePay confirmée (${amount} FCFA)`,
                createdAt: admin.firestore.FieldValue.serverTimestamp(),
            })
        }
    })

    // 4. Envoyer une notification
    await db.collection('notifications').add({
        userId: uid,
        type: 'payment',
        title: 'Recharge réussie 💰',
        body: `Votre portefeuille a été crédité de ${amount.toLocaleString()} FCFA.`,
        read: false,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
    })

    console.log(`[SenePay Webhook] Wallet crédité: +${amount} FCFA pour ${uid}`)
}

// ===========================================
// HANDLER : CHECKOUT ÉCHOUÉ / EXPIRÉ (Payin)
// ===========================================
async function handleCheckoutFailed(payload: any) {
    const metadata = payload.metadata || {}
    const uid = metadata.uid
    const txId = metadata.transactionId

    console.log(`[SenePay Webhook] Checkout échoué pour user ${uid}, tx: ${txId}`)

    // Mettre à jour la transaction
    if (txId) {
        try {
            await db.collection('transactions').doc(txId).update({
                status: 'failed',
                error: payload.event === 'checkout.session.expired' ? 'Session expirée' : 'Paiement échoué',
                failedAt: admin.firestore.FieldValue.serverTimestamp(),
            })
        } catch (e) {
            console.error('[SenePay Webhook] Erreur mise à jour transaction failed:', e)
        }
    }

    // Notifier l'utilisateur
    if (uid) {
        await db.collection('notifications').add({
            userId: uid,
            type: 'payment',
            title: 'Paiement échoué ❌',
            body: payload.event === 'checkout.session.expired'
                ? 'Votre session de paiement a expiré. Veuillez réessayer.'
                : 'Votre recharge a échoué. Veuillez réessayer.',
            read: false,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        })
    }
}

// ===========================================
// HANDLER : PAYOUT COMPLÉTÉ
// ===========================================
async function handlePayoutCompleted(payload: any) {
    const data = payload.data || payload
    const externalId = data.externalId || ''
    const metadata = data.metadata || {}
    const uid = metadata.uid
    const withdrawalId = metadata.withdrawalId

    if (!withdrawalId) {
        console.log('[SenePay Webhook] payout.completed sans withdrawalId dans metadata')
        return
    }

    console.log(`[SenePay Webhook] Payout complété: withdrawal ${withdrawalId}`)

    // Mettre à jour le retrait
    await db.collection('withdrawals').doc(withdrawalId).update({
        status: 'completed',
        senepayProviderTxId: data.providerTransactionId || null,
        completedAt: admin.firestore.FieldValue.serverTimestamp(),
    })

    // Notifier l'utilisateur
    if (uid) {
        const amount = Number(data.amount || 0)
        const operator = data.operator || 'mobile money'
        const phone = data.recipientPhone || ''

        await db.collection('notifications').add({
            userId: uid,
            type: 'payment',
            title: 'Retrait effectué ! 💸',
            body: `${amount.toLocaleString()} FCFA envoyés vers ${operator} (${phone}).`,
            read: false,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        })
    }
}

// ===========================================
// HANDLER : PAYOUT ÉCHOUÉ
// ===========================================
async function handlePayoutFailed(payload: any) {
    const data = payload.data || payload
    const metadata = data.metadata || {}
    const uid = metadata.uid
    const withdrawalId = metadata.withdrawalId

    if (!withdrawalId) {
        console.log('[SenePay Webhook] payout.failed/canceled sans withdrawalId dans metadata')
        return
    }

    const event = payload.event || payload.type || 'payout.failed'
    console.log(`[SenePay Webhook] Payout échoué/annulé (${event}): withdrawal ${withdrawalId}`)

    // Récupérer le retrait pour connaître le montant à rembourser
    const withdrawalDoc = await db.collection('withdrawals').doc(withdrawalId).get()
    if (!withdrawalDoc.exists) {
        console.error(`[SenePay Webhook] Withdrawal ${withdrawalId} non trouvé`)
        return
    }

    const withdrawal = withdrawalDoc.data()!
    const amountToRefund = withdrawal.amount // Montant brut (incluant les frais)

    // Rembourser le wallet et marquer le retrait comme failed
    await db.runTransaction(async (transaction) => {
        if (uid) {
            const userRef = db.collection('users').doc(uid)
            transaction.update(userRef, {
                walletBalance: admin.firestore.FieldValue.increment(amountToRefund)
            })
        }

        const errorReason = event.includes('cancel') ? 'Annulé par le prestataire ou SenePay' : (event.includes('reject') ? 'Rejeté par SenePay' : 'Payout échoué côté provider')
        const withdrawalRef = db.collection('withdrawals').doc(withdrawalId)
        transaction.update(withdrawalRef, {
            status: 'failed',
            error: errorReason,
            failedAt: admin.firestore.FieldValue.serverTimestamp(),
        })
    })

    // Notifier l'utilisateur
    if (uid) {
        const titleMsg = event.includes('cancel') || event.includes('reject') ? 'Retrait annulé ⚠️' : 'Retrait échoué ❌'
        await db.collection('notifications').add({
            userId: uid,
            type: 'payment',
            title: titleMsg,
            body: `Votre retrait de ${amountToRefund.toLocaleString()} FCFA n'a pas abouti. Votre solde a été automatiquement restauré.`,
            read: false,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        })
    }
}
