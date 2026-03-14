// ===========================================
// DepositScreen.js — TerangaJob
// Recharge du portefeuille en 2 étapes
// ===========================================

import React, { useState } from 'react';
import {
    View, Text, StyleSheet, ScrollView, TextInput, Alert,
    TouchableOpacity, Image, ActivityIndicator, Linking, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import Button from '../../components/ui/Button';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { rechargeWallet } from '../../services/paymentService';
import { uploadImage } from '../../services/storageService';

const PAYMENT_METHODS = [
// [DÉSACTIVÉ] PayDunya — à réactiver une fois le compte marchand (KYC) validé
    // { id: 'paydunya', label: 'PayDunya', desc: 'Wave / OM / Carte bancaire', icon: 'credit-card', color: '#1BA0F6' },
    {
        id: 'manual',
        label: 'Wave Direct',
        desc: 'Paiement + capture du reçu',
        icon: 'send',
        color: '#1BA0F6',
        logo: 'https://paydunya.com/refont/images/icon_pydu/partners/wave.png',
    },
];

const DepositScreen = ({ navigation }) => {
    const { user } = useAuth();
    const { colors } = useTheme();
    const insets = useSafeAreaInsets();
    const [step, setStep] = useState(1);
    const [method, setMethod] = useState(null);
    const [amount, setAmount] = useState('');
    const [receiptImage, setReceiptImage] = useState(null);
    const [loading, setLoading] = useState(false);

    const styles = getStyles(colors, insets);

    const handleNext = () => {
        if (!method) {
            Alert.alert('Méthode requise', 'Veuillez choisir un moyen de paiement.');
            return;
        }
        // [DÉSACTIVÉ] Bloc PayDunya — à réactiver une fois le compte marchand validé
        // if (method === 'paydunya') {
        //     Alert.alert('Service Indisponible', 'Le paiement via PayDunya est temporairement indisponible en attendant la validation de notre compte marchand (KYC). Veuillez utiliser Wave Direct.');
        //     return;
        // }
        setStep(2);
    };

    const openWaveLink = async () => {
        const amountNum = parseFloat(amount);
        if (!amountNum || amountNum < 500) {
            Alert.alert('Montant requis', 'Veuillez d\'abord saisir un montant (min. 500 FCFA).');
            return;
        }
        const waveUrl = `https://pay.wave.com/m/M_sn_cop5B9UJYF8P/c/sn/?amount=${amountNum}`;
        try {
            await Linking.openURL(waveUrl);
        } catch (error) {
            Alert.alert('Erreur', 'Impossible d\'ouvrir le lien Wave.');
        }
    };

    const pickReceipt = async () => {
        Alert.alert(
            'Joindre le reçu',
            'Choisissez une source',
            [
                { text: 'Annuler', style: 'cancel' },
                {
                    text: '📷 Photo', onPress: async () => {
                        const { status } = await ImagePicker.requestCameraPermissionsAsync();
                        if (status !== 'granted') { Alert.alert('Permission refusée'); return; }
                        const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.7 });
                        if (!result.canceled) setReceiptImage(result.assets[0].uri);
                    },
                },
                {
                    text: '🖼 Galerie', onPress: async () => {
                        const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
                        if (!result.canceled) setReceiptImage(result.assets[0].uri);
                    },
                },
            ]
        );
    };

    const handleConfirm = async () => {
        const amountNum = parseFloat(amount);
        if (!amountNum || amountNum < 500) {
            Alert.alert('Montant invalide', 'Le montant minimum est de 500 FCFA.');
            return;
        }
        if (method === 'manual' && !receiptImage) {
            Alert.alert('Reçu manquant', 'Veuillez joindre la photo de votre reçu Wave.');
            return;
        }

        setLoading(true);
        try {
            let receiptUrl = null;
            if (method === 'manual' && receiptImage) {
                const uploadResult = await uploadImage(receiptImage, `receipts/${user.uid}_${Date.now()}.jpg`);
                if (uploadResult.success) {
                    receiptUrl = uploadResult.url;
                } else {
                    throw new Error(uploadResult.error);
                }
            }

            const result = await rechargeWallet(user.uid, amountNum, method, receiptUrl);
            setLoading(false);

            if (result.success) {
                if (result.paymentUrl) {
                    const supported = await Linking.canOpenURL(result.paymentUrl);
                    if (supported) {
                        await Linking.openURL(result.paymentUrl);
                        Alert.alert('Paiement en cours', 'Finalisez le paiement sur PayDunya.', [
                            { text: 'OK', onPress: () => navigation.goBack() },
                        ]);
                    }
                } else if (result.pending) {
                    Alert.alert('Demande envoyée ! 📥', 'Votre recharge sera validée après vérification du reçu.', [
                        { text: 'OK', onPress: () => navigation.goBack() },
                    ]);
                } else {
                    Alert.alert('Rechargé ! 🎉', `${amountNum.toLocaleString()} FCFA ajoutés.`, [
                        { text: 'OK', onPress: () => navigation.goBack() },
                    ]);
                }
            } else {
                Alert.alert('Erreur', result.error);
            }
        } catch (e) {
            setLoading(false);
            Alert.alert('Erreur', e.message);
        }
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity
                    onPress={() => step > 1 ? setStep(1) : navigation.goBack()}
                    style={styles.backBtn}
                >
                    <MaterialCommunityIcons name="arrow-left" size={24} color={colors.textPrimary} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Recharger</Text>
                <View style={{ width: 40 }} />
            </View>

            {/* Progress */}
            <View style={styles.progressRow}>
                <View style={[styles.progressStep, styles.progressStepActive]}>
                    <View style={[styles.progressDot, styles.progressDotActive]}>
                        <Text style={styles.progressDotText}>1</Text>
                    </View>
                    <Text style={[styles.progressLabel, styles.progressLabelActive]}>Méthode</Text>
                </View>
                <View style={[styles.progressLine, step >= 2 && styles.progressLineActive]} />
                <View style={[styles.progressStep, step >= 2 && styles.progressStepActive]}>
                    <View style={[styles.progressDot, step >= 2 && styles.progressDotActive]}>
                        <Text style={[styles.progressDotText, step < 2 && { color: colors.textLight }]}>2</Text>
                    </View>
                    <Text style={[styles.progressLabel, step >= 2 && styles.progressLabelActive]}>Montant</Text>
                </View>
            </View>

            <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
                <ScrollView
                    style={{ flex: 1 }}
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                >
                    {step === 1 && (
                        <>
                            <Text style={styles.stepTitle}>Choisissez votre moyen de paiement</Text>
                            <Text style={styles.stepDesc}>Sélectionnez comment vous souhaitez recharger votre portefeuille.</Text>
                            {PAYMENT_METHODS.map((m) => (
                                <TouchableOpacity
                                    key={m.id}
                                    style={[styles.methodCard, method === m.id && { borderColor: m.color, backgroundColor: m.color + '08' }]}
                                    onPress={() => setMethod(m.id)}
                                    activeOpacity={0.7}
                                >
                                    <View style={[styles.methodIcon, { backgroundColor: m.logo ? 'transparent' : m.color }]}>
                                        {m.logo ? (
                                            <Image source={{ uri: m.logo }} style={styles.methodLogo} resizeMode="contain" />
                                        ) : (
                                            <MaterialCommunityIcons name={m.icon} size={22} color="#FFFFFF" />
                                        )}
                                    </View>
                                    <View style={{ flex: 1 }}>
                                        <Text style={[styles.methodName, method === m.id && { color: m.color }]}>{m.label}</Text>
                                        <Text style={styles.methodDesc}>{m.desc}</Text>
                                    </View>
                                    <View style={[styles.radioOuter, method === m.id && { borderColor: m.color }]}>
                                        {method === m.id && <View style={[styles.radioInner, { backgroundColor: m.color }]} />}
                                    </View>
                                </TouchableOpacity>
                            ))}
                        </>
                    )}

                    {step === 2 && (
                        <>
                            <Text style={styles.stepTitle}>
                                {method === 'manual' ? 'Paiement Wave Direct' : 'Montant à recharger'}
                            </Text>

                            {method === 'manual' && (
                                <View style={styles.instructionsBox}>
                                    <MaterialCommunityIcons name="lightbulb-on-outline" size={20} color={colors.accent || '#FFA000'} />
                                    <View style={{ flex: 1, marginLeft: 10 }}>
                                        <Text style={styles.instructionsTitle}>Marche à suivre</Text>
                                        <Text style={styles.instructionsText}>
                                            1. Saisissez le montant ci-dessous{"\n"}
                                            2. Cliquez sur "Payer avec Wave"{"\n"}
                                            3. Prenez une capture du reçu{"\n"}
                                            4. Joignez le reçu et confirmez
                                        </Text>
                                    </View>
                                </View>
                            )}

                            <Text style={styles.inputLabel}>Montant (FCFA)</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="Min. 500 FCFA"
                                placeholderTextColor={colors.textLight}
                                value={amount}
                                onChangeText={setAmount}
                                keyboardType="numeric"
                            />

                            {/* Quick amounts */}
                            <View style={styles.quickAmounts}>
                                {[500, 1000, 2000, 5000, 10000].map((a) => (
                                    <TouchableOpacity
                                        key={a}
                                        style={[styles.quickBtn, amount === String(a) && styles.quickBtnActive]}
                                        onPress={() => setAmount(String(a))}
                                    >
                                        <Text style={[styles.quickBtnText, amount === String(a) && styles.quickBtnTextActive]}>
                                            {a.toLocaleString()} F
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>

                            {method === 'manual' && (
                                <>
                                    <TouchableOpacity style={styles.waveBtn} onPress={openWaveLink}>
                                        <MaterialCommunityIcons name="send" size={18} color="#FFFFFF" />
                                        <Text style={styles.waveBtnText}>Payer avec Wave</Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        style={[styles.receiptBtn, receiptImage && styles.receiptBtnActive]}
                                        onPress={pickReceipt}
                                    >
                                        <MaterialCommunityIcons
                                            name={receiptImage ? "check-circle" : "camera-plus"}
                                            size={22}
                                            color={receiptImage ? colors.success : colors.textSecondary}
                                        />
                                        <Text style={[styles.receiptBtnText, receiptImage && { color: colors.success }]}>
                                            {receiptImage ? "Reçu sélectionné ✓" : "Joindre la photo du reçu"}
                                        </Text>
                                    </TouchableOpacity>
                                </>
                            )}
                        </>
                    )}
                </ScrollView>
            </KeyboardAvoidingView>

            {/* Footer */}
            <View style={styles.footer}>
                {step === 1 ? (
                    <Button title="Continuer" onPress={handleNext} icon="arrow-right" fullWidth />
                ) : (
                    <Button
                        title="Confirmer la recharge"
                        onPress={handleConfirm}
                        loading={loading}
                        icon="check-circle"
                        fullWidth
                    />
                )}
            </View>
        </SafeAreaView>
    );
};

const getStyles = (colors, insets = { bottom: 0 }) => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: 16, paddingVertical: 12,
        backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.divider,
    },
    backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
    headerTitle: { fontSize: 16, fontWeight: '700', color: colors.textPrimary },
    progressRow: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        paddingVertical: 20, paddingHorizontal: 40, backgroundColor: colors.white,
    },
    progressStep: { alignItems: 'center', gap: 6 },
    progressStepActive: {},
    progressDot: {
        width: 32, height: 32, borderRadius: 16,
        backgroundColor: colors.border, alignItems: 'center', justifyContent: 'center',
    },
    progressDotActive: { backgroundColor: colors.primary },
    progressDotText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
    progressLabel: { fontSize: 12, fontWeight: '600', color: colors.textLight },
    progressLabelActive: { color: colors.primary },
    progressLine: {
        flex: 1, height: 3, backgroundColor: colors.border, marginHorizontal: 12, marginBottom: 20,
    },
    progressLineActive: { backgroundColor: colors.primary },
    scrollContent: { padding: 20, paddingBottom: 40 },
    stepTitle: { fontSize: 20, fontWeight: '800', color: colors.textPrimary, marginBottom: 8 },
    stepDesc: { fontSize: 14, color: colors.textSecondary, lineHeight: 22, marginBottom: 24 },
    methodCard: {
        flexDirection: 'row', alignItems: 'center', gap: 14,
        padding: 16, borderRadius: 14, borderWidth: 1.5,
        borderColor: colors.border, backgroundColor: colors.white, marginBottom: 12,
    },
    methodIcon: {
        width: 44, height: 44, borderRadius: 22,
        alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
    },
    methodLogo: { width: '100%', height: '100%' },
    methodName: { fontSize: 15, fontWeight: '700', color: colors.textPrimary, marginBottom: 2 },
    methodDesc: { fontSize: 12, color: colors.textSecondary },
    radioOuter: {
        width: 22, height: 22, borderRadius: 11,
        borderWidth: 2, borderColor: colors.border,
        alignItems: 'center', justifyContent: 'center',
    },
    radioInner: { width: 12, height: 12, borderRadius: 6 },
    inputLabel: { fontSize: 14, fontWeight: '600', color: colors.textPrimary, marginBottom: 8, marginTop: 4 },
    input: {
        backgroundColor: colors.white, borderRadius: 12, padding: 14,
        fontSize: 18, fontWeight: '600', color: colors.textPrimary,
        borderWidth: 1, borderColor: colors.border, marginBottom: 16,
    },
    quickAmounts: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 },
    quickBtn: {
        paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
        borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white,
    },
    quickBtnActive: { borderColor: colors.primary, backgroundColor: colors.primarySurface },
    quickBtnText: { fontSize: 13, fontWeight: '600', color: colors.textSecondary },
    quickBtnTextActive: { color: colors.primary },
    instructionsBox: {
        flexDirection: 'row', padding: 14, borderRadius: 12,
        backgroundColor: (colors.accent || '#FFA000') + '10',
        borderWidth: 1, borderColor: (colors.accent || '#FFA000') + '30',
        marginBottom: 20,
    },
    instructionsTitle: { fontSize: 13, fontWeight: '700', color: colors.textPrimary, marginBottom: 4 },
    instructionsText: { fontSize: 12, color: colors.textSecondary, lineHeight: 20 },
    waveBtn: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
        backgroundColor: '#1BA0F6', paddingVertical: 14, borderRadius: 12, marginBottom: 16,
    },
    waveBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
    receiptBtn: {
        flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16,
        borderRadius: 12, borderStyle: 'dashed', borderWidth: 1.5,
        borderColor: colors.border, backgroundColor: colors.white, marginBottom: 16,
    },
    receiptBtnActive: { borderColor: colors.success, backgroundColor: colors.success + '08' },
    receiptBtnText: { fontSize: 14, fontWeight: '600', color: colors.textSecondary },
    footer: {
        padding: 16, paddingBottom: Math.max(insets.bottom, 20) + 10,
        backgroundColor: colors.white, borderTopWidth: 1, borderTopColor: colors.divider,
    },
});

export default DepositScreen;
