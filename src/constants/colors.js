// ===========================================
// Palette de couleurs TerangaJob
// Bleu foncé professionnel — Élégant et lisible
// ===========================================

// Thème clair — Bleu foncé
export const lightColors = {
    primary: '#1B4F72',
    primarySurface: '#E8EEF4',
    accent: '#E74C3C',
    success: '#27AE60',
    info: '#1B4F72',
    warning: '#F39C12',
    secondary: '#F39C12',
    error: '#E74C3C',
    verified: '#2E86C1',
    online: '#27AE60',
    urgent: '#E74C3C',
    urgentBackground: '#FDEDEC',
    primaryLight: '#D4E2EF',
    offline: '#B0B8C1',
    overlay: 'rgba(0,0,0,0.4)',

    // Fonds — Blanc propre
    white: '#FFFFFF',
    background: '#F8F9FA',
    card: '#FFFFFF',
    surface: '#F0F2F5',
    unreadBackground: '#E8EEF4',

    // Textes — Contraste net
    black: '#000000',
    textPrimary: '#1C2331',
    textSecondary: '#566573',
    textLight: '#95A5A6',
    textOnPrimary: '#FFFFFF',
    textOnAccent: '#FFFFFF',
    textOnSecondary: '#1C2331',
    textOnSurface: '#1C2331',

    // UI — Borders
    border: '#D5D8DC',
    divider: '#EAECEE',
    placeholder: '#AEB6BF',
};

// Thème sombre — Bleu foncé dark
export const darkColors = {
    primary: '#5DADE2',
    primarySurface: '#152642',
    accent: '#F1948A',
    success: '#58D68D',
    info: '#5DADE2',
    warning: '#F4D03F',
    secondary: '#F4D03F',
    error: '#F1948A',
    verified: '#5DADE2',
    online: '#58D68D',
    urgent: '#F1948A',
    urgentBackground: '#3D1111',
    primaryLight: '#1A3350',
    offline: '#6B7280',
    overlay: 'rgba(0,0,0,0.7)',

    // Fonds — Noir épuré
    white: '#1A1D26',
    background: '#111318',
    card: '#1E2128',
    surface: '#252830',
    unreadBackground: '#152642',

    // Textes
    black: '#000000',
    textPrimary: '#ECF0F1',
    textSecondary: '#BDC3C7',
    textLight: '#839192',
    textOnPrimary: '#FFFFFF',
    textOnAccent: '#FFFFFF',
    textOnSecondary: '#ECF0F1',
    textOnSurface: '#ECF0F1',

    // UI
    border: '#2C3038',
    divider: '#252830',
    placeholder: '#6B7280',
};

// Export par défaut (light par défaut)
const colors = { ...lightColors };
export default colors;
