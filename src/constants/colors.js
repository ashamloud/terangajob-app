// ===========================================
// Palette de couleurs TerangaJob
// Mode clair + Mode sombre optimisé
// ===========================================

// Thème clair
export const lightColors = {
    primary: '#0066FF',
    primarySurface: '#E6F0FF',
    accent: '#FF4D4D',
    success: '#10B981',
    info: '#3B82F6',
    warning: '#F59E0B',
    secondary: '#FFD600',
    error: '#EF4444',
    verified: '#0066FF',
    online: '#10B981',
    urgent: '#EF4444',
    urgentBackground: '#FEF2F2',
    primaryLight: '#DBEAFE',
    offline: '#9CA3AF',
    overlay: 'rgba(0,0,0,0.5)',

    // Fonds
    white: '#FFFFFF',
    background: '#F8FAFC',
    card: '#FFFFFF',
    surface: '#F1F5F9',
    unreadBackground: '#EFF6FF',

    // Textes
    black: '#000000',
    textPrimary: '#0F172A',
    textSecondary: '#475569',
    textLight: '#94A3B8',
    textOnPrimary: '#FFFFFF',
    textOnAccent: '#FFFFFF',
    textOnSecondary: '#000000',
    textOnSurface: '#0F172A',

    // UI
    border: '#CBD5E1',
    divider: '#E2E8F0',
    placeholder: '#94A3B8',
};

// Thème sombre — optimisé pour lisibilité et esthétique
export const darkColors = {
    primary: '#60A5FA',
    primarySurface: '#172554',
    accent: '#F87171',
    success: '#34D399',
    info: '#60A5FA',
    warning: '#FBBF24',
    secondary: '#FCD34D',
    error: '#F87171',
    verified: '#60A5FA',
    online: '#34D399',
    urgent: '#F87171',
    urgentBackground: '#450A0A',
    primaryLight: '#1E3A5F',
    offline: '#6B7280',
    overlay: 'rgba(0,0,0,0.75)',

    // Fonds — noir profond avec nuances
    white: '#1E1E2E',
    background: '#0F0F1A',
    card: '#1E1E2E',
    surface: '#252538',
    unreadBackground: '#1A1A3A',

    // Textes — contraste élevé
    black: '#000000',
    textPrimary: '#F1F5F9',
    textSecondary: '#CBD5E1',
    textLight: '#94A3B8',
    textOnPrimary: '#FFFFFF',
    textOnAccent: '#FFFFFF',
    textOnSecondary: '#F1F5F9',
    textOnSurface: '#F1F5F9',

    // UI — bordures visibles
    border: '#334155',
    divider: '#2D2D42',
    placeholder: '#64748B',
};

// Export par défaut (light par défaut)
const colors = { ...lightColors };
export default colors;
