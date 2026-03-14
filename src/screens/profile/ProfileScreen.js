// ===========================================
// ProfileScreen.js — TerangaJob
// Profil utilisateur complet (public + privé)
// ===========================================

import React, { useState, useEffect } from 'react';
import {
    View, Text, StyleSheet, ScrollView, TouchableOpacity,
    ActivityIndicator, Alert, FlatList, Platform, useWindowDimensions,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { logout, getUserProfilePublic } from '../../services/authService';
import { getReviewsForUser } from '../../services/reviewService';
import Avatar from '../../components/ui/Avatar';
import Rating from '../../components/ui/Rating';
import Badge from '../../components/ui/Badge';
import i18n from '../../i18n';
import { notifyUser } from '../../services/notificationService';
import { registerForPushNotifications } from '../../services/pushService';

// ===========================================
// ÉCRAN PROFIL PRINCIPAL
// ===========================================
const ProfileScreen = ({ route, navigation }) => {
    const { userId } = route.params || {};
    const { userData, user, logout } = useAuth();
    const { isDark, toggleTheme, colors } = useTheme();
    const insets = useSafeAreaInsets();
    const isOwnProfile = !userId || userId === user?.uid;
    const [profile, setProfile] = useState(isOwnProfile ? userData : null);
    const [reviews, setReviews] = useState([]);
    const [loading, setLoading] = useState(!isOwnProfile);
    const [reviewsLoading, setReviewsLoading] = useState(false);

    // On génère les styles dynamiquement
    const styles = getStyles(colors, insets);
    const { width } = useWindowDimensions();
    const isDesktopWeb = Platform.OS === 'web' && width > 768;
    const Container = isDesktopWeb ? View : SafeAreaView;
    const containerProps = isDesktopWeb ? {} : { edges: ['top'] };

    // ===========================================
    // SOUS-COMPOSANTS (À l'intérieur pour accès à styles)
    // ===========================================

    const StatBox = ({ icon, value, label, color }) => (
        <View style={styles.statBox}>
            <View style={[styles.statIconBg, { backgroundColor: (color || colors.primary) + '15' }]}>
                <MaterialCommunityIcons name={icon} size={20} color={color || colors.primary} />
            </View>
            <Text style={styles.statValue}>{value}</Text>
            <Text
                style={styles.statLabel}
                numberOfLines={1}
                adjustsFontSizeToFit
            >{label}</Text>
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
            <Text style={[styles.menuLabel, danger && { color: colors.error }]} numberOfLines={2}>
                {label}
            </Text>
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
                <TouchableOpacity
                    style={styles.reviewHeader}
                    onPress={() => {
                        if (review.reviewerId) {
                            navigation.push('PublicProfile', { userId: review.reviewerId });
                        }
                    }}
                >
                    <Avatar
                        photoURL={review.reviewerPhotoURL}
                        firstName={review.reviewerName || 'U'}
                        size={36}
                    />
                    <View style={styles.reviewInfo}>
                        <Text style={styles.reviewerName}>
                            {review.reviewerName && review.reviewerName !== 'Utilisateur' ? review.reviewerName : 'Utilisateur TerangaJob'}
                        </Text>
                        <Text style={styles.reviewDate}>{formatDate(review.createdAt)}</Text>
                    </View>
                    <Rating value={review.rating || 0} size={14} showValue={false} />
                </TouchableOpacity>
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
        const result = await getUserProfilePublic(userId);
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
            { text: 'Déconnexion', style: 'destructive', onPress: handleLogoutConfirmed },
        ]);
    };

    const handleLogoutConfirmed = async () => {
        await logout();
    };

    const handleTestNotification = async () => {
        if (!user?.uid) return;
        setLoading(true);
        try {
            await notifyUser(
                user.uid,
                'system',
                'Test de Notification 🔔',
                'Ceci est un test pour vérifier si vos notifications fonctionnent correctement.',
                { type: 'test' }
            );
            Alert.alert('Succès', 'Une notification de test a été envoyée. Si vous ne la recevez pas, vérifiez les paramètres de votre téléphone.');
        } catch (error) {
            Alert.alert('Erreur', 'Impossible d\'envoyer la notification de test.');
        }
        setLoading(false);
    };

    const handleRefreshToken = async () => {
        if (!user?.uid) return;
        setLoading(true);
        try {
            const result = await registerForPushNotifications(user.uid);
            if (result.success) {
                Alert.alert('Succès', 'Votre jeton de notification a été mis à jour.');
            } else {
                Alert.alert('Info', 'La récupération du jeton a échoué (Simulator ? Permissions refusées ?)');
            }
        } catch (error) {
            Alert.alert('Erreur', error.message);
        }
        setLoading(false);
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
        debutant: { label: i18n.t('profile.level.debutant'), color: colors.textLight, icon: 'sprout' },
        confirme: { label: i18n.t('profile.level.confirme'), color: colors.accent, icon: 'star-half-full' },
        expert: { label: i18n.t('profile.level.expert'), color: colors.primary, icon: 'star' },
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
        <Container style={[styles.container, isDesktopWeb && { backgroundColor: 'transparent' }]} {...containerProps}>
            <ScrollView showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 20) + 40 }}>
                <View style={styles.profileHeader}>
                    {/* Cover Banner */}
                    <View style={styles.coverBanner}>
                        {/* Barre de navigation incrustée dans le banner */}
                        <View style={styles.navbar}>
                            {!isOwnProfile && (
                                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.navBtnWrapper}>
                                    <View style={styles.navBtnOverlay}>
                                        <MaterialCommunityIcons name="arrow-left" size={24} color="#FFFFFF" />
                                    </View>
                                </TouchableOpacity>
                            )}
                            <View style={{ flex: 1 }} />
                            {isOwnProfile && (
                                <TouchableOpacity onPress={() => navigation.navigate('EditProfile')} style={styles.navBtnWrapper}>
                                    <View style={styles.navBtnOverlay}>
                                        <MaterialCommunityIcons name="pencil" size={20} color="#FFFFFF" />
                                    </View>
                                </TouchableOpacity>
                            )}
                        </View>
                    </View>

                    {/* Avatar Overlapping */}
                    <View style={styles.avatarContainer}>
                        <View style={styles.avatarWrapperWithShadow}>
                            <Avatar
                                photoURL={profile.photoURL}
                                firstName={profile.prenom}
                                lastName={profile.nom}
                                size={100}
                                isOnline={profile.isOnline}
                                showStatus={true}
                            />
                            {profile.isVerified && (
                                <View style={styles.verifiedBadgeLarge}>
                                    <MaterialCommunityIcons name="check-decagram" size={28} color={colors.verified} />
                                </View>
                            )}
                        </View>
                    </View>

                    {/* Infos centrees */}
                    <View style={styles.infoSection}>
                        <Text style={styles.name}>{profile.prenom} {profile.nom}</Text>

                        {/* Note & Avis */}
                        <View style={styles.ratingRow}>
                            <Rating value={profile.rating || 0} size={16} showValue />
                            <Text style={styles.reviewCount}>({profile.totalReviews || 0} avis)</Text>
                        </View>

                        {/* Rôle */}
                        <View style={styles.roleTag}>
                            <MaterialCommunityIcons name="briefcase-outline" size={14} color={colors.textSecondary} />
                            <Text style={styles.roleText}>{roleLabels[profile.role] || 'Utilisateur'}</Text>
                        </View>

                        {/* Niveau & Localisation sur la même ligne */}
                        <View style={styles.metaRow}>
                            <View style={[styles.levelBadge, { backgroundColor: level.color + '15' }]}>
                                <MaterialCommunityIcons name={level.icon} size={14} color={level.color} />
                                <Text style={[styles.levelText, { color: level.color }]}>{level.label}</Text>
                            </View>

                            <View style={styles.locationContainer}>
                                <MaterialCommunityIcons name="map-marker-outline" size={14} color={colors.textLight} />
                                <Text style={styles.locationText}>
                                    {[profile.ville, profile.region].filter(Boolean).join(', ') || 'Sénégal'}
                                </Text>
                            </View>
                        </View>

                        <Text style={styles.memberSince}>{memberSince()}</Text>
                    </View>
                </View>

                {/* ===== STATISTIQUES ===== */}
                <View style={styles.statsCard}>
                    <StatBox icon="clipboard-check" value={profile.completedTasks || 0} label="Tâches" color={colors.success} />
                    <View style={styles.statDivider} />
                    <StatBox icon="heart" value={profile.likesCount || 0} label={i18n.t('profile.stats.likes')} color={colors.error} />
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

                {/* ===== ACTIONS RAPIDES (propre profil) ===== */}
                {isOwnProfile && (
                    <View style={styles.menuSection}>
                        <Text style={styles.menuSectionTitle}>ACTIVITÉ</Text>
                        <ProfileMenuItem
                            icon="clock-fast"
                            label="Tâches en cours"
                            onPress={() => navigation.navigate('MyTasks', { initialTab: 'ongoing' })}
                            badge={profile.ongoingTasksCount > 0 ? profile.ongoingTasksCount : null}
                        />
                        <ProfileMenuItem
                            icon="clipboard-list-outline"
                            label="Historique des tâches"
                            onPress={() => navigation.navigate('MyTasks', { initialTab: 'mine' })}
                        />
                        <ProfileMenuItem
                            icon="heart-outline"
                            label="Mes Favoris"
                            onPress={() => navigation.navigate('Favorites')}
                        />
                        <ProfileMenuItem
                            icon="wallet-outline"
                            label="Mon portefeuille"
                            onPress={() => navigation.navigate('Wallet')}
                            value={`${(profile.walletBalance || 0).toLocaleString()} F`}
                        />
                        <ProfileMenuItem
                            icon="cog-outline"
                            label="Paramètres & Compte"
                            onPress={() => navigation.navigate('Settings')}
                        />
                    </View>
                )}

                {/* ===== DIAGNOSTIC (Debug only) ===== */}
                {isOwnProfile && user?.email === 'ashamloud@gmail.com' && (
                    <View style={styles.menuSection}>
                        <Text style={styles.menuSectionTitle}>DIAGNOSTIC NOTIFICATIONS</Text>
                        <View style={styles.debugCard}>
                            <Text style={styles.debugText}>
                                État du token : {profile.pushToken ? '✅ Enregistré' : '❌ Manquant'}
                            </Text>
                            <View style={styles.debugActions}>
                                <TouchableOpacity style={styles.debugBtn} onPress={handleTestNotification}>
                                    <Text style={styles.debugBtnText}>Tester</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[styles.debugBtn, { backgroundColor: colors.surface }]}
                                    onPress={handleRefreshToken}
                                >
                                    <Text style={[styles.debugBtnText, { color: colors.textPrimary }]}>Rafraîchir Token</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </View>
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
                <View style={{ height: Math.max(insets.bottom, 20) + 80 }} />
            </ScrollView>
        </Container>
    );
};

