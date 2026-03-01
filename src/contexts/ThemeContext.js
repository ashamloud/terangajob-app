// ===========================================
// ThemeContext.js — TerangaJob
// Contexte pour basculer entre mode clair/sombre
// ===========================================

import React, { createContext, useState, useContext, useEffect, useCallback, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { lightColors, darkColors } from '../constants/colors';

const THEME_STORAGE_KEY = '@terangajob_theme';

const ThemeContext = createContext({
    isDark: false,
    colors: lightColors,
    toggleTheme: () => { },
});

export const ThemeProvider = ({ children }) => {
    const systemScheme = useColorScheme();
    const [isDark, setIsDark] = useState(false);

    // Charger le thème sauvegardé
    useEffect(() => {
        const loadTheme = async () => {
            try {
                const saved = await AsyncStorage.getItem(THEME_STORAGE_KEY);
                if (saved !== null) {
                    setIsDark(saved === 'dark');
                }
            } catch (_) { }
        };
        loadTheme();
    }, []);

    const toggleTheme = useCallback(async () => {
        const newIsDark = !isDark;
        setIsDark(newIsDark);
        try {
            await AsyncStorage.setItem(THEME_STORAGE_KEY, newIsDark ? 'dark' : 'light');
        } catch (_) { }
    }, [isDark]);

    // useMemo pour que les composants se re-rendrent quand isDark change
    const currentColors = useMemo(() => isDark ? darkColors : lightColors, [isDark]);

    const value = useMemo(() => ({
        isDark,
        colors: currentColors,
        toggleTheme,
    }), [isDark, currentColors, toggleTheme]);

    return (
        <ThemeContext.Provider value={value}>
            {children}
        </ThemeContext.Provider>
    );
};

export const useTheme = () => {
    const context = useContext(ThemeContext);
    if (!context) {
        throw new Error('useTheme doit être utilisé dans un ThemeProvider');
    }
    return context;
};

export default ThemeContext;
