// ===========================================
// Thème global TerangaJob
// Bleu foncé — Professionnel et élégant
// ===========================================

import colors from './colors';

const theme = {
    // Typographie
    fonts: {
        regular: 'System',
        medium: 'System',
        bold: 'System',
        sizes: {
            xs: 10,
            sm: 12,
            md: 14,
            base: 16,
            lg: 18,
            xl: 20,
            xxl: 24,
            xxxl: 30,
            title: 36,
        },
    },

    // Espacements
    spacing: {
        xs: 4,
        sm: 8,
        md: 12,
        base: 16,
        lg: 20,
        xl: 24,
        xxl: 32,
        xxxl: 48,
    },

    // Rayons de bordure
    borderRadius: {
        sm: 6,
        md: 10,
        lg: 14,
        xl: 18,
        xxl: 28,
        full: 9999,
    },

    // Ombres
    shadows: {
        sm: {
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 1 },
            shadowOpacity: 0.05,
            shadowRadius: 3,
            elevation: 1,
        },
        md: {
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.08,
            shadowRadius: 6,
            elevation: 3,
        },
        lg: {
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.10,
            shadowRadius: 10,
            elevation: 5,
        },
    },

    colors,
};

export default theme;
