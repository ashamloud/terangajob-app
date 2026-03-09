import { collection, query, where, getDocs, orderBy, doc, updateDoc, increment, runTransaction, serverTimestamp, addDoc } from 'firebase/firestore';
import { db } from './firebase';

export const getAllWithdrawals = async () => {
    try {
        const q = query(collection(db, 'withdrawals'), orderBy('createdAt', 'desc'));
        const snapshot = await getDocs(q);

        // On récupère les infos utilisateur pour chaque retrait
        const withdrawals = await Promise.all(snapshot.docs.map(async (d) => {
            const data = d.data();
            let user = { prenom: 'Inconnu', nom: '' };

            try {
                const userDoc = await getDocs(query(collection(db, 'users'), where('uid', '==', data.uid)));
                if (!userDoc.empty) {
                    user = userDoc.docs[0].data();
                }
            } catch (e) {
                console.error("Error fetching user for withdrawal:", e);
            }

            return {
                id: d.id,
                ...data,
                userName: `${user.prenom} ${user.nom}`,
                userEmail: user.email,
                userPhone: user.telephone
            };
        }));

        return withdrawals;
    } catch (error) {
        console.error("Error fetching withdrawals:", error);
        throw error;
    }
};

export const updateWithdrawalStatus = async (withdrawalId, status, rejectionReason = '') => {
    console.log(`[Withdrawals] Updating status for ${withdrawalId} to ${status}`);
    try {
        const withdrawalRef = doc(db, 'withdrawals', withdrawalId);

        if (status === 'rejected') {
            // Rembourser l'utilisateur si rejeté
            return await runTransaction(db, async (transaction) => {
                const wDoc = await transaction.get(withdrawalRef);
                if (!wDoc.exists()) throw new Error("Demande de retrait introuvable");

                const { uid, amount } = wDoc.data();
                const userRef = doc(db, 'users', uid);

                // Recréditer le solde
                transaction.update(userRef, {
                    walletBalance: increment(amount)
                });

                // Mettre à jour la demande
                transaction.update(withdrawalRef, {
                    status: 'rejected',
                    rejectionReason,
                    updatedAt: serverTimestamp()
                });

                // Mettre à jour la transaction correspondante dans l'historique
                // On cherche la transaction de type 'withdrawal' pour cet utilisateur qui est encore 'pending'
                const qTx = query(
                    collection(db, 'transactions'),
                    where('uid', '==', uid),
                    where('type', '==', 'withdrawal'),
                    where('status', '==', 'pending')
                    // Idéalement on aurait un field linké au withdrawalId mais ici on fait au mieux
                );
                const txSnap = await getDocs(qTx);
                txSnap.docs.forEach(d => {
                    // On vérifie le montant pour être sûr (approximation si plusieurs retraits identiques en même temps)
                    if (Math.abs(d.data().amount) === amount) {
                        transaction.update(d.ref, {
                            status: 'rejected',
                            description: `Retrait rejeté : ${rejectionReason}`,
                            updatedAt: serverTimestamp()
                        });
                    }
                });

                // Ajouter une transaction de remboursement explicite
                const refundTxRef = doc(collection(db, 'transactions'));
                transaction.set(refundTxRef, {
                    uid,
                    amount: amount,
                    type: 'refund',
                    status: 'completed',
                    description: `Remboursement retrait rejeté : ${rejectionReason}`,
                    createdAt: serverTimestamp()
                });

                // Ajouter notification pour l'utilisateur
                const notifRef = doc(collection(db, 'notifications'));
                transaction.set(notifRef, {
                    userId: uid,
                    uid: uid,
                    type: 'system',
                    title: 'Retrait refusé ❌',
                    body: `Votre demande de retrait de ${amount.toLocaleString()} FCFA a été refusée.\n\nMotif : ${rejectionReason}\n\nLe montant a été recrédité sur votre portefeuille.`,
                    read: false,
                    createdAt: serverTimestamp()
                });

                return { success: true };
            });
        }

        if (status === 'completed') {
            return await runTransaction(db, async (transaction) => {
                const wDoc = await transaction.get(withdrawalRef);
                if (!wDoc.exists()) throw new Error("Demande de retrait introuvable");

                const { uid, amount, method, phoneNumber } = wDoc.data();

                // Mettre à jour la demande de retrait
                transaction.update(withdrawalRef, {
                    status: 'completed',
                    updatedAt: serverTimestamp()
                });

                // Mettre à jour la transaction correspondante dans l'historique
                const qTx = query(
                    collection(db, 'transactions'),
                    where('uid', '==', uid),
                    where('type', '==', 'withdrawal'),
                    where('status', '==', 'pending')
                );
                const txSnap = await getDocs(qTx);
                txSnap.docs.forEach(d => {
                    if (Math.abs(d.data().amount) === amount) {
                        transaction.update(d.ref, {
                            status: 'completed',
                            updatedAt: serverTimestamp()
                        });
                    }
                });

                // Ajouter notification pour l'utilisateur
                // On utilise userId à la place de uid pour être compatible avec la Cloud Function push
                const notifRef = doc(collection(db, 'notifications'));
                transaction.set(notifRef, {
                    userId: uid,
                    uid: uid, // On met les deux pour être sûr
                    type: 'payment',
                    title: 'Retrait effectué ✅',
                    body: `Votre retrait de ${amount.toLocaleString()} FCFA via ${method.toUpperCase()} (${phoneNumber}) a été validé et expédié.`,
                    read: false,
                    createdAt: serverTimestamp()
                });

                return { success: true };
            });
        }

        return { success: false, error: "Statut non supporté" };
    } catch (error) {
        console.error("Error updating withdrawal status:", error);
        return { success: false, error: error.message };
    }
};
