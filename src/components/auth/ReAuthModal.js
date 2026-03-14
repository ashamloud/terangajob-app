// ===========================================
// ReAuthModal.js — TerangaJob
// Fenêtre popup pour la re-authentification des actions sensibles
// ===========================================

import React, { useState } from 'react';
import {
    View, Text, StyleSheet, Modal, TouchableOpacity,
    TextInput, ActivityIndicator, KeyboardAvoidingView, Platform
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { reauthenticateWithCredential, EmailAuthProvider } from 'firebase/auth';
import { loginWithGoogle } from '../../services/authService';
import * as Google from 'expo-auth-session/providers/google';
import i18n from '../../i18n';

const ReAuthModal = ({ visible, onClose, onSuccess, actionDescription }) => {
    const { user, logout } = useAuth();
    const { colors } = useTheme();
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [showPassword, setShowPassword] = useState(false);

    // Initialiser le login Google si la personne s'était connectée par Google
    const [request, response, promptAsync] = Google.useAuthRequest({
        iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
        androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID || "614731203185-auuhfpf7mkgt02cv1265u0sjr2t1rq9l.apps.googleusercontent.com",
        webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
    });

    const isGoogleAuth = user?.providerData?.some(
        (provider) => provider.providerId === 'google.com'
    );

    const handlePasswordReAuth = async () => {
        if (!password) {
            setErrorMsg('Veuillez entrer votre mot de passe.');
            return;
        }

        setLoading(true);
        setErrorMsg('');

        try {
            const credential = EmailAuthProvider.credential(user.email, password);
            await reauthenticateWithCredential(user, credential);
            setLoading(false);
            setPassword('');
            onSuccess();
        } catch (error) {
            setLoading(false);
            console.error('[ReAuthModal] Erreur:', error);
            
            if (error.code === 'auth/wrong-password') {
                setErrorMsg('Mot de passe incorrect.');
            } else if (error.code === 'auth/too-many-requests') {
                setErrorMsg('Trop de tentatives. Veuillez patienter.');
            } else {
                setErrorMsg('Erreur lors de la vérification.');
            }
        }
    };

    const handleGoogleReAuth = async () => {
        setLoading(true);
        setErrorMsg('');
        
        try {
            const result = await promptAsync();
            if (result.type === 'success') {
                const { id_token } = result.params;
                const authResult = await loginWithGoogle(id_token);
                
                if (authResult.success) {
                    onSuccess();
                } else {
                    setErrorMsg(authResult.error);
                }
            } else if (result.type === 'cancel') {
                 // Ne rien faire
            } else {
                 setErrorMsg("La connexion Google a échoué.");
            }
        } catch (e) {
            setErrorMsg("Erreur lors de l'accès à Google.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <Modal
            visible={visible}
            transparent={true}
            animationType="fade"
            onRequestClose={onClose}
        >
            <KeyboardAvoidingView 
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.overlay}
            >
                <View style={[styles.modalContainer, { backgroundColor: colors.background }]}>
                    
                    <View style={styles.header}>
                        <View style={[styles.iconContainer, { backgroundColor: colors.primary + '15' }]}>
                            <MaterialCommunityIcons name="shield-lock" size={32} color={colors.primary} />
                        </View>
                        <Text style={[styles.title, { color: colors.textPrimary }]}>Vérification de Sécurité</Text>
                        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                            Pour {actionDescription}, vous devez confirmer votre identité.
                        </Text>
                    </View>

                    {errorMsg ? (
                        <View style={styles.errorBox}>
                            <MaterialCommunityIcons name="alert-circle" size={16} color="white" />
                            <Text style={styles.errorText}>{errorMsg}</Text>
                        </View>
                    ) : null}

                    {isGoogleAuth ? (
                        <View style={styles.googleContainer}>
                             <Text style={[styles.instruction, { color: colors.textSecondary }]}>
                                Votre compte est affilié à Google.
                            </Text>
                            <TouchableOpacity
                                style={styles.googleButton}
                                onPress={handleGoogleReAuth}
                                disabled={loading || !request}
                            >
                                {loading ? (
                                    <ActivityIndicator color={colors.primary} size="small" />
                                ) : (
                                    <>
                                        <MaterialCommunityIcons name="google" size={24} color="#DB4437" />
                                        <Text style={styles.googleButtonText}>Vérifier avec Google</Text>
                                    </>
                                )}
                            </TouchableOpacity>
                        </View>
                    ) : (
                        <View style={styles.passwordContainer}>
                            <Text style={[styles.label, { color: colors.textPrimary }]}>Mot de passe actuel</Text>
                            <View style={[styles.inputContainer, { borderColor: colors.border, backgroundColor: colors.surface }]}>
                                <MaterialCommunityIcons name="lock-outline" size={20} color={colors.textLight} />
                                <TextInput
                                    style={[styles.input, { color: colors.textPrimary }]}
                                    value={password}
                                    onChangeText={setPassword}
                                    placeholder="Entrez votre mot de passe"
                                    placeholderTextColor={colors.textLight}
                                    secureTextEntry={!showPassword}
                                    autoCapitalize="none"
                                />
                                <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                                    <MaterialCommunityIcons
                                        name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                                        size={20}
                                        color={colors.textLight}
                                    />
                                </TouchableOpacity>
                            </View>

                            <TouchableOpacity
                                style={[styles.confirmButton, { backgroundColor: colors.primary }]}
                                onPress={handlePasswordReAuth}
                                disabled={loading}
                            >
                                {loading ? (
                                    <ActivityIndicator color="#FFFFFF" size="small" />
                                ) : (
                                    <Text style={styles.confirmButtonText}>Confirmer</Text>
                                )}
                            </TouchableOpacity>
                        </View>
                    )}

                    <TouchableOpacity style={styles.cancelButton} onPress={onClose} disabled={loading}>
                        <Text style={[styles.cancelButtonText, { color: colors.textLight }]}>Annuler</Text>
                    </TouchableOpacity>

                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
    },
    modalContainer: {
        width: '100%',
        maxWidth: 400,
        borderRadius: 24,
        padding: 24,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.25,
        shadowRadius: 20,
        elevation: 10,
    },
    header: {
        alignItems: 'center',
        marginBottom: 24,
    },
    iconContainer: {
        width: 64, height: 64,
        borderRadius: 32,
        alignItems: 'center', justifyContent: 'center',
        marginBottom: 16,
    },
    title: {
        fontSize: 20,
        fontWeight: 'bold',
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 14,
        textAlign: 'center',
        lineHeight: 20,
    },
    errorBox: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#EF4444',
        padding: 12,
        borderRadius: 12,
        marginBottom: 20,
        gap: 8,
    },
    errorText: {
        color: 'white',
        fontSize: 13,
        fontWeight: '500',
        flex: 1,
    },
    passwordContainer: {
        width: '100%',
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderRadius: 12,
        paddingHorizontal: 14,
        height: 52,
        marginBottom: 20,
        gap: 10,
    },
    input: {
        flex: 1,
        fontSize: 15,
        height: '100%',
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        marginBottom: 8,
        marginLeft: 4,
    },
    confirmButton: {
        height: 52,
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 12,
    },
    confirmButtonText: {
        color: 'white',
        fontSize: 16,
        fontWeight: 'bold',
    },
    googleContainer: {
        alignItems: 'center',
        width: '100%',
        marginBottom: 12,
    },
    instruction: {
        fontSize: 14,
        marginBottom: 16,
    },
    googleButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'white',
        borderWidth: 1,
        borderColor: '#E5E7EB',
        height: 52,
        borderRadius: 14,
        width: '100%',
        gap: 12,
        shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
    },
    googleButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#4B5563',
    },
    cancelButton: {
        height: 44,
        alignItems: 'center',
        justifyContent: 'center',
    },
    cancelButtonText: {
        fontSize: 15,
        fontWeight: '500',
    },
});

export default ReAuthModal;
