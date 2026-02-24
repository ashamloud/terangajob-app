// ===========================================
// ReferralScreen.js — TerangaJob
// Écran de parrainage (code, partage, filleuls)
// ===========================================

import React, { useState, useEffect } from 'react';
import {
    View, Text, StyleSheet, TouchableOpacity,
    Share, Alert, FlatList, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import colors from '../../constants/colors';
import { useAuth } from '../../contexts/AuthContext';
import { getReferrals } from '../../services/authService';
import i18n from '../../i18n';
import * as Clipboard from 'expo-clipboard';

const REFERRAL_BONUS = 500; // FCFA par filleul

const ReferralScreen = ({ navigation }) => {
    const { userData, user } = useAuth();
    const [referrals, setReferrals] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadReferrals();
    }, []);

    const loadReferrals = async () => {
        setLoading(true);
        try {
            const result = await getReferrals(userData?.referralCode);
            if (result.success) setReferrals(result.referrals);
        } catch (e) {
            console.log('Erreur chargement filleuls:', e);
        }
        setLoading(false);
    };

    const handleShare = async () => {
        try {
            await Share.share({
                message: `Rejoins TerangaJob avec mon code de parrainage : ${userData?.referralCode}\n\nTélécharge l'app et inscris-toi pour gagner ${REFERRAL_BONUS} FCFA de bonus ! 🎁`,
            });
        } catch (error) {
            console.log('Erreur partage:', error);
        }
    };

    const handleCopyCode = async () => {
        try {
            if (Clipboard && Clipboard.setStringAsync) {
                await Clipboard.setStringAsync(userData?.referralCode || '');
            }
            Alert.alert('Copié !', 'Le code a été copié dans le presse-papiers.');
        } catch (_) {
            Alert.alert('Code', userData?.referralCode || '');
        }
    };

    const totalBonus = referrals.length * REFERRAL_BONUS;

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            {/* Navbar */}
            <View style={styles.navbar}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <MaterialCommunityIcons name="arrow-left" size={24} color={colors.textPrimary} />
                </TouchableOpacity>
                <Text style={styles.navTitle}>{i18n.t('profile.referral')}</Text>
                <View style={{ width: 40 }} />
            </View>

            <FlatList
                data={referrals}
                keyExtractor={(item, index) => item.uid || index.toString()}
                contentContainerStyle={styles.content}
                ListHeaderComponent={() => (
                    <>
                        {/* Illustration hero */}
                        <View style={styles.heroCard}>
                            <View style={styles.heroIconBg}>
                                <MaterialCommunityIcons name="gift" size={48} color={colors.accent} />
                            </View>
                            <Text style={styles.heroTitle}>Parrainez et gagnez !</Text>
                            <Text style={styles.heroSubtitle}>
                                Invitez vos amis sur TerangaJob. Vous gagnez {REFERRAL_BONUS} FCFA pour chaque ami inscrit avec votre code.
                            </Text>
                        </View>

                        {/* Code de parrainage */}
                        <View style={styles.codeCard}>
                            <Text style={styles.codeLabel}>{i18n.t('profile.referralCode')}</Text>
                            <View style={[styles.codeRow, { opacity: 0.5 }]}>
                                <Text style={styles.codeText}>{userData?.referralCode || '---'}</Text>
                                <View style={styles.copyBtn}>
                                    <MaterialCommunityIcons name="content-copy" size={18} color={colors.textLight} />
                                </View>
                            </View>
                            <View style={styles.warningBox}>
                                <MaterialCommunityIcons name="alert-circle" size={18} color={colors.warning} />
                                <Text style={styles.warningText}>Les codes de référence sont temporairement indisponibles.</Text>
                            </View>
                            <TouchableOpacity style={[styles.shareBtn, { backgroundColor: colors.textLight }]} disabled={true}>
                                <MaterialCommunityIcons name="share-variant" size={20} color={colors.white} />
                                <Text style={styles.shareBtnText}>Partager (Suspendu)</Text>
                            </TouchableOpacity>
                        </View>

                        {/* Statistiques */}
                        <View style={styles.statsRow}>
                            <View style={styles.statBox}>
                                <Text style={styles.statValue}>{referrals.length}</Text>
                                <Text style={styles.statLabel}>Filleul(s)</Text>
                            </View>
                            <View style={[styles.statBox, styles.statBoxAccent]}>
                                <Text style={[styles.statValue, { color: colors.accent }]}>
                                    {totalBonus.toLocaleString()} F
                                </Text>
                                <Text style={styles.statLabel}>Bonus gagné</Text>
                            </View>
                        </View>

                        {/* Header filleuls */}
                        <Text style={styles.sectionLabel}>
                            Mes filleuls ({referrals.length})
                        </Text>
                    </>
                )}
                renderItem={({ item }) => (
                    <View style={styles.referralItem}>
                        <View style={styles.referralAvatar}>
                            <Text style={styles.referralAvatarText}>
                                {(item.prenom || 'U')[0].toUpperCase()}
                            </Text>
                        </View>
                        <View style={styles.referralInfo}>
                            <Text style={styles.referralName}>
                                {item.prenom || ''} {item.nom || ''}
                            </Text>
                            <Text style={styles.referralDate}>
                                Inscrit récemment
                            </Text>
                        </View>
                        <View style={styles.bonusTag}>
                            <Text style={styles.bonusText}>+{REFERRAL_BONUS} F</Text>
                        </View>
                    </View>
                )}
                ListEmptyComponent={() => (
                    loading ? (
                        <ActivityIndicator color={colors.primary} style={{ paddingVertical: 20 }} />
                    ) : (
                        <View style={styles.emptyState}>
                            <MaterialCommunityIcons name="account-plus-outline" size={48} color={colors.textLight} />
                            <Text style={styles.emptyText}>
                                Aucun filleul pour le moment.{'\n'}Partagez votre code !
                            </Text>
                        </View>
                    )
                )}
            />
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    navbar: {
        flexDirection: 'row', alignItems: 'center',
        justifyContent: 'space-between', paddingHorizontal: 16,
        paddingVertical: 12, backgroundColor: colors.white,
        borderBottomWidth: 1, borderBottomColor: colors.divider,
    },
    backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
    navTitle: { fontSize: 16, fontWeight: '700', color: colors.textPrimary },
    content: { padding: 16, paddingBottom: 40 },

    // Hero
    heroCard: {
        backgroundColor: colors.accent + '12', borderRadius: 20, padding: 28,
        alignItems: 'center', marginBottom: 16, borderWidth: 1, borderColor: colors.accent + '20',
    },
    heroIconBg: {
        width: 80, height: 80, borderRadius: 40,
        backgroundColor: colors.accent + '20', alignItems: 'center', justifyContent: 'center',
        marginBottom: 16,
    },
    heroTitle: { fontSize: 22, fontWeight: '800', color: colors.textPrimary, marginBottom: 8 },
    heroSubtitle: {
        fontSize: 14, color: colors.textSecondary, textAlign: 'center', lineHeight: 22,
    },

    // Code
    codeCard: {
        backgroundColor: colors.white, borderRadius: 16, padding: 20,
        marginBottom: 16, alignItems: 'center',
        shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06, shadowRadius: 8, elevation: 3,
    },
    codeLabel: { fontSize: 13, color: colors.textSecondary, fontWeight: '600', marginBottom: 10 },
    codeRow: {
        flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16,
    },
    codeText: {
        fontSize: 28, fontWeight: '900', color: colors.primary,
        letterSpacing: 4,
    },
    copyBtn: {
        width: 36, height: 36, borderRadius: 18,
        backgroundColor: colors.primarySurface, alignItems: 'center', justifyContent: 'center',
    },
    shareBtn: {
        flexDirection: 'row', alignItems: 'center', gap: 8,
        backgroundColor: colors.primary, paddingVertical: 14, paddingHorizontal: 32,
        borderRadius: 14, shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.25,
        shadowRadius: 8, elevation: 6,
    },
    shareBtnText: { fontSize: 15, fontWeight: '700', color: colors.white },

    // Stats
    statsRow: { flexDirection: 'row', gap: 12, marginBottom: 20 },
    statBox: {
        flex: 1, backgroundColor: colors.white, borderRadius: 14,
        padding: 18, alignItems: 'center',
        shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04, shadowRadius: 4, elevation: 2,
    },
    statBoxAccent: { borderWidth: 1, borderColor: colors.accent + '30' },
    statValue: { fontSize: 24, fontWeight: '800', color: colors.primary, marginBottom: 4 },
    statLabel: { fontSize: 12, color: colors.textSecondary, fontWeight: '500' },

    // Section
    sectionLabel: {
        fontSize: 13, fontWeight: '700', color: colors.textSecondary,
        textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 12,
    },

    // Referral item
    referralItem: {
        flexDirection: 'row', alignItems: 'center', gap: 12,
        backgroundColor: colors.white, borderRadius: 12, padding: 14, marginBottom: 8,
    },
    referralAvatar: {
        width: 40, height: 40, borderRadius: 20,
        backgroundColor: colors.primarySurface, alignItems: 'center', justifyContent: 'center',
    },
    referralAvatarText: { fontSize: 16, fontWeight: '700', color: colors.primary },
    referralInfo: { flex: 1 },
    referralName: { fontSize: 14, fontWeight: '600', color: colors.textPrimary },
    referralDate: { fontSize: 12, color: colors.textLight, marginTop: 2 },
    bonusTag: {
        backgroundColor: colors.success + '15', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20,
    },
    bonusText: { fontSize: 12, fontWeight: '700', color: colors.success },

    // Empty
    emptyState: { alignItems: 'center', paddingVertical: 32, gap: 12 },
    emptyText: { fontSize: 14, color: colors.textLight, textAlign: 'center', lineHeight: 22 },
    warningBox: {
        flexDirection: 'row', alignItems: 'center', gap: 8,
        backgroundColor: colors.warning + '15', padding: 10,
        borderRadius: 8, marginBottom: 16, width: '100%',
    },
    warningText: { fontSize: 12, color: colors.warning, fontWeight: '600', flex: 1 },
});

export default ReferralScreen;
