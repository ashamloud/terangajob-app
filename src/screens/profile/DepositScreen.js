// ===========================================
// DepositScreen.js — TerangaJob
// Recharge du portefeuille via Wave Checkout
// ===========================================

import React, { useState } from 'react';
import {
    View, Text, StyleSheet, ScrollView, TextInput, Alert,
    TouchableOpacity, ActivityIndicator, Linking, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Button from '../../components/ui/Button';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { rechargeWallet } from '../../services/paymentService';

const DepositScreen = ({ navigation }) => {
    const { user } = useAuth();
    const { colors } = useTheme();
    const insets = useSafeAreaInsets();
    const [amount, setAmount] = useState('');
    const [loading, setLoading] = useState(false);
    const [paymentSent, setPaymentSent] = useState(false);

    const styles = getStyles(colors, insets);

    const handlePay = async () => {
        const amountNum = parseFloat(amount);
        if (!amountNum || amountNum < 500) {
            Alert.alert('Montant invalide', 'Le montant minimum est de 500 FCFA.');
            return;
        }

        setLoading(true);
        try {
            const result = await rechargeWallet(user.uid, amountNum, 'wave');

            if (result.success && result.waveLaunchUrl) {
                // Ouvrir Wave pour le paiement
                const supported = await Linking.canOpenURL(result.waveLaunchUrl);
                if (supported) {
                    await Linking.openURL(result.waveLaunchUrl);
                    setPaymentSent(true);
                    setLoading(false);
                } else {
                    setLoading(false);
                    Alert.alert('Erreur', 'Impossible d\'ouvrir Wave. Assurez-vous que l\'application Wave est installée.');
                }
            } else {
                setLoading(false);
                Alert.alert('Erreur', result.error || 'Erreur lors de la création du paiement.');
            }
        } catch (e) {
            setLoading(false);
            Alert.alert('Erreur', e.message);
        }
    };

    // Écran de confirmation après redirection Wave
    if (paymentSent) {
        return (
            <SafeAreaView style={styles.container} edges={['top']}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                        <MaterialCommunityIcons name="arrow-left" size={24} color={colors.textPrimary} />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Recharger</Text>
                    <View style={{ width: 40 }} />
                </View>

                <View style={styles.successContainer}>
                    <View style={styles.successIconWrap}>
                        <MaterialCommunityIcons name="check-circle" size={64} color={colors.success} />
                    </View>
                    <Text style={styles.successTitle}>Paiement initié !</Text>
                    <Text style={styles.successDesc}>
                        Finalisez le paiement dans l'application Wave.{"\n\n"}
                        Votre portefeuille sera crédité automatiquement dès la confirmation du paiement.
                    </Text>

                    <View style={styles.infoBox}>
                        <MaterialCommunityIcons name="information-outline" size={18} color={colors.primary} />
                        <Text style={styles.infoText}>
                            Le crédit apparaîtra dans votre portefeuille en quelques secondes après le paiement.
                        </Text>
                    </View>

                    <Button
                        title="Retour au portefeuille"
                        onPress={() => navigation.goBack()}
                        icon="wallet"
                        fullWidth
                    />
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <MaterialCommunityIcons name="arrow-left" size={24} color={colors.textPrimary} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Recharger</Text>
                <View style={{ width: 40 }} />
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
                    {/* Wave Badge */}
                    <View style={styles.waveBadge}>
                        <View style={styles.waveBadgeIcon}>
                            <MaterialCommunityIcons name="cellphone" size={24} color="#1BA0F6" />
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.waveBadgeTitle}>Paiement Wave</Text>
                            <Text style={styles.waveBadgeDesc}>Sécurisé et instantané</Text>
                        </View>
                        <MaterialCommunityIcons name="shield-check" size={22} color={colors.success} />
                    </View>

                    <Text style={styles.stepTitle}>Montant à recharger</Text>
                    <Text style={styles.stepDesc}>
                        Saisissez le montant puis validez. Vous serez redirigé vers Wave pour finaliser le paiement.
                    </Text>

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

                    {/* Avantages */}
                    <View style={styles.benefitsBox}>
                        <View style={styles.benefitRow}>
                            <MaterialCommunityIcons name="flash" size={18} color={colors.success} />
                            <Text style={styles.benefitText}>Crédit instantané après paiement</Text>
                        </View>
                        <View style={styles.benefitRow}>
                            <MaterialCommunityIcons name="shield-check-outline" size={18} color={colors.success} />
                            <Text style={styles.benefitText}>Transaction 100% sécurisée</Text>
                        </View>
                        <View style={styles.benefitRow}>
                            <MaterialCommunityIcons name="receipt" size={18} color={colors.success} />
                            <Text style={styles.benefitText}>Aucun reçu à fournir</Text>
                        </View>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>

            {/* Footer */}
            <View style={styles.footer}>
                <Button
                    title="Payer avec Wave"
                    onPress={handlePay}
                    loading={loading}
                    icon="send"
                    fullWidth
                />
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
    scrollContent: { padding: 20, paddingBottom: 40 },
    // Wave badge
    waveBadge: {
        flexDirection: 'row', alignItems: 'center', gap: 14,
        padding: 16, borderRadius: 14, borderWidth: 1.5,
        borderColor: '#1BA0F6' + '40', backgroundColor: '#1BA0F6' + '08', marginBottom: 24,
    },
    waveBadgeIcon: {
        width: 44, height: 44, borderRadius: 22,
        backgroundColor: '#1BA0F6' + '15', alignItems: 'center', justifyContent: 'center',
    },
    waveBadgeTitle: { fontSize: 15, fontWeight: '700', color: colors.textPrimary, marginBottom: 2 },
    waveBadgeDesc: { fontSize: 12, color: colors.textSecondary },
    // Content
    stepTitle: { fontSize: 20, fontWeight: '800', color: colors.textPrimary, marginBottom: 8 },
    stepDesc: { fontSize: 14, color: colors.textSecondary, lineHeight: 22, marginBottom: 24 },
    inputLabel: { fontSize: 14, fontWeight: '600', color: colors.textPrimary, marginBottom: 8, marginTop: 4 },
    input: {
        backgroundColor: colors.white, borderRadius: 12, padding: 14,
        fontSize: 18, fontWeight: '600', color: colors.textPrimary,
        borderWidth: 1, borderColor: colors.border, marginBottom: 16,
    },
    quickAmounts: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 24 },
    quickBtn: {
        paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
        borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white,
    },
    quickBtnActive: { borderColor: colors.primary, backgroundColor: colors.primarySurface },
    quickBtnText: { fontSize: 13, fontWeight: '600', color: colors.textSecondary },
    quickBtnTextActive: { color: colors.primary },
    // Benefits
    benefitsBox: {
        padding: 16, borderRadius: 12, backgroundColor: colors.success + '08',
        borderWidth: 1, borderColor: colors.success + '20', gap: 12,
    },
    benefitRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    benefitText: { fontSize: 13, fontWeight: '500', color: colors.textSecondary },
    // Success screen
    successContainer: {
        flex: 1, padding: 24, justifyContent: 'center', alignItems: 'center',
    },
    successIconWrap: { marginBottom: 20 },
    successTitle: { fontSize: 24, fontWeight: '800', color: colors.textPrimary, marginBottom: 12 },
    successDesc: {
        fontSize: 15, color: colors.textSecondary, textAlign: 'center',
        lineHeight: 24, marginBottom: 24, paddingHorizontal: 20,
    },
    infoBox: {
        flexDirection: 'row', alignItems: 'flex-start', gap: 10,
        padding: 14, borderRadius: 12, backgroundColor: colors.primary + '10',
        borderWidth: 1, borderColor: colors.primary + '20', marginBottom: 32, width: '100%',
    },
    infoText: { flex: 1, fontSize: 13, color: colors.textSecondary, lineHeight: 20 },
    // Footer
    footer: {
        padding: 16, paddingBottom: Math.max(insets.bottom, 20) + 10,
        backgroundColor: colors.white, borderTopWidth: 1, borderTopColor: colors.divider,
    },
});

export default DepositScreen;
