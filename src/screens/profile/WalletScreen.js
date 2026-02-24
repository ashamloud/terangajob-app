// ===========================================
// WalletScreen.js — TerangaJob
// Portefeuille électronique
// ===========================================

import React, { useState, useEffect } from 'react';
import {
    View, Text, StyleSheet, Modal, TextInput, Alert, ActivityIndicator, Linking,
    TouchableOpacity, FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import colors from '../../constants/colors';
import Button from '../../components/ui/Button';
import { useAuth } from '../../contexts/AuthContext';
import { getWalletBalance, getTransactionHistory, rechargeWallet } from '../../services/paymentService';

const PAYMENT_METHODS = [
    { id: 'orange_money', label: 'Orange Money', icon: 'cellphone', color: '#FF6600' },
    { id: 'wave', label: 'Wave', icon: 'wave', color: '#1BA0F6' },
];

import { useTheme } from '../../contexts/ThemeContext';

const WalletScreen = ({ navigation }) => {
    const { user } = useAuth();
    const { colors } = useTheme(); // On récupère les couleurs du thème actuel
    const [balance, setBalance] = useState(0);
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [rechargeModal, setRechargeModal] = useState(false);
    const [amount, setAmount] = useState('');
    const [method, setMethod] = useState('orange_money');
    const [recharging, setRecharging] = useState(false);

    // On génère les styles dynamiquement
    const styles = getStyles(colors);

    useEffect(() => {
        loadWallet();
    }, []);

    const loadWallet = async () => {
        setLoading(true);
        const [balResult, txResult] = await Promise.all([
            getWalletBalance(user.uid),
            getTransactionHistory(user.uid, 20),
        ]);
        if (balResult.success) setBalance(balResult.balance);
        if (txResult.success) setTransactions(txResult.transactions);
        setLoading(false);
    };

    const handleRecharge = async () => {
        const amountNum = parseFloat(amount);
        if (!amountNum || amountNum < 500) {
            Alert.alert('Montant invalide', 'Le montant minimum est de 500 FCFA.');
            return;
        }
        setRecharging(true);
        const result = await rechargeWallet(user.uid, amountNum, method);
        setRecharging(false);
        if (result.success) {
            setRechargeModal(false);
            setAmount('');

            if (result.paymentUrl) {
                // Rediriger vers PayDunya
                const checkoutUrl = `https://checkout.paydunya.com/checkout/invoice/${result.paymentUrl}`;
                const supported = await Linking.canOpenURL(checkoutUrl);
                if (supported) {
                    await Linking.openURL(checkoutUrl);
                } else {
                    Alert.alert('Erreur', 'Impossible d\'ouvrir le lien de paiement.');
                }
            } else {
                // Cas de simulation d'autrefois
                setBalance((prev) => prev + amountNum);
                await loadWallet();
                Alert.alert('Rechargé ! 🎉', `${amountNum.toLocaleString()} FCFA ajoutés à votre portefeuille.`);
            }
        } else {
            Alert.alert('Erreur', result.error);
        }
    };

    const getTxIcon = (type) => {
        const map = {
            recharge: { icon: 'plus-circle', color: colors.success },
            escrow_hold: { icon: 'lock', color: colors.warning },
            payment_received: { icon: 'arrow-down-circle', color: colors.success },
            refund: { icon: 'refresh', color: colors.info },
        };
        return map[type] || { icon: 'swap-horizontal', color: colors.textLight };
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <MaterialCommunityIcons name="arrow-left" size={24} color={colors.white} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Mon portefeuille</Text>
                <View style={{ width: 40 }} />
            </View>

            {/* Carte solde */}
            <View style={styles.balanceCard}>
                <Text style={styles.balanceLabel}>Solde disponible</Text>
                <Text style={styles.balanceAmount}>
                    {loading ? '...' : `${balance.toLocaleString()} FCFA`}
                </Text>
                <TouchableOpacity style={styles.rechargeBtn} onPress={() => setRechargeModal(true)}>
                    <MaterialCommunityIcons name="plus" size={18} color={colors.primary} />
                    <Text style={styles.rechargeBtnText}>Recharger</Text>
                </TouchableOpacity>
            </View>

            {/* Historique */}
            <View style={styles.historySection}>
                <Text style={styles.historyTitle}>Historique des transactions</Text>
                {loading ? (
                    <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
                ) : transactions.length === 0 ? (
                    <View style={styles.emptyHistory}>
                        <MaterialCommunityIcons name="clipboard-list-outline" size={48} color={colors.textLight} />
                        <Text style={styles.emptyText}>Aucune transaction</Text>
                    </View>
                ) : (
                    <FlatList
                        data={transactions}
                        keyExtractor={(item) => item.id}
                        renderItem={({ item }) => {
                            const { icon, color } = getTxIcon(item.type);
                            const isPositive = item.amount > 0;
                            const date = item.createdAt?.toDate ? item.createdAt.toDate() : new Date();
                            return (
                                <View style={styles.txItem}>
                                    <View style={[styles.txIcon, { backgroundColor: color + '20' }]}>
                                        <MaterialCommunityIcons name={icon} size={22} color={color} />
                                    </View>
                                    <View style={styles.txInfo}>
                                        <Text style={styles.txDesc} numberOfLines={1}>{item.description}</Text>
                                        <Text style={styles.txDate}>
                                            {date.toLocaleDateString('fr-SN', { day: 'numeric', month: 'short', year: 'numeric' })}
                                        </Text>
                                    </View>
                                    <Text style={[styles.txAmount, { color: isPositive ? colors.success : colors.error }]}>
                                        {isPositive ? '+' : ''}{item.amount.toLocaleString()} F
                                    </Text>
                                </View>
                            );
                        }}
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={{ paddingBottom: 40 }}
                    />
                )}
            </View>

            {/* Modal recharge */}
            <Modal visible={rechargeModal} transparent animationType="slide">
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>Recharger le portefeuille</Text>
                        <Text style={styles.modalSubtitle}>Choisissez un moyen de paiement</Text>
                        <View style={styles.methodsRow}>
                            {PAYMENT_METHODS.map((m) => (
                                <TouchableOpacity
                                    key={m.id}
                                    style={[styles.methodBtn, method === m.id && { borderColor: m.color, backgroundColor: m.color + '15' }]}
                                    onPress={() => setMethod(m.id)}
                                >
                                    <MaterialCommunityIcons name={m.icon} size={24} color={m.color} />
                                    <Text style={[styles.methodLabel, method === m.id && { color: m.color }]}>{m.label}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                        <TextInput
                            style={styles.amountInput}
                            placeholder="Montant (min. 500 FCFA)"
                            placeholderTextColor={colors.textLight}
                            value={amount}
                            onChangeText={setAmount}
                            keyboardType="numeric"
                        />
                        <View style={styles.modalActions}>
                            <TouchableOpacity style={styles.cancelBtn} onPress={() => setRechargeModal(false)}>
                                <Text style={styles.cancelBtnText}>Annuler</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.confirmBtn} onPress={handleRecharge} disabled={recharging}>
                                {recharging ? <ActivityIndicator size="small" color="#FFFFFF" /> : <Text style={styles.confirmBtnText}>Recharger</Text>}
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
};

const getStyles = (colors) => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: 16, paddingVertical: 12, backgroundColor: colors.primary,
    },
    backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
    headerTitle: { fontSize: 16, fontWeight: '700', color: colors.white },
    balanceCard: {
        backgroundColor: colors.primary, paddingHorizontal: 24, paddingBottom: 32, paddingTop: 8,
        alignItems: 'center', borderBottomLeftRadius: 32, borderBottomRightRadius: 32,
    },
    balanceLabel: { fontSize: 14, color: 'rgba(255,255,255,0.7)', marginBottom: 8 },
    balanceAmount: { fontSize: 36, fontWeight: '800', color: colors.white, marginBottom: 20 },
    rechargeBtn: {
        flexDirection: 'row', alignItems: 'center', gap: 6,
        backgroundColor: colors.white, paddingHorizontal: 20, paddingVertical: 10,
        borderRadius: 20,
    },
    rechargeBtnText: { fontSize: 14, fontWeight: '700', color: colors.primary },
    historySection: { flex: 1, paddingHorizontal: 16, paddingTop: 20 },
    historyTitle: { fontSize: 16, fontWeight: '700', color: colors.textPrimary, marginBottom: 12 },
    txItem: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.divider },
    txIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
    txInfo: { flex: 1 },
    txDesc: { fontSize: 14, fontWeight: '600', color: colors.textPrimary },
    txDate: { fontSize: 12, color: colors.textLight, marginTop: 2 },
    txAmount: { fontSize: 15, fontWeight: '700' },
    emptyHistory: { alignItems: 'center', paddingTop: 60, gap: 12 },
    emptyText: { fontSize: 15, color: colors.textSecondary },
    modalOverlay: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' },
    modalContent: { backgroundColor: colors.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24 },
    modalTitle: { fontSize: 18, fontWeight: '800', color: colors.textPrimary, marginBottom: 4 },
    modalSubtitle: { fontSize: 14, color: colors.textSecondary, marginBottom: 16 },
    methodsRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
    methodBtn: { flex: 1, alignItems: 'center', gap: 6, paddingVertical: 12, borderRadius: 10, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.white },
    methodLabel: { fontSize: 11, fontWeight: '600', color: colors.textSecondary },
    amountInput: {
        backgroundColor: colors.background, borderRadius: 12, padding: 14,
        fontSize: 16, color: colors.textPrimary, marginBottom: 16,
    },
    modalActions: { flexDirection: 'row', gap: 12 },
    cancelBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, borderWidth: 1.5, borderColor: colors.border, alignItems: 'center' },
    cancelBtnText: { fontSize: 14, fontWeight: '600', color: colors.textSecondary },
    confirmBtn: { flex: 2, paddingVertical: 14, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center' },
    confirmBtnText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
});

export default WalletScreen;
