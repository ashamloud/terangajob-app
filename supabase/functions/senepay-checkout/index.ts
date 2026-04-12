// ===========================================
// senepay-checkout — TerangaJob
// Crée une session de paiement SenePay
// pour la recharge du portefeuille
// Supporte : Wave, Orange Money, Free Money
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
            console.error('[SenePay Checkout] JWT Error:', jwtError)
            return new Response(JSON.stringify({ error: 'Token invalide' }), {
                status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            })
        }

        const { amount, description } = await req.json()

        if (!amount || Number(amount) < 500) {
            return new Response(JSON.stringify({ error: 'Montant minimum : 500 FCFA' }), {
                status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            })
        }

        // --- RATE LIMITING (Anti-Spam / Anti-DDoS) ---
        const RATE_LIMIT_DOC = `checkout_${callerUid}`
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
                throw new Error('Veuillez patienter 1 minute entre chaque tentative de recharge.')
            }
            throw err
        });
        // ---------------------------------------------

        if (Number(amount) > 10000000) {
            return new Response(JSON.stringify({ error: 'Montant maximum : 10 000 000 FCFA' }), {
                status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            })
        }

        // 2. Créer une transaction pending dans Firestore
        const txRef = db.collection('transactions').doc()
        await txRef.set({
            uid: callerUid,
            amount: Number(amount),
            type: 'recharge',
            method: 'senepay',
            status: 'pending',
            description: description || 'Recharge portefeuille via SenePay',
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        })

        // 3. Appeler l'API SenePay Checkout
        const SENEPAY_API_KEY = Deno.env.get("SENEPAY_API_KEY")
        const SENEPAY_API_SECRET = Deno.env.get("SENEPAY_API_SECRET")

        if (!SENEPAY_API_KEY || !SENEPAY_API_SECRET) {
            throw new Error("Clés SenePay non configurées")
        }

        const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "https://hazwqgnhrshbewqzwkhy.supabase.co"

        const senepayResponse = await fetch(`${SENEPAY_BASE_URL}/api/v1/checkout/sessions`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-Api-Key': SENEPAY_API_KEY,
                'X-Api-Secret': SENEPAY_API_SECRET,
            },
            body: JSON.stringify({
                amount: Number(amount),
                currency: "XOF",
                country: "SN", // Restreindre aux opérateurs sénégalais
                orderReference: `TJ-${callerUid.substring(0, 8)}-${txRef.id.substring(0, 8)}`,
                description: description || "Recharge portefeuille TerangaJob",
                successUrl: `${SUPABASE_URL}/functions/v1/senepay-webhook?type=success`,
                cancelUrl: `${SUPABASE_URL}/functions/v1/senepay-webhook?type=cancel`,
                webhookUrl: `${SUPABASE_URL}/functions/v1/senepay-webhook`,
                metadata: {
                    uid: callerUid,
                    transactionId: txRef.id,
                    type: "recharge",
                },
                expiresInMinutes: 60,
            })
        })

        const senepayResult = await senepayResponse.json()

        if (!senepayResponse.ok) {
            console.error('[SenePay Checkout] API Error:', senepayResult)
            await txRef.update({ status: 'failed', error: JSON.stringify(senepayResult) })
            throw new Error(senepayResult.error || 'Erreur lors de la création du paiement SenePay')
        }

        // 4. Sauvegarder le sessionToken dans la transaction
        await txRef.update({
            senepaySessionToken: senepayResult.sessionToken,
            senepayCheckoutUrl: senepayResult.checkoutUrl,
        })

        console.log(`[SenePay Checkout] Session créée: ${senepayResult.sessionToken} pour ${callerUid}, montant: ${amount}`)

        return new Response(JSON.stringify({
            success: true,
            transactionId: txRef.id,
            sessionToken: senepayResult.sessionToken,
            checkoutUrl: senepayResult.checkoutUrl,
        }), {
            status: 200,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        })

    } catch (error) {
        console.error('[SenePay Checkout] Erreur:', error.message)
        const isRateLimit = error.message.includes('patienter 1 minute')
        return new Response(JSON.stringify({ error: error.message }), {
            status: isRateLimit ? 429 : 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        })
    }
})
