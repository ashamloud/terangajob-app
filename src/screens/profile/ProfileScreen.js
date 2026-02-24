// ===========================================
// ProfileScreen.js — TerangaJob
// Profil utilisateur complet (public + privé)
// ===========================================

import React, { useState, useEffect } from 'react';
import {
    View, Text, StyleSheet, ScrollView, TouchableOpacity,
    ActivityIndicator, Alert, FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import colors from '../../constants/colors';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { getUserProfile } from '../../services/authService';
import { getReviewsForUser } from '../../services/reviewService';
import Avatar from '../../components/ui/Avatar';
import Rating from '../../components/ui/Rating';
import Badge from '../../components/ui/Badge';
import i18n from '../../i18n';

// ===========================================
// ÉCRAN PROFIL PRINCIPAL
// ===========================================
const ProfileScreen = ({ route, navigation }) => {
    const { userId } = route.params || {};
    const { userData, user, logout } = useAuth();
    const { isDark, toggleTheme, colors } = useTheme(); // On récupère les couleurs du thème
    const isOwnProfile = !userId || userId === user?.uid;
    const [profile, setProfile] = useState(isOwnProfile ? userData : null);
    const [reviews, setReviews] = useState([]);
    const [loading, setLoading] = useState(!isOwnProfile);
    const [reviewsLoading, setReviewsLoading] = useState(false);

    // On génère les styles dynamiquement
    const styles = getStyles(colors);

    // ===========================================
    // SOUS-COMPOSANTS (À l'intérieur pour accès à styles)
    // ===========================================

    const StatBox = ({ icon, value, label, color }) => (
        <View style={styles.statBox}>
            <View style={[styles.statIconBg, { backgroundColor: (color || colors.primary) + '15' }]}>
                <MaterialCommunityIcons name={icon} size={20} color={color || colors.primary} />
            </View>
            <Text style={styles.statValue}>{value}</Text>
            <Text style={styles.statLabel}>{label}</Text>
        </View>
    );

    const SectionHeader = ({ icon, title, actionLabel, onAction }) => (
        <View style={styles.sectionHeader}>
            <View style={styles.sectionHeaderLeft}>
                <MaterialCommunityIcons name={icon} size={18} color={colors.primary} />
                <Text style={styles.sectionTitle}>{title}</Text>
            </View>
            {actionLabel && (
                <TouchableOpacity onPress={onAction}>
                    <Text style={styles.sectionAction}>{actionLabel}</Text>
                </TouchableOpacity>
            )}
        </View>
    );

    const ProfileMenuItem = ({ icon, label, onPress, badge, danger, value }) => (
        <TouchableOpacity style={styles.menuItem} onPress={onPress} activeOpacity={0.7}>
            <View style={[styles.menuIconBg, danger && { backgroundColor: colors.error + '12' }]}>
                <MaterialCommunityIcons name={icon} size={20} color={danger ? colors.error : colors.primary} />
            </View>
            <Text style={[styles.menuLabel, danger && { color: colors.error }]}>{label}</Text>
            {badge && <Badge label={badge} variant="warning" size="sm" />}
            {value && <Text style={styles.menuValue}>{value}</Text>}
            <MaterialCommunityIcons name="chevron-right" size={18} color={colors.textLight} />
        </TouchableOpacity>
    );

    const ReviewCard = ({ review }) => {
        const formatDate = (timestamp) => {
            if (!timestamp) return '';
            const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
            const months = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];
            return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
        };

        return (
            <View style={styles.reviewCard}>
                <View style={styles.reviewHeader}>
                    <Avatar
                        firstName={review.reviewerName || 'U'}
                        size={36}
                    />
                    <View style={styles.reviewInfo}>
                        <Text style={styles.reviewerName}>{review.reviewerName || 'Utilisateur'}</Text>
                        <Text style={styles.reviewDate}>{formatDate(review.createdAt)}</Text>
                    </View>
                    <Rating value={review.rating} size={12} />
                </View>
                {review.comment ? (
                    <Text style={styles.reviewComment}>{review.comment}</Text>
                ) : null}
            </View>
        );
    };

    useEffect(() => {
        if (!isOwnProfile && userId) loadProfile();
    }, [userId]);

    useEffect(() => {
        if (isOwnProfile && userData) setProfile(userData);
    }, [userData]);

    useEffect(() => {
        const targetUid = isOwnProfile ? user?.uid : userId;
        if (targetUid) loadReviews(targetUid);
    }, [userId, user?.uid]);

    const loadProfile = async () => {
        setLoading(true);
        const result = await getUserProfile(userId);
        if (result.success) setProfile(result.user);
        setLoading(false);
    };

    const loadReviews = async (uid) => {
        setReviewsLoading(true);
        try {
            const result = await getReviewsForUser(uid);
            if (result.success) setReviews(result.reviews.slice(0, 5));
        } catch (e) {
            console.log('Avis non disponibles');
        }
        setReviewsLoading(false);
    };

    const handleLogout = () => {
        Alert.alert('Déconnexion', 'Voulez-vous vous déconnecter ?', [
            { text: 'Annuler', style: 'cancel' },
            { text: 'Déconnexion', style: 'destructive', onPress: logout },
        ]);
    };

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={colors.primary} />
            </View>
        );
    }

    if (!profile) return null;

    const levelConfig = {
        debutant: { label: 'Débutant', color: colors.textLight, icon: 'sprout' },
        confirme: { label: 'Confirmé', color: colors.accent, icon: 'star-half-full' },
        expert: { label: 'Expert', color: colors.primary, icon: 'star' },
        premium: { label: 'Premium', color: '#FFD700', icon: 'crown' },
    };
    const level = levelConfig[profile.level] || levelConfig.debutant;

    const roleLabels = {
        demandeur: 'Demandeur de services',
        travailleur: 'Prestataire de services',
        les_deux: 'Demandeur & Prestataire',
    };

    // Date d'inscription
    const memberSince = () => {
        if (!profile.createdAt) return 'Récemment';
        const date = profile.createdAt.toDate ? profile.createdAt.toDate() : new Date(profile.createdAt);
        const months = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
        return `Membre depuis ${months[date.getMonth()]} ${date.getFullYear()}`;
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <ScrollView showsVerticalScrollIndicator={false}>
                {/* ===== HEADER PROFIL ===== */}
                <View style={styles.profileHeader}>
                    {/* Barre de navigation */}
                    <View style={styles.navbar}>
                        {!isOwnProfile && (
                            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.navBtn}>
                                <MaterialCommunityIcons name="arrow-left" size={24} color={colors.textPrimary} />
                            </TouchableOpacity>
                        )}
                        <View style={{ flex: 1 }} />
                        {isOwnProfile && (
                            <TouchableOpacity
                                onPress={() => navigation.navigate('EditProfile')}
                                style={styles.navBtn}
                            >
                                <MaterialCommunityIcons name="pencil" size={20} color={colors.primary} />
                            </TouchableOpacity>
                        )}
                    </View>

                    {/* Avatar + Infos */}
                    <View style={styles.avatarSection}>
                        <View style={styles.avatarWrapper}>
                            <Avatar
                                photoURL={profile.photoURL}
                                firstName={profile.prenom}
                                lastName={profile.nom}
                                size={96}
                                isOnline={profile.isOnline}
                                showStatus={true}
                            />
                            {profile.isVerified && (
                                <View style={styles.verifiedBadge}>
                                    <MaterialCommunityIcons name="check-decagram" size={26} color={colors.verified} />
                                </View>
                            )}
                        </View>

                        <Text style={styles.name}>{profile.prenom} {profile.nom}</Text>

                        {/* Niveau */}
                        <View style={[styles.levelBadge, { backgroundColor: level.color + '18' }]}>
                            <MaterialCommunityIcons name={level.icon} size={14} color={level.color} />
                            <Text style={[styles.levelText, { color: level.color }]}>{level.label}</Text>
                        </View>

                        {/* Note */}
                        <View style={styles.ratingRow}>
                            <Rating value={profile.rating || 0} size={18} showValue />
                            <Text style={styles.reviewCount}>
                                ({profile.totalReviews || 0} avis)
                            </Text>
                        </View>

                        {/* Rôle */}
                        <View style={styles.roleTag}>
                            <MaterialCommunityIcons name="briefcase-outline" size={13} color={colors.textSecondary} />
                            <Text style={styles.roleText}>{roleLabels[profile.role] || 'Utilisateur'}</Text>
                        </View>

                        {/* Localisation */}
                        <View style={styles.locationRow}>
                            <MaterialCommunityIcons name="map-marker-outline" size={14} color={colors.textLight} />
                            <Text style={styles.locationText}>
                                {[profile.ville, profile.region].filter(Boolean).join(', ') || 'Sénégal'}
                            </Text>
                        </View>

                        {/* Membre depuis */}
                        <Text style={styles.memberSince}>{memberSince()}</Text>
                    </View>
                </View>

                {/* ===== STATISTIQUES ===== */}
                <View style={styles.statsCard}>
                    <StatBox icon="clipboard-check" value={profile.completedTasks || 0} label="Tâches" color={colors.success} />
                    <View style={styles.statDivider} />
                    <StatBox icon="star" value={(profile.rating || 0).toFixed(1)} label="Note" color={colors.accent} />
                    <View style={styles.statDivider} />
                    <StatBox icon="account-group" value={profile.totalReviews || 0} label="Avis" color={colors.info} />
                    {isOwnProfile && (
                        <>
                            <View style={styles.statDivider} />
                            <StatBox
                                icon="wallet"
                                value={`${(profile.walletBalance || 0).toLocaleString()}`}
                                label="FCFA"
                                color={colors.primary}
                            />
                        </>
                    )}
                </View>

                {/* ===== BIO / DESCRIPTION ===== */}
                {profile.bio ? (
                    <View style={styles.card}>
                        <SectionHeader icon="text" title="À propos" />
                        <Text style={styles.bioText}>{profile.bio}</Text>
                    </View>
                ) : isOwnProfile ? (
                    <TouchableOpacity
                        style={styles.addBioCard}
                        onPress={() => navigation.navigate('EditProfile')}
                    >
                        <MaterialCommunityIcons name="plus-circle-outline" size={24} color={colors.primary} />
                        <Text style={styles.addBioText}>Ajouter une bio pour vous présenter</Text>
                    </TouchableOpacity>
                ) : null}

                {/* ===== COMPÉTENCES ===== */}
                {profile.skills && profile.skills.length > 0 && (
                    <View style={styles.card}>
                        <SectionHeader icon="tools" title="Compétences" />
                        <View style={styles.skillsGrid}>
                            {profile.skills.map((skill, i) => (
                                <View key={i} style={styles.skillTag}>
                                    <Text style={styles.skillText}>{skill}</Text>
                                </View>
                            ))}
                        </View>
                    </View>
                )}

                {/* ===== AVIS REÇUS ===== */}
                <View style={styles.card}>
                    <SectionHeader
                        icon="comment-text-multiple"
                        title={`Avis (${profile.totalReviews || 0})`}
                    />
                    {reviewsLoading ? (
                        <ActivityIndicator color={colors.primary} style={{ paddingVertical: 20 }} />
                    ) : reviews.length > 0 ? (
                        reviews.map((review) => (
                            <ReviewCard key={review.id} review={review} />
                        ))
                    ) : (
                        <View style={styles.emptySection}>
                            <MaterialCommunityIcons name="comment-outline" size={36} color={colors.textLight} />
                            <Text style={styles.emptyText}>Aucun avis pour le moment</Text>
                        </View>
                    )}
                </View>

                {/* ===== MENU MON COMPTE (propre profil) ===== */}
                {isOwnProfile && (
                    <View style={styles.menuSection}>
                        <Text style={styles.menuSectionTitle}>MON COMPTE</Text>
                        <ProfileMenuItem
                            icon="account-edit"
                            label="Modifier le profil"
                            onPress={() => navigation.navigate('EditProfile')}
                        />
                        <ProfileMenuItem
                            icon="clipboard-list-outline"
                            label="Mes tâches"
                            onPress={() => navigation.navigate('MyTasks')}
                        />
                        <ProfileMenuItem
                            icon="shield-check"
                            label="Vérification d'identité"
                            onPress={() => navigation.navigate('Verification')}
                            badge={!profile.isVerified ? 'À vérifier' : null}
                            value={profile.isVerified ? 'Vérifié ✓' : null}
                        />
                        <ProfileMenuItem
                            icon="wallet"
                            label="Mon portefeuille"
                            onPress={() => navigation.navigate('Wallet')}
                            value={`${(profile.walletBalance || 0).toLocaleString()} F`}
                        />
                        <ProfileMenuItem
                            icon="bell-outline"
                            label="Notifications"
                            onPress={() => navigation.navigate('Notifications')}
                        />
                        <ProfileMenuItem
                            icon="gift-outline"
                            label={i18n.t('profile.referral')}
                            badge="Indisponible"
                            onPress={() => Alert.alert('Information', 'Le système de parrainage est temporairement suspendu.')}
                        />
                        <ProfileMenuItem
                            icon={isDark ? 'weather-sunny' : 'weather-night'}
                            label={isDark ? 'Mode clair' : 'Mode sombre'}
                            onPress={toggleTheme}
                        />
                    </View>
                )}

                {/* ===== INFORMATIONS ===== */}
                {isOwnProfile && (
                    <View style={styles.menuSection}>
                        <Text style={styles.menuSectionTitle}>INFORMATIONS</Text>
                        <ProfileMenuItem
                            icon="information-outline"
                            label="À propos de TerangaJob"
                            onPress={() => Alert.alert('TerangaJob', 'Version 1.0.0\nMarketplace de services au Sénégal 🇸🇳')}
                        />
                        <ProfileMenuItem
                            icon="file-document-outline"
                            label="Conditions d'utilisation"
                            onPress={() => { }}
                        />
                        <ProfileMenuItem
                            icon="shield-lock-outline"
                            label="Politique de confidentialité"
                            onPress={() => { }}
                        />
                        <ProfileMenuItem
                            icon="help-circle-outline"
                            label="Centre d'aide"
                            onPress={() => { }}
                        />
                    </View>
                )}

                {/* ===== BOUTON DÉCONNEXION ===== */}
                {isOwnProfile && (
                    <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
                        <MaterialCommunityIcons name="logout" size={20} color={colors.error} />
                        <Text style={styles.logoutText}>Déconnexion</Text>
                    </TouchableOpacity>
                )}

                {/* ===== CONTACT (profil externe) ===== */}
                {!isOwnProfile && (
                    <View style={styles.externalActions}>
                        <TouchableOpacity
                            style={styles.contactBtn}
                            onPress={() => navigation.navigate('Chat', {
                                otherUserId: profile.uid,
                                otherUserName: `${profile.prenom} ${profile.nom}`,
                            })}
                        >
                            <MaterialCommunityIcons name="message-text" size={20} color="#FFFFFF" />
                            <Text style={styles.contactBtnText}>Envoyer un message</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={styles.reportBtn}
                            onPress={() => navigation.navigate('Report', {
                                targetId: profile.uid,
                                targetType: 'user',
                                targetName: `${profile.prenom} ${profile.nom}`,
                            })}
                        >
                            <MaterialCommunityIcons name="flag-outline" size={18} color={colors.error} />
                            <Text style={styles.reportBtnText}>Signaler ce profil</Text>
                        </TouchableOpacity>
                    </View>
                )}

                {/* Espacement bas */}
                <View style={{ height: 100 }} />
            </ScrollView>
        </SafeAreaView>
    );
};

