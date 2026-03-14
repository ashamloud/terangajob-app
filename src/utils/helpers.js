// ===========================================
// Fonctions utilitaires générales
// ===========================================

// Générer un code de parrainage unique (6 caractères)
export const generateReferralCode = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = 'TJ-'; // Préfixe TerangaJob
    for (let i = 0; i < 6; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
};

// Calculer le niveau d'un utilisateur en fonction des tâches et notes
export const calculateLevel = (tasksCompleted, averageRating) => {
    if (tasksCompleted >= 50 && averageRating >= 4.5) return 'expert';
    if (tasksCompleted >= 15 && averageRating >= 3.5) return 'confirme';
    return 'debutant';
};

// Calcul de commission sur les paiements de tâches : GRATUIT (0%)
// Les frais de 5% s'appliquent uniquement lors des retraits (voir WithdrawScreen)
export const calculateCommission = (amount) => {
    return {
        commission: 0,
        netAmount: amount,
        totalAmount: amount,
    };
};

// Debounce une fonction (pour la recherche)
export const debounce = (func, wait = 300) => {
    let timeout;
    return (...args) => {
        clearTimeout(timeout);
        timeout = setTimeout(() => func(...args), wait);
    };
};

// Générer un ID unique
export const generateId = () => {
    return Date.now().toString(36) + Math.random().toString(36).substring(2);
};

// Vérifier si un objet est vide
export const isEmpty = (obj) => {
    if (!obj) return true;
    if (Array.isArray(obj)) return obj.length === 0;
    if (typeof obj === 'object') return Object.keys(obj).length === 0;
    if (typeof obj === 'string') return obj.trim().length === 0;
    return false;
};

// Retarder l'exécution (pour les animations, tests)
export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Grouper des éléments par clé
export const groupBy = (array, key) => {
    return array.reduce((result, item) => {
        const groupKey = typeof key === 'function' ? key(item) : item[key];
        (result[groupKey] = result[groupKey] || []).push(item);
        return result;
    }, {});
};
