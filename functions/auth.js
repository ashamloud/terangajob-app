// ===========================================
// auth.js — Firebase Cloud Functions (TerangaJob)
// Triggers liés à l'authentification
// ===========================================

const { onDocumentCreated, onDocumentDeleted } = require('firebase-functions/v2/firestore');
const admin = require('firebase-admin');

if (!admin.apps.length) admin.initializeApp();
const db = admin.firestore();

// ===========================================
// Quand un nouveau user est créé dans Firestore
// ===========================================
exports.onUserCreated = onDocumentCreated('users/{userId}', async (event) => {
    const snap = event.data;
    if (!snap) return;

    const userData = snap.data();
    const userId = event.params.userId;

    try {
        // 1. Créer le wallet du nouvel utilisateur
        await db.collection('wallets').doc(userId).set({
            balance: 0,
            currency: 'XOF',
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });

        // 2. Si parrainé, créditer le parrain
        if (userData.referredBy) {
            const referrerQuery = await db.collection('users')
                .where('referralCode', '==', userData.referredBy)
                .limit(1)
                .get();

            if (!referrerQuery.empty) {
                const referrerId = referrerQuery.docs[0].id;
                const REFERRAL_BONUS = 500; // FCFA

                await db.collection('users').doc(referrerId).update({
                    walletBalance: admin.firestore.FieldValue.increment(REFERRAL_BONUS),
                });

                // Notifier le parrain
                await db.collection('notifications').add({
                    userId: referrerId,
                    type: 'system',
                    title: 'Nouveau filleul ! 🎉',
                    body: `${userData.prenom} s'est inscrit avec votre code. Vous avez gagné ${REFERRAL_BONUS} FCFA !`,
                    read: false,
                    createdAt: admin.firestore.FieldValue.serverTimestamp(),
                });
            }
        }

        // 3. Notification de bienvenue
        await db.collection('notifications').add({
            userId,
            type: 'system',
            title: 'Bienvenue sur TerangaJob ! 🇸🇳',
            body: 'Votre compte est créé. Complétez votre profil et commencez à explorer les tâches.',
            read: false,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });

        console.log(`User ${userId} initialisé avec succès`);
    } catch (error) {
        console.error(`Erreur initialisation user ${userId}:`, error);
    }
});

// ===========================================
// Quand un user est supprimé de Firestore
// ===========================================
exports.onUserDeleted = onDocumentDeleted('users/{userId}', async (event) => {
    const userId = event.params.userId;

    try {
        // Nettoyer le wallet
        await db.collection('wallets').doc(userId).delete();

        // Nettoyer les notifications
        const notifs = await db.collection('notifications').where('userId', '==', userId).get();
        const batch = db.batch();
        notifs.docs.forEach((doc) => batch.delete(doc.ref));
        await batch.commit();

        console.log(`User ${userId} nettoyé avec succès`);
    } catch (error) {
        console.error(`Erreur nettoyage user ${userId}:`, error);
    }
});