// ===========================================
// STYLES DYNAMIQUES
// ===========================================
const getStyles = (colors, insets = { bottom: 0 }) => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },

    // Profile Header
    profileHeader: {
        backgroundColor: colors.background,
        paddingBottom: 20,
        marginBottom: 8,
    },
    coverBanner: {
        backgroundColor: colors.primary,
        height: 100,
        width: '100%',
        paddingTop: Math.max(insets.top, 10),
    },
    navbar: {
        flexDirection: 'row', alignItems: 'center',
        paddingHorizontal: 16, paddingTop: 6,
    },
    navBtnWrapper: { padding: 4 },
    navBtnOverlay: {
        width: 38, height: 38, borderRadius: 19,
        backgroundColor: 'rgba(255,255,255,0.2)',
        alignItems: 'center', justifyContent: 'center',
    },
    avatarContainer: {
        alignItems: 'center',
        marginTop: -50,
    },
    avatarWrapperWithShadow: {
        position: 'relative',
        borderRadius: 50,
        backgroundColor: colors.background,
        padding: 4,
    },
    verifiedBadgeLarge: {
        position: 'absolute', bottom: 0, right: 0,
        backgroundColor: colors.background, borderRadius: 16, padding: 2,
    },
    infoSection: {
        alignItems: 'center', paddingHorizontal: 20, paddingTop: 12,
    },
    name: { fontSize: 22, fontWeight: '800', color: colors.textPrimary, marginBottom: 4 },
    ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
    reviewCount: { fontSize: 13, color: colors.textSecondary },
    roleTag: {
        flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 12,
        backgroundColor: colors.surface, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20,
    },
    roleText: { fontSize: 13, fontWeight: '600', color: colors.textSecondary },
    metaRow: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, flexWrap: 'wrap',
    },
    levelBadge: {
        flexDirection: 'row', alignItems: 'center', gap: 4,
        paddingHorizontal: 10, paddingVertical: 5, borderRadius: 14,
    },
    levelText: { fontSize: 12, fontWeight: '700' },
    locationContainer: {
        flexDirection: 'row', alignItems: 'center', gap: 4,
    },
    locationText: { fontSize: 13, color: colors.textLight },
    memberSince: { fontSize: 12, color: colors.textLight, marginTop: 12 },

    // Stats
    statsCard: {
        flexDirection: 'row', backgroundColor: colors.background,
        paddingVertical: 16, marginHorizontal: 16,
        borderRadius: 16,
        borderWidth: 1, borderColor: colors.divider,
        marginBottom: 8,
    },
    statBox: { flex: 1, alignItems: 'center', gap: 5 },
    statIconBg: {
        width: 36, height: 36, borderRadius: 18,
        alignItems: 'center', justifyContent: 'center',
    },
    statDivider: { width: 1, backgroundColor: colors.divider, marginVertical: 4 },
    statValue: { fontSize: 17, fontWeight: '800', color: colors.textPrimary },
    statLabel: { fontSize: 11, color: colors.textSecondary, fontWeight: '500' },

    // Cards
    card: {
        backgroundColor: colors.background, marginTop: 8,
        paddingHorizontal: 16, paddingVertical: 18,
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
        backgroundColor: colors.primarySurface, marginTop: 8, marginHorizontal: 16,
        paddingHorizontal: 16, paddingVertical: 16, borderRadius: 16,
    },
    addBioText: { flex: 1, fontSize: 14, color: colors.primary, fontWeight: '600' },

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
    reviewerName: { fontSize: 16, fontWeight: '700', color: colors.textPrimary },
    reviewDate: { fontSize: 12, color: colors.textLight, marginTop: 2 },
    reviewComment: { fontSize: 14, color: colors.textSecondary, lineHeight: 20, marginLeft: 46 },
    emptySection: { alignItems: 'center', paddingVertical: 24, gap: 8 },
    emptyText: { fontSize: 14, color: colors.textLight },

    // Menu
    menuSection: { backgroundColor: colors.card, marginTop: 8 },
    menuSectionTitle: {
        fontSize: 12, fontWeight: '700', color: colors.textLight,
        letterSpacing: 0.5, paddingHorizontal: 20, paddingTop: 18, paddingBottom: 10,
        textTransform: 'uppercase',
    },
    menuItem: {
        flexDirection: 'row', alignItems: 'center', gap: 14,
        paddingHorizontal: 20, paddingVertical: 14,
        borderBottomWidth: 1, borderBottomColor: colors.divider,
    },
    menuIconBg: {
        width: 38, height: 38, borderRadius: 12,
        backgroundColor: colors.primarySurface,
        alignItems: 'center', justifyContent: 'center',
    },
    menuLabel: { flex: 1, fontSize: 14, fontWeight: '500', color: colors.textPrimary },
    menuValue: { fontSize: 13, color: colors.textSecondary, fontWeight: '500' },

    // Logout
    logoutBtn: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        gap: 8, marginTop: 16, marginHorizontal: 16,
        paddingVertical: 14, borderRadius: 14,
        borderWidth: 1, borderColor: colors.error + '30',
    },
    logoutText: { fontSize: 15, fontWeight: '700', color: colors.error },

    // External profile actions
    externalActions: { padding: 16, marginTop: 8 },
    contactBtn: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        gap: 8, backgroundColor: colors.primary, paddingVertical: 16,
        borderRadius: 28,
    },
    contactBtnText: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },
    reportBtn: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        gap: 6, marginTop: 10, paddingVertical: 12, borderRadius: 14,
        borderWidth: 1, borderColor: colors.error + '20',
    },
    reportBtnText: { fontSize: 14, fontWeight: '600', color: colors.error },

    // Debug Notification
    debugCard: {
        paddingHorizontal: 20, paddingBottom: 20, gap: 12,
    },
    debugText: { fontSize: 13, color: colors.textSecondary },
    debugActions: { flexDirection: 'row', gap: 10 },
    debugBtn: {
        flex: 1, backgroundColor: colors.primary, paddingVertical: 10,
        borderRadius: 14, alignItems: 'center',
    },
    debugBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
});

export default ProfileScreen;
