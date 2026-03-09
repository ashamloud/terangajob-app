import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import admin from "npm:firebase-admin@11.10.1"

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
    // Handle CORS preflight
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders })
    }

    try {
        const { method } = req
        if (method !== 'POST') return new Response('Method not allowed', { status: 405, headers: corsHeaders })

        // 1. Vérification du Token Firebase pour identifier l'utilisateur
        const authHeader = req.headers.get("Authorization")
        if (!authHeader) return new Response('Authorization header missing', { status: 401, headers: corsHeaders })

        const token = authHeader.replace("Bearer ", "")
        let callerUid: string;
        try {
            const decodedToken = await ((admin as any).auth()).verifyIdToken(token)
            callerUid = decodedToken.uid
        } catch (e) {
            return new Response(JSON.stringify({ error: `Invalid token: ${e.message}` }), { status: 401, headers: corsHeaders })
        }

        const { action, taskId, clientId, providerId, amount, escrowId } = await req.json()

        // 2. Logique selon l'action demandée
        switch (action) {
            case 'create_escrow': {
                if (callerUid !== clientId) throw new Error('Action non autorisée')

                const newEscrowId = await db.runTransaction(async (transaction) => {
                    const clientRef = db.collection('users').doc(clientId)
                    const clientSnap = await transaction.get(clientRef)
                    if (!clientSnap.exists) throw new Error('Client introuvable')

                    const balance = clientSnap.data().walletBalance || 0
                    if (balance < amount) throw new Error('Solde insuffisant')

                    const escrowRef = db.collection('escrow').doc()
                    transaction.set(escrowRef, {
                        taskId, clientId, providerId, amount,
                        status: 'held',
                        createdAt: admin.firestore.FieldValue.serverTimestamp()
                    })

                    transaction.update(clientRef, { walletBalance: admin.firestore.FieldValue.increment(-amount) })

                    // Enregistrer la transaction dans l'historique du client
                    const txRef = db.collection('transactions').doc()
                    transaction.set(txRef, {
                        uid: clientId,
                        amount: -amount,
                        type: 'escrow_hold',
                        status: 'completed',
                        description: `Paiement bloqué pour une tâche`,
                        escrowId: escrowRef.id,
                        taskId: taskId || null,
                        createdAt: admin.firestore.FieldValue.serverTimestamp()
                    })

                    return escrowRef.id
                })

                return new Response(JSON.stringify({ success: true, escrowId: newEscrowId }), {
                    status: 200,
                    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
                })
            }

            case 'release_escrow': {
                // Seul le client peut libérer les fonds
                const escrowRef = db.collection('escrow').doc(escrowId)
                const escrowSnap = await escrowRef.get()
                if (!escrowSnap.exists) throw new Error('Escrow introuvable')
                if (escrowSnap.data().clientId !== callerUid) throw new Error('Seul le client peut libérer les fonds')

                await db.runTransaction(async (transaction) => {
                    const data = (await transaction.get(escrowRef)).data()
                    if (data.status !== 'held') throw new Error('Fonds déjà libérés ou remboursés')

                    // Calcul commission (5% plafonné à 10 000)
                    let commission = data.amount * 0.05
                    if (commission > 10000) commission = 10000
                    const netAmount = data.amount - commission

                    transaction.update(db.collection('users').doc(data.providerId), {
                        walletBalance: admin.firestore.FieldValue.increment(netAmount)
                    })
                    transaction.update(escrowRef, { status: 'released', releasedAt: admin.firestore.FieldValue.serverTimestamp() })

                    // Enregistrer la transaction pour le prestataire (crédit)
                    const txProviderRef = db.collection('transactions').doc()
                    transaction.set(txProviderRef, {
                        uid: data.providerId,
                        amount: netAmount,
                        type: 'payment_received',
                        status: 'completed',
                        description: `Paiement reçu pour une tâche (commission ${Math.round(commission)} FCFA)`,
                        escrowId: escrowId,
                        taskId: data.taskId || null,
                        createdAt: admin.firestore.FieldValue.serverTimestamp()
                    })
                })
                return new Response(JSON.stringify({ success: true }), {
                    status: 200,
                    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
                })
            }

            case 'refund_escrow': {
                const refundEscrowRef = db.collection('escrow').doc(escrowId)
                const refundEscrowSnap = await refundEscrowRef.get()
                if (!refundEscrowSnap.exists) throw new Error('Escrow introuvable')
                if (refundEscrowSnap.data().clientId !== callerUid) throw new Error('Seul le client peut rembourser les fonds')

                await db.runTransaction(async (transaction) => {
                    const data = (await transaction.get(refundEscrowRef)).data()
                    if (data.status !== 'held') throw new Error('Fonds déjà libérés ou remboursés')

                    // Rembourser le client
                    transaction.update(db.collection('users').doc(data.clientId), {
                        walletBalance: admin.firestore.FieldValue.increment(data.amount)
                    })
                    transaction.update(refundEscrowRef, { status: 'refunded', refundedAt: admin.firestore.FieldValue.serverTimestamp() })

                    // Enregistrer la transaction de remboursement
                    const txRefundRef = db.collection('transactions').doc()
                    transaction.set(txRefundRef, {
                        uid: data.clientId,
                        amount: data.amount,
                        type: 'refund',
                        status: 'completed',
                        description: `Remboursement suite à annulation de tâche`,
                        escrowId: escrowId,
                        taskId: data.taskId || null,
                        createdAt: admin.firestore.FieldValue.serverTimestamp()
                    })
                })
                return new Response(JSON.stringify({ success: true }), {
                    status: 200,
                    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
                })
            }

            default:
                return new Response('Action unsupported', { status: 400 })
        }

    } catch (error) {
        console.error('[Secure Escrow] Erreur:', error.message)
        return new Response(JSON.stringify({
            error: error.message,
            stack: error.stack
        }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        })
    }
})