// ===========================================
// STYLES DYNAMIQUES
// ===========================================
const getStyles = (colors) => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },

    // Profile Header
    profileHeader: { backgroundColor: colors.white, paddingBottom: 20 },
    navbar: {
        flexDirection: 'row', alignItems: 'center',
        paddingHorizontal: 12, paddingTop: 4, paddingBottom: 8,
    },
    navBtn: {
        width: 40, height: 40, borderRadius: 20,
        backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center',
    },
    avatarSection: { alignItems: 'center', paddingHorizontal: 20 },
    avatarWrapper: { position: 'relative', marginBottom: 14 },
    verifiedBadge: {
        position: 'absolute', bottom: 2, right: 2,
        backgroundColor: colors.white, borderRadius: 14, padding: 1,
    },
    name: { fontSize: 24, fontWeight: '800', color: colors.textPrimary, marginBottom: 6 },
    levelBadge: {
        flexDirection: 'row', alignItems: 'center', gap: 5,
        paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20, marginBottom: 10,
    },
    levelText: { fontSize: 12, fontWeight: '700' },
    ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
    reviewCount: { fontSize: 13, color: colors.textSecondary },
    roleTag: {
        flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 6,
    },
    roleText: { fontSize: 13, color: colors.textSecondary },
    locationRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 4 },
    locationText: { fontSize: 13, color: colors.textLight },
    memberSince: { fontSize: 12, color: colors.textLight, marginTop: 4 },

    // Stats
    statsCard: {
        flexDirection: 'row', backgroundColor: colors.white,
        marginTop: 8, paddingVertical: 18, marginHorizontal: 0,
    },
    statBox: { flex: 1, alignItems: 'center', gap: 6 },
    statIconBg: {
        width: 36, height: 36, borderRadius: 18,
        alignItems: 'center', justifyContent: 'center',
    },
    statDivider: { width: 1, backgroundColor: colors.divider, marginVertical: 4 },
    statValue: { fontSize: 17, fontWeight: '800', color: colors.textPrimary },
    statLabel: { fontSize: 11, color: colors.textSecondary, fontWeight: '500' },

    // Cards
    card: {
        backgroundColor: colors.white, marginTop: 8,
        paddingHorizontal: 16, paddingVertical: 16,
    },
    sectionHeader: {
        flexDirection: 'row', alignItems: 'center',
        justifyContent: 'space-between', marginBottom: 12,
    },
    sectionHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    sectionTitle: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
    sectionAction: { fontSize: 13, fontWeight: '600', color: colors.primary },

    // Bio
    bioText: { fontSize: 14, color: colors.textSecondary, lineHeight: 22 },
    addBioCard: {
        flexDirection: 'row', alignItems: 'center', gap: 12,
        backgroundColor: colors.primarySurface, marginTop: 8,
        paddingHorizontal: 16, paddingVertical: 16, borderRadius: 0,
    },
    addBioText: { fontSize: 14, color: colors.primary, fontWeight: '500' },

    // Skills
    skillsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    skillTag: {
        backgroundColor: colors.primarySurface, paddingHorizontal: 14,
        paddingVertical: 7, borderRadius: 20,
    },
    skillText: { fontSize: 13, fontWeight: '600', color: colors.primary },

    // Reviews
    reviewCard: {
        paddingVertical: 14, borderBottomWidth: 1,
        borderBottomColor: colors.divider,
    },
    reviewHeader: {
        flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8,
    },
    reviewInfo: { flex: 1 },
    reviewerName: { fontSize: 14, fontWeight: '600', color: colors.textPrimary },
    reviewDate: { fontSize: 11, color: colors.textLight, marginTop: 1 },
    reviewComment: { fontSize: 14, color: colors.textSecondary, lineHeight: 20, marginLeft: 46 },
    emptySection: { alignItems: 'center', paddingVertical: 24, gap: 8 },
    emptyText: { fontSize: 14, color: colors.textLight },

    // Menu
    menuSection: { backgroundColor: colors.white, marginTop: 8 },
    menuSectionTitle: {
        fontSize: 12, fontWeight: '700', color: colors.textSecondary,
        letterSpacing: 0.8, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8,
    },
    menuItem: {
        flexDirection: 'row', alignItems: 'center', gap: 12,
        paddingHorizontal: 16, paddingVertical: 14,
        borderBottomWidth: 1, borderBottomColor: colors.divider,
    },
    menuIconBg: {
        width: 36, height: 36, borderRadius: 10,
        backgroundColor: colors.primarySurface,
        alignItems: 'center', justifyContent: 'center',
    },
    menuLabel: { flex: 1, fontSize: 15, color: colors.textPrimary },
    menuValue: { fontSize: 13, color: colors.textSecondary, fontWeight: '500' },

    // Logout
    logoutBtn: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        gap: 8, marginTop: 16, marginHorizontal: 16,
        paddingVertical: 14, borderRadius: 14,
        borderWidth: 1.5, borderColor: colors.error + '40',
        backgroundColor: colors.error + '08',
    },
    logoutText: { fontSize: 15, fontWeight: '700', color: colors.error },

    // External profile actions
    externalActions: { padding: 16, marginTop: 8 },
    contactBtn: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        gap: 8, backgroundColor: colors.primary, paddingVertical: 16,
        borderRadius: 14, shadowColor: colors.primary, shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2, shadowRadius: 8, elevation: 4,
    },
    contactBtnText: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },
    reportBtn: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        gap: 6, marginTop: 10, paddingVertical: 12, borderRadius: 12,
        borderWidth: 1.5, borderColor: colors.error + '30',
        backgroundColor: colors.urgentBackground,
    },
    reportBtnText: { fontSize: 14, fontWeight: '600', color: colors.error },
});

export default ProfileScreen;
