// ===========================================
// useWallet.js — TerangaJob
// Hook pour le portefeuille en temps réel
// Avec cache stale-while-revalidate
// ===========================================

import { useState, useEffect } from 'react';
import { subscribeToWallet, subscribeToTransactions } from '../services/paymentService';
import { useAuth } from '../contexts/AuthContext';
import { cacheGet, cacheSet, CACHE_KEYS } from '../services/cacheService';

const useWallet = () => {
    const { user } = useAuth();
    const [balance, setBalance] = useState(0);
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!user?.uid) {
            setLoading(false);
            return;
        }

        // Charger le cache d'abord (affichage instantané)
        const loadCached = async () => {
            const [cachedBalance, cachedTxs] = await Promise.all([
                cacheGet(CACHE_KEYS.WALLET_BALANCE, true),
                cacheGet(CACHE_KEYS.WALLET_TRANSACTIONS, true),
            ]);
            if (cachedBalance !== null) setBalance(cachedBalance);
            if (cachedTxs && cachedTxs.length > 0) {
                setTransactions(cachedTxs);
                setLoading(false);
            }
        };
        loadCached();

        // Souscrire aux données live
        const unsubWallet = subscribeToWallet(user.uid, (newBalance) => {
            setBalance(newBalance);
            cacheSet(CACHE_KEYS.WALLET_BALANCE, newBalance, 120);
        }, (err) => console.error('[useWallet] Balance error:', err));

        const unsubTx = subscribeToTransactions(user.uid, (newTxs) => {
            setTransactions(newTxs);
            setLoading(false);
            // Sérialiser les timestamps pour le cache
            const serializable = newTxs.map(t => ({
                ...t,
                createdAt: t.createdAt?.toDate ? t.createdAt.toDate().toISOString() : t.createdAt,
            }));
            cacheSet(CACHE_KEYS.WALLET_TRANSACTIONS, serializable, 60);
        }, (err) => {
            console.error('[useWallet] Tx error:', err);
            setLoading(false);
        }, 15);

        return () => {
            unsubWallet();
            unsubTx();
        };
    }, [user?.uid]);

    return { balance, transactions, loading };
};

export default useWallet;
