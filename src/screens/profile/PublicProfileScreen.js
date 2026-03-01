// ===========================================
// PublicProfileScreen — TerangaJob
// Profil d'un utilisateur visible par les autres
// ===========================================

import React, { useState, useEffect, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    ActivityIndicator,
    Alert,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';
import Avatar from '../../components/ui/Avatar';
import Badge from '../../components/ui/Badge';
import Card from '../../components/ui/Card';
import Rating from '../../components/ui/Rating';
import TaskCard from '../../components/TaskCard';
import i18n from '../../i18n';
import { useAuth } from '../../contexts/AuthContext';
import { getUserProfilePublic, toggleLikeProfile, checkIfLiked } from '../../services/authService';
import { getReviewsForUser } from '../../services/reviewService';
import { getMyTasks } from '../../services/taskService';
import { getOrCreateConversation } from '../../services/messageService';
import { formatDate } from '../../utils/formatters';

const PublicProfileScreen = ({ route, navigation }) => {
    const { userId } = route.params;
    const { colors } = useTheme();
    const insets = useSafeAreaInsets();
    const { user: currentUser } = useAuth();
    const [user, setUser] = useState(null);
    const [isLiked, setIsLiked] = useState(false);
    const [likesCount, setLikesCount] = useState(0);
    const [reviews, setReviews] = useState([]);
    const [postedTasks, setPostedTasks] = useState([]);
    const [completedTasksCount, setCompletedTasksCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [liking, setLiking] = useState(false);
    const [startingChat, setStartingChat] = useState(false);

    // Debug pour la visibilité du bouton like
    useEffect(() => {
        console.log('[PublicProfileScreen] States:', {
            hasCurrentUser: !!currentUser,
            currentUserId: currentUser?.uid,
            targetUserId: userId,
            isSameUser: currentUser?.uid === userId,
            isLiked,
            likesCount
        });
    }, [currentUser, userId, isLiked, likesCount]);

    const styles = getStyles(colors, insets);

    const loadProfileData = useCallback(async () => {
        setLoading(true);
        try {
            const [profileRes, reviewsRes, tasksRes] = await Promise.all([
                getUserProfilePublic(userId),
                getReviewsForUser(userId, 5),
                getMyTasks(userId)
            ]);

            if (profileRes.success) {
                setUser(profileRes.user);
                setLikesCount(profileRes.user.likesCount || 0);
            }

            if (currentUser) {
                const likedRes = await checkIfLiked(currentUser.uid, userId);
                if (likedRes.success) {
                    setIsLiked(likedRes.liked);
                }
            }

            if (reviewsRes.success) {
                setReviews(reviewsRes.reviews);
            }

            if (tasksRes.success) {
                setPostedTasks(tasksRes.tasks.filter(t => t.status === 'open'));
                const completed = tasksRes.tasks.filter(t => t.status === 'completed').length;
                setCompletedTasksCount(completed);
            }
        } catch (error) {
            console.error('Erreur chargement profil public:', error);
        } finally {
            setLoading(false);
        }
    }, [userId, currentUser?.uid]);

    useEffect(() => {
        loadProfileData();
    }, [loadProfileData]);

    const handleLike = async () => {
        if (!currentUser || currentUser.uid === userId || liking) return;

        setLiking(true);
        const newIsLiked = !isLiked;

        // Optimistic UI
        setIsLiked(newIsLiked);
        setLikesCount(prev => newIsLiked ? prev + 1 : Math.max(0, prev - 1));

        const result = await toggleLikeProfile(currentUser.uid, userId);
        if (!result.success) {
            // Rollback
            setIsLiked(!newIsLiked);
            setLikesCount(prev => !newIsLiked ? prev + 1 : Math.max(0, prev - 1));
        }
        setLiking(false);
    };

    if (loading) {
        return (
            <View style={[styles.container, styles.centered]}>
                <ActivityIndicator size="large" color={colors.primary} />
            </View>
        );
    }

    if (!user) {
        return (
            <View style={[styles.container, styles.centered]}>
                <MaterialCommunityIcons name="account-off-outline" size={60} color={colors.textLight} />
                <Text style={styles.errorText}>Utilisateur non trouvé</Text>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Text style={styles.backButtonText}>{i18n.t('common.back')}</Text>
                </TouchableOpacity>
            </View>
        );
    }

    return (
        <SafeAreaView style={styles.container}>


            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.scrollContent, { paddingBottom: Math.max(insets.bottom, 20) + 40 }]}>
                {/* Cover Banner (Now scrolls with page) */}
                <View style={[styles.coverBanner, { height: 140, paddingTop: insets.top || 10 }]}>
                    <View style={styles.header}>
                        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.navBtnWrapper}>
                            <View style={styles.navBtnOverlay}>
                                <MaterialCommunityIcons name="arrow-left" size={24} color="#FFFFFF" />
                            </View>
                        </TouchableOpacity>
                        <View style={styles.titleContainer}>
                            <Text style={styles.headerTitle} numberOfLines={1}>{i18n.t('publicProfile.title')}</Text>
                        </View>
                        <View style={{ width: 44 }} />
                    </View>
                </View>
                {/* Profile Top Section - Overlapping Avatar */}
                <View style={styles.avatarContainer}>
                    <View style={styles.avatarWrapperWithShadow}>
                        <Avatar
                            photoURL={user.photoURL}
                            firstName={user.prenom}
                            lastName={user.nom}
                            size={100}
                        />
                        {user.isVerified && (
                            <View style={styles.verifiedBadgeLarge}>
                                <MaterialCommunityIcons name="check-decagram" size={28} color={colors.verified || '#10B981'} />
                            </View>
                        )}
                    </View>
                </View>

                {/* Info Section */}
                <View style={styles.infoSection}>
                    <Text style={styles.userName}>{user.prenom} {user.nom}</Text>

                    <View style={styles.badgeRow}>
                        <Badge
                            label={i18n.t(`profile.level.${user.level || 'debutant'}`)}
                            variant="primary"
                            size="sm"
                        />
                    </View>

                    <View style={styles.locationContainer}>
                        <MaterialCommunityIcons name="map-marker-outline" size={14} color={colors.textLight} />
                        <Text style={styles.locationText}>
                            {[user.zone, user.ville || user.city, user.region].filter(Boolean).join(', ') || 'Sénégal'}
                        </Text>
                    </View>
                </View>

                {/* Stats Section */}
                <Card style={styles.statsCard}>
                    <View style={styles.statItem}>
                        <Text style={styles.statValue}>{likesCount}</Text>
                        <MaterialCommunityIcons name="heart" size={12} color={colors.error} />
                        <Text
                            style={styles.statLabel}
                            numberOfLines={1}
                            adjustsFontSizeToFit
                        >{i18n.t('profile.stats.likes')}</Text>
                    </View>
                    <View style={styles.statDivider} />
                    <View style={styles.statItem}>
                        <Text style={styles.statValue}>{user.rating || 0}</Text>
                        <Rating rating={user.rating || 0} size={12} showValue={false} />
                        <Text
                            style={styles.statLabel}
                            numberOfLines={1}
                            adjustsFontSizeToFit
                        >{i18n.t('profile.stats.rating')}</Text>
                    </View>
                    <View style={styles.statDivider} />
                    <View style={styles.statItem}>
                        <Text style={styles.statValue}>{completedTasksCount}</Text>
                        <Text
                            style={styles.statLabel}
                            numberOfLines={1}
                            adjustsFontSizeToFit
                        >{i18n.t('profile.stats.tasksCompleted')}</Text>
                    </View>
                    <View style={styles.statDivider} />
                    <View style={styles.statItem}>
                        <Text style={styles.statValue}>{user.totalReviews || 0}</Text>
                        <Text
                            style={styles.statLabel}
                            numberOfLines={1}
                            adjustsFontSizeToFit
                        >{i18n.t('profile.stats.reviews')}</Text>
                    </View>
                </Card>

                {/* Actions Row */}
                {currentUser && currentUser.uid !== userId && (
                    <View style={styles.actionRow}>
                        <TouchableOpacity
                            style={[
                                styles.actionButton,
                                styles.likeActionButton,
                                isLiked && { backgroundColor: colors.error, borderColor: colors.error }
                            ]}
                            onPress={handleLike}
                            activeOpacity={0.8}
                        >
                            <MaterialCommunityIcons
                                name={isLiked ? "heart" : "heart-outline"}
                                size={22}
                                color={isLiked ? colors.white : colors.error}
                            />
                            <Text
                                style={[styles.actionButtonText, isLiked ? styles.likedText : styles.unlikedText]}
                                numberOfLines={1}
                                adjustsFontSizeToFit
                            >
                                {isLiked ? 'Recommandé' : 'Recommander'}
                            </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.actionButton, styles.contactActionButton]}
                            onPress={async () => {
                                if (startingChat) return;
                                setStartingChat(true);
                                try {
                                    const res = await getOrCreateConversation(currentUser.uid, user.uid);
                                    if (res.success) {
                                        navigation.navigate('Chat', {
                                            conversationId: res.conversationId,
                                            otherUserId: user.uid,
                                            otherUserName: `${user.prenom} ${user.nom}`
                                        });
                                    } else {
                                        Alert.alert('Erreur', 'Impossible de démarrer la conversation.');
                                    }
                                } catch (e) {
                                    Alert.alert('Erreur', 'Une erreur est survenue.');
                                    console.error(e);
                                } finally {
                                    setStartingChat(false);
                                }
                            }}
                            activeOpacity={0.8}
                        >
                            {startingChat ? (
                                <ActivityIndicator size="small" color={colors.white} />
                            ) : (
                                <MaterialCommunityIcons name="message-text-outline" size={22} color={colors.white} />
                            )}
                            <Text style={[styles.actionButtonText, { color: colors.white }]}>Contacter</Text>
                        </TouchableOpacity>
                    </View>
                )}

                {/* About Section */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>{i18n.t('publicProfile.about')}</Text>
                    <Text style={styles.bioText}>
                        {user.bio || i18n.t('publicProfile.noBio')}
                    </Text>
                    <Text style={styles.memberSince}>
                        {i18n.t('profile.memberSince', { date: formatDate(user.createdAt?.toDate()) })}
                    </Text>
                </View>

                {/* Contact Security Notice */}
                <View style={styles.securityNotice}>
                    <MaterialCommunityIcons name="shield-check-outline" size={20} color={colors.success} />
                    <Text style={styles.securityText}>
                        {i18n.t('publicProfile.privateInfoHint')}
                    </Text>
                </View>

                {/* Reviews Section */}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>{i18n.t('reviews.title')}</Text>
                        {reviews.length > 0 && (
                            <TouchableOpacity>
                                <Text style={styles.seeAll}>{i18n.t('common.seeAll')}</Text>
                            </TouchableOpacity>
                        )}
                    </View>
                    {reviews.length === 0 ? (
                        <Text style={styles.emptyText}>{i18n.t('reviews.noReviews')}</Text>
                    ) : (
                        reviews.map((review) => (
                            <Card key={review.id} style={styles.reviewCard}>
                                <TouchableOpacity
                                    style={styles.reviewHeader}
                                    onPress={() => {
                                        if (review.reviewerId) {
                                            navigation.push('PublicProfile', { userId: review.reviewerId });
                                        }
                                    }}
                                >
                                    <View style={styles.reviewerTop}>
                                        <Avatar
                                            photoURL={review.reviewerPhotoURL}
                                            firstName={review.reviewerName || 'U'}
                                            size={32}
                                        />
                                        <View style={styles.reviewerInfo}>
                                            <Text style={styles.reviewerName}>
                                                {review.reviewerName && review.reviewerName !== 'Utilisateur' ? review.reviewerName : 'Utilisateur TerangaJob'}
                                            </Text>
                                            <Text style={styles.reviewDate}>{formatDate(review.createdAt?.toDate())}</Text>
                                        </View>
                                    </View>
                                    <Rating value={review.rating || 0} size={14} showValue={false} />
                                </TouchableOpacity>
                                <Text style={styles.reviewComment}>{review.comment}</Text>
                            </Card>
                        ))
                    )}
                </View>

                {/* Public Tasks Section */}
                {postedTasks.length > 0 && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Tâches ouvertes</Text>
                        {postedTasks.map((task) => (
                            <TaskCard
                                key={task.id}
                                task={task}
                                onPress={() => navigation.navigate('TaskDetail', { taskId: task.id, task })}
                            />
                        ))}
                    </View>
                )}
            </ScrollView>
        </SafeAreaView>
    );
};

