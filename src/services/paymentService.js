// ===========================================
// paymentService.js — TerangaJob
// Gestion du portefeuille et des transactions
// ===========================================

import {
    collection,
    doc,
    addDoc,
    getDoc,
    updateDoc,
    query,
    where,
    orderBy,
    limit,
    getDocs,
    serverTimestamp,
    increment,
    runTransaction,
} from 'firebase/firestore';
import { db, functions } from '../../firebaseConfig';
import { httpsCallable } from 'firebase/functions';

const TRANSACTIONS_COLLECTION = 'transactions';
const ESCROW_COLLECTION = 'escrow';

// ===========================================
// RÉCUPÉRER LE SOLDE DU WALLET
// ===========================================
export const getWalletBalance = async (uid) => {
    try {
        const userDoc = await getDoc(doc(db, 'users', uid));
        if (userDoc.exists()) {
            return { success: true, balance: userDoc.data().walletBalance || 0 };
        }
        return { success: false, error: 'Utilisateur non trouvé' };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

// ===========================================
// RECHARGER LE WALLET
// ===========================================
export const rechargeWallet = async (uid, amount, method) => {
    try {
        if (method === 'paydunya' || method === 'orange_money' || method === 'wave') {
            const processPayment = httpsCallable(functions, 'processPayment');
            const result = await processPayment({
                userId: uid,
                amount,
                provider: method,
                description: `Recharge portefeuille via ${method}`
            });

            if (result.data.success) {
                return {
                    success: true,
                    transactionId: result.data.transactionId,
                    paymentUrl: result.data.paymentUrl
                };
            } else {
                return { success: false, error: 'Erreur d\'initialisation du paiement' };
            }
        }

        // Ancienne logique de simulation pour les autres cas
        await addDoc(collection(db, TRANSACTIONS_COLLECTION), {
            uid,
            amount,
            type: 'recharge',
            method,
            status: 'completed',
            description: `Recharge via ${method}`,
            createdAt: serverTimestamp(),
        });

        await updateDoc(doc(db, 'users', uid), {
            walletBalance: increment(amount),
        });

        return { success: true };
    } catch (error) {
        console.error('Erreur rechargeWallet:', error);
        return { success: false, error: error.message };
    }
};

// ===========================================
// PAYER UN SERVICE (escrow)
// Le montant est bloqué jusqu'à validation
// ===========================================
export const createEscrow = async (clientId, providerId, taskId, amount) => {
    try {
        const result = await runTransaction(db, async (transaction) => {
            // Vérifier le solde client
            const clientRef = doc(db, 'users', clientId);
            const clientDoc = await transaction.get(clientRef);
            if (!clientDoc.exists()) throw new Error('Client non trouvé');

            const balance = clientDoc.data().walletBalance || 0;
            if (balance < amount) throw new Error('Solde insuffisant');

            // Débiter le client
            transaction.update(clientRef, {
                walletBalance: increment(-amount),
            });

            // Créer l'escrow
            const escrowRef = doc(collection(db, ESCROW_COLLECTION));
            transaction.set(escrowRef, {
                clientId,
                providerId,
                taskId,
                amount,
                status: 'held', // held | released | refunded
                createdAt: serverTimestamp(),
            });

            // Enregistrer la transaction
            const txRef = doc(collection(db, TRANSACTIONS_COLLECTION));
            transaction.set(txRef, {
                uid: clientId,
                amount: -amount,
                type: 'escrow_hold',
                taskId,
                status: 'completed',
                description: 'Paiement bloqué en attente de validation',
                createdAt: serverTimestamp(),
            });

            return { escrowId: escrowRef.id };
        });

        return { success: true, ...result };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

// ===========================================
// LIBÉRER L'ESCROW (tâche terminée)
// ===========================================
export const releaseEscrow = async (escrowId) => {
    try {
        const escrowDoc = await getDoc(doc(db, ESCROW_COLLECTION, escrowId));
        if (!escrowDoc.exists()) return { success: false, error: 'Escrow non trouvé' };

        const { clientId, providerId, taskId, amount } = escrowDoc.data();
        const commission = amount * 0.05; // 5% de commission TerangaJob
        const netAmount = amount - commission;

        await runTransaction(db, async (transaction) => {
            // Créditer le prestataire (moins la commission)
            transaction.update(doc(db, 'users', providerId), {
                walletBalance: increment(netAmount),
            });

            // Mettre à jour l'escrow
            transaction.update(doc(db, ESCROW_COLLECTION, escrowId), {
                status: 'released',
                releasedAt: serverTimestamp(),
            });

            // Enregistrer la transaction
            const txRef = doc(collection(db, TRANSACTIONS_COLLECTION));
            transaction.set(txRef, {
                uid: providerId,
                amount: netAmount,
                type: 'payment_received',
                taskId,
                status: 'completed',
                description: 'Paiement reçu pour service rendu',
                createdAt: serverTimestamp(),
            });
        });

        return { success: true };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

// ===========================================
// REMBOURSER L'ESCROW (litige / annulation)
// ===========================================
export const refundEscrow = async (escrowId) => {
    try {
        const escrowDoc = await getDoc(doc(db, ESCROW_COLLECTION, escrowId));
        if (!escrowDoc.exists()) return { success: false, error: 'Escrow non trouvé' };

        const { clientId, taskId, amount } = escrowDoc.data();

        await runTransaction(db, async (transaction) => {
            // Rembourser le client
            transaction.update(doc(db, 'users', clientId), {
                walletBalance: increment(amount),
            });

            // Mettre à jour l'escrow
            transaction.update(doc(db, ESCROW_COLLECTION, escrowId), {
                status: 'refunded',
                refundedAt: serverTimestamp(),
            });

            // Enregistrer le remboursement
            const txRef = doc(collection(db, TRANSACTIONS_COLLECTION));
            transaction.set(txRef, {
                uid: clientId,
                amount,
                type: 'refund',
                taskId,
                status: 'completed',
                description: 'Remboursement suite à annulation',
                createdAt: serverTimestamp(),
            });
        });

        return { success: true };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

// ===========================================
// HISTORIQUE DES TRANSACTIONS
// ===========================================
export const getTransactionHistory = async (uid, limitCount = 20) => {
    try {
        const q = query(
            collection(db, TRANSACTIONS_COLLECTION),
            where('uid', '==', uid),
            orderBy('createdAt', 'desc'),
            limit(limitCount)
        );
        const snapshot = await getDocs(q);
        const transactions = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        return { success: true, transactions };
    } catch (error) {
        return { success: false, error: error.message };
    }
};
