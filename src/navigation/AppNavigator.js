// ===========================================
// AppNavigator — TerangaJob
// Routeur principal : Auth ou Main selon l'état
// Mise à jour vérifiée en arrière-plan (non-bloquant)
// ===========================================

import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, Alert } from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import AuthNavigator from './AuthNavigator';
import MainNavigator from './MainNavigator';
import VerifyEmailScreen from '../screens/auth/VerifyEmailScreen';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import ResponsiveContainer from '../components/ui/ResponsiveContainer';
import WebShell from '../components/web/WebShell';
import i18n from '../i18n';
import { useNavigationContainerRef } from '@react-navigation/native';
import { Platform, useWindowDimensions } from 'react-native';

const AppNavigator = () => {
    const { user, isAuthenticated, isEmailVerified, loading } = useAuth();
    const { width } = useWindowDimensions();
    const navigationRef = useNavigationContainerRef();
    const [activeRoute, setActiveRoute] = useState('Home');
    const [updateInfo, setUpdateInfo] = useState(null);
    const [downloading, setDownloading] = useState(false);
    const [progress, setProgress] = useState(0);

    // Vérifier les mises à jour en ARRIÈRE-PLAN (non-bloquant)
    // L'écran principal s'affiche immédiatement
    useEffect(() => {
        const checkLater = setTimeout(async () => {
            try {
                const { checkForUpdate } = require('../services/updateService');
                const info = await checkForUpdate();
                if (info?.isUpdateRequired) {
                    setUpdateInfo(info);
                }
            } catch (e) {
                // Silencieux — ne pas bloquer l'app pour une erreur de check
            }
        }, 2000); // Attendre 2s après le lancement pour vérifier

        return () => clearTimeout(checkLater);
    }, []);

    const handleDownloadUpdate = async () => {
        if (!updateInfo?.updateUrl) return;
        setDownloading(true);
        try {
            const { downloadAndInstallApk } = require('../services/updateService');
            await downloadAndInstallApk(updateInfo.updateUrl, (prog) => {
                setProgress(Math.round(prog * 100));
            });
        } catch (e) {
            Alert.alert('Erreur', 'Impossible de télécharger la mise à jour.');
            setDownloading(false);
            setProgress(0);
        }
    };

    // Écran de chargement pendant la vérification auth uniquement
    if (loading) {
        return (
            <LoadingSpinner
                fullScreen
                message={i18n.t('common.loading')}
            />
        );
    }

    // Écran bloquant de mise à jour requise (affiché après le chargement principal)
    if (updateInfo?.isUpdateRequired) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, backgroundColor: '#FFFFFF' }}>
                <Text style={{ fontSize: 22, fontWeight: 'bold', marginBottom: 16, textAlign: 'center', color: '#1A1D26' }}>
                    Mise à jour requise
                </Text>
                <Text style={{ fontSize: 16, textAlign: 'center', color: '#6B7280', marginBottom: 32, lineHeight: 24 }}>
                    Une nouvelle version importante ({updateInfo.newVersion}) de TerangaJob est disponible. Vous devez l'installer pour continuer à utiliser l'application.
                </Text>

                {downloading ? (
                    <View style={{ width: '100%', alignItems: 'center' }}>
                        <Text style={{ fontSize: 16, marginBottom: 12, fontWeight: '600', color: '#1B4F72' }}>
                            Téléchargement... {progress}%
                        </Text>
                        <View style={{ height: 8, width: '100%', backgroundColor: '#E5E7EB', borderRadius: 4, overflow: 'hidden' }}>
                            <View style={{ height: '100%', width: `${progress}%`, backgroundColor: '#1B4F72' }} />
                        </View>
                        <Text style={{ fontSize: 12, color: '#9CA3AF', marginTop: 12, textAlign: 'center' }}>
                            Une fois le téléchargement terminé, une fenêtre vous demandera d'installer l'application finale.
                        </Text>
                    </View>
                ) : (
                    <TouchableOpacity
                        onPress={handleDownloadUpdate}
                        style={{ backgroundColor: '#1B4F72', paddingVertical: 14, paddingHorizontal: 32, borderRadius: 28, width: '100%', alignItems: 'center' }}
                    >
                        <Text style={{ color: 'white', fontSize: 16, fontWeight: 'bold' }}>Télécharger et Installer</Text>
                    </TouchableOpacity>
                )}
            </View>
        );
    }

    // Fonction pour obtenir l'écran courant
    const renderContent = () => {
        if (!isAuthenticated) return <AuthNavigator />;
        
        const isPasswordProvider = user?.providerData?.some(
            (provider) => provider.providerId === 'password'
        );

        if (isPasswordProvider && !isEmailVerified) {
            return <VerifyEmailScreen />;
        }

        return <MainNavigator />;
    };

    const isDesktopWeb = Platform.OS === 'web' && width > 768;

    return (
        <ResponsiveContainer>
            {isDesktopWeb && isAuthenticated ? (
                <WebShell 
                    activeRoute={activeRoute} 
                    navigation={navigationRef}
                >
                    {renderContent()}
                </WebShell>
            ) : (
                renderContent()
            )}
        </ResponsiveContainer>
    );
};

export default AppNavigator;
