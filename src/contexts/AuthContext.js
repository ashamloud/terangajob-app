// ===========================================
// AuthContext — TerangaJob
// Gestion globale de l'état d'authentification
// ===========================================

import React, { createContext, useState, useEffect, useContext } from 'react';
import { AppState } from 'react-native';
import { onAuthStateChanged, sendEmailVerification } from 'firebase/auth';
import { doc, onSnapshot, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../../firebaseConfig';
import {
    registerWithEmail,
    loginWithEmail,
    loginWithGoogle as loginWithGoogleService,
    logout as logoutService,
    resetPassword as resetPasswordService,
    getUserProfilePublic,
    updateUserProfile as updateProfileService,
} from '../services/authService';
import { loadSavedLanguage } from '../i18n';
import { registerForPushNotifications } from '../services/pushService';

// Créer le contexte
const AuthContext = createContext(null);

// Provider d'authentification
export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [userData, setUserData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [authError, setAuthError] = useState(null);

    // Helper: update online status
    const setOnlineStatus = async (uid, isOnline) => {
        try {
            // setDoc avec merge:true crée le document s'il n'existe pas (évite l'erreur 'No document to update')
            await setDoc(doc(db, 'users', uid), {
                isOnline,
                lastSeen: serverTimestamp(),
            }, { merge: true });
        } catch (e) {
            console.log('Erreur mise à jour statut en ligne:', e);
        }
    };

    // Écouter les changements d'état d'authentification
    useEffect(() => {
        let unsubscribeUser = null;

        const unsubscribeAuth = onAuthStateChanged(auth, async (firebaseUser) => {
            if (firebaseUser) {
                setUser(firebaseUser);

                // Marquer en ligne
                setOnlineStatus(firebaseUser.uid, true);

                // Enregistrer pour les push notifications
                registerForPushNotifications(firebaseUser.uid).catch(err => {
                    console.warn('[Push] Registration failed on start:', err.message);
                });

                // Écouter les changements du profil en temps réel
                const userRef = doc(db, 'users', firebaseUser.uid);
                unsubscribeUser = onSnapshot(
                    userRef,
                    (docSnap) => {
                        if (docSnap.exists()) {
                            setUserData({ uid: firebaseUser.uid, ...docSnap.data() });
                        }
                        setLoading(false);
                    },
                    (error) => {
                        console.log('Erreur écoute profil:', error);
                        setLoading(false);
                    }
                );
            } else {
                setUser(null);
                setUserData(null);
                setLoading(false);
            }
        });

        // Charger la langue sauvegardée
        loadSavedLanguage();

        return () => {
            unsubscribeAuth();
            if (unsubscribeUser) unsubscribeUser();
        };
    }, []);

    // AppState: foreground/background online status
    useEffect(() => {
        const subscription = AppState.addEventListener('change', (nextAppState) => {
            if (user?.uid) {
                if (nextAppState === 'active') {
                    setOnlineStatus(user.uid, true);
                } else if (nextAppState === 'background' || nextAppState === 'inactive') {
                    setOnlineStatus(user.uid, false);
                }
            }
        });

        return () => subscription.remove();
    }, [user?.uid]);

    // Inscription par email
    const register = async (email, password, profileData) => {
        setAuthError(null);
        setLoading(true);
        const result = await registerWithEmail(email, password, profileData);
        if (!result.success) {
            setAuthError(result.error);
        } else {
            // Enregistrer pour les push notifications
            registerForPushNotifications(result.user?.uid).catch(() => { });
        }
        setLoading(false);
        return result;
    };

    // Connexion par email
    const login = async (email, password) => {
        setAuthError(null);
        setLoading(true);
        const result = await loginWithEmail(email, password);
        if (!result.success) {
            setAuthError(result.error);
        } else {
            // Enregistrer pour les push notifications
            registerForPushNotifications(result.user?.uid).catch(() => { });
        }
        setLoading(false);
        return result;
    };

    // Connexion Google
    const googleLogin = async (idToken, accessToken) => {
        setAuthError(null);
        setLoading(true);
        const result = await loginWithGoogleService(idToken, accessToken);
        if (!result.success) {
            setAuthError(result.error);
        } else {
            registerForPushNotifications(result.user?.uid).catch(() => { });
        }
        setLoading(false);
        return result;
    };

    // Déconnexion
    const logout = async () => {
        // Marquer hors ligne avant déconnexion
        if (user?.uid) {
            await setOnlineStatus(user.uid, false);
        }
        setLoading(true);
        const result = await logoutService();
        setLoading(false);
        return result;
    };

    // Réinitialisation mot de passe
    const resetPassword = async (email) => {
        setAuthError(null);
        const result = await resetPasswordService(email);
        if (!result.success) {
            setAuthError(result.error);
        }
        return result;
    };

    // Mettre à jour le profil
    const updateProfile = async (data) => {
        if (!user) return { success: false, error: 'Non connecté' };
        return await updateProfileService(user.uid, data);
    };

    // Renvoyer l'email de vérification
    const resendVerification = async () => {
        if (!user) return { success: false, error: 'Non connecté' };
        try {
            await sendEmailVerification(user);
            return { success: true };
        } catch (error) {
            return { success: false, error: error.message };
        }
    };

    // Effacer les erreurs
    const clearError = () => setAuthError(null);

    const value = {
        user,          // Objet Firebase Auth
        userData,      // Données Firestore complètes
        loading,
        authError,
        register,
        login,
        googleLogin,
        logout,
        resetPassword,
        resendVerification,
        updateProfile,
        clearError,
        isAuthenticated: !!user,
        isEmailVerified: user?.emailVerified || false,
        isVerified: userData?.isVerified || false,
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

// Hook personnalisé pour utiliser le contexte
export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth doit être utilisé dans un AuthProvider');
    }
    return context;
};

export default AuthContext;