const getStyles = (colors, insets = { bottom: 0 }) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },
    centered: {
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    coverBanner: {
        backgroundColor: colors.primary,
        width: '100%',
        borderBottomLeftRadius: 20,
        borderBottomRightRadius: 20,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingBottom: 12,
    },
    navBtnWrapper: { padding: 4 },
    navBtnOverlay: {
        width: 38, height: 38, borderRadius: 19,
        backgroundColor: 'rgba(255,255,255,0.25)',
        alignItems: 'center', justifyContent: 'center',
    },
    headerTitle: {
        fontSize: 17,
        fontWeight: '700',
        color: '#FFFFFF',
        textAlign: 'center',
    },
    titleContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    scrollContent: {
        paddingBottom: 40,
    },
    avatarContainer: {
        alignItems: 'center',
        marginTop: -50, // Negative margin to overlap the cover banner
    },
    avatarWrapperWithShadow: {
        position: 'relative',
        borderRadius: 50,
        backgroundColor: colors.white, // Border effect
        padding: 4,
        shadowColor: colors.black,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 6,
    },
    verifiedBadgeLarge: {
        position: 'absolute', bottom: 0, right: 0,
        backgroundColor: colors.white, borderRadius: 16, padding: 2,
    },
    infoSection: {
        alignItems: 'center', paddingHorizontal: 20, paddingTop: 12, marginBottom: 20,
    },
    userName: {
        fontSize: 22, fontWeight: '800', color: colors.textPrimary, marginBottom: 8,
    },
    badgeRow: {
        flexDirection: 'row',
        gap: 8,
        marginBottom: 8,
    },
    locationContainer: {
        flexDirection: 'row', alignItems: 'center', gap: 4,
    },
    locationText: {
        fontSize: 13, color: colors.textLight,
    },
    statsCard: {
        flexDirection: 'row',
        marginHorizontal: 20,
        paddingVertical: 15,
        alignItems: 'center',
        justifyContent: 'space-around',
        marginBottom: 25,
    },
    statItem: {
        alignItems: 'center',
        flex: 1,
    },
    statValue: {
        fontSize: 18,
        fontWeight: '700',
        color: colors.textPrimary,
        marginBottom: 2,
    },
    statLabel: {
        fontSize: 11,
        color: colors.textLight,
        textAlign: 'center',
        marginTop: 4,
    },
    statDivider: {
        width: 1,
        height: '70%',
        backgroundColor: colors.divider,
    },
    section: {
        paddingHorizontal: 20,
        marginBottom: 25,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: colors.textPrimary,
        marginBottom: 12,
    },
    bioText: {
        fontSize: 15,
        color: colors.textSecondary,
        lineHeight: 22,
    },
    memberSince: {
        fontSize: 12,
        color: colors.textLight,
        marginTop: 10,
        fontStyle: 'italic',
    },
    securityNotice: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.success + '10',
        marginHorizontal: 20,
        padding: 12,
        borderRadius: 12,
        marginBottom: 25,
        gap: 10,
    },
    securityText: {
        flex: 1,
        fontSize: 12,
        color: colors.success,
        fontWeight: '500',
    },
    seeAll: {
        fontSize: 13,
        color: colors.primary,
        fontWeight: '600',
    },
    reviewCard: {
        marginBottom: 12,
        padding: 16,
    },
    reviewHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    reviewerTop: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    reviewerInfo: {
        justifyContent: 'center',
    },
    reviewerName: {
        fontSize: 16,
        fontWeight: '700',
        color: colors.textPrimary,
    },
    reviewDate: {
        fontSize: 12,
        color: colors.textLight,
        marginTop: 2,
    },
    reviewComment: {
        fontSize: 14,
        color: colors.textSecondary,
        lineHeight: 20,
    },
    emptyText: {
        fontSize: 14,
        color: colors.textLight,
        fontStyle: 'italic',
    },
    errorText: {
        fontSize: 16,
        color: colors.textSecondary,
        marginTop: 12,
        marginBottom: 20,
    },
    backButton: {
        paddingHorizontal: 24,
        paddingVertical: 12,
        backgroundColor: colors.primary,
        borderRadius: 25,
    },
    actionRow: {
        flexDirection: 'row',
        paddingHorizontal: 20,
        gap: 12,
        marginBottom: 25,
    },
    actionButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingVertical: 12,
        borderRadius: 12,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
    },
    likeActionButton: {
        backgroundColor: colors.white,
        borderWidth: 1.5,
        borderColor: colors.error,
    },
    contactActionButton: {
        backgroundColor: colors.primary,
    },
    actionButtonText: {
        fontSize: 14,
        fontWeight: '700',
    },
    likedText: {
        color: colors.white,
    },
    unlikedText: {
        color: colors.error,
    },
    // On surcharge le bouton like quand il est activé
    headerLikeButton: {
        // conservé au cas où mais plus utilisé
    },
});

export default PublicProfileScreen;
