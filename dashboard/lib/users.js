import { collection, query, where, orderBy, limit, getDocs, doc, updateDoc, addDoc, serverTimestamp, writeBatch, increment, deleteDoc, getDoc } from 'firebase/firestore';
import { db } from './firebase';

export const getPendingVerifications = async () => {
    try {
        // On récupère les deux formats possibles pour être sûr de ne rien rater
        const q1 = query(
            collection(db, 'users'),
            where('verificationStatus', '==', 'pending')
        );
        const q2 = query(
            collection(db, 'users'),
            where('isVerified', '==', 'pending')
        );

        const [snap1, snap2] = await Promise.all([getDocs(q1), getDocs(q2)]);

        const usersMap = new Map();

        snap1.docs.forEach(doc => usersMap.set(doc.id, { id: doc.id, ...doc.data() }));
        snap2.docs.forEach(doc => usersMap.set(doc.id, { id: doc.id, ...doc.data() }));

        return Array.from(usersMap.values());
    } catch (error) {
        console.error("Error fetching pending verifications:", error);
        throw error;
    }
};

export const verifyUser = async (uid, isApproved, rejectReason = "") => {
    try {
        const userRef = doc(db, 'users', uid);
        const updateData = {
            isVerified: isApproved,
            verificationStatus: isApproved ? 'approved' : 'rejected',
            verificationDate: serverTimestamp(),
        };

        if (!isApproved && rejectReason) {
            updateData.verificationRejectReason = rejectReason;
        }

        await updateDoc(userRef, updateData);

        await addDoc(collection(db, 'notifications'), {
            uid: uid,
            type: 'system',
            title: isApproved ? 'Compte vérifié ! ✅' : 'Vérification rejetée ❌',
            body: isApproved
                ? 'Votre identité a été validée. Vous avez maintenant le badge de confiance.'
                : `Votre demande de vérification a été refusée. Motif : ${rejectReason}`,
            read: false,
            createdAt: serverTimestamp(),
        });

        // Gérer le parrainage si le compte est approuvé
        if (isApproved) {
            await handleReferralLogic(uid);
        }

        return { success: true };
    } catch (error) {
        console.error("Error verifying user:", error);
        return { success: false, error: error.message };
    }
};

/**
 * Gère la logique de récompense de parrainage
 * @param {string} uid - ID de l'utilisateur qui vient d'être vérifié
 */
const handleReferralLogic = async (uid) => {
    const REFERRAL_BONUS = 250;
    const userSnap = await getDoc(doc(db, 'users', uid));
    if (!userSnap.exists()) return;

    const u = userSnap.data();

    // 1. L'utilisateur (U) a été parrainé par quelqu'un (R)
    // On récompense R si U est maintenant vérifié ET si R est déjà vérifié
    if (u.referredBy && !u.referralRewardPaid) {
        const qReferrer = query(collection(db, 'users'), where('referralCode', '==', u.referredBy));
        const referrerDocs = await getDocs(qReferrer);

        if (!referrerDocs.empty) {
            const referrerId = referrerDocs.docs[0].id;
            const rData = referrerDocs.docs[0].data();

            if (rData.isVerified === true) {
                // Les DEUX sont vérifiés -> Payer le parrain
                await updateDoc(doc(db, 'users', referrerId), {
                    walletBalance: increment(REFERRAL_BONUS),
                    updatedAt: serverTimestamp()
                });

                // Payer le filleul
                await updateDoc(doc(db, 'users', uid), {
                    walletBalance: increment(REFERRAL_BONUS),
                    referralRewardPaid: true,
                    updatedAt: serverTimestamp()
                });

                // Notifier le parrain
                await addDoc(collection(db, 'notifications'), {
                    uid: referrerId,
                    type: 'system',
                    title: 'Bonus de parrainage ! 🎁',
                    body: `Félicitations ! Vous avez reçu ${REFERRAL_BONUS} FCFA de bonus car votre filleul ${u.prenom} ${u.nom} a été vérifié.`,
                    read: false,
                    createdAt: serverTimestamp(),
                });

                // Notifier le filleul
                await addDoc(collection(db, 'notifications'), {
                    uid: uid,
                    type: 'system',
                    title: 'Bonus de bienvenue ! 🎁',
                    body: `Félicitations ! Vous avez reçu ${REFERRAL_BONUS} FCFA de bonus de parrainage suite à votre vérification.`,
                    read: false,
                    createdAt: serverTimestamp(),
                });
            }
        }
    }

    // 2. L'utilisateur (U) a parrainé d'autres personnes (F)
    // On récompense U pour chaque filleul (F) déjà vérifié dont la prime n'a pas été payée
    if (u.referralCode) {
        const qFilleuls = query(
            collection(db, 'users'),
            where('referredBy', '==', u.referralCode),
            where('isVerified', '==', true),
            where('referralRewardPaid', '==', false)
        );
        const filleulsDocs = await getDocs(qFilleuls);

        if (!filleulsDocs.empty) {
            let totalBonus = 0;
            const batch = writeBatch(db);

            filleulsDocs.docs.forEach(fDoc => {
                totalBonus += REFERRAL_BONUS;
                batch.update(doc(db, 'users', fDoc.id), {
                    referralRewardPaid: true
                });
            });

            if (totalBonus > 0) {
                batch.update(doc(db, 'users', uid), {
                    walletBalance: increment(totalBonus),
                    updatedAt: serverTimestamp()
                });

                await batch.commit();

                // Notifier l'utilisateur (U)
                await addDoc(collection(db, 'notifications'), {
                    uid: uid,
                    type: 'system',
                    title: 'Bonus de parrainage accumulés ! 🎁',
                    body: `Félicitations ! Vous avez reçu ${totalBonus} FCFA suite à la vérification de vos filleuls.`,
                    read: false,
                    createdAt: serverTimestamp(),
                });
            }
        }
    }
};

