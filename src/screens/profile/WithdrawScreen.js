// ===========================================
// WithdrawScreen.js — TerangaJob
// Retrait du portefeuille en 2 étapes
// Via SenePay Payout (Wave, OM, Free, Expresso)
// ===========================================

import React, { useState, useEffect } from 'react';
import {
    View, Text, StyleSheet, ScrollView, TextInput, Alert,
    TouchableOpacity, Image, ActivityIndicator, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Button from '../../components/ui/Button';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { getWalletBalance, requestWithdrawal } from '../../services/paymentService';
import { getAppConfig } from '../../services/appConfigService';

const WITHDRAW_METHODS = [
    {
        id: 'WAVE', label: 'Wave', desc: 'Transfert rapide vers Wave',
        color: '#1BA0F6', logo: 'https://www.google.com/s2/favicons?domain=wave.com&sz=128',
    },
    {
        id: 'ORANGE_MONEY', label: 'Orange Money', desc: 'Transfert vers Orange Money',
        color: '#FF7900', logo: 'https://www.google.com/s2/favicons?domain=orange.sn&sz=128',
    },
    {
        id: 'FREE_MONEY', label: 'Free Money', desc: 'Transfert vers Free Money',
        color: '#D4213D', logo: 'https://www.google.com/s2/favicons?domain=free.sn&sz=128',
    },
    {
        id: 'EXPRESSO', label: 'Expresso', desc: 'Transfert vers Expresso',
        color: '#009639', logo: 'https://www.google.com/s2/favicons?domain=expressotelecom.sn&sz=128',
    },
];

const WithdrawScreen = ({ navigation }) => {
    const { user } = useAuth();
    const { colors } = useTheme();
    const insets = useSafeAreaInsets();
    const [step, setStep] = useState(1);
    const [method, setMethod] = useState(null);
    const [amount, setAmount] = useState('');
    const [phone, setPhone] = useState('');
    const [balance, setBalance] = useState(0);
    const [loading, setLoading] = useState(false);
    const [loadingBalance, setLoadingBalance] = useState(true);
    const [config, setConfig] = useState({
        withdrawalFeeRate: 5,
        withdrawalFeeCap: 10000,
        minWithdrawal: 1000,
        maxWithdrawal: 200000,
    });

    const styles = getStyles(colors, insets);

    useEffect(() => {
        loadBalance();
        loadConfig();
    }, []);

    const loadConfig = async () => {
        const cfg = await getAppConfig();
        setConfig(cfg);
    };

    const loadBalance = async () => {
        setLoadingBalance(true);
        const result = await getWalletBalance(user.uid);
        if (result.success) setBalance(result.balance);
        setLoadingBalance(false);
    };

    const handleNext = () => {
        if (!method) {
            Alert.alert('Méthode requise', 'Veuillez choisir un moyen de retrait.');
            return;
        }
        setStep(2);
    };

    const selectedMethod = WITHDRAW_METHODS.find(m => m.id === method);
    const methodLabel = selectedMethod?.label || method;

    const amountNum = parseFloat(amount || 0);
    const rawFee = Math.round(amountNum * (config.withdrawalFeeRate / 100));
    const fee = Math.min(rawFee, config.withdrawalFeeCap);
    const net = amountNum - fee;

    const handleConfirm = async () => {
        if (!amountNum || amountNum < config.minWithdrawal) {
            Alert.alert('Montant invalide', `Le minimum de retrait est de ${config.minWithdrawal.toLocaleString()} FCFA.`);
            return;
        }
        if (amountNum > config.maxWithdrawal) {
            Alert.alert('Montant trop élevé', `Le maximum de retrait est de ${config.maxWithdrawal.toLocaleString()} FCFA.`);
            return;
        }
        if (amountNum > balance) {
            Alert.alert('Solde insuffisant', `Votre solde est de ${balance.toLocaleString()} FCFA.`);
            return;
        }
        if (!phone || phone.length < 9) {
            Alert.alert('Numéro invalide', 'Veuillez saisir un numéro de téléphone valide.');
            return;
        }

        Alert.alert(
            'Confirmer le retrait',
            `Retirer ${amountNum.toLocaleString()} F vers ${methodLabel}\n\nFrais : ${fee.toLocaleString()} F\nVous recevrez : ${net.toLocaleString()} F\nNuméro : ${phone}`,
            [
                { text: 'Annuler', style: 'cancel' },
                {
                    text: 'Confirmer',
                    onPress: async () => {
                        setLoading(true);
                        try {
                            const result = await requestWithdrawal(user.uid, amountNum, method, phone);
                            setLoading(false);
                            if (result.success) {
                                Alert.alert(
                                    'Retrait effectué ! 💸',
                                    `${(result.netAmount || net).toLocaleString()} FCFA envoyés vers ${methodLabel} (${phone}).`,
                                    [{ text: 'OK', onPress: () => navigation.goBack() }]
                                );
                            } else {
                                Alert.alert('Erreur', result.error);
                            }
                        } catch (e) {
                            setLoading(false);
                            Alert.alert('Erreur', e.message);
                        }
                    },
                },
            ]
        );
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
                <Text style={styles.headerTitle}>Retirer</Text>
                <View style={{ width: 40 }} />
            </View>

            {/* Balance banner */}
            <View style={styles.balanceBanner}>
                <MaterialCommunityIcons name="wallet" size={18} color={colors.primary} />
                <Text style={styles.balanceText}>
                    Solde : {loadingBalance ? '...' : `${balance.toLocaleString()} FCFA`}
                </Text>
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
                    <Text style={[styles.progressLabel, step >= 2 && styles.progressLabelActive]}>Détails</Text>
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
                            <Text style={styles.stepTitle}>Comment souhaitez-vous retirer ?</Text>
                            <Text style={styles.stepDesc}>Choisissez le service mobile money sur lequel recevoir votre argent.</Text>
                            {WITHDRAW_METHODS.map((m) => (
                                <TouchableOpacity
                                    key={m.id}
                                    style={[styles.methodCard, method === m.id && { borderColor: m.color, backgroundColor: m.color + '08' }]}
                                    onPress={() => setMethod(m.id)}
                                    activeOpacity={0.7}
                                >
                                    <View style={styles.methodLogoContainer}>
                                        <Image source={{ uri: m.logo }} style={styles.methodLogo} resizeMode="contain" />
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

                            {/* Info */}
                            <View style={styles.infoBox}>
                                <MaterialCommunityIcons name="information-outline" size={18} color={colors.info} />
                                <Text style={styles.infoText}>
                                    Note : Le passage de l'argent de l'application vers votre compte externe nécessite des frais de traitement (frais d'opérateurs réseau et infrastructure SenePay).{"\n"}
                                    Frais appliqués : {config.withdrawalFeeRate}% (plafond {config.withdrawalFeeCap.toLocaleString()} F).{"\n"}
                                    Min : {config.minWithdrawal.toLocaleString()} F • Max : {config.maxWithdrawal.toLocaleString()} F.
                                </Text>
                            </View>
                        </>
                    )}

                    {step === 2 && (
                        <>
                            <Text style={styles.stepTitle}>Détails du retrait</Text>

                            {/* Selected method reminder */}
                            {selectedMethod && (
                                <View style={[styles.selectedMethodBanner, { borderColor: selectedMethod.color + '40', backgroundColor: selectedMethod.color + '08' }]}>
                                    <Image source={{ uri: selectedMethod.logo }} style={styles.selectedMethodLogoSmall} resizeMode="contain" />
                                    <Text style={[styles.selectedMethodText, { color: selectedMethod.color }]}>
                                        {selectedMethod.label}
                                    </Text>
                                </View>
                            )}

                            <Text style={styles.inputLabel}>Montant à retirer (FCFA)</Text>
                            <TextInput
                                style={styles.input}
                                placeholder={`Min. ${config.minWithdrawal.toLocaleString()} FCFA`}
                                placeholderTextColor={colors.textLight}
                                value={amount}
                                onChangeText={setAmount}
                                keyboardType="numeric"
                            />

                            <Text style={styles.inputLabel}>Numéro de téléphone ({methodLabel})</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="77 123 45 67"
                                placeholderTextColor={colors.textLight}
                                value={phone}
                                onChangeText={setPhone}
                                keyboardType="phone-pad"
                            />

                            {/* Fee breakdown */}
                            {amountNum > 0 && (
                                <View style={styles.feeBox}>
                                    <MaterialCommunityIcons name="calculator" size={18} color={colors.primary} />
                                    <View style={{ flex: 1, marginLeft: 8 }}>
                                        <View style={styles.feeRow}>
                                            <Text style={styles.feeLabel}>Montant demandé</Text>
                                            <Text style={styles.feeValue}>{amountNum.toLocaleString()} F</Text>
                                        </View>
                                        <View style={styles.feeRow}>
                                            <Text style={styles.feeLabel}>Frais ({config.withdrawalFeeRate}%, max {config.withdrawalFeeCap.toLocaleString()} F)</Text>
                                            <Text style={[styles.feeValue, { color: colors.error }]}>-{fee.toLocaleString()} F</Text>
                                        </View>
                                        <View style={[styles.feeRow, styles.feeTotal]}>
                                            <Text style={[styles.feeLabel, { fontWeight: '700', color: colors.textPrimary }]}>Vous recevrez</Text>
                                            <Text style={[styles.feeValue, { fontWeight: '800', color: colors.success, fontSize: 16 }]}>{net.toLocaleString()} F</Text>
                                        </View>
                                    </View>
                                </View>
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
                        title="Confirmer le retrait"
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
    balanceBanner: {
        flexDirection: 'row', alignItems: 'center', gap: 8,
        paddingHorizontal: 20, paddingVertical: 10,
        backgroundColor: colors.primarySurface,
    },
    balanceText: { fontSize: 14, fontWeight: '700', color: colors.primary },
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
    methodLogoContainer: {
        width: 44, height: 44, borderRadius: 8,
        backgroundColor: colors.background, padding: 4,
        alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
        borderWidth: 1, borderColor: colors.border,
    },
    methodLogo: {
        width: 32, height: 32, borderRadius: 4, resizeMode: 'contain',
    },
    methodName: { fontSize: 15, fontWeight: '700', color: colors.textPrimary, marginBottom: 2 },
    methodDesc: { fontSize: 12, color: colors.textSecondary },
    radioOuter: {
        width: 22, height: 22, borderRadius: 11,
        borderWidth: 2, borderColor: colors.border,
        alignItems: 'center', justifyContent: 'center',
    },
    radioInner: { width: 12, height: 12, borderRadius: 6 },
    // Selected method banner (step 2)
    selectedMethodBanner: {
        flexDirection: 'row', alignItems: 'center', gap: 8,
        paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10,
        borderWidth: 1, marginBottom: 20,
    },
    selectedMethodLogoSmall: { width: 18, height: 18, borderRadius: 4, resizeMode: 'contain' },
    selectedMethodText: { fontSize: 14, fontWeight: '700' },
    inputLabel: { fontSize: 14, fontWeight: '600', color: colors.textPrimary, marginBottom: 8, marginTop: 4 },
    input: {
        backgroundColor: colors.white, borderRadius: 12, padding: 14,
        fontSize: 16, fontWeight: '600', color: colors.textPrimary,
        borderWidth: 1, borderColor: colors.border, marginBottom: 16,
    },
    infoBox: {
        flexDirection: 'row', gap: 8, padding: 14, borderRadius: 12,
        backgroundColor: colors.info + '10', marginTop: 4,
    },
    infoText: { flex: 1, fontSize: 12, color: colors.textSecondary, lineHeight: 18 },
    feeBox: {
        flexDirection: 'row', padding: 16, borderRadius: 14,
        backgroundColor: colors.primary + '08', borderWidth: 1, borderColor: colors.primary + '20',
    },
    feeRow: {
        flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4,
    },
    feeTotal: {
        borderTopWidth: 1, borderTopColor: colors.primary + '20',
        marginTop: 6, paddingTop: 10,
    },
    feeLabel: { fontSize: 13, color: colors.textSecondary },
    feeValue: { fontSize: 13, fontWeight: '600', color: colors.textPrimary },
    footer: {
        padding: 16, paddingBottom: Math.max(insets.bottom, 20) + 10,
        backgroundColor: colors.white, borderTopWidth: 1, borderTopColor: colors.divider,
    },
});

export default WithdrawScreen;
