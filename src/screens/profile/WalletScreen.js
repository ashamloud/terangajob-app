// ===========================================
// WalletScreen.js — TerangaJob
// Portefeuille électronique
// ===========================================

import React, { useState, useEffect, useCallback } from 'react';
import {
    View, Text, StyleSheet, ActivityIndicator,
    TouchableOpacity, FlatList,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { getWalletBalance, getTransactionHistory } from '../../services/paymentService';
import { useFocusEffect } from '@react-navigation/native';

import { useTheme } from '../../contexts/ThemeContext';

const WalletScreen = ({ navigation }) => {
    const { user } = useAuth();
    const { colors } = useTheme();
    const insets = useSafeAreaInsets();
    const [balance, setBalance] = useState(0);
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);

    const styles = getStyles(colors, insets);

    // Recharger les données à chaque focus de l'écran (retour depuis Deposit/Withdraw)
    useFocusEffect(
        useCallback(() => {
            loadWallet();
        }, [])
    );

    const loadWallet = async () => {
        if (!user?.uid) {
            setLoading(false);
            return;
        }
        setLoading(true);
        const [balResult, txResult] = await Promise.all([
            getWalletBalance(user.uid),
            getTransactionHistory(user.uid, 20),
        ]);
        if (balResult.success) setBalance(balResult.balance);
        if (txResult.success) setTransactions(txResult.transactions);
        setLoading(false);
    };

    const getTxIcon = (type) => {
        const map = {
            recharge: { icon: 'plus-circle', color: colors.success },
            escrow_hold: { icon: 'lock', color: colors.warning },
            payment_received: { icon: 'arrow-down-circle', color: colors.success },
            refund: { icon: 'refresh', color: colors.info },
            withdrawal: { icon: 'minus-circle', color: colors.error },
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
                <View style={styles.actionButtons}>
                    <TouchableOpacity style={styles.rechargeBtn} onPress={() => navigation.navigate('Deposit')}>
                        <MaterialCommunityIcons name="plus" size={18} color={colors.primary} />
                        <Text style={styles.rechargeBtnText}>Recharger</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.rechargeBtn, { backgroundColor: 'transparent', borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)' }]} onPress={() => navigation.navigate('Withdraw')}>
                        <MaterialCommunityIcons name="bank-transfer-out" size={18} color={colors.white} />
                        <Text style={[styles.rechargeBtnText, { color: colors.white }]}>Retirer</Text>
                    </TouchableOpacity>
                </View>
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
                        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 20) + 40 }}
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
        backgroundColor: colors.white, paddingHorizontal: 16, paddingVertical: 10,
        borderRadius: 20,
    },
    actionButtons: { flexDirection: 'row', gap: 10, marginTop: 10 },
    rechargeBtnText: { fontSize: 13, fontWeight: '700', color: colors.primary },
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
});

export default WalletScreen;
