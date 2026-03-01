import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import admin from "npm:firebase-admin@11.10.1"

// Initialisation Firebase Admin via variables d'environnement Supabase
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

serve(async (req) => {
    try {
        const { method } = req
        if (method !== 'POST') return new Response('Method not allowed', { status: 405 })

        // 1. Lire les données envoyées par PayDunya
        const body = await req.json()
        console.log('[PayDunya Webhook] Données reçues:', body)

        // PayDunya renvoie généralement un status: "completed" ou "verified"
        const { status, custom_data, token } = body
        const uid = custom_data?.uid
        const amount = custom_data?.amount

        if (!uid || !token) {
            return new Response('Missing custom_data or token', { status: 400 })
        }

        if (status === 'completed' || status === 'verified') {
            const userRef = db.collection('users').doc(uid)
            const transactionId = custom_data?.transaction_id

            // Transaction atomique sur Firestore
            await db.runTransaction(async (transaction) => {
                const userDoc = await transaction.get(userRef)
                if (!userDoc.exists) throw new Error('Utilisateur non trouvé')

                // 2. Créditer le solde
                transaction.update(userRef, {
                    walletBalance: admin.firestore.FieldValue.increment(Number(amount))
                })

                // 3. Enregistrer ou mettre à jour la transaction
                if (transactionId) {
                    const existingTxRef = db.collection('transactions').doc(transactionId)
                    transaction.update(existingTxRef, {
                        status: 'completed',
                        paydunyaToken: token,
                        completedAt: admin.firestore.FieldValue.serverTimestamp()
                    })
                } else {
                    const newTxRef = db.collection('transactions').doc()
                    transaction.set(newTxRef, {
                        uid,
                        amount: Number(amount),
                        type: 'recharge',
                        method: 'paydunya',
                        status: 'completed',
                        description: `Recharge PayDunya confirmée (Token: ${token})`,
                        createdAt: admin.firestore.FieldValue.serverTimestamp(),
                    })
                }
            })

            console.log(`[PayDunya Webhook] Succès : +${amount} FCFA pour ${uid}`)
            return new Response(JSON.stringify({ success: true }), {
                headers: { 'Content-Type': 'application/json' },
                status: 200
            })
        }

        return new Response('Payment not completed', { status: 200 })

    } catch (error) {
        console.error('[PayDunya Webhook] Erreur:', error.message)
        return new Response(JSON.stringify({ error: error.message }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' }
        })
    }
})
