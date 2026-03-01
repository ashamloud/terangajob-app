// ===========================================
// OTPScreen — TerangaJob
// Vérification du code OTP reçu par SMS
// ===========================================

import React, { useState, useRef, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    Alert,
    KeyboardAvoidingView,
    Platform,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';
import Button from '../../components/ui/Button';
import i18n from '../../i18n';

const OTP_LENGTH = 6;
const RESEND_TIMER = 60; // secondes

const OTPScreen = ({ navigation, route }) => {
    const { phoneNumber, isLogin } = route.params || {};
    const { colors } = useTheme();
    const insets = useSafeAreaInsets();

    const [otp, setOtp] = useState(Array(OTP_LENGTH).fill(''));
    const [loading, setLoading] = useState(false);
    const [resendTimer, setResendTimer] = useState(RESEND_TIMER);
    const [canResend, setCanResend] = useState(false);

    const inputRefs = useRef([]);
    const styles = getStyles(colors, insets);

    // Timer pour le renvoi du code
    useEffect(() => {
        if (resendTimer > 0) {
            const timer = setTimeout(() => setResendTimer(resendTimer - 1), 1000);
            return () => clearTimeout(timer);
        } else {
            setCanResend(true);
        }
    }, [resendTimer]);

    // Gérer la saisie d'un chiffre
    const handleChange = (text, index) => {
        if (text.length > 1) {
            // L'utilisateur a collé un code complet
            const pastedOtp = text.slice(0, OTP_LENGTH).split('');
            const newOtp = [...otp];
            pastedOtp.forEach((digit, i) => {
                if (i < OTP_LENGTH) newOtp[i] = digit;
            });
            setOtp(newOtp);
            // Focus sur le dernier champ rempli
            const lastIndex = Math.min(pastedOtp.length - 1, OTP_LENGTH - 1);
            inputRefs.current[lastIndex]?.focus();
            return;
        }

        const newOtp = [...otp];
        newOtp[index] = text;
        setOtp(newOtp);

        // Passer au champ suivant
        if (text && index < OTP_LENGTH - 1) {
            inputRefs.current[index + 1]?.focus();
        }
    };

    // Gérer la suppression
    const handleKeyPress = (e, index) => {
        if (e.nativeEvent.key === 'Backspace' && !otp[index] && index > 0) {
            const newOtp = [...otp];
            newOtp[index - 1] = '';
            setOtp(newOtp);
            inputRefs.current[index - 1]?.focus();
        }
    };

    // Vérifier le code OTP
    const handleVerify = async () => {
        const otpCode = otp.join('');
        if (otpCode.length !== OTP_LENGTH) {
            Alert.alert(i18n.t('common.error'), 'Veuillez entrer le code complet');
            return;
        }

        setLoading(true);

        // NOTE : En développement, on simule la vérification OTP
        // En production, utilisez verifyOTP() de authService.js
        // avec un vrai verificationId de la réponse sendPhoneOTP()
        try {
            // Simulation pour le développement
            await new Promise((resolve) => setTimeout(resolve, 1500));

            if (isLogin) {
                // L'utilisateur est déjà membre : connexion
                Alert.alert(
                    i18n.t('common.success'),
                    'Connexion réussie !',
                    [{ text: 'OK' }]
                );
            } else {
                // Nouvel utilisateur : compléter le profil
                navigation.navigate('Register', { phoneNumber });
            }
        } catch (error) {
            Alert.alert(i18n.t('common.error'), 'Code incorrect');
        }

        setLoading(false);
    };

    // Renvoyer le code
    const handleResend = () => {
        setCanResend(false);
        setResendTimer(RESEND_TIMER);
        setOtp(Array(OTP_LENGTH).fill(''));
        inputRefs.current[0]?.focus();
        // TODO: Appeler sendPhoneOTP() à nouveau
        Alert.alert(i18n.t('common.success'), 'Code renvoyé !');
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
            </View>

            {/* Contenu */}
            <View style={styles.card}>
                {/* Icône */}
                <View style={styles.iconContainer}>
                    <MaterialCommunityIcons name="message-text-lock" size={50} color={colors.primary} />
                </View>

                <Text style={styles.title}>{i18n.t('auth.otpTitle')}</Text>
                <Text style={styles.subtitle}>
                    {i18n.t('auth.otpSubtitle')}
                </Text>
                <Text style={styles.phoneDisplay}>{phoneNumber || '+221 XX XXX XX XX'}</Text>

                {/* Champs OTP */}
                <View style={styles.otpContainer}>
                    {Array.from({ length: OTP_LENGTH }, (_, index) => (
                        <TextInput
                            key={index}
                            ref={(ref) => (inputRefs.current[index] = ref)}
                            style={[
                                styles.otpInput,
                                otp[index] && styles.otpInputFilled,
                            ]}
                            value={otp[index]}
                            onChangeText={(text) => handleChange(text, index)}
                            onKeyPress={(e) => handleKeyPress(e, index)}
                            keyboardType="number-pad"
                            maxLength={index === 0 ? OTP_LENGTH : 1}
                            autoFocus={index === 0}
                            selectionColor={colors.primary}
                        />
                    ))}
                </View>

                {/* Bouton de vérification */}
                <Button
                    title={i18n.t('common.confirm')}
                    onPress={handleVerify}
                    loading={loading}
                    disabled={otp.join('').length !== OTP_LENGTH}
                    icon="check-circle"
                    style={styles.verifyButton}
                />

                {/* Renvoyer le code */}
                <View style={styles.resendContainer}>
                    {canResend ? (
                        <TouchableOpacity onPress={handleResend}>
                            <Text style={styles.resendActive}>
                                {i18n.t('auth.otpResend')}
                            </Text>
                        </TouchableOpacity>
                    ) : (
                        <Text style={styles.resendTimer}>
                            {i18n.t('auth.otpResendIn', { seconds: resendTimer })}
                        </Text>
                    )}
                </View>
            </View>
        </KeyboardAvoidingView>
    );
};

const getStyles = (colors, insets = { top: 0, bottom: 0 }) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.primary,
    },
    header: {
        paddingTop: Math.max(insets.top, 20) + 10,
        paddingHorizontal: 20,
        paddingBottom: 20,
    },
    backButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    card: {
        flex: 1,
        backgroundColor: colors.white,
        borderTopLeftRadius: 30,
        borderTopRightRadius: 30,
        paddingHorizontal: 24,
        paddingTop: 30,
        alignItems: 'center',
    },
    iconContainer: {
        width: 90,
        height: 90,
        borderRadius: 45,
        backgroundColor: colors.primarySurface,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 20,
    },
    title: {
        fontSize: 24,
        fontWeight: '700',
        color: colors.textPrimary,
        marginBottom: 10,
    },
    subtitle: {
        fontSize: 14,
        color: colors.textSecondary,
        textAlign: 'center',
        lineHeight: 20,
    },
    phoneDisplay: {
        fontSize: 16,
        fontWeight: '700',
        color: colors.primary,
        marginTop: 4,
        marginBottom: 30,
    },
    // OTP inputs
    otpContainer: {
        flexDirection: 'row',
        gap: 10,
        marginBottom: 30,
    },
    otpInput: {
        width: 48,
        height: 56,
        borderWidth: 1.5,
        borderColor: colors.border,
        borderRadius: 12,
        textAlign: 'center',
        fontSize: 22,
        fontWeight: '700',
        color: colors.textPrimary,
        backgroundColor: colors.surface,
    },
    otpInputFilled: {
        borderColor: colors.primary,
        backgroundColor: colors.primarySurface,
    },
    verifyButton: {
        width: '100%',
        marginBottom: 24,
    },
    resendContainer: {
        alignItems: 'center',
    },
    resendTimer: {
        fontSize: 14,
        color: colors.textLight,
    },
    resendActive: {
        fontSize: 14,
        fontWeight: '700',
        color: colors.primary,
    },
});

export default OTPScreen;
