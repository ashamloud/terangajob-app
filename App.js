// ===========================================
// App.js — TerangaJob
// Point d'entrée de l'application
// ===========================================

import React from 'react';
import { Platform } from 'react-native';
import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from './src/contexts/AuthContext';
import { ThemeProvider, useTheme } from './src/contexts/ThemeContext';
import { NetworkProvider } from './src/contexts/NetworkContext';
import AppNavigator from './src/navigation/AppNavigator';

// Register Service Worker for PWA (web only)
if (Platform.OS === 'web' && 'serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker
            .register('/service-worker.js')
            .then((reg) => console.log('[PWA] SW registered:', reg.scope))
            .catch((err) => console.log('[PWA] SW registration failed:', err));
    });
}

// Global navigation ref — accessible from anywhere (esp. WebShell)
export const navigationRef = createNavigationContainerRef();

// Wrapper interne qui force le re-render de tout l'arbre quand le thème change
const ThemedApp = () => {
    const { isDark } = useTheme();

    return (
        <AuthProvider>
            <NetworkProvider>
                <NavigationContainer ref={navigationRef} key={isDark ? 'dark' : 'light'}>
                    <StatusBar style={isDark ? 'light' : 'dark'} />
                    <AppNavigator />
                </NavigationContainer>
            </NetworkProvider>
        </AuthProvider>
    );
};

export default function App() {
    return (
        <ThemeProvider>
            <ThemedApp />
        </ThemeProvider>
    );
}
