// ===========================================
// LoginScreen — TerangaJob
// Connexion
// ===========================================

import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    KeyboardAvoidingView,
    Platform,
    Alert,
    Image,
    ActivityIndicator,
    useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';

import i18n from '../../i18n';
import { isValidEmail, isValidPhone } from '../../utils/validators';
import { formatPhoneNumber } from '../../utils/validators';

import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import { checkForUpdate } from '../../services/updateService';
import * as Google from 'expo-auth-session/providers/google';
import * as AuthSession from 'expo-auth-session';

WebBrowser.maybeCompleteAuthSession();

import { useTheme } from '../../contexts/ThemeContext';

const LoginScreen = ({ navigation }) => {
    const { login, googleLogin, clearError } = useAuth();
    const { colors } = useTheme();
    const insets = useSafeAreaInsets();

    const [loginMode, setLoginMode] = useState('email');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [phone, setPhone] = useState('');
    const [loading, setLoading] = useState(false);
    const [googleLoading, setGoogleLoading] = useState(false);
    const [errors, setErrors] = useState({});
    const [apkUrl, setApkUrl] = useState('https://github.com/ashamloud/tj-apk/raw/main/TerangaJob.apk');

    React.useEffect(() => {
        const fetchApkUrl = async () => {
            if (Platform.OS === 'web') {
                const info = await checkForUpdate();
                if (info && info.updateUrl) {
                    setApkUrl(info.updateUrl);
                }
            }
        };
        fetchApkUrl();
    }, []);

    const [request, response, promptAsync] = Google.useAuthRequest({
        expoClientId: "614731203185-r972mivr02bvsgbbfe23te99uaffnjrp.apps.googleusercontent.com",
        webClientId: "614731203185-r972mivr02bvsgbbfe23te99uaffnjrp.apps.googleusercontent.com",
        androidClientId: "614731203185-auuhfpf7mkgt02cv1265u0sjr2t1rq9l.apps.googleusercontent.com",
        iosClientId: "614731203185-leras5cad6oi3rarikl2nbp46l804vql.apps.googleusercontent.com",
        scopes: ['openid', 'profile', 'email'],
    });

    React.useEffect(() => {
        if (response?.type === 'success') {
            const { id_token, access_token } = response.params;
            const idToken = id_token || response.authentication?.idToken;
            const accessToken = access_token || response.authentication?.accessToken;

            if (idToken) {
                handleGoogleLogin(idToken, null);
            } else if (accessToken) {
                handleGoogleLogin(null, accessToken);
            } else {
                Alert.alert('Erreur', 'Impossible de récupérer le token Google.');
            }
        } else if (response?.type === 'error') {
            Alert.alert('Erreur Google', response.error?.message || 'La connexion Google a échoué.');
        }
    }, [response]);

    const handleGoogleLogin = async (idToken, accessToken) => {
        setGoogleLoading(true);
        const result = await googleLogin(idToken, accessToken);
        setGoogleLoading(false);
        if (!result.success) {
            Alert.alert(i18n.t('common.error'), result.error);
        }
    };

    const styles = getStyles(colors, insets);
    const { width } = useWindowDimensions();
    const isDesktop = Platform.OS === 'web' && width > 768;

    const toggleMode = (mode) => {
        setLoginMode(mode);
        setErrors({});
        clearError();
    };

    const validate = () => {
        const newErrors = {};

        if (loginMode === 'email') {
            if (!email.trim()) {
                newErrors.email = i18n.t('validation.required');
            } else if (!isValidEmail(email)) {
                newErrors.email = i18n.t('validation.emailInvalid');
            }
            if (!password) {
                newErrors.password = i18n.t('validation.required');
            }
        } else {
            if (!phone.trim()) {
                newErrors.phone = i18n.t('validation.required');
            } else if (!isValidPhone(phone)) {
                newErrors.phone = i18n.t('validation.phoneInvalid');
            }
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleEmailLogin = async () => {
        if (!validate()) return;
        setLoading(true);
        const result = await login(email.trim(), password);
        setLoading(false);
        if (!result.success) {
            Alert.alert(i18n.t('common.error'), result.error);
        }
    };

    const handlePhoneLogin = async () => {
        if (!validate()) return;
        const formattedPhone = formatPhoneNumber(phone.trim());
        navigation.navigate('OTP', { phoneNumber: formattedPhone, isLogin: true });
    };

    const handleSubmit = () => {
        if (loginMode === 'email') {
            handleEmailLogin();
        } else {
            handlePhoneLogin();
        }
    };

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
            <StatusBar style="dark" />
            <ScrollView
                contentContainerStyle={[
                    styles.scrollContent,
                    { paddingBottom: Math.max(insets.bottom, 20) },
                    isDesktop && styles.scrollContentDesktop,
                ]}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
            >
                <View style={isDesktop ? styles.desktopCard : undefined}>
                {/* Header */}
                <View style={styles.header}>
                    <View style={styles.logoContainer}>
                        <Image
                            source={require('../../../assets/icon.png')}
                            style={styles.logo}
                            resizeMode="contain"
                        />
                    </View>
                    <Text style={styles.appName}>TerangaJob</Text>
                    <Text style={styles.tagline}>
                        {i18n.locale === 'wo'
                            ? 'Liggéey ci Senegaal'
                            : 'Marketplace de services au Sénégal'}
                    </Text>
                </View>

                {/* Formulaire */}
                <View style={styles.formSection}>
                    <Text style={styles.title}>{i18n.t('auth.login')}</Text>

                    {loginMode === 'email' && (
                        <>
                            <Input
                                label={i18n.t('auth.email')}
                                value={email}
                                onChangeText={setEmail}
                                placeholder="exemple@email.com"
                                icon="email-outline"
                                keyboardType="email-address"
                                autoCapitalize="none"
                                error={errors.email}
                            />
                            <Input
                                label={i18n.t('auth.password')}
                                value={password}
                                onChangeText={setPassword}
                                placeholder="••••••••"
                                icon="lock-outline"
                                secureTextEntry
                                error={errors.password}
                            />
                            <TouchableOpacity
                                onPress={() => navigation.navigate('ForgotPassword')}
                                style={styles.forgotButton}
                            >
                                <Text style={styles.forgotText}>
                                    {i18n.t('auth.forgotPassword')}
                                </Text>
                            </TouchableOpacity>
                        </>
                    )}

                    {loginMode === 'phone' && (
                        <Input
                            label={i18n.t('auth.phone')}
                            value={phone}
                            onChangeText={setPhone}
                            placeholder={i18n.t('auth.phoneHint')}
                            icon="phone-outline"
                            keyboardType="phone-pad"
                            error={errors.phone}
                        />
                    )}

                    <Button
                        title={i18n.t('auth.signIn')}
                        onPress={handleSubmit}
                        loading={loading}
                        icon="login"
                        style={styles.submitButton}
                    />

                    {Platform.OS === 'web' && (
                        <TouchableOpacity 
                            style={styles.downloadApkButton}
                            onPress={() => Linking.openURL(apkUrl)}
                        >
                            <MaterialCommunityIcons name="android" size={20} color={colors.success} />
                            <Text style={styles.downloadApkText}>Télécharger l'application Android (APK)</Text>
                        </TouchableOpacity>
                    )}

                    <View style={styles.bottomLink}>
                        <Text style={styles.bottomText}>
                            {i18n.t('auth.noAccount')}{' '}
                        </Text>
                        <TouchableOpacity onPress={() => navigation.navigate('Register')}>
                            <Text style={styles.linkText}>{i18n.t('auth.signUp')}</Text>
                        </TouchableOpacity>
                    </View>
                </View>
                </View>
            </ScrollView>
        </KeyboardAvoidingView>
    );
};

const getStyles = (colors, insets = { bottom: 0 }) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },
    scrollContent: {
        flexGrow: 1,
    },
    scrollContentDesktop: {
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '100%',
    },
    desktopCard: {
        width: '100%',
        maxWidth: 460,
        backgroundColor: colors.surface,
        borderRadius: 28,
        paddingBottom: 40,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.08,
        shadowRadius: 24,
        elevation: 6,
        borderWidth: 1,
        borderColor: colors.divider,
    },
    // Header
    header: {
        alignItems: 'center',
        paddingTop: 40,
        paddingBottom: 24,
    },
    logoContainer: {
        width: 88,
        height: 88,
        borderRadius: 22,
        backgroundColor: colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 16,
        overflow: 'hidden',
    },
    logo: {
        width: '100%',
        height: '100%',
    },
    appName: {
        fontSize: 28,
        fontWeight: '800',
        color: colors.textPrimary,
        letterSpacing: 0.5,
    },
    tagline: {
        fontSize: 14,
        color: colors.textLight,
        marginTop: 6,
    },
    // Formulaire
    formSection: {
        flex: 1,
        paddingHorizontal: 24,
        paddingTop: 12,
    },
    title: {
        fontSize: 22,
        fontWeight: '700',
        color: colors.textPrimary,
        marginBottom: 24,
    },
    forgotButton: {
        alignSelf: 'flex-end',
        marginBottom: 20,
        marginTop: -8,
    },
    forgotText: {
        fontSize: 13,
        color: colors.primary,
        fontWeight: '600',
    },
    submitButton: {
        marginTop: 8,
        marginBottom: 24,
    },
    bottomLink: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
    },
    bottomText: {
        fontSize: 14,
        color: colors.textSecondary,
    },
    linkText: {
        fontSize: 14,
        fontWeight: '700',
        color: colors.primary,
    },
    downloadApkButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 20,
        paddingVertical: 12,
        borderRadius: 12,
        backgroundColor: colors.success + '10',
        borderWidth: 1,
        borderColor: colors.success + '30',
    },
    downloadApkText: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.success,
        marginLeft: 8,
    },
});

export default LoginScreen;
