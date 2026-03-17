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
            console.error('[Wave Checkout] JWT Error:', jwtError)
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

        // 2. Créer une transaction pending dans Firestore
        const txRef = db.collection('transactions').doc()
        await txRef.set({
            uid: callerUid,
            amount: Number(amount),
            type: 'recharge',
            method: 'wave',
            status: 'pending',
            description: description || 'Recharge portefeuille via Wave',
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        })

        // 3. Appeler l'API Wave Checkout pour créer une session
        const WAVE_API_KEY = Deno.env.get("WAVE_API_KEY")
        if (!WAVE_API_KEY) throw new Error("WAVE_API_KEY non configurée")

        const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "https://hazwqgnhrshbewqzwkhy.supabase.co"

        const waveResponse = await fetch("https://api.wave.com/v1/checkout/sessions", {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${WAVE_API_KEY}`,
            },
            body: JSON.stringify({
                amount: String(amount),
                currency: "XOF",
                success_url: `${SUPABASE_URL}/functions/v1/wave-checkout?status=success`,
                error_url: `${SUPABASE_URL}/functions/v1/wave-checkout?status=error`,
                client_reference: `${callerUid}__${txRef.id}`,
            })
        })

        const waveResult = await waveResponse.json()

        if (!waveResponse.ok) {
            console.error('[Wave Checkout] Wave API Error:', waveResult)
            // Marquer la transaction comme failed
            await txRef.update({ status: 'failed', error: JSON.stringify(waveResult) })
            throw new Error(waveResult.message || waveResult.details || 'Erreur API Wave')
        }

        // 4. Sauvegarder l'ID de session Wave dans la transaction
        await txRef.update({
            waveSessionId: waveResult.id,
            waveLaunchUrl: waveResult.wave_launch_url,
        })

        console.log(`[Wave Checkout] Session créée: ${waveResult.id} pour ${callerUid}, montant: ${amount}`)

        return new Response(JSON.stringify({
            success: true,
            transactionId: txRef.id,
            waveSessionId: waveResult.id,
            waveLaunchUrl: waveResult.wave_launch_url,
        }), {
            status: 200,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        })

    } catch (error) {
        console.error('[Wave Checkout] Erreur:', error.message)
        return new Response(JSON.stringify({ error: error.message }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        })
    }
})
