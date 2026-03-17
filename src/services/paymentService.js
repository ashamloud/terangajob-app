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
    onSnapshot
} from 'firebase/firestore';
import { db, auth, supabaseConfig } from '../../firebaseConfig';
import { notifyUser } from './notificationService';

const SECURE_FUNCTIONS_URL = `${supabaseConfig.url}/functions/v1`;

const WITHDRAWALS_COLLECTION = 'withdrawals';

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

export const subscribeToWallet = (uid, onUpdate, onError) => {
    return onSnapshot(doc(db, 'users', uid), (snapshot) => {
        if (snapshot.exists()) {
            onUpdate(snapshot.data().walletBalance || 0);
        }
    }, onError);
};

export const subscribeToTransactions = (uid, onUpdate, onError, limitCount = 20) => {
    const q = query(
        collection(db, TRANSACTIONS_COLLECTION),
        where('uid', '==', uid),
        orderBy('createdAt', 'desc'),
        limit(limitCount)
    );

    return onSnapshot(q, (snapshot) => {
        const transactions = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        onUpdate(transactions);
    }, (error) => {
        // Fallback sans orderBy si l'index manque
        if (error.code === 'failed-precondition') {
            const qFallback = query(
                collection(db, TRANSACTIONS_COLLECTION),
                where('uid', '==', uid),
                limit(limitCount)
            );
            return onSnapshot(qFallback, (sn) => {
                const txs = sn.docs.map(d => ({ id: d.id, ...d.data() }));
                txs.sort((a, b) => {
                    const dA = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(0);
                    const dB = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(0);
                    return dB - dA;
                });
                onUpdate(txs);
            }, onError);
        }
        onError(error);
    });
};

// ===========================================
// CRÉER UNE SESSION WAVE CHECKOUT
// ===========================================
export const createWaveCheckout = async (uid, amount) => {
    try {
        const idToken = await auth.currentUser?.getIdToken();
        if (!idToken) throw new Error('Authentification requise');

        const response = await fetch(`${SECURE_FUNCTIONS_URL}/wave-checkout`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'apikey': supabaseConfig.anonKey,
                'Authorization': `Bearer ${idToken}`
            },
            body: JSON.stringify({
                amount,
                description: `Recharge portefeuille via Wave`
            })
        });

        const rawText = await response.text();
        let result = {};
        try { result = JSON.parse(rawText); } catch (e) { }

        if (!response.ok) throw new Error(result.error || result.message || 'Erreur création session Wave');

        return {
            success: true,
            transactionId: result.transactionId,
            waveLaunchUrl: result.waveLaunchUrl,
            waveSessionId: result.waveSessionId,
        };
    } catch (error) {
        console.error('Erreur createWaveCheckout:', error);
        return { success: false, error: error.message };
    }
};

// ===========================================
// RECHARGER LE WALLET
// ===========================================
export const rechargeWallet = async (uid, amount, method) => {
    try {
        if (method === 'wave') {
            return await createWaveCheckout(uid, amount);
        }

        if (method === 'paydunya' || method === 'orange_money') {
            const idToken = await auth.currentUser?.getIdToken();
            if (!idToken) throw new Error('Authentification requise');

            const response = await fetch(`${SECURE_FUNCTIONS_URL}/process-payment`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'apikey': supabaseConfig.anonKey,
                    'Authorization': `Bearer ${idToken}`
                },
                body: JSON.stringify({
                    uid,
                    amount,
                    provider: method,
                    description: `Recharge portefeuille via ${method}`
                })
            });

            const rawText = await response.text();
            let result = {};
            try { result = JSON.parse(rawText); } catch (e) { }

            if (!response.ok) throw new Error(result.error || result.message || 'Erreur d\'initialisation du paiement');

            return {
                success: true,
                transactionId: result.transactionId,
                paymentUrl: result.paymentUrl
            };
        }

        // Si la méthode n'est pas reconnue
        return { success: false, error: 'Méthode de paiement non supportée' };
    } catch (error) {
        console.error('Erreur rechargeWallet:', error);
        return { success: false, error: error.message };
    }
};

// ===========================================
// PAYER UN SERVICE (escrow)
// Le montant est bloqué jusqu'à validation
// ===========================================
/**
 * ACCEPTER UNE CANDIDATURE ET CRÉER UN ESCROW — SÉCURISÉ VIA SUPABASE HYBRIDE
 */
export const createEscrow = async (clientId, providerId, taskId, amount) => {
    try {
        const idToken = await auth.currentUser?.getIdToken();
        if (!idToken) throw new Error('Authentification requise');

        const response = await fetch(`${SECURE_FUNCTIONS_URL}/secure-escrow`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'apikey': supabaseConfig.anonKey,
                'Authorization': `Bearer ${idToken}`
            },
            body: JSON.stringify({
                action: 'create_escrow',
                clientId,
                providerId,
                taskId,
                amount
            })
        });

        const rawText = await response.text();
        let result = {};
        try { result = JSON.parse(rawText); } catch (e) { }

        if (!response.ok) throw new Error(result.error || result.message || 'Erreur serveur');

        return { success: true, escrowId: result.escrowId };
    } catch (error) {
        console.error('[paymentService] Erreur createEscrow (Supabase):', error);
        return { success: false, error: error.message };
    }
};

