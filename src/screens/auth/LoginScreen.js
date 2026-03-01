// ===========================================
// LoginScreen — TerangaJob
// Écran de connexion : email ou téléphone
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
import * as Google from 'expo-auth-session/providers/google';
import * as AuthSession from 'expo-auth-session';

WebBrowser.maybeCompleteAuthSession();

import { useTheme } from '../../contexts/ThemeContext';

const LoginScreen = ({ navigation }) => {
    const { login, googleLogin, clearError } = useAuth();
    const { colors } = useTheme(); // On récupère les couleurs du thème actuel
    const insets = useSafeAreaInsets();

    // État : mode de connexion (email ou téléphone)
    const [loginMode, setLoginMode] = useState('email'); // 'email' ou 'phone'
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [phone, setPhone] = useState('');
    const [loading, setLoading] = useState(false);
    const [googleLoading, setGoogleLoading] = useState(false);
    const [errors, setErrors] = useState({});

    const [request, response, promptAsync] = Google.useAuthRequest({
        expoClientId: "614731203185-r972mivr02bvsgbbfe23te99uaffnjrp.apps.googleusercontent.com",
        webClientId: "614731203185-r972mivr02bvsgbbfe23te99uaffnjrp.apps.googleusercontent.com",
        androidClientId: "614731203185-auuhfpf7mkgt02cv1265u0sjr2t1rq9l.apps.googleusercontent.com",
        iosClientId: "614731203185-leras5cad6oi3rarikl2nbp46l804vql.apps.googleusercontent.com",
        scopes: ['openid', 'profile', 'email'],
    });

    // Afficher le redirect URI dans les logs pour aider l'utilisateur
    React.useEffect(() => {
        if (request) {
            console.log("[Google Auth] Redirect URI:", request.redirectUri);
        }
    }, [request]);

    React.useEffect(() => {
        if (response?.type === 'success') {
            const { id_token, access_token } = response.params;
            const idToken = id_token || response.authentication?.idToken;
            const accessToken = access_token || response.authentication?.accessToken;

            console.log('[Google Auth] Response success:', {
                hasIdToken: !!idToken,
                hasAccessToken: !!accessToken,
                responseType: response.type
            });

            if (idToken) {
                handleGoogleLogin(idToken, null);
            } else if (accessToken) {
                handleGoogleLogin(null, accessToken);
            } else {
                Alert.alert('Erreur', 'Impossible de récupérer le token Google. Veuillez réessayer.');
            }
        } else if (response?.type === 'error') {
            console.log('[Google Auth] Error:', response.error);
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

    // On génère les styles dynamiquement
    const styles = getStyles(colors, insets);

    // Changer le mode de connexion
    const toggleMode = (mode) => {
        setLoginMode(mode);
        setErrors({});
        clearError();
    };

    // Valider les champs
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

    // Connexion par email
    const handleEmailLogin = async () => {
        if (!validate()) return;

        setLoading(true);
        const result = await login(email.trim(), password);
        setLoading(false);

        if (!result.success) {
            Alert.alert(i18n.t('common.error'), result.error);
        }
    };

    // Connexion par téléphone (envoi OTP)
    const handlePhoneLogin = async () => {
        if (!validate()) return;

        const formattedPhone = formatPhoneNumber(phone.trim());
        navigation.navigate('OTP', { phoneNumber: formattedPhone, isLogin: true });
    };

    // Gérer la soumission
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
            <StatusBar style="light" />
            <ScrollView
                contentContainerStyle={[styles.scrollContent, { paddingBottom: Math.max(insets.bottom, 20) }]}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
            >
                {/* En-tête avec logo */}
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

                {/* Carte de connexion */}
                <View style={styles.card}>
                    <Text style={styles.title}>{i18n.t('auth.login')}</Text>

                    {/* Sélecteur de mode - Masqué pour l'instant
                    <View style={styles.modeSelector}>
                        <TouchableOpacity
                            onPress={() => toggleMode('email')}
                            style={[
                                styles.modeButton,
                                loginMode === 'email' && styles.modeButtonActive,
                            ]}
                        >
                            <MaterialCommunityIcons
                                name="email-outline"
                                size={18}
                                color={loginMode === 'email' ? colors.white : colors.primary}
                            />
                            <Text
                                style={[
                                    styles.modeText,
                                    loginMode === 'email' && styles.modeTextActive,
                                ]}
                            >
                                {i18n.t('auth.emailLogin')}
                            </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            onPress={() => toggleMode('phone')}
                            style={[
                                styles.modeButton,
                                loginMode === 'phone' && styles.modeButtonActive,
                            ]}
                        >
                            <MaterialCommunityIcons
                                name="phone-outline"
                                size={18}
                                color={loginMode === 'phone' ? colors.white : colors.primary}
                            />
                            <Text
                                style={[
                                    styles.modeText,
                                    loginMode === 'phone' && styles.modeTextActive,
                                ]}
                            >
                                {i18n.t('auth.phoneLogin')}
                            </Text>
                        </TouchableOpacity>
                    </View>
                    */}

                    {/* Formulaire Email */}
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

                    {/* Formulaire Téléphone */}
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

                    {/* Bouton de connexion */}
                    <Button
                        title={i18n.t('auth.signIn')}
                        onPress={handleSubmit}
                        loading={loading}
                        icon="login"
                        style={styles.submitButton}
                    />

                    {/* --- Google Auth temporairement masqué ---
                    <View style={styles.dividerRow}>
                        <View style={styles.dividerLine} />
                        <Text style={styles.dividerText}>{i18n.t('common.or') || 'ou'}</Text>
                        <View style={styles.dividerLine} />
                    </View>

                    <TouchableOpacity
                        style={styles.googleButton}
                        onPress={() => promptAsync()}
                        disabled={googleLoading || !request}
                    >
                        {googleLoading ? (
                            <ActivityIndicator size="small" color={colors.textPrimary} />
                        ) : (
                            <>
                                <MaterialCommunityIcons name="google" size={20} color="#DB4437" />
                                <Text style={styles.googleButtonText}>Continuer avec Google</Text>
                            </>
                        )}
                    </TouchableOpacity>
                    */}

                    {/* Lien vers inscription */}
                    <View style={styles.bottomLink}>
                        <Text style={styles.bottomText}>
                            {i18n.t('auth.noAccount')}{' '}
                        </Text>
                        <TouchableOpacity onPress={() => navigation.navigate('Register')}>
                            <Text style={styles.linkText}>{i18n.t('auth.signUp')}</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </ScrollView>
        </KeyboardAvoidingView>
    );
};

const getStyles = (colors, insets = { bottom: 0 }) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.primary,
    },
    scrollContent: {
        flexGrow: 1,
    },
    // En-tête
    header: {
        alignItems: 'center',
        paddingTop: 60,
        paddingBottom: 30,
    },
    logoContainer: {
        width: 100,
        height: 100,
        borderRadius: 25,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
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
        fontSize: 32,
        fontWeight: '800',
        color: colors.white,
        letterSpacing: 1,
    },
    tagline: {
        fontSize: 14,
        color: 'rgba(255, 255, 255, 0.8)',
        marginTop: 6,
    },
    // Carte
    card: {
        flex: 1,
        backgroundColor: colors.white,
        borderTopLeftRadius: 30,
        borderTopRightRadius: 30,
        paddingHorizontal: 24,
        paddingTop: 30,
        paddingBottom: 40,
    },
    title: {
        fontSize: 24,
        fontWeight: '700',
        color: colors.textPrimary,
        marginBottom: 24,
        textAlign: 'center',
    },
    // Sélecteur de mode
    modeSelector: {
        flexDirection: 'row',
        backgroundColor: colors.primarySurface,
        borderRadius: 12,
        padding: 4,
        marginBottom: 24,
    },
    modeButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 10,
        borderRadius: 10,
        gap: 6,
    },
    modeButtonActive: {
        backgroundColor: colors.primary,
    },
    modeText: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.primary,
    },
    modeTextActive: {
        color: colors.white,
    },
    // Mot de passe oublié
    forgotButton: {
        alignSelf: 'flex-end',
        marginBottom: 20,
        marginTop: -8,
    },
    forgotText: {
        fontSize: 13,
        color: colors.primary,
        fontWeight: '500',
    },
    // Bouton soumettre
    submitButton: {
        marginTop: 8,
        marginBottom: 24,
    },
    // Lien bas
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
    // Divider
    dividerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginVertical: 20,
    },
    dividerLine: {
        flex: 1,
        height: 1,
        backgroundColor: colors.divider,
    },
    dividerText: {
        marginHorizontal: 12,
        fontSize: 14,
        color: colors.textSecondary,
    },
    // Google Button
    googleButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 14,
        borderRadius: 12,
        borderWidth: 1.5,
        borderColor: colors.divider,
        backgroundColor: colors.white,
        marginBottom: 24,
        gap: 12,
    },
    googleIcon: {
        width: 20,
        height: 20,
    },
    googleButtonText: {
        fontSize: 15,
        fontWeight: '600',
        color: colors.textPrimary,
    },
});

export default LoginScreen;
