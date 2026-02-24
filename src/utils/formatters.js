// ===========================================
// Formateurs pour affichage TerangaJob
// ===========================================

// Formater un prix en FCFA
// Ex: 15000 → "15 000 FCFA"
export const formatPrice = (price) => {
    if (!price && price !== 0) return '';
    return `${Number(price).toLocaleString('fr-FR')} FCFA`;
};

// Formater une date relative (il y a X minutes, heures, jours)
export const formatRelativeDate = (date) => {
    if (!date) return '';

    const now = new Date();
    const d = date instanceof Date ? date : date.toDate ? date.toDate() : new Date(date);
    const diffMs = now - d;
    const diffMin = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMin < 1) return 'À l\'instant';
    if (diffMin < 60) return `Il y a ${diffMin} min`;
    if (diffHours < 24) return `Il y a ${diffHours}h`;
    if (diffDays < 7) return `Il y a ${diffDays}j`;

    return d.toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'short',
        year: d.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
    });
};

// Formater une date complète
export const formatDate = (date) => {
    if (!date) return '';
    const d = date instanceof Date ? date : date.toDate ? date.toDate() : new Date(date);
    return d.toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    });
};

// Formater l'heure
export const formatTime = (date) => {
    if (!date) return '';
    const d = date instanceof Date ? date : date.toDate ? date.toDate() : new Date(date);
    return d.toLocaleTimeString('fr-FR', {
        hour: '2-digit',
        minute: '2-digit',
    });
};

// Formater un numéro de téléphone pour affichage
// Ex: "+221771234567" → "+221 77 123 45 67"
export const formatPhoneDisplay = (phone) => {
    if (!phone) return '';
    const cleaned = phone.replace(/\D/g, '');
    if (cleaned.length === 12 && cleaned.startsWith('221')) {
        return `+221 ${cleaned.slice(3, 5)} ${cleaned.slice(5, 8)} ${cleaned.slice(8, 10)} ${cleaned.slice(10)}`;
    }
    if (cleaned.length === 9) {
        return `${cleaned.slice(0, 2)} ${cleaned.slice(2, 5)} ${cleaned.slice(5, 7)} ${cleaned.slice(7)}`;
    }
    return phone;
};

// Tronquer un texte
export const truncateText = (text, maxLength = 100) => {
    if (!text || text.length <= maxLength) return text;
    return text.substring(0, maxLength).trim() + '...';
};

// Obtenir les initiales d'un nom
export const getInitials = (firstName, lastName) => {
    const f = firstName ? firstName.charAt(0).toUpperCase() : '';
    const l = lastName ? lastName.charAt(0).toUpperCase() : '';
    return `${f}${l}`;
};

// Formater le niveau utilisateur
export const formatLevel = (level) => {
    const levels = {
        'debutant': '🌱 Débutant',
        'confirme': '⭐ Confirmé',
        'expert': '🏆 Expert',
    };
    return levels[level] || levels['debutant'];
};

// Formater le statut de la tâche
export const formatTaskStatus = (status) => {
    const statuses = {
        'disponible': { label: 'Disponible', color: '#4CAF50' },
        'en_cours': { label: 'En cours', color: '#FF9800' },
        'terminee': { label: 'Terminée', color: '#2196F3' },
        'annulee': { label: 'Annulée', color: '#F44336' },
    };
    return statuses[status] || statuses['disponible'];
};
