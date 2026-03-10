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

// Thème sombre — Premium Dark (tons chauds + contrastes modernes)
export const darkColors = {
    primary: '#60A5FA',          // Bleu clair lumineux
    primarySurface: '#1E293B',   // Surface primaire riche
    accent: '#FB7185',           // Rose corail vibrant
    success: '#34D399',          // Vert émeraude doux
    info: '#60A5FA',
    warning: '#FBBF24',          // Ambre chaud
    secondary: '#FBBF24',
    error: '#F87171',            // Rouge doux
    verified: '#60A5FA',
    online: '#34D399',
    urgent: '#FB7185',
    urgentBackground: '#2D1B1B',
    primaryLight: '#1E3A5F',
    offline: '#6B7280',
    overlay: 'rgba(0,0,0,0.75)',

    // Fonds — Noir chaud avec profondeur
    white: '#1A1D27',            // Cartes / surfaces élevées
    background: '#0F1117',       // Fond principal très sombre
    card: '#1E2030',             // Cartes
    surface: '#252836',          // Surface interactive
    unreadBackground: '#1E293B',

    // Textes — Hiérarchie claire
    black: '#000000',
    textPrimary: '#F1F5F9',       // Blanc cassé élégant
    textSecondary: '#94A3B8',     // Gris bleuté lisible
    textLight: '#64748B',         // Gris subtil
    textOnPrimary: '#FFFFFF',
    textOnAccent: '#FFFFFF',
    textOnSecondary: '#F1F5F9',
    textOnSurface: '#F1F5F9',

    // UI — Bordures subtiles
    border: '#2D3348',            // Bordure visible mais douce
    divider: '#252836',           // Séparateur discret
    placeholder: '#4B5563',
};

// Export par défaut (light par défaut)
const colors = { ...lightColors };
export default colors;