export const getAllUsers = async (limitCount = 100) => {
    try {
        let snapshot;
        try {
            const q = query(collection(db, 'users'), orderBy('createdAt', 'desc'), limit(limitCount));
            snapshot = await getDocs(q);
        } catch (_) {
            const q = query(collection(db, 'users'), limit(limitCount));
            snapshot = await getDocs(q);
        }
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
        console.error("Error fetching users:", error);
        throw error;
    }
};

export const toggleUserStatus = async (uid, isBlocked) => {
    try {
        const userRef = doc(db, 'users', uid);
        await updateDoc(userRef, {
            isBlocked: isBlocked,
            updatedAt: serverTimestamp()
        });

        // Notifier l'utilisateur
        await addDoc(collection(db, 'notifications'), {
            uid: uid,
            type: 'system',
            title: isBlocked ? 'Compte suspendu ⚠️' : 'Compte réactivé ✅',
            body: isBlocked
                ? 'Votre compte a été temporairement suspendu par l\'administration.'
                : 'Votre compte a été réactivé. Vous pouvez à nouveau utiliser TerangaJob.',
            read: false,
            createdAt: serverTimestamp(),
        });

        return { success: true };
    } catch (error) {
        console.error("Error toggling user status:", error);
        return { success: false, error: error.message };
    }
};

// ===========================================
// AJUSTER LE SOLDE DU PORTEFEUILLE
// ===========================================
export const adjustWalletBalance = async (uid, amount, reason = "") => {
    try {
        const userRef = doc(db, 'users', uid);
        await updateDoc(userRef, {
            walletBalance: increment(amount),
            updatedAt: serverTimestamp(),
        });

        // Notifier l'utilisateur
        const isCredit = amount > 0;
        await addDoc(collection(db, 'notifications'), {
            uid: uid,
            type: 'system',
            title: isCredit ? 'Crédit reçu 💰' : 'Débit appliqué',
            body: isCredit
                ? `${Math.abs(amount).toLocaleString()} FCFA ont été crédités sur votre portefeuille.${reason ? ` Motif : ${reason}` : ''}`
                : `${Math.abs(amount).toLocaleString()} FCFA ont été débités de votre portefeuille.${reason ? ` Motif : ${reason}` : ''}`,
            read: false,
            createdAt: serverTimestamp(),
        });

        return { success: true };
    } catch (error) {
        console.error("Error adjusting wallet:", error);
        return { success: false, error: error.message };
    }
};

export const sendAdminMessage = async (uid, title, body) => {
    try {
        await addDoc(collection(db, 'notifications'), {
            uid: uid,
            type: 'system',
            title: title || 'Message de l\'administration',
            body: body,
            read: false,
            createdAt: serverTimestamp(),
        });
        return { success: true };
    } catch (error) {
        console.error("Error sending admin message:", error);
        return { success: false, error: error.message };
    }
};

export const broadcastAdminMessage = async (title, body) => {
    try {
        const usersSnapshot = await getDocs(collection(db, 'users'));
        const batch = writeBatch(db);
        const notificationsRef = collection(db, 'notifications');

        usersSnapshot.docs.forEach(userDoc => {
            const newNotifRef = doc(notificationsRef);
            batch.set(newNotifRef, {
                uid: userDoc.id,
                type: 'system',
                title: title || 'Annonce Globale',
                body: body,
                read: false,
                createdAt: serverTimestamp(),
            });
        });

        await batch.commit();
        return { success: true };
    } catch (error) {
        console.error("Error broadcasting admin message:", error);
        return { success: false, error: error.message };
    }
};

