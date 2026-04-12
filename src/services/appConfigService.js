// ===========================================
// appConfigService.js — TerangaJob
// Charge la configuration depuis Firestore (app_config/settings)
// Permet de synchroniser les réglages du dashboard admin avec l'app mobile
// ===========================================

import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../firebaseConfig';

// Valeurs par défaut (fallback si Firestore est injoignable)
const DEFAULT_CONFIG = {
    withdrawalFeeRate: 5,      // % — frais prélevés uniquement sur les retraits
    taskFeeRate: 1,            // % — frais prélevés sur les paiements de tâches/escrow
    withdrawalFeeCap: 10000,   // FCFA — plafond des frais de retrait
    minWithdrawal: 1000,       // FCFA
    maxWithdrawal: 200000,     // FCFA
    minRecharge: 500,          // FCFA
    referralBonus: 250,        // FCFA
    maintenanceMode: false,
    referralEnabled: true,
    supportWhatsApp: "78 305 55 20",
    supportEmail: "TerangaJob@yahoo.com",
    appDownloadUrl: "",
};

// Cache en mémoire pour éviter de relire Firestore à chaque appel
let cachedConfig = null;
let lastFetchTime = 0;
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

/**
 * Récupère la configuration de l'app depuis Firestore
 * Utilise un cache mémoire de 5 minutes pour éviter les lectures excessives
 * @param {boolean} forceRefresh - Force le rechargement depuis Firestore
 * @returns {Promise<object>} La configuration fusionnée avec les valeurs par défaut
 */
export const getAppConfig = async (forceRefresh = false) => {
    const now = Date.now();

    // Retourner le cache si encore valide
    if (!forceRefresh && cachedConfig && (now - lastFetchTime) < CACHE_DURATION) {
        return cachedConfig;
    }

    try {
        const snap = await getDoc(doc(db, 'app_config', 'settings'));
        if (snap.exists()) {
            cachedConfig = { ...DEFAULT_CONFIG, ...snap.data() };
        } else {
            cachedConfig = { ...DEFAULT_CONFIG };
        }
        lastFetchTime = now;
        return cachedConfig;
    } catch (error) {
        console.error('[AppConfig] Error loading config:', error);
        // En cas d'erreur, retourner le cache précédent ou les valeurs par défaut
        return cachedConfig || { ...DEFAULT_CONFIG };
    }
};

/**
 * Invalide le cache pour forcer un rechargement au prochain appel
 */
export const invalidateConfigCache = () => {
    cachedConfig = null;
    lastFetchTime = 0;
};

export default { getAppConfig, invalidateConfigCache, DEFAULT_CONFIG };
