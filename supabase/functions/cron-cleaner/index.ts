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

serve(async (req) => {
    // Optional: protect this endpoint so only Supabase internal cron can call it, 
    // or rely on a secret key. Since we use pg_cron backend, we can check for an Authorization header we define.
    const expectedCronSecret = Deno.env.get("CRON_SECRET") || "SUPER_SECRET_CRON_KEY_123"
    const authHeader = req.headers.get("Authorization")

    // Si on veut autoriser l'exécution via dashboard, on peut assouplir la sécurité ou obliger d'avoir un Bearer
    if (authHeader !== `Bearer ${expectedCronSecret}`) {
        console.warn("Accès non autorisé au cron-cleaner")
        return new Response("Unauthorized", { status: 401 })
    }

    try {
        // --- 1. NETTOYAGE DES TACHES OBSOLETES ---
        const quinzeJours = new Date(Date.now() - 15 * 24 * 60 * 60 * 1000)
        let tasksCount = 0
        const tasksSnap = await db.collection('tasks')
            .where('status', 'in', ['completed', 'cancelled'])
            .where('updatedAt', '<', admin.firestore.Timestamp.fromDate(quinzeJours))
            .get()

        if (!tasksSnap.empty) {
            const batch1 = db.batch()
            tasksSnap.docs.forEach((doc) => batch1.delete(doc.ref))
            await batch1.commit()
            tasksCount = tasksSnap.size
        }

        // --- 2. PAIEMENT DES PARRAINAGES EN ATTENTE ---
        const refSnap = await db.collection('users')
            .where('isVerified', '==', true)
            .where('referralRewardPaid', '==', false)
            .get()

        let rewardedCount = 0
        if (!refSnap.empty) {
            const batch2 = db.batch()
            
            for (const doc of refSnap.docs) {
                const data = doc.data()
                if (data.referredBy && typeof data.referredBy === 'string' && data.referredBy.trim() !== '') {
                    // Chercher le profil du parrain
                    const parrainQuery = await db.collection('users').where('referralCode', '==', data.referredBy).get()
                    if (!parrainQuery.empty) {
                        const parrainDoc = parrainQuery.docs[0]
                        
                        // Verser 250F au parrain
                        batch2.update(parrainDoc.ref, {
                            walletBalance: admin.firestore.FieldValue.increment(250)
                        })
                        // Verser 250F au filleul (et marquer payé)
                        batch2.update(doc.ref, {
                            walletBalance: admin.firestore.FieldValue.increment(250),
                            referralRewardPaid: true
                        })
                        rewardedCount++
                    } else {
                        // Parrain inexistant, on classe l'affaire pour ne plus retomber dessus
                        batch2.update(doc.ref, { referralRewardPaid: true })
                    }
                } else {
                    // Pas de parrain pour cette personne certifiée, on ignore le système de parrainage pour lui
                    batch2.update(doc.ref, { referralRewardPaid: true })
                }
            }
            await batch2.commit()
        }

        return new Response(JSON.stringify({ 
            success: true, 
            tasksCleaned: tasksCount,
            referralsPaid: rewardedCount,
            message: `Cron exécuté : ${tasksCount} tâches nettoyées, ${rewardedCount} bonus de parrainage versés.` 
        }), {
            headers: { "Content-Type": "application/json" }
        })

    } catch (error) {
        console.error("Erreur durant le cron cleanup", error)
        return new Response(JSON.stringify({ error: error.message }), {
            status: 500,
            headers: { "Content-Type": "application/json" }
        })
    }
})