// ===========================================
// LIBÉRER L'ESCROW (tâche terminée)
// ===========================================
/**
 * LIBÉRER L'ESCROW (tâche terminée) — SÉCURISÉ VIA SUPABASE HYBRIDE
 */
export const releaseEscrow = async (escrowId) => {
    try {
        const idToken = await auth.currentUser?.getIdToken();
        if (!idToken) throw new Error('Authentification requise');

        const response = await fetch(`${SECURE_FUNCTIONS_URL}/secure-escrow`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'apikey': supabaseConfig.anonKey,
                'Authorization': `Bearer ${idToken}`
            },
            body: JSON.stringify({
                action: 'release_escrow',
                escrowId
            })
        });

        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Erreur serveur');

        return { success: true };
    } catch (error) {
        console.error('[paymentService] Erreur releaseEscrow (Supabase):', error);
        return { success: false, error: error.message };
    }
};

// ===========================================
// REMBOURSER L'ESCROW (litige / annulation)
// ===========================================
/**
 * REMBOURSER L'ESCROW (litige / annulation) — SÉCURISÉ VIA SUPABASE HYBRIDE
 */
export const refundEscrow = async (escrowId) => {
    try {
        const idToken = await auth.currentUser?.getIdToken();
        const response = await fetch(`${SECURE_FUNCTIONS_URL}/secure-escrow`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'apikey': supabaseConfig.anonKey,
                'Authorization': `Bearer ${idToken}`
            },
            body: JSON.stringify({
                action: 'refund_escrow',
                escrowId
            })
        });

        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Erreur serveur');

        return { success: true };
    } catch (error) {
        console.error('[paymentService] Erreur refundEscrow (Supabase):', error);
        return { success: false, error: error.message };
    }
};

// ===========================================
// CRÉER ESCROW MULTI-USER (un par prestataire)
// ===========================================
export const createMultiEscrow = async (clientId, providerIds, taskId, totalAmount) => {
    try {
        const share = totalAmount / providerIds.length;
        const escrowIds = [];

        for (const providerId of providerIds) {
            const result = await createEscrow(clientId, providerId, taskId, share);
            if (!result.success) {
                for (const eid of escrowIds) {
                    await refundEscrow(eid).catch(() => { });
                }
                return { success: false, error: `Erreur escrow pour ${providerId}: ${result.error}` };
            }
            escrowIds.push(result.escrowId);
        }

        return { success: true, escrowIds };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

// ===========================================
// LIBÉRER TOUS LES ESCROWS MULTI-USER
// ===========================================
export const releaseMultiEscrows = async (escrowIds) => {
    try {
        const results = [];
        for (const escrowId of escrowIds) {
            const result = await releaseEscrow(escrowId);
            results.push({ escrowId, ...result });
        }
        const allSuccess = results.every(r => r.success);
        return { success: allSuccess, results };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

// ===========================================
// DEMANDER UN RETRAIT (via Wave Payout API)
// ===========================================
export const requestWithdrawal = async (uid, amount, method, phoneNumber) => {
    try {
        const idToken = await auth.currentUser?.getIdToken();
        if (!idToken) throw new Error('Authentification requise');

        const response = await fetch(`${SECURE_FUNCTIONS_URL}/wave-payout`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'apikey': supabaseConfig.anonKey,
                'Authorization': `Bearer ${idToken}`
            },
            body: JSON.stringify({
                amount,
                phoneNumber,
                method: method || 'wave',
            })
        });

        const rawText = await response.text();
        let result = {};
        try { result = JSON.parse(rawText); } catch (e) { }

        if (!response.ok) {
            // Si le retrait a échoué mais le solde a été restauré
            if (result.refunded) {
                throw new Error(result.error || 'Le transfert Wave a échoué. Votre solde a été restauré.');
            }
            throw new Error(result.error || 'Erreur lors du retrait');
        }

        return {
            success: true,
            withdrawalId: result.withdrawalId,
            netAmount: result.netAmount,
            fee: result.fee,
        };
    } catch (error) {
        console.error('Erreur requestWithdrawal:', error);
        return { success: false, error: error.message };
    }
};

export const getTransactionHistory = async (uid, limitCount = 50) => {
    try {
        let snapshot;
        try {
            // Tentative avec orderBy (nécessite un index composite)
            const q = query(
                collection(db, TRANSACTIONS_COLLECTION),
                where('uid', '==', uid),
                orderBy('createdAt', 'desc'),
                limit(limitCount)
            );
            snapshot = await getDocs(q);
        } catch (indexError) {
            // Si l'index composite n'existe pas, on fait la query sans orderBy
            console.warn('[Payment] Index composite manquant, fallback sans orderBy:', indexError.message);
            const q = query(
                collection(db, TRANSACTIONS_COLLECTION),
                where('uid', '==', uid),
                limit(limitCount)
            );
            snapshot = await getDocs(q);
        }

        const transactions = snapshot.docs.map((d) => ({
            id: d.id,
            ...d.data()
        }));

        // Tri côté client (fonctionne même sans index)
        transactions.sort((a, b) => {
            const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : (a.createdAt instanceof Date ? a.createdAt : new Date(0));
            const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : (b.createdAt instanceof Date ? b.createdAt : new Date(0));
            return dateB - dateA;
        });

        return { success: true, transactions };
    } catch (error) {
        console.error('Erreur getTransactionHistory:', error);
        return { success: false, error: error.message, transactions: [] };
    }
};
