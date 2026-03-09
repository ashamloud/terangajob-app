// ===========================================
// cacheService.js — TerangaJob
// Cache local AsyncStorage avec TTL
// Pattern "stale-while-revalidate"
// ===========================================

import AsyncStorage from '@react-native-async-storage/async-storage';

const CACHE_PREFIX = '@tj_cache_';

/**
 * Sauvegarder des données dans le cache avec un TTL
 * @param {string} key - Clé de cache
 * @param {any} data - Données à cacher (sera JSON.stringify)
 * @param {number} ttlMinutes - Durée de vie en minutes (défaut: 30)
 */
export const cacheSet = async (key, data, ttlMinutes = 30) => {
    try {
        const cacheEntry = {
            data,
            timestamp: Date.now(),
            ttl: ttlMinutes * 60 * 1000,
        };
        await AsyncStorage.setItem(CACHE_PREFIX + key, JSON.stringify(cacheEntry));
    } catch (e) {
        console.warn('[Cache] Erreur écriture:', e.message);
    }
};

/**
 * Récupérer des données du cache
 * @param {string} key - Clé de cache
 * @param {boolean} ignoreExpiry - Ignorer le TTL (utile en mode offline)
 * @returns {any|null} - Données cachées ou null si expiré/absent
 */
export const cacheGet = async (key, ignoreExpiry = false) => {
    try {
        const raw = await AsyncStorage.getItem(CACHE_PREFIX + key);
        if (!raw) return null;

        const entry = JSON.parse(raw);
        const age = Date.now() - entry.timestamp;

        // Si expiré et qu'on ne force pas, retourner null
        if (!ignoreExpiry && age > entry.ttl) {
            return null;
        }

        return entry.data;
    } catch (e) {
        console.warn('[Cache] Erreur lecture:', e.message);
        return null;
    }
};

/**
 * Supprimer une entrée du cache
 */
export const cacheRemove = async (key) => {
    try {
        await AsyncStorage.removeItem(CACHE_PREFIX + key);
    } catch (e) {
        console.warn('[Cache] Erreur suppression:', e.message);
    }
};

/**
 * Vider tout le cache TerangaJob
 */
export const cacheClear = async () => {
    try {
        const allKeys = await AsyncStorage.getAllKeys();
        const cacheKeys = allKeys.filter(k => k.startsWith(CACHE_PREFIX));
        if (cacheKeys.length > 0) {
            await AsyncStorage.multiRemove(cacheKeys);
        }
    } catch (e) {
        console.warn('[Cache] Erreur nettoyage:', e.message);
    }
};

// Clés de cache prédéfinies
export const CACHE_KEYS = {
    HOME_TASKS: 'home_tasks',
    MY_TASKS: 'my_tasks',
    ASSIGNED_TASKS: 'assigned_tasks',
    USER_PROFILE: 'user_profile',
    CATEGORIES: 'categories',
    CONVERSATIONS: 'conversations',
    WALLET_BALANCE: 'wallet_balance',
    WALLET_TRANSACTIONS: 'wallet_transactions',
    NOTIFICATIONS: 'notifications',
};
