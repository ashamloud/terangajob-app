// ===========================================
// ForgotPasswordScreen — TerangaJob
// Réinitialisation du mot de passe par email
// ===========================================

import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    KeyboardAvoidingView,
    Platform,
    Alert,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import i18n from '../../i18n';
import { isValidEmail } from '../../utils/validators';

const ForgotPasswordScreen = ({ navigation }) => {
    const { resetPassword } = useAuth();
    const { colors, isDark } = useTheme();
    const insets = useSafeAreaInsets();

    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);
    const [sent, setSent] = useState(false);
    const [error, setError] = useState('');

    const styles = getStyles(colors, insets);

    const handleReset = async () => {
        setError('');

        if (!email.trim()) {
            setError(i18n.t('validation.required'));
            return;
        }
        if (!isValidEmail(email)) {
            setError(i18n.t('validation.emailInvalid'));
            return;
        }

        setLoading(true);
        const result = await resetPassword(email.trim());
        setLoading(false);

        if (result.success) {
            setSent(true);
        } else {
            Alert.alert(i18n.t('common.error'), result.error);
        }
    };

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
            <StatusBar style="light" />

            {/* En-tête */}
            <View style={styles.header}>
                <TouchableOpacity
                    onPress={() => navigation.goBack()}
                    style={styles.backButton}
                >
                    <MaterialCommunityIcons name="arrow-left" size={24} color="#FFFFFF" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>{i18n.t('auth.resetPassword')}</Text>
            </View>

            {/* Contenu */}
            <View style={styles.card}>
                {sent ? (
                    // État : email envoyé avec succès
                    <View style={styles.successContainer}>
                        <View style={styles.successIcon}>
                            <MaterialCommunityIcons name="email-check" size={60} color={colors.primary} />
                        </View>
                        <Text style={styles.successTitle}>
                            {i18n.locale === 'wo' ? 'Yóónee nañu ko!' : 'Email envoyé !'}
                        </Text>
                        <Text style={styles.successText}>
                            {i18n.t('auth.resetPasswordSent')}{'\n'}
                            N'oubliez pas de vérifier vos spams ou courriers indésirables.
                        </Text>
                        <Text style={styles.emailSent}>{email}</Text>
                        <Button
                            title={i18n.t('auth.login')}
                            onPress={() => navigation.navigate('Login')}
                            icon="login"
                            style={styles.submitButton}
                        />
                    </View>
                ) : (
                    // État : formulaire
                    <>
                        <View style={styles.iconContainer}>
                            <MaterialCommunityIcons name="lock-reset" size={50} color={colors.primary} />
                        </View>
                        <Text style={styles.description}>
                            {i18n.locale === 'wo'
                                ? 'Dugalal sa email, dinanu la yónne ab lien ngir soppi sa baatu jàll.'
                                : 'Entrez votre adresse email. Nous vous enverrons un lien pour réinitialiser votre mot de passe.'}
                        </Text>
                        <Input
                            label={i18n.t('auth.email')}
                            value={email}
                            onChangeText={(text) => {
                                setEmail(text);
                                setError('');
                            }}
                            placeholder="exemple@email.com"
                            icon="email-outline"
                            keyboardType="email-address"
                            autoCapitalize="none"
                            error={error}
                        />
                        <Button
                            title={i18n.t('common.send')}
                            onPress={handleReset}
                            loading={loading}
                            icon="send"
                            style={styles.submitButton}
                        />
                    </>
                )}
            </View>
        </KeyboardAvoidingView>
    );
};

const getStyles = (colors, insets = { bottom: 0 }) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.primary,
    },
    header: {
        paddingTop: Math.max(insets.top, 20) + 10,
        paddingBottom: 20,
        paddingHorizontal: 20,
    },
    backButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 12,
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: '800',
        color: '#FFFFFF',
    },
    card: {
        flex: 1,
        backgroundColor: colors.white,
        borderTopLeftRadius: 30,
        borderTopRightRadius: 30,
        paddingHorizontal: 24,
        paddingTop: 30,
    },
    iconContainer: {
        width: 90,
        height: 90,
        borderRadius: 45,
        backgroundColor: colors.primarySurface,
        alignItems: 'center',
        justifyContent: 'center',
        alignSelf: 'center',
        marginBottom: 24,
    },
    description: {
        fontSize: 14,
        color: colors.textSecondary,
        textAlign: 'center',
        lineHeight: 22,
        marginBottom: 24,
    },
    submitButton: {
        marginTop: 8,
    },
    // Succès
    successContainer: {
        alignItems: 'center',
        paddingTop: 20,
    },
    successIcon: {
        width: 110,
        height: 110,
        borderRadius: 55,
        backgroundColor: colors.primarySurface,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 24,
    },
    successTitle: {
        fontSize: 22,
        fontWeight: '700',
        color: colors.primary,
        marginBottom: 12,
    },
    successText: {
        fontSize: 14,
        color: colors.textSecondary,
        textAlign: 'center',
        lineHeight: 22,
        marginBottom: 8,
    },
    emailSent: {
        fontSize: 15,
        fontWeight: '600',
        color: colors.textPrimary,
        marginBottom: 30,
    },
});

export default ForgotPasswordScreen;
