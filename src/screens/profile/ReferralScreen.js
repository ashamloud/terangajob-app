// ===========================================
// ReferralScreen.js — TerangaJob
// Écran de parrainage (code, partage, filleuls)
// ===========================================

import React, { useState, useEffect } from 'react';
import {
    View, Text, StyleSheet, TouchableOpacity,
    Share, Alert, FlatList, ActivityIndicator,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import { getReferrals, ensureReferralCode } from '../../services/authService';
import i18n from '../../i18n';
import * as Clipboard from 'expo-clipboard';
import { getAppConfig } from '../../services/appConfigService';



const ReferralScreen = ({ navigation }) => {
    const { userData, user } = useAuth();
    const { colors } = useTheme();
    const insets = useSafeAreaInsets();
    const [referrals, setReferrals] = useState([]);
    const [loading, setLoading] = useState(true);
    const [claiming, setClaiming] = useState(false);
    const [referralBonus, setReferralBonus] = useState(250);

    const styles = getStyles(colors, insets);

    useEffect(() => {
        const init = async () => {
            if (userData && !userData.referralCode) {
                await ensureReferralCode(user.uid);
            }
            const cfg = await getAppConfig();
            setReferralBonus(cfg.referralBonus || 250);
            loadReferrals();
        };
        init();
    }, [userData?.referralCode]);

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
        if (!userData?.referralCode) {
            Alert.alert('Code indisponible', 'Votre code de parrainage n\'a pas encore été généré.');
            return;
        }
        try {
            await Share.share({
                message: `Rejoins TerangaJob avec mon code de parrainage : ${userData?.referralCode}\n\nTélécharge l'app et fais vérifier ton compte pour que nous gagnions ${referralBonus} FCFA de bonus ! 🎁`,
            });
        } catch (error) {
            console.log('Erreur partage:', error);
        }
    };

    const handleCopyCode = async () => {
        if (!userData?.referralCode) {
            Alert.alert('Code indisponible', 'Votre code de parrainage n\'a pas encore été généré.');
            return;
        }
        try {
            if (Clipboard && Clipboard.setStringAsync) {
                await Clipboard.setStringAsync(userData?.referralCode || '');
            }
            Alert.alert('Copié !', 'Le code a été copié dans le presse-papiers.');
        } catch (_) {
            Alert.alert('Code', userData?.referralCode || '');
        }
    };

    const handleClaimBonus = async () => {
        const pendingRefs = referrals.filter(r => r.isVerified && !r.referralRewardPaid && r.referredBy === userData?.referralCode);
        if (pendingRefs.length === 0) return;

        setClaiming(true);
        let successCount = 0;
        
        try {
            // Import processReferralReward dynamiquement pour éviter les dépendances circulaires
            const { processReferralReward } = require('../../services/authService');
            
            for (const ref of pendingRefs) {
                // Cette fonction va verser l'argent au parrain et au filleul, 
                // puis marquer referralRewardPaid = true
                const res = await processReferralReward(userData?.referralCode, ref.uid);
                if (res.success) successCount++;
            }
            
            if (successCount > 0) {
                Alert.alert('Félicitations ! 🎁', `Vous avez reçu ${successCount * referralBonus} FCFA de bonus parrainage !`);
                await loadReferrals(); // Recharger les données pour mettre à jour l'affichage
            }
        } catch (err) {
            Alert.alert('Erreur', 'Impossible de réclamer les bonus pour le moment.');
        }
        setClaiming(false);
    };

    // Correction du Total Bonus: on ne compte que ceux qui ont été validés et payés
    const totalBonus = referrals.filter(r => r.referralRewardPaid).length * referralBonus;
    
    // Filleuls en attente de réclamation (Vérifiés mais non payés)
    const pendingReferralsCount = referrals.filter(r => r.isVerified && !r.referralRewardPaid).length;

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
                contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom, 20) + 40 }]}
                ListHeaderComponent={() => (
                    <>
                        {/* Illustration hero */}
                        <View style={styles.heroCard}>
                            <View style={styles.heroIconBg}>
                                <MaterialCommunityIcons name="gift" size={48} color={colors.accent} />
                            </View>
                            <Text style={styles.heroTitle}>Parrainez et gagnez !</Text>
                            <Text style={styles.heroSubtitle}>
                                Invitez vos amis sur TerangaJob. Vous gagnez {referralBonus} FCFA une fois que vous et votre ami êtes vérifiés.
                            </Text>
                        </View>

                        {/* Code de parrainage */}
                        <View style={styles.codeCard}>
                            <Text style={styles.codeLabel}>{i18n.t('profile.referralCode')}</Text>
                            <TouchableOpacity style={styles.codeRow} onPress={handleCopyCode} activeOpacity={0.7}>
                                <Text style={styles.codeText}>{userData?.referralCode || '---'}</Text>
                                <View style={styles.copyBtn}>
                                    <MaterialCommunityIcons name="content-copy" size={18} color={colors.primary} />
                                </View>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.shareBtn} onPress={handleShare}>
                                <MaterialCommunityIcons name="share-variant" size={20} color="#FFFFFF" />
                                <Text style={styles.shareBtnText}>Partager mon code</Text>
                            </TouchableOpacity>
                        </View>

                        {/* Bouton de réclamation manuel (S'il y a des récompenses prêtes) */}
                        {pendingReferralsCount > 0 && (
                            <TouchableOpacity 
                                style={[styles.shareBtn, { backgroundColor: colors.success, marginBottom: 20 }]} 
                                onPress={handleClaimBonus}
                                disabled={claiming}
                            >
                                {claiming ? (
                                    <ActivityIndicator color="#FFFFFF" />
                                ) : (
                                    <>
                                        <MaterialCommunityIcons name="gift-open" size={20} color="#FFFFFF" />
                                        <Text style={styles.shareBtnText}>
                                            Réclamer {pendingReferralsCount * referralBonus} F
                                        </Text>
                                    </>
                                )}
                            </TouchableOpacity>
                        )}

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
                                {item.isVerified ? 'Profil Vérifié' : 'Inscrit, en attente de vérification'}
                            </Text>
                        </View>
                        <View style={[styles.bonusTag, !item.referralRewardPaid && { backgroundColor: colors.surface }]}>
                            <Text style={[styles.bonusText, !item.referralRewardPaid && { color: colors.textLight }]}>
                                {item.referralRewardPaid ? `+${referralBonus} F` : `ATTENTE`}
                            </Text>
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

const getStyles = (colors, insets = { bottom: 0 }) => StyleSheet.create({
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
    shareBtnText: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },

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
});

export default ReferralScreen;
