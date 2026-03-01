// ===========================================
// escrow.js — Firebase Cloud Functions (TerangaJob)
// Gestion séquestre (paiement tâches)
// ===========================================

const { onDocumentUpdated } = require('firebase-functions/v2/firestore');
const { onSchedule } = require('firebase-functions/v2/scheduler');
const { onCall, HttpsError } = require('firebase-functions/v2/https');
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
        const PLATFORM_FEE_PERCENT = 5; // 5% de commission
        const MAX_COMMISSION = 10000; // Plafond de 10 000 FCFA

        let platformFee = Math.round(escrow.amount * PLATFORM_FEE_PERCENT / 100);
        if (platformFee > MAX_COMMISSION) platformFee = MAX_COMMISSION;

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

// ===========================================
// ACCEPTER UNE CANDIDATURE (SÉCURISÉ)
// Débite le client et crée l'escrow sur le serveur
// ===========================================
exports.acceptApplicationSecure = onCall(async (request) => {
    const { taskId, applicationId, applicantId, finalBudget } = request.data;
    const uid = request.auth?.uid;

    if (!uid) throw new HttpsError('unauthenticated', 'Authentification requise');
    if (!taskId || !applicationId || !applicantId) throw new HttpsError('invalid-argument', 'Paramètres manquants');

    try {
        return await db.runTransaction(async (transaction) => {
            // 1. Charger la tâche et vérifier que l'appelant est le client
            const taskRef = db.collection('tasks').doc(taskId);
            const taskSnap = await transaction.get(taskRef);
            if (!taskSnap.exists) throw new Error('Tâche non trouvée');

            const task = taskSnap.data();
            if (task.clientId !== uid) throw new Error('Action non autorisée');
            if (task.status !== 'open') throw new Error('La tâche n\'est plus disponible');

            // 2. Déterminer le montant à bloquer
            const amountToLock = finalBudget !== undefined && finalBudget !== null
                ? parseFloat(finalBudget)
                : parseFloat(task.budget);

            if (amountToLock <= 0) throw new Error('Montant invalide');

            // 3. Vérifier le solde du client
            const clientRef = db.collection('users').doc(uid);
            const clientSnap = await transaction.get(clientRef);
            if (!clientSnap.exists) throw new Error('Client non trouvé');

            const balance = clientSnap.data().walletBalance || 0;
            if (balance < amountToLock) throw new Error('Solde insuffisant dans votre portefeuille');

            // 4. Débiter le client
            transaction.update(clientRef, {
                walletBalance: admin.firestore.FieldValue.increment(-amountToLock)
            });

            // 5. Créer l'escrow
            const escrowRef = db.collection('escrows').doc();
            transaction.set(escrowRef, {
                taskId,
                clientId: uid,
                providerId: applicantId,
                amount: amountToLock,
                status: 'held',
                createdAt: admin.firestore.FieldValue.serverTimestamp()
            });

            // 6. Mettre à jour la tâche
            transaction.update(taskRef, {
                status: 'assigned',
                assignedTo: applicantId,
                escrowId: escrowRef.id,
                budget: amountToLock,
                budgetType: 'fixed',
                updatedAt: admin.firestore.FieldValue.serverTimestamp()
            });

            // 7. Mettre à jour la candidature
            const appRef = db.collection('applications').doc(applicationId);
            transaction.update(appRef, {
                status: 'accepted',
                updatedAt: admin.firestore.FieldValue.serverTimestamp()
            });

            // 8. Rejeter les autres candidatures
            const otherAppsQuery = await db.collection('applications')
                .where('taskId', '==', taskId)
                .where('status', '==', 'pending')
                .get();

            otherAppsQuery.docs.forEach(d => {
                if (d.id !== applicationId) {
                    transaction.update(d.ref, {
                        status: 'rejected',
                        updatedAt: admin.firestore.FieldValue.serverTimestamp()
                    });
                }
            });

            // 9. Enregistrer la transaction de débit
            const txRef = db.collection('transactions').doc();
            transaction.set(txRef, {
                userId: uid,
                type: 'escrow_hold',
                amount: -amountToLock,
                taskId,
                description: `Paiement bloqué pour la tâche "${task.title}"`,
                createdAt: admin.firestore.FieldValue.serverTimestamp()
            });

            return { success: true, escrowId: escrowRef.id };
        });
    } catch (error) {
        console.error('Erreur acceptApplicationSecure:', error);
        throw new HttpsError('internal', error.message);
    }
});

// ===========================================
// ANNULER UNE TÂCHE / REMBOURSER (SÉCURISÉ)
// ===========================================
exports.cancelTaskSecure = onCall(async (request) => {
    const { taskId } = request.data;
    const uid = request.auth?.uid;

    if (!uid) throw new HttpsError('unauthenticated', 'Authentification requise');
    if (!taskId) throw new HttpsError('invalid-argument', 'Paramètres manquants');

    try {
        return await db.runTransaction(async (transaction) => {
            const taskRef = db.collection('tasks').doc(taskId);
            const taskSnap = await transaction.get(taskRef);
            if (!taskSnap.exists) throw new Error('Tâche non trouvée');

            const task = taskSnap.data();
            if (task.clientId !== uid) throw new Error('Action non autorisée');
            if (task.status === 'completed' || task.status === 'cancelled') {
                throw new Error('Action impossible sur une tâche terminée ou annulée');
            }

            // 1. Chercher l'escrow à rembourser
            const escrowQuery = await db.collection('escrows')
                .where('taskId', '==', taskId)
                .where('status', '==', 'held')
                .get();

            if (!escrowQuery.empty) {
                const escrowDoc = escrowQuery.docs[0];
                const escrow = escrowDoc.data();

                // 2. Rembourser le client
                const clientRef = db.collection('users').doc(uid);
                transaction.update(clientRef, {
                    walletBalance: admin.firestore.FieldValue.increment(escrow.amount)
                });

                // 3. Marquer l'escrow comme remboursé
                transaction.update(escrowDoc.ref, {
                    status: 'refunded',
                    refundedAt: admin.firestore.FieldValue.serverTimestamp()
                });

                // 4. Enregistrer la transaction de remboursement
                const txRef = db.collection('transactions').doc();
                transaction.set(txRef, {
                    userId: uid,
                    type: 'refund',
                    amount: escrow.amount,
                    taskId,
                    description: `Remboursement suite à l'annulation de "${task.title}"`,
                    createdAt: admin.firestore.FieldValue.serverTimestamp()
                });
            }

            // 5. Annuler la tâche
            transaction.update(taskRef, {
                status: 'cancelled',
                updatedAt: admin.firestore.FieldValue.serverTimestamp()
            });

            return { success: true };
        });
    } catch (error) {
        console.error('Erreur cancelTaskSecure:', error);
        throw new HttpsError('internal', error.message);
    }
});
