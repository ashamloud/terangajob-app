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
        const authHeader = req.headers.get("Authorization")
        if (!authHeader) return new Response('Unauthorized', { status: 401, headers: corsHeaders })

        const token = authHeader.replace("Bearer ", "")
        let callerUid = "";
        try {
            const decodedToken = await ((admin as any).auth()).verifyIdToken(token)
            callerUid = decodedToken.uid
        } catch (jwtError) {
            console.error('[Firebase Admin] JWT Error:', jwtError);
            throw new Error(`Firebase JWT Error: ${jwtError.message}`);
        }

        const { amount, description, provider } = await req.json()

        if (!amount || amount < 100) throw new Error("Montant invalide (min 100 FCFA)")

        // 1. Créer une transaction en attente dans Firestore
        const txRef = db.collection('transactions').doc()
        await txRef.set({
            uid: callerUid,
            amount: Number(amount),
            type: 'recharge',
            method: provider || 'paydunya',
            status: 'pending',
            description: description || 'Recharge portefeuille',
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        })

        // 2. Préparer l'appel à PayDunya
        const PAYDUNYA_MASTER_KEY = Deno.env.get("PAYDUNYA_MASTER_KEY")
        const PAYDUNYA_PUBLIC_KEY = Deno.env.get("PAYDUNYA_PUBLIC_KEY")
        const PAYDUNYA_PRIVATE_KEY = Deno.env.get("PAYDUNYA_PRIVATE_KEY")
        const PAYDUNYA_TOKEN = Deno.env.get("PAYDUNYA_TOKEN")
        const PAYDUNYA_MODE = Deno.env.get("PAYDUNYA_MODE") || 'test'

        const payload = {
            invoice: {
                items: {
                    item_0: {
                        name: "Recharge Portefeuille TerangaJob",
                        quantity: 1,
                        unit_price: amount,
                        total_price: amount,
                        description: "Crédit pour votre compte TerangaJob"
                    }
                },
                total_amount: amount,
                description: description || "Recharge portefeuille"
            },
            store: {
                name: "TerangaJob",
                tagline: "Votre marketplace de services au Sénégal",
                phone: "338000000",
                postal_address: "Dakar, Sénégal",
                website_url: "https://hazwqgnhrshbewqzwkhy.supabase.co"
            },
            custom_data: {
                uid: callerUid,
                transaction_id: txRef.id,
                amount: amount
            },
            actions: {
                return_url: "https://hazwqgnhrshbewqzwkhy.supabase.co/payment/success",
                cancel_url: "https://hazwqgnhrshbewqzwkhy.supabase.co/payment/cancel"
            }
        }

        const response = await fetch(`https://app.paydunya.com/api/v1/checkout-invoice/create`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'PAYDUNYA-MASTER-KEY': PAYDUNYA_MASTER_KEY!,
                'PAYDUNYA-PRIVATE-KEY': PAYDUNYA_PRIVATE_KEY!,
                'PAYDUNYA-TOKEN': PAYDUNYA_TOKEN!
            },
            body: JSON.stringify(payload)
        })

        const result = await response.json()
        if (result.response_code !== '00') {
            throw new Error(result.response_text || "Erreur PayDunya")
        }

        return new Response(JSON.stringify({
            success: true,
            transactionId: txRef.id,
            paymentUrl: PAYDUNYA_MODE === 'test' ? result.test_checkout_url : result.checkout_url
        }), {
            status: 200,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        })

    } catch (error) {
        console.error('[Process Payment] Erreur:', error.message)
        return new Response(JSON.stringify({ error: error.message }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        })
    }
})
