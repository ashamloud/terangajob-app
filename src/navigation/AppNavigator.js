// ===========================================
// AppNavigator — TerangaJob
// Routeur principal : Auth ou Main selon l'état
// ===========================================

import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, Alert } from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import AuthNavigator from './AuthNavigator';
import MainNavigator from './MainNavigator';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import i18n from '../i18n';

const AppNavigator = () => {
    const { isAuthenticated, loading } = useAuth();
    const [verifyingUpdate, setVerifyingUpdate] = useState(true);
    const [updateInfo, setUpdateInfo] = useState(null);
    const [downloading, setDownloading] = useState(false);
    const [progress, setProgress] = useState(0);

    useEffect(() => {
        checkAppUpdate();
    }, []);

    const checkAppUpdate = async () => {
        try {
            const { checkForUpdate } = require('../services/updateService');
            const info = await checkForUpdate();
            if (info?.isUpdateRequired) {
                setUpdateInfo(info);
            }
        } catch (e) {
            console.error(e);
        } finally {
            setVerifyingUpdate(false);
        }
    };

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

    // Écran de chargement pendant la vérification de l'état ou de la mise à jour
    if (loading || verifyingUpdate) {
        return (
            <LoadingSpinner
                fullScreen
                message={verifyingUpdate ? "Vérification des mises à jour..." : i18n.t('common.loading')}
            />
        );
    }

    // Écran bloquant de mise à jour requise
    if (updateInfo?.isUpdateRequired) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, backgroundColor: '#FFFFFF' }}>
                <Text style={{ fontSize: 22, fontWeight: 'bold', marginBottom: 16, textAlign: 'center', color: '#1F2937' }}>
                    Mise à jour requise
                </Text>
                <Text style={{ fontSize: 16, textAlign: 'center', color: '#4B5563', marginBottom: 32, lineHeight: 24 }}>
                    Une nouvelle version importante ({updateInfo.newVersion}) de TerangaJob est disponible. Vous devez l'installer pour continuer à utiliser l'application.
                </Text>

                {downloading ? (
                    <View style={{ width: '100%', alignItems: 'center' }}>
                        <Text style={{ fontSize: 16, marginBottom: 12, fontWeight: '600', color: '#0066FF' }}>
                            Téléchargement... {progress}%
                        </Text>
                        <View style={{ height: 8, width: '100%', backgroundColor: '#E5E7EB', borderRadius: 4, overflow: 'hidden' }}>
                            <View style={{ height: '100%', width: `${progress}%`, backgroundColor: '#0066FF' }} />
                        </View>
                        <Text style={{ fontSize: 12, color: '#6B7280', marginTop: 12, textAlign: 'center' }}>
                            Une fois le téléchargement terminé, une fenêtre vous demandera d'installer l'application finale.
                        </Text>
                    </View>
                ) : (
                    <TouchableOpacity
                        onPress={handleDownloadUpdate}
                        style={{ backgroundColor: '#0066FF', paddingVertical: 14, paddingHorizontal: 32, borderRadius: 12, width: '100%', alignItems: 'center' }}
                    >
                        <Text style={{ color: 'white', fontSize: 16, fontWeight: 'bold' }}>Télécharger et Installer</Text>
                    </TouchableOpacity>
                )}
            </View>
        );
    }

    // Afficher Auth ou Main selon l'état de connexion
    return isAuthenticated ? <MainNavigator /> : <AuthNavigator />;
};

export default AppNavigator;
