// ===========================================
// Validateurs pour les formulaires TerangaJob
// ===========================================

// Valider un email
export const isValidEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
};

// Valider un numéro de téléphone sénégalais
// Formats acceptés : 77XXXXXXX, 78XXXXXXX, 76XXXXXXX, 70XXXXXXX, 75XXXXXXX
// Avec ou sans indicatif +221
export const isValidPhone = (phone) => {
    // Nettoyer le numéro
    const cleaned = phone.replace(/[\s\-\(\)]/g, '');
    // Avec indicatif
    const withCodeRegex = /^\+221(70|75|76|77|78)\d{7}$/;
    // Sans indicatif
    const withoutCodeRegex = /^(70|75|76|77|78)\d{7}$/;
    return withCodeRegex.test(cleaned) || withoutCodeRegex.test(cleaned);
};

// Formater le numéro de téléphone avec indicatif +221
export const formatPhoneNumber = (phone) => {
    const cleaned = phone.replace(/[\s\-\(\)]/g, '');
    if (cleaned.startsWith('+221')) {
        return cleaned;
    }
    return `+221${cleaned}`;
};

// Valider un mot de passe (minimum 6 caractères)
export const isValidPassword = (password) => {
    return password && password.length >= 6;
};

// Alias pour éviter les erreurs de casse inattendues
export const isvalidpassword = isValidPassword;

// Vérifier que les mots de passe correspondent
export const passwordsMatch = (password, confirmPassword) => {
    return password === confirmPassword;
};

// Valider un prix (nombre positif)
export const isValidPrice = (price) => {
    const num = Number(price);
    return !isNaN(num) && num > 0;
};

// Valider un champ requis
export const isRequired = (value) => {
    if (typeof value === 'string') {
        return value.trim().length > 0;
    }
    return value !== null && value !== undefined;
};

// Valider un formulaire complet
// rules = { fieldName: [{ validator: fn, message: string }] }
export const validateForm = (data, rules) => {
    const errors = {};

    Object.keys(rules).forEach((field) => {
        const fieldRules = rules[field];
        for (const rule of fieldRules) {
            if (!rule.validator(data[field])) {
                errors[field] = rule.message;
                break; // Première erreur seulement
            }
        }
    });

    return {
        isValid: Object.keys(errors).length === 0,
        errors,
    };
};
