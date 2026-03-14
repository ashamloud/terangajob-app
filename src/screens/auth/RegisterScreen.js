// ===========================================
// RegisterScreen — TerangaJob
// Inscription complète avec tous les champs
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

import regions from '../../constants/regions';
import i18n from '../../i18n';
import {
    isRequired,
    isValidPhone,
    isValidEmail,
    passwordsMatch,
} from '../../utils/validators';

import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';
import * as AuthSession from 'expo-auth-session';

WebBrowser.maybeCompleteAuthSession();

import { useTheme } from '../../contexts/ThemeContext';

const isValidPassword = (password) => password && password.length >= 6;
const RegisterScreen = ({ navigation }) => {
    const { register, googleLogin } = useAuth();
    const { colors } = useTheme(); // On récupère les couleurs du thème actuel
    const insets = useSafeAreaInsets();

    // Étape du formulaire (1: infos, 2: localisation & rôle)
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);

    // Champs
    const [prenom, setPrenom] = useState('');
    const [nom, setNom] = useState('');
    const [email, setEmail] = useState('');
    const [telephone, setTelephone] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [selectedRegion, setSelectedRegion] = useState('');
    const [selectedVille, setSelectedVille] = useState('');
    const [role, setRole] = useState('les_deux');
    const [referralCode, setReferralCode] = useState('');

    // Erreurs
    const [errors, setErrors] = useState({});
    const [googleLoading, setGoogleLoading] = useState(false);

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

    // Dropdowns
    const [showRegionPicker, setShowRegionPicker] = useState(false);
    const [showVillePicker, setShowVillePicker] = useState(false);

    // On génère les styles dynamiquement
    const styles = getStyles(colors, insets);
    const { width } = useWindowDimensions();
    const isDesktop = Platform.OS === 'web' && width > 768;

    // Villes de la région sélectionnée
    const getVilles = () => {
        const region = regions.find((r) => r.id === selectedRegion);
        return region ? region.villes : [];
    };

    // Nom de la région
    const getRegionName = () => {
        const region = regions.find((r) => r.id === selectedRegion);
        return region ? region.name : '';
    };

    // Valider étape 1
    const validateStep1 = () => {
        const newErrors = {};
        if (!isRequired(prenom)) newErrors.prenom = i18n.t('validation.required');
        if (!isRequired(nom)) newErrors.nom = i18n.t('validation.required');
        if (!isRequired(email)) {
            newErrors.email = i18n.t('validation.required');
        } else if (!isValidEmail(email)) {
            newErrors.email = i18n.t('validation.emailInvalid');
        }
        if (telephone && !isValidPhone(telephone)) {
            newErrors.telephone = i18n.t('validation.phoneInvalid');
        }
        if (!isValidPassword(password)) {
            newErrors.password = i18n.t('validation.passwordMin');
        }
        if (!passwordsMatch(password, confirmPassword)) {
            newErrors.confirmPassword = i18n.t('validation.passwordMismatch');
        }
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    // Valider étape 2
    const validateStep2 = () => {
        const newErrors = {};
        if (!selectedRegion) newErrors.region = i18n.t('validation.required');
        if (!selectedVille) newErrors.ville = i18n.t('validation.required');
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    // Passer à l'étape suivante
    const handleNext = () => {
        if (validateStep1()) {
            setStep(2);
        }
    };

    // Soumettre l'inscription
    const handleRegister = async () => {
        if (!validateStep2()) return;

        setLoading(true);
        const result = await register(email.trim(), password, {
            nom: nom.trim(),
            prenom: prenom.trim(),
            telephone: telephone.trim(),
            region: selectedRegion,
            ville: selectedVille,
            role,
            referredBy: referralCode.trim(),
        });
        setLoading(false);

        if (!result.success) {
            Alert.alert(i18n.t('common.error'), result.error);
        }
        // Si succès, le AuthContext détectera automatiquement l'utilisateur connecté
    };

    // Rôles disponibles
    const roles = [
        { id: 'demandeur', label: i18n.t('auth.roleDemandeur'), icon: 'account-search' },
        { id: 'travailleur', label: i18n.t('auth.roleTravailleur'), icon: 'hammer-wrench' },
        { id: 'les_deux', label: i18n.t('auth.roleBoth'), icon: 'account-switch' },
    ];

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
            <StatusBar style="light" />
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
                {/* En-tête */}
                <View style={styles.header}>
                    <TouchableOpacity
                        onPress={() => (step === 2 ? setStep(1) : navigation.goBack())}
                        style={styles.backButton}
                    >
                        <MaterialCommunityIcons name="arrow-left" size={24} color={colors.white} />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>{i18n.t('auth.register')}</Text>
                    <Text style={styles.stepIndicator}>
                        {i18n.locale === 'wo' ? `Tàkk ${step}/2` : `Étape ${step}/2`}
                    </Text>
                </View>

                {/* Barre de progression */}
                <View style={styles.progressBar}>
                    <View style={[styles.progressFill, { width: step === 1 ? '50%' : '100%' }]} />
                </View>

                {/* Carte du formulaire */}
                <View style={styles.card}>
                    {/* ÉTAPE 1 : Informations personnelles */}
                    {step === 1 && (
                        <>
                            <Text style={styles.sectionTitle}>
                                {i18n.locale === 'wo' ? 'Say xibaar' : 'Informations personnelles'}
                            </Text>

                            <Input
                                label={i18n.t('auth.firstName')}
                                value={prenom}
                                onChangeText={setPrenom}
                                placeholder="Moussa"
                                icon="account-outline"
                                autoCapitalize="words"
                                error={errors.prenom}
                            />

                            <Input
                                label={i18n.t('auth.lastName')}
                                value={nom}
                                onChangeText={setNom}
                                placeholder="Diop"
                                icon="account-outline"
                                autoCapitalize="words"
                                error={errors.nom}
                            />

                            <Input
                                label={i18n.t('auth.email')}
                                value={email}
                                onChangeText={setEmail}
                                placeholder="moussa@email.com"
                                icon="email-outline"
                                keyboardType="email-address"
                                autoCapitalize="none"
                                error={errors.email}
                            />

                            <Input
                                label={`${i18n.t('auth.phone')} (${i18n.locale === 'wo' ? 'Waral' : 'optionnel'})`}
                                value={telephone}
                                onChangeText={setTelephone}
                                placeholder={i18n.t('auth.phoneHint')}
                                icon="phone-outline"
                                keyboardType="phone-pad"
                                error={errors.telephone}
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

                            <Input
                                label={i18n.t('auth.confirmPassword')}
                                value={confirmPassword}
                                onChangeText={setConfirmPassword}
                                placeholder="••••••••"
                                icon="lock-check-outline"
                                secureTextEntry
                                error={errors.confirmPassword}
                            />

                            <Button
                                title={i18n.t('common.next')}
                                onPress={handleNext}
                                icon="arrow-right"
                                iconPosition="right"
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
                        </>
                    )}

                    {/* ÉTAPE 2 : Localisation et rôle */}
                    {step === 2 && (
                        <>
                            <Text style={styles.sectionTitle}>
                                {i18n.locale === 'wo' ? 'Foo dëkk' : 'Localisation'}
                            </Text>

                            {/* Sélecteur de région */}
                            <Text style={styles.inputLabel}>{i18n.t('auth.region')}</Text>
                            <TouchableOpacity
                                onPress={() => {
                                    setShowRegionPicker(!showRegionPicker);
                                    setShowVillePicker(false);
                                }}
                                style={[styles.picker, errors.region && styles.pickerError]}
                            >
                                <MaterialCommunityIcons name="map-marker-outline" size={20} color={colors.textSecondary} />
                                <Text style={[styles.pickerText, !selectedRegion && styles.pickerPlaceholder]}>
                                    {selectedRegion ? getRegionName() : i18n.t('auth.selectRegion')}
                                </Text>
                                <MaterialCommunityIcons
                                    name={showRegionPicker ? 'chevron-up' : 'chevron-down'}
                                    size={20}
                                    color={colors.textSecondary}
                                />
                            </TouchableOpacity>
                            {errors.region && <Text style={styles.errorText}>{errors.region}</Text>}

                            {/* Liste des régions */}
                            {showRegionPicker && (
                                <View style={styles.dropdownList}>
                                    <ScrollView style={styles.dropdownScroll} nestedScrollEnabled>
                                        {regions.map((region) => (
                                            <TouchableOpacity
                                                key={region.id}
                                                onPress={() => {
                                                    setSelectedRegion(region.id);
                                                    setSelectedVille('');
                                                    setShowRegionPicker(false);
                                                }}
                                                style={[
                                                    styles.dropdownItem,
                                                    selectedRegion === region.id && styles.dropdownItemActive,
                                                ]}
                                            >
                                                <Text
                                                    style={[
                                                        styles.dropdownText,
                                                        selectedRegion === region.id && styles.dropdownTextActive,
                                                    ]}
                                                >
                                                    {region.name}
                                                </Text>
                                            </TouchableOpacity>
                                        ))}
                                    </ScrollView>
                                </View>
                            )}

                            {/* Sélecteur de ville */}
                            {selectedRegion && (
                                <>
                                    <Text style={[styles.inputLabel, { marginTop: 12 }]}>{i18n.t('auth.city')}</Text>
                                    <TouchableOpacity
                                        onPress={() => {
                                            setShowVillePicker(!showVillePicker);
                                            setShowRegionPicker(false);
                                        }}
                                        style={[styles.picker, errors.ville && styles.pickerError]}
                                    >
                                        <MaterialCommunityIcons name="city-variant-outline" size={20} color={colors.textSecondary} />
                                        <Text style={[styles.pickerText, !selectedVille && styles.pickerPlaceholder]}>
                                            {selectedVille || i18n.t('auth.selectCity')}
                                        </Text>
                                        <MaterialCommunityIcons
                                            name={showVillePicker ? 'chevron-up' : 'chevron-down'}
                                            size={20}
                                            color={colors.textSecondary}
                                        />
                                    </TouchableOpacity>
                                    {errors.ville && <Text style={styles.errorText}>{errors.ville}</Text>}

                                    {showVillePicker && (
                                        <View style={styles.dropdownList}>
                                            <ScrollView style={styles.dropdownScroll} nestedScrollEnabled>
                                                {getVilles().map((ville) => (
                                                    <TouchableOpacity
                                                        key={ville}
                                                        onPress={() => {
                                                            setSelectedVille(ville);
                                                            setShowVillePicker(false);
                                                        }}
                                                        style={[
                                                            styles.dropdownItem,
                                                            selectedVille === ville && styles.dropdownItemActive,
                                                        ]}
                                                    >
                                                        <Text
                                                            style={[
                                                                styles.dropdownText,
                                                                selectedVille === ville && styles.dropdownTextActive,
                                                            ]}
                                                        >
                                                            {ville}
                                                        </Text>
                                                    </TouchableOpacity>
                                                ))}
                                            </ScrollView>
                                        </View>
                                    )}
                                </>
                            )}

                            {/* Sélecteur de rôle */}
                            <Text style={[styles.sectionTitle, { marginTop: 24 }]}>
                                {i18n.t('auth.role')}
                            </Text>
                            <View style={styles.roleContainer}>
                                {roles.map((r) => (
                                    <TouchableOpacity
                                        key={r.id}
                                        onPress={() => setRole(r.id)}
                                        style={[
                                            styles.roleCard,
                                            role === r.id && styles.roleCardActive,
                                        ]}
                                    >
                                        <MaterialCommunityIcons
                                            name={r.icon}
                                            size={28}
                                            color={role === r.id ? colors.primary : colors.textSecondary}
                                        />
                                        <Text
                                            style={[
                                                styles.roleText,
                                                role === r.id && styles.roleTextActive,
                                            ]}
                                        >
                                            {r.label}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>

                            {/* Code de parrainage */}
                            <Input
                                label={`${i18n.locale === 'wo' ? 'Kodu won' : 'Code de parrainage'} (${i18n.locale === 'wo' ? 'Waral' : 'optionnel'})`}
                                value={referralCode}
                                onChangeText={setReferralCode}
                                placeholder="TJ-XXXXXX"
                                icon="gift-outline"
                                autoCapitalize="characters"
                            />

                            {/* Bouton d'inscription */}
                            <Button
                                title={i18n.t('auth.signUp')}
                                onPress={handleRegister}
                                loading={loading}
                                icon="account-plus"
                                style={styles.submitButton}
                            />

                            {/* CGU */}
                            <Text style={styles.termsText}>
                                {i18n.t('auth.termsAgree')}{' '}
                                <Text style={styles.termsLink}>{i18n.t('auth.terms')}</Text>
                                {' '}{i18n.t('common.and')}{' '}
                                <Text style={styles.termsLink}>{i18n.t('auth.privacy')}</Text>
                            </Text>
                        </>
                    )}

                    {/* Lien vers connexion */}
                    <View style={styles.bottomLink}>
                        <Text style={styles.bottomText}>{i18n.t('auth.hasAccount')} </Text>
                        <TouchableOpacity onPress={() => navigation.navigate('Login')}>
                            <Text style={styles.linkText}>{i18n.t('auth.signIn')}</Text>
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
        backgroundColor: colors.primary,
    },
    scrollContent: {
        flexGrow: 1,
    },
    scrollContentDesktop: {
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '100%',
        paddingVertical: 40,
    },
    desktopCard: {
        width: '100%',
        maxWidth: 520,
        backgroundColor: colors.primary,
        borderRadius: 28,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.1,
        shadowRadius: 24,
        elevation: 6,
    },
    // En-tête
    header: {
        paddingTop: 30,
        paddingBottom: 16,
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
        fontSize: 28,
        fontWeight: '800',
        color: colors.white,
    },
    stepIndicator: {
        fontSize: 14,
        color: 'rgba(255, 255, 255, 0.7)',
        marginTop: 4,
    },
    // Barre de progression
    progressBar: {
        height: 4,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
    },
    progressFill: {
        height: '100%',
        backgroundColor: colors.accent,
        borderRadius: 2,
    },
    // Carte
    card: {
        flex: 1,
        backgroundColor: colors.white,
        borderTopLeftRadius: 30,
        borderTopRightRadius: 30,
        paddingHorizontal: 24,
        paddingTop: 28,
        paddingBottom: 40,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: colors.textPrimary,
        marginBottom: 20,
    },
    inputLabel: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.textPrimary,
        marginBottom: 6,
    },
    // Picker custom
    picker: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1.5,
        borderColor: colors.divider,
        borderRadius: 12,
        paddingHorizontal: 14,
        paddingVertical: 14,
        backgroundColor: colors.white,
        gap: 10,
    },
    pickerError: {
        borderColor: colors.error,
    },
    pickerText: {
        flex: 1,
        fontSize: 15,
        color: colors.textPrimary,
    },
    pickerPlaceholder: {
        color: colors.textLight,
    },
    errorText: {
        fontSize: 12,
        color: colors.error,
        marginTop: 4,
        marginLeft: 4,
    },
    // Dropdown
    dropdownList: {
        borderWidth: 1,
        borderColor: colors.divider,
        borderRadius: 12,
        marginTop: 4,
        backgroundColor: colors.white,
        maxHeight: 200,
        overflow: 'hidden',
        shadowColor: colors.black,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    dropdownScroll: {
        maxHeight: 200,
    },
    dropdownItem: {
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderBottomWidth: 1,
        borderBottomColor: colors.divider,
    },
    dropdownItemActive: {
        backgroundColor: colors.primarySurface,
    },
    dropdownText: {
        fontSize: 14,
        color: colors.textPrimary,
    },
    dropdownTextActive: {
        fontWeight: '600',
        color: colors.primary,
    },
    // Rôles
    roleContainer: {
        flexDirection: 'row',
        gap: 10,
        marginBottom: 20,
    },
    roleCard: {
        flex: 1,
        alignItems: 'center',
        paddingVertical: 16,
        paddingHorizontal: 8,
        borderWidth: 1.5,
        borderColor: colors.divider,
        borderRadius: 12,
        gap: 6,
    },
    roleCardActive: {
        borderColor: colors.primary,
        backgroundColor: colors.primarySurface,
    },
    roleText: {
        fontSize: 11,
        fontWeight: '500',
        color: colors.textSecondary,
        textAlign: 'center',
    },
    roleTextActive: {
        color: colors.primary,
        fontWeight: '700',
    },
    // Bouton
    submitButton: {
        marginTop: 8,
        marginBottom: 16,
    },
    // CGU
    termsText: {
        fontSize: 12,
        color: colors.textSecondary,
        textAlign: 'center',
        lineHeight: 18,
        marginBottom: 20,
    },
    termsLink: {
        color: colors.primary,
        fontWeight: '600',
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

export default RegisterScreen;
