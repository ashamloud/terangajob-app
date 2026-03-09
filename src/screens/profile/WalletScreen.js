// ===========================================
// WalletScreen.js — TerangaJob
// Portefeuille électronique
// ===========================================

import React from 'react';
import {
    View, Text, StyleSheet, ActivityIndicator,
    TouchableOpacity, FlatList,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import useWallet from '../../hooks/useWallet';

import { useTheme } from '../../contexts/ThemeContext';

const WalletScreen = ({ navigation }) => {
    const { user } = useAuth();
    const { colors } = useTheme();
    const insets = useSafeAreaInsets();
    const { balance, transactions, loading } = useWallet();

    const styles = getStyles(colors, insets);

    const getTxIcon = (type) => {
        const map = {
            recharge: { icon: 'plus-circle-outline', color: colors.success },
            escrow_hold: { icon: 'lock-outline', color: colors.warning },
            payment_received: { icon: 'arrow-down-circle-outline', color: colors.success },
            refund: { icon: 'refresh', color: colors.info },
            withdrawal: { icon: 'minus-circle-outline', color: colors.error },
        };
        return map[type] || { icon: 'swap-horizontal', color: colors.textLight };
    };

    const quickActions = [
        { icon: 'plus', label: 'Recharger', color: colors.primary, onPress: () => navigation.navigate('Deposit') },
        { icon: 'bank-transfer-out', label: 'Retirer', color: colors.success, onPress: () => navigation.navigate('Withdraw') },
    ];

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <MaterialCommunityIcons name="arrow-left" size={24} color={colors.textPrimary} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Mon portefeuille</Text>
                <View style={{ width: 40 }} />
            </View>

            {/* Carte solde */}
            <View style={styles.balanceSection}>
                <Text style={styles.balanceLabel}>Solde disponible</Text>
                <Text style={styles.balanceAmount}>
                    {loading ? '...' : balance.toLocaleString()}
                    <Text style={styles.balanceCurrency}> FCFA</Text>
                </Text>

                <View style={styles.actionButtons}>
                    {quickActions.map((action, index) => (
                        <TouchableOpacity
                            key={index}
                            style={[styles.actionBtn, { backgroundColor: action.color }]}
                            onPress={action.onPress}
                            activeOpacity={0.8}
                        >
                            <MaterialCommunityIcons name={action.icon} size={18} color="#FFFFFF" />
                            <Text style={styles.actionBtnText}>{action.label}</Text>
                        </TouchableOpacity>
                    ))}
                </View>
            </View>

            {/* Historique */}
            <View style={styles.historySection}>
                <Text style={styles.historyTitle}>Historique</Text>
                {loading ? (
                    <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
                ) : transactions.length === 0 ? (
                    <View style={styles.emptyHistory}>
                        <MaterialCommunityIcons name="receipt" size={44} color={colors.textLight} />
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
                                    <View style={[styles.txIcon, { backgroundColor: color + '12' }]}>
                                        <MaterialCommunityIcons name={icon} size={20} color={color} />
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
        paddingHorizontal: 16, paddingVertical: 12,
    },
    backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
    headerTitle: { fontSize: 17, fontWeight: '700', color: colors.textPrimary },
    // Solde
    balanceSection: {
        alignItems: 'center',
        paddingVertical: 24,
        paddingHorizontal: 20,
    },
    balanceLabel: { fontSize: 14, color: colors.textLight, fontWeight: '500', marginBottom: 8 },
    balanceAmount: { fontSize: 38, fontWeight: '800', color: colors.textPrimary },
    balanceCurrency: { fontSize: 16, fontWeight: '600', color: colors.textLight },
    actionButtons: { flexDirection: 'row', gap: 12, marginTop: 24 },
    actionBtn: {
        flexDirection: 'row', alignItems: 'center', gap: 6,
        paddingHorizontal: 24, paddingVertical: 12,
        borderRadius: 28,
    },
    actionBtnText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
    // Historique
    historySection: { flex: 1, paddingHorizontal: 16, paddingTop: 8 },
    historyTitle: { fontSize: 17, fontWeight: '700', color: colors.textPrimary, marginBottom: 12 },
    txItem: {
        flexDirection: 'row', alignItems: 'center', gap: 12,
        paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.divider,
    },
    txIcon: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
    txInfo: { flex: 1 },
    txDesc: { fontSize: 14, fontWeight: '600', color: colors.textPrimary },
    txDate: { fontSize: 12, color: colors.textLight, marginTop: 2 },
    txAmount: { fontSize: 15, fontWeight: '700' },
    emptyHistory: { alignItems: 'center', paddingTop: 60, gap: 12 },
    emptyText: { fontSize: 15, color: colors.textSecondary },
});

export default WalletScreen;
