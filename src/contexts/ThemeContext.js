// ===========================================
// ThemeContext.js — TerangaJob
// Contexte pour basculer entre mode clair/sombre
// ===========================================

import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import colors, { lightColors, darkColors, applyTheme } from '../constants/colors';

const THEME_STORAGE_KEY = '@terangajob_theme';

const ThemeContext = createContext({
    isDark: false,
    colors: colors,
    toggleTheme: () => { },
});

export const ThemeProvider = ({ children }) => {
    const systemScheme = useColorScheme();
    const [isDark, setIsDark] = useState(false);
    const [ready, setReady] = useState(false);

    // Charger le thème sauvegardé
    useEffect(() => {
        const loadTheme = async () => {
            try {
                const saved = await AsyncStorage.getItem(THEME_STORAGE_KEY);
                if (saved !== null) {
                    const dark = saved === 'dark';
                    setIsDark(dark);
                    applyTheme(dark);
                }
            } catch (_) { }
            setReady(true);
        };
        loadTheme();
    }, []);

    const toggleTheme = useCallback(async () => {
        const newIsDark = !isDark;
        setIsDark(newIsDark);
        applyTheme(newIsDark);
        try {
            await AsyncStorage.setItem(THEME_STORAGE_KEY, newIsDark ? 'dark' : 'light');
        } catch (_) { }
    }, [isDark]);

    return (
        <ThemeContext.Provider value={{ isDark, colors, toggleTheme }}>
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
