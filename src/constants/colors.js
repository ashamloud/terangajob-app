// ===========================================
// Palette de couleurs TerangaJob
// Inspirée du drapeau sénégalais (vert, jaune, rouge)
// avec des tons modernes et professionnels
// ===========================================

// Thème clair (valeurs par défaut)
export const lightColors = {
    primary: '#0066FF',
    primarySurface: '#E6F0FF',
    accent: '#FF4D4D',
    success: '#00C853',
    info: '#00B0FF',
    warning: '#FFAB00',
    error: '#FF3D00',
    verified: '#0066FF',
    online: '#00C853',
    urgent: '#FF3D00',
    urgentBackground: '#FFF0F0',

    // Fonds (Dominante BLANCHE)
    white: '#FFFFFF',
    background: '#FFFFFF',
    card: '#FFFFFF',
    surface: '#F8F9FA',
    unreadBackground: '#F0F7FF', // Très légèrement bleuté pour distinguer

    // Textes (Dominante NOIRE)
    black: '#000000',
    textPrimary: '#000000',
    textSecondary: '#444444',
    textLight: '#777777',
    textOnPrimary: '#FFFFFF',

    // Éléments UI
    border: '#EEEEEE',
    divider: '#F0F0F0',
    placeholder: '#BBBBBB',
};

export const darkColors = {
    primary: '#33ADFF',
    primarySurface: '#002B4D',
    accent: '#FF6666',
    success: '#2E7D32',
    info: '#0288D1',
    warning: '#F57C00',
    error: '#D32F2F',
    verified: '#33ADFF',
    online: '#4CAF50',
    urgent: '#FF5252',
    urgentBackground: '#2D0000',
    
    // Fonds (Dominante NOIRE)
    white: '#121212', // Pour les surfaces qui étaient blanches
    background: '#000000', // NOIR PUR
    card: '#121212', // Gris très foncé pour les cartes
    surface: '#1A1A1A',
    unreadBackground: '#1A1A1A', // Très sombre pour les non-lus
    
    // Textes (Dominante BLANCHE)
    black: '#000000',
    textPrimary: '#FFFFFF', // BLANC PUR
    textSecondary: '#CCCCCC',
    textLight: '#999999',
    textOnPrimary: '#FFFFFF',
    
    // Éléments UI
    border: '#333333',
    divider: '#222222',
    placeholder: '#555555',
};

// Objet mutable partagé
const colors = { ...lightColors };

export const applyTheme = (isDark) => {
    const source = isDark ? darkColors : lightColors;
    Object.keys(source).forEach((key) => {
        colors[key] = source[key];
    });
};

export default colors;
