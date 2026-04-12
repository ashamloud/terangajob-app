// ===========================================
// senepay-payout — TerangaJob
// Envoi d'argent vers mobile money via SenePay
// Supporte : Wave, Orange Money, Free Money, Expresso
// ===========================================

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

const SENEPAY_BASE_URL = "https://api.sene-pay.com"

// Opérateurs valides pour le Sénégal
const VALID_OPERATORS = ['WAVE', 'ORANGE_MONEY', 'FREE_MONEY', 'EXPRESSO']

serve(async (req) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

    try {
        // 1. Authentifier l'utilisateur via Firebase JWT
        const authHeader = req.headers.get("Authorization")
        if (!authHeader) {
            return new Response(JSON.stringify({ error: 'Authentification requise' }), {
                status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            })
        }

        const token = authHeader.replace("Bearer ", "")
        let callerUid = ""
        try {
            const decodedToken = await ((admin as any).auth()).verifyIdToken(token)
            callerUid = decodedToken.uid
        } catch (jwtError) {
            console.error('[SenePay Payout] JWT Error:', jwtError)
            return new Response(JSON.stringify({ error: 'Token invalide' }), {
                status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            })
        }

        const { amount, phoneNumber, operator } = await req.json()

        // Validation des entrées
        if (!amount || Number(amount) < 1000) {
            return new Response(JSON.stringify({ error: 'Montant minimum : 1 000 FCFA' }), {
                status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            })
        }

        // --- RATE LIMITING (Anti-Spam / Anti-DDoS) ---
        const RATE_LIMIT_DOC = `payout_${callerUid}`
        const rateLimitRef = db.collection('rate_limits').doc(RATE_LIMIT_DOC)
        
        await db.runTransaction(async (transaction) => {
            const rlSnap = await transaction.get(rateLimitRef)
            const now = Date.now()
            
            if (rlSnap.exists) {
                const lastCall = rlSnap.data().lastCall || 0
                if (now - lastCall < 60000) { // 60 secondes de cooldown
                    throw new Error('RATE_LIMIT_EXCEEDED')
                }
            }
            // Mettre à jour le timestamp du dernier appel
            transaction.set(rateLimitRef, { lastCall: now, uid: callerUid }, { merge: true })
        }).catch((err) => {
            if (err.message === 'RATE_LIMIT_EXCEEDED') {
                throw new Error('Veuillez patienter 1 minute entre chaque tentative de retrait.')
            }
            throw err
        });
        // ---------------------------------------------

        if (!phoneNumber || phoneNumber.length < 9) {
            return new Response(JSON.stringify({ error: 'Numéro de téléphone invalide' }), {
                status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            })
        }

        const upperOperator = (operator || 'WAVE').toUpperCase()
        if (!VALID_OPERATORS.includes(upperOperator)) {
            return new Response(JSON.stringify({ error: `Opérateur invalide. Choix : ${VALID_OPERATORS.join(', ')}` }), {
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
            console.warn('[SenePay Payout] Config non trouvée, valeurs par défaut')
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
                method: 'senepay',
                operator: upperOperator,
                phoneNumber,
                status: 'processing',
                createdAt: admin.firestore.FieldValue.serverTimestamp(),
            })

            // Enregistrer dans l'historique des transactions
            const txRef = db.collection('transactions').doc()
            transaction.set(txRef, {
                uid: callerUid,
                amount: -amountNum,
                type: 'withdrawal',
                method: 'senepay',
                operator: upperOperator,
                status: 'processing',
                withdrawalId: withdrawalRef.id,
                description: `Retrait vers ${upperOperator} (${phoneNumber})`,
                createdAt: admin.firestore.FieldValue.serverTimestamp(),
            })

            return withdrawalRef.id
        })

        // 5. Appeler l'API SenePay Payout
        const SENEPAY_API_KEY = Deno.env.get("SENEPAY_API_KEY")
        const SENEPAY_API_SECRET = Deno.env.get("SENEPAY_API_SECRET")

        if (!SENEPAY_API_KEY || !SENEPAY_API_SECRET) {
            throw new Error("Clés SenePay non configurées")
        }

        // Formater le numéro de téléphone au format international (221...)
        let formattedPhone = phoneNumber.replace(/[\s\-]/g, '')
        if (!formattedPhone.startsWith('221')) {
            formattedPhone = '221' + formattedPhone
        }

        const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "https://hazwqgnhrshbewqzwkhy.supabase.co"

        try {
            const senepayResponse = await fetch(`${SENEPAY_BASE_URL}/api/v1/payouts`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Api-Key': SENEPAY_API_KEY,
                    'X-Api-Secret': SENEPAY_API_SECRET,
                },
                body: JSON.stringify({
                    externalId: `TJ-WD-${withdrawalId}`,
                    amount: netAmount,
                    recipientPhone: formattedPhone,
                    recipientName: "Utilisateur TerangaJob",
                    country: "SN",
                    operator: upperOperator,
                    description: `Retrait TerangaJob vers ${upperOperator}`,
                    callbackUrl: `${SUPABASE_URL}/functions/v1/senepay-webhook`,
                    metadata: {
                        uid: callerUid,
                        withdrawalId,
                        type: "payout",
                    },
                })
            })

            const senepayResult = await senepayResponse.json()

            if (!senepayResponse.ok) {
                console.error('[SenePay Payout] API Error:', senepayResult)

                // Rembourser l'utilisateur en cas d'erreur SenePay
                await db.runTransaction(async (transaction) => {
                    const userRef = db.collection('users').doc(callerUid)
                    transaction.update(userRef, {
                        walletBalance: admin.firestore.FieldValue.increment(amountNum)
                    })

                    const withdrawalRef = db.collection('withdrawals').doc(withdrawalId)
                    transaction.update(withdrawalRef, {
                        status: 'failed',
                        error: JSON.stringify(senepayResult),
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

                const errorMsg = senepayResult.message || senepayResult.error || 'Erreur lors du transfert'
                throw new Error(errorMsg)
            }

            // 6. Succès — mettre à jour le statut
            await db.collection('withdrawals').doc(withdrawalId).update({
                status: senepayResult.status === 'Completed' ? 'completed' : 'processing',
                senepayInternalId: senepayResult.internalId || null,
                senepayExternalId: senepayResult.externalId || null,
                updatedAt: admin.firestore.FieldValue.serverTimestamp(),
            })

            // Si le payout est immédiatement complété, notifier
            if (senepayResult.status === 'Completed') {
                await db.collection('notifications').add({
                    userId: callerUid,
                    type: 'payment',
                    title: 'Retrait effectué ! 💸',
                    body: `${netAmount.toLocaleString()} FCFA envoyés vers ${upperOperator} (${phoneNumber}).`,
                    read: false,
                    createdAt: admin.firestore.FieldValue.serverTimestamp(),
                })
            }

            console.log(`[SenePay Payout] Initié: ${netAmount} FCFA vers ${upperOperator} ${formattedPhone} pour user ${callerUid}`)

            return new Response(JSON.stringify({
                success: true,
                withdrawalId,
                netAmount,
                fee,
                senepayInternalId: senepayResult.internalId || null,
                status: senepayResult.status || 'Processing',
            }), {
                status: 200,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            })

        } catch (payoutError) {
            if ((payoutError as Error).message.includes('Clés SenePay')) throw payoutError

            // CRITICAL FIX: Restore user balance on unexpected hard crash (network, DNS, syntax error)
            console.error('[SenePay Payout] Unexpected Error. Restoring balance...', payoutError)
            try {
                await db.runTransaction(async (transaction) => {
                    const userRef = db.collection('users').doc(callerUid)
                    transaction.update(userRef, {
                        walletBalance: admin.firestore.FieldValue.increment(amountNum)
                    })

                    const withdrawalRef = db.collection('withdrawals').doc(withdrawalId)
                    transaction.update(withdrawalRef, {
                        status: 'failed',
                        error: 'Erreur inattendue: ' + (payoutError as Error).message,
                        failedAt: admin.firestore.FieldValue.serverTimestamp(),
                    })
                })
            } catch (refundError) {
                console.error('[SenePay Payout] ECHEC du remboursement automatique:', refundError)
            }

            return new Response(JSON.stringify({
                success: false,
                error: (payoutError as Error).message,
                refunded: true,
            }), {
                status: 400,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            })
        }

    } catch (error) {
        console.error('[SenePay Payout] Erreur:', error.message)
        const isRateLimit = error.message.includes('patienter 1 minute')
        return new Response(JSON.stringify({ error: error.message }), {
            status: isRateLimit ? 429 : 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        })
    }
})
