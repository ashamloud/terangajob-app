// ===========================================
// VerifyEmailScreen — TerangaJob
// Écran bloquant pour forcer la vérification de l'email
// ===========================================

import React, { useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, Alert, Platform } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import Button from '../../components/ui/Button';
import i18n from '../../i18n';

const VerifyEmailScreen = () => {
    const { user, resendVerification, logout } = useAuth();
    const { colors } = useTheme();
    const [loading, setLoading] = useState(false);
    const [reloading, setReloading] = useState(false);

    const handleResend = async () => {
        setLoading(true);
        const result = await resendVerification();
        setLoading(false);

        if (result.success) {
            Alert.alert(
                i18n.t('common.success'),
                "L'email de vérification a été renvoyé. Vérifiez vos spams."
            );
        } else {
            Alert.alert(i18n.t('common.error'), result.error);
        }
    };

    const handleCheckVerification = async () => {
        if (!user) return;
        setReloading(true);
        try {
            // Recharge les données de l'utilisateur depuis Firebase pour voir s'il a cliqué sur le lien
            await user.reload();
            if (user.emailVerified) {
                // Le AuthContext détectera le changement automatiquement ou au prochain re-render
                Alert.alert(i18n.t('common.success'), "Email vérifié avec succès !");
            } else {
                Alert.alert(
                    "Non vérifié",
                    "Votre email n'est pas encore vérifié. Veuillez cliquer sur le lien dans l'email que nous vous avons envoyé."
                );
            }
        } catch (error) {
            console.error('Erreur lors du rechargement user:', error);
        }
        setReloading(false);
    };

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
            <View style={styles.content}>
                <View style={styles.iconContainer}>
                    <MaterialCommunityIcons name="email-alert" size={70} color={colors.primary} />
                </View>
                
                <Text style={[styles.title, { color: colors.textPrimary }]}>
                    Vérifiez votre Email
                </Text>
                
                <Text style={[styles.description, { color: colors.textSecondary }]}>
                    Pour sécuriser votre compte et utiliser TerangaJob, vous devez vérifier votre adresse email.
                </Text>

                <View style={[styles.emailBox, { backgroundColor: colors.card }]}>
                    <Text style={[styles.emailText, { color: colors.textPrimary }]}>
                        {user?.email}
                    </Text>
                </View>

                <Button
                    title="J'ai vérifié mon email"
                    onPress={handleCheckVerification}
                    loading={reloading}
                    icon="check-circle-outline"
                    style={styles.mainButton}
                />

                <Button
                    title="Renvoyer l'email"
                    onPress={handleResend}
                    loading={loading}
                    variant="outline"
                    icon="email-sync"
                    style={styles.secondaryButton}
                />

                <Button
                    title="Se déconnecter"
                    onPress={logout}
                    variant="outline"
                    style={[styles.secondaryButton, { marginTop: 30, borderColor: colors.danger }]}
                    textStyle={{ color: colors.danger }}
                />
            </View>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    content: {
        flex: 1,
        padding: 24,
        alignItems: 'center',
        justifyContent: 'center',
        paddingBottom: Platform.OS === 'ios' ? 40 : 24,
    },
    iconContainer: {
        width: 120,
        height: 120,
        backgroundColor: 'rgba(27, 79, 114, 0.1)',
        borderRadius: 60,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 32,
    },
    title: {
        fontSize: 26,
        fontWeight: 'bold',
        marginBottom: 16,
        textAlign: 'center',
    },
    description: {
        fontSize: 16,
        textAlign: 'center',
        lineHeight: 24,
        marginBottom: 24,
        paddingHorizontal: 10,
    },
    emailBox: {
        paddingVertical: 12,
        paddingHorizontal: 20,
        borderRadius: 12,
        marginBottom: 32,
        width: '100%',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#E5E7EB',
    },
    emailText: {
        fontSize: 16,
        fontWeight: '600',
    },
    mainButton: {
        width: '100%',
        marginBottom: 16,
    },
    secondaryButton: {
        width: '100%',
        marginBottom: 16,
    },
});

export default VerifyEmailScreen;
