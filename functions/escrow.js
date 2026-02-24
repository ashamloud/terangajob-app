// ===========================================
// escrow.js — Firebase Cloud Functions (TerangaJob)
// Gestion séquestre (paiement tâches)
// ===========================================

const { onDocumentUpdated } = require('firebase-functions/v2/firestore');
const { onSchedule } = require('firebase-functions/v2/scheduler');
const admin = require('firebase-admin');

if (!admin.apps.length) admin.initializeApp();
const db = admin.firestore();

// ===========================================
// LIBÉRER L'ESCROW QUAND UNE TÂCHE EST TERMINÉE
// ===========================================
exports.releaseEscrowOnComplete = onDocumentUpdated('tasks/{taskId}', async (event) => {
    const before = event.data.before.data();
    const after = event.data.after.data();
    const { taskId } = event.params;

    // Vérifier si la tâche vient de passer à "completed"
    if (before.status === after.status || after.status !== 'completed') return;

    try {
        // Chercher l'escrow associé
        const escrowQuery = await db.collection('escrows')
            .where('taskId', '==', taskId)
            .where('status', '==', 'held')
            .limit(1)
            .get();

        if (escrowQuery.empty) {
            console.log(`Pas d'escrow trouvé pour la tâche ${taskId}`);
            return;
        }

        const escrowDoc = escrowQuery.docs[0];
        const escrow = escrowDoc.data();
        const PLATFORM_FEE_PERCENT = 10; // 10% de commission

        const platformFee = Math.round(escrow.amount * PLATFORM_FEE_PERCENT / 100);
        const workerPayout = escrow.amount - platformFee;

        // Transaction atomique
        await db.runTransaction(async (transaction) => {
            // 1. Marquer l'escrow comme libéré
            transaction.update(escrowDoc.ref, {
                status: 'released',
                platformFee,
                workerPayout,
                releasedAt: admin.firestore.FieldValue.serverTimestamp(),
            });

            // 2. Créditer le prestataire
            const workerRef = db.collection('users').doc(after.assignedTo);
            transaction.update(workerRef, {
                walletBalance: admin.firestore.FieldValue.increment(workerPayout),
            });

            // 3. Enregistrer la transaction
            const transactionRef = db.collection('transactions').doc();
            transaction.set(transactionRef, {
                userId: after.assignedTo,
                type: 'escrow_release',
                amount: workerPayout,
                taskId,
                description: `Paiement pour "${after.title}"`,
                createdAt: admin.firestore.FieldValue.serverTimestamp(),
            });
        });

        // Notifier le prestataire
        await db.collection('notifications').add({
            userId: after.assignedTo,
            type: 'payment',
            title: 'Paiement reçu ! 💰',
            body: `Vous avez reçu ${workerPayout.toLocaleString()} FCFA pour "${after.title}".`,
            data: { taskId },
            read: false,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });

        console.log(`Escrow libéré pour la tâche ${taskId}: ${workerPayout} FCFA au prestataire`);
    } catch (error) {
        console.error(`Erreur libération escrow pour ${taskId}:`, error);
    }
});

// ===========================================
// REMBOURSER LES ESCROWS EXPIRÉS (tâche cron)
// Exécuter tous les jours à minuit
// ===========================================
exports.autoRefundExpiredEscrow = onSchedule('every 24 hours', async (event) => {
    try {
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

        // Chercher les escrows bloqués depuis + de 7 jours
        const expiredQuery = await db.collection('escrows')
            .where('status', '==', 'held')
            .where('createdAt', '<=', admin.firestore.Timestamp.fromDate(sevenDaysAgo))
            .get();

        if (expiredQuery.empty) {
            console.log('Aucun escrow expiré à rembourser');
            return;
        }

        let refundCount = 0;

        for (const escrowDoc of expiredQuery.docs) {
            const escrow = escrowDoc.data();

            try {
                // Vérifier que la tâche n'est pas en cours
                const taskDoc = await db.collection('tasks').doc(escrow.taskId).get();
                if (taskDoc.exists && taskDoc.data().status === 'in_progress') continue;

                await db.runTransaction(async (transaction) => {
                    // 1. Marquer l'escrow comme remboursé
                    transaction.update(escrowDoc.ref, {
                        status: 'refunded',
                        refundedAt: admin.firestore.FieldValue.serverTimestamp(),
                    });

                    // 2. Rembourser le client
                    const clientRef = db.collection('users').doc(escrow.clientId);
                    transaction.update(clientRef, {
                        walletBalance: admin.firestore.FieldValue.increment(escrow.amount),
                    });
                });

                // Notifier le client
                await db.collection('notifications').add({
                    userId: escrow.clientId,
                    type: 'payment',
                    title: 'Remboursement automatique',
                    body: `${escrow.amount.toLocaleString()} FCFA ont été remboursés (tâche expirée).`,
                    data: { taskId: escrow.taskId },
                    read: false,
                    createdAt: admin.firestore.FieldValue.serverTimestamp(),
                });

                refundCount++;
            } catch (err) {
                console.error(`Erreur remboursement escrow ${escrowDoc.id}:`, err);
            }
        }

        console.log(`${refundCount} escrow(s) remboursé(s)`);
    } catch (error) {
        console.error('Erreur autoRefundExpiredEscrow:', error);
    }
});
