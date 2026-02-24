// ===========================================
// AppNavigator — TerangaJob
// Routeur principal : Auth ou Main selon l'état
// ===========================================

import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import AuthNavigator from './AuthNavigator';
import MainNavigator from './MainNavigator';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import i18n from '../i18n';

const AppNavigator = () => {
    const { isAuthenticated, loading } = useAuth();

    // Écran de chargement pendant la vérification de l'état
    if (loading) {
        return (
            <LoadingSpinner
                fullScreen
                message={i18n.t('common.loading')}
            />
        );
    }

    // Afficher Auth ou Main selon l'état de connexion
    return isAuthenticated ? <MainNavigator /> : <AuthNavigator />;
};

export default AppNavigator;
