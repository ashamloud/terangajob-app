import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import admin from "npm:firebase-admin@11.10.1"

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

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

    try {
        // 1. Authentifier l'utilisateur via Firebase JWT
        const authHeader = req.headers.get("Authorization")
        if (!authHeader) return new Response('Unauthorized', { status: 401, headers: corsHeaders })

        const token = authHeader.replace("Bearer ", "")
        let callerUid = ""
        try {
            const decodedToken = await ((admin as any).auth()).verifyIdToken(token)
            callerUid = decodedToken.uid
        } catch (jwtError) {
            console.error('[Wave Payout] JWT Error:', jwtError)
            return new Response(JSON.stringify({ error: 'Token invalide' }), {
                status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            })
        }

        const { amount, phoneNumber, method } = await req.json()

        if (!amount || Number(amount) < 1000) {
            return new Response(JSON.stringify({ error: 'Montant minimum : 1 000 FCFA' }), {
                status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            })
        }

        if (!phoneNumber || phoneNumber.length < 9) {
            return new Response(JSON.stringify({ error: 'Numéro de téléphone invalide' }), {
                status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            })
        }

        const amountNum = Number(amount)

        // 2. Charger la config des frais
        let withdrawalFeeRate = 5
        let withdrawalFeeCap = 10000
        try {
            const configDoc = await db.collection('config').doc('app').get()
            if (configDoc.exists) {
                const cfg = configDoc.data()
                withdrawalFeeRate = cfg?.withdrawalFeeRate ?? 5
                withdrawalFeeCap = cfg?.withdrawalFeeCap ?? 10000
            }
        } catch (e) {
            console.warn('[Wave Payout] Config non trouvée, utilisation des valeurs par défaut')
        }

        // 3. Calculer les frais
        const rawFee = Math.round(amountNum * (withdrawalFeeRate / 100))
        const fee = Math.min(rawFee, withdrawalFeeCap)
        const netAmount = amountNum - fee // Montant que l'utilisateur reçoit

        // 4. Transaction atomique : vérifier solde + débiter + enregistrer
        const withdrawalId = await db.runTransaction(async (transaction) => {
            const userRef = db.collection('users').doc(callerUid)
            const userDoc = await transaction.get(userRef)

            if (!userDoc.exists) throw new Error('Utilisateur non trouvé')

            const currentBalance = userDoc.data()?.walletBalance || 0
            if (currentBalance < amountNum) {
                throw new Error(`Solde insuffisant (${currentBalance.toLocaleString()} FCFA disponibles)`)
            }

            // Débiter le wallet
            transaction.update(userRef, {
                walletBalance: admin.firestore.FieldValue.increment(-amountNum)
            })

            // Créer la demande de retrait
            const withdrawalRef = db.collection('withdrawals').doc()
            transaction.set(withdrawalRef, {
                uid: callerUid,
                amount: amountNum,
                fee,
                netAmount,
                method: method || 'wave',
                phoneNumber,
                status: 'processing', // en cours de traitement automatique
                createdAt: admin.firestore.FieldValue.serverTimestamp(),
            })

            // Enregistrer dans l'historique des transactions
            const txRef = db.collection('transactions').doc()
            transaction.set(txRef, {
                uid: callerUid,
                amount: -amountNum,
                type: 'withdrawal',
                status: 'processing',
                withdrawalId: withdrawalRef.id,
                description: `Retrait vers Wave (${phoneNumber})`,
                createdAt: admin.firestore.FieldValue.serverTimestamp(),
            })

            return withdrawalRef.id
        })

        // 5. Appeler l'API Wave Payout pour envoyer l'argent
        const WAVE_API_KEY = Deno.env.get("WAVE_API_KEY")
        if (!WAVE_API_KEY) throw new Error("WAVE_API_KEY non configurée")

        // Formater le numéro de téléphone au format international (+221...)
        let formattedPhone = phoneNumber.replace(/\s/g, '')
        if (!formattedPhone.startsWith('+')) {
            if (formattedPhone.startsWith('221')) {
                formattedPhone = '+' + formattedPhone
            } else {
                formattedPhone = '+221' + formattedPhone
            }
        }

        try {
            const waveResponse = await fetch("https://api.wave.com/v1/payout", {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${WAVE_API_KEY}`,
                },
                body: JSON.stringify({
                    receive_amount: String(netAmount),
                    currency: "XOF",
                    mobile: formattedPhone,
                    client_reference: `withdraw_${withdrawalId}`,
                    name: "Retrait TerangaJob",
                })
            })

            const waveResult = await waveResponse.json()

            if (!waveResponse.ok) {
                console.error('[Wave Payout] Wave API Error:', waveResult)

                // Rembourser l'utilisateur en cas d'erreur Wave
                await db.runTransaction(async (transaction) => {
                    const userRef = db.collection('users').doc(callerUid)
                    transaction.update(userRef, {
                        walletBalance: admin.firestore.FieldValue.increment(amountNum)
                    })

                    const withdrawalRef = db.collection('withdrawals').doc(withdrawalId)
                    transaction.update(withdrawalRef, {
                        status: 'failed',
                        error: JSON.stringify(waveResult),
                        failedAt: admin.firestore.FieldValue.serverTimestamp(),
                    })
                })

                // Notifier l'utilisateur de l'échec
                await db.collection('notifications').add({
                    userId: callerUid,
                    type: 'payment',
                    title: 'Retrait échoué ❌',
                    body: `Votre retrait de ${amountNum.toLocaleString()} FCFA a échoué. Votre solde a été restauré.`,
                    read: false,
                    createdAt: admin.firestore.FieldValue.serverTimestamp(),
                })

                throw new Error(waveResult.message || waveResult.details || 'Erreur lors du transfert Wave')
            }

            // 6. Succès — mettre à jour le statut
            await db.collection('withdrawals').doc(withdrawalId).update({
                status: 'completed',
                wavePayoutId: waveResult.id || null,
                completedAt: admin.firestore.FieldValue.serverTimestamp(),
            })

            // Notifier l'utilisateur du succès
            await db.collection('notifications').add({
                userId: callerUid,
                type: 'payment',
                title: 'Retrait effectué ! 💸',
                body: `${netAmount.toLocaleString()} FCFA envoyés vers Wave (${phoneNumber}).`,
                read: false,
                createdAt: admin.firestore.FieldValue.serverTimestamp(),
            })

            console.log(`[Wave Payout] Succès: ${netAmount} FCFA envoyés à ${formattedPhone} pour user ${callerUid}`)

            return new Response(JSON.stringify({
                success: true,
                withdrawalId,
                netAmount,
                fee,
                wavePayoutId: waveResult.id || null,
            }), {
                status: 200,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            })

        } catch (waveError) {
            // Si c'est une erreur Wave et pas déjà rethrown
            if (waveError.message.includes('WAVE_API_KEY')) throw waveError

            return new Response(JSON.stringify({
                success: false,
                error: waveError.message,
                refunded: true, // le solde a été restauré
            }), {
                status: 400,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            })
        }

    } catch (error) {
        console.error('[Wave Payout] Erreur:', error.message)
        return new Response(JSON.stringify({ error: error.message }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        })
    }
})
