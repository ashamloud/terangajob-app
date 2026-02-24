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
    SafeAreaView,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';
import Avatar from '../../components/ui/Avatar';
import Badge from '../../components/ui/Badge';
import Card from '../../components/ui/Card';
import Rating from '../../components/ui/Rating';
import TaskCard from '../../components/TaskCard';
import i18n from '../../i18n';
import { getUserProfile } from '../../services/authService';
import { getReviewsForUser } from '../../services/reviewService';
import { getMyTasks } from '../../services/taskService';
import { formatDate } from '../../utils/formatters';

const PublicProfileScreen = ({ route, navigation }) => {
    const { userId } = route.params;
    const { colors } = useTheme();
    const [user, setUser] = useState(null);
    const [reviews, setReviews] = useState([]);
    const [postedTasks, setPostedTasks] = useState([]);
    const [completedTasksCount, setCompletedTasksCount] = useState(0);
    const [loading, setLoading] = useState(true);

    const styles = getStyles(colors);

    const loadProfileData = useCallback(async () => {
        setLoading(true);
        try {
            const [profileRes, reviewsRes, tasksRes] = await Promise.all([
                getUserProfile(userId),
                getReviewsForUser(userId, 5),
                getMyTasks(userId)
            ]);

            if (profileRes.success) {
                setUser(profileRes.user);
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
    }, [userId]);

    useEffect(() => {
        loadProfileData();
    }, [loadProfileData]);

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
            {/* Header / Navigation */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.iconButton}>
                    <MaterialCommunityIcons name="arrow-left" size={24} color={colors.textPrimary} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>{i18n.t('publicProfile.title')}</Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                {/* Profile Top Section */}
                <View style={styles.profileTop}>
                    <Avatar
                        photoURL={user.photoURL}
                        firstName={user.prenom}
                        lastName={user.nom}
                        size={100}
                        style={styles.avatar}
                    />
                    <Text style={styles.userName}>{user.prenom} {user.nom}</Text>

                    <View style={styles.badgeRow}>
                        {user.isVerified && (
                            <Badge
                                label={i18n.t('profile.verified')}
                                variant="success"
                                icon="check-decagram"
                                size="sm"
                            />
                        )}
                        <Badge
                            label={i18n.t(`profile.level.${user.level || 'beginner'}`)}
                            variant="primary"
                            size="sm"
                        />
                    </View>

                    <Text style={styles.location}>
                        <MaterialCommunityIcons name="map-marker" size={14} color={colors.textSecondary} />
                        {" "}{user.city || user.ville}, {user.region}
                    </Text>
                </View>

                {/* Stats Section */}
                <Card style={styles.statsCard}>
                    <View style={styles.statItem}>
                        <Text style={styles.statValue}>{user.rating || 0}</Text>
                        <Rating rating={user.rating || 0} size={12} showValue={false} />
                        <Text style={styles.statLabel}>{i18n.t('profile.stats.rating')}</Text>
                    </View>
                    <View style={styles.statDivider} />
                    <View style={styles.statItem}>
                        <Text style={styles.statValue}>{completedTasksCount}</Text>
                        <Text style={styles.statLabel}>{i18n.t('profile.stats.tasksCompleted')}</Text>
                    </View>
                    <View style={styles.statDivider} />
                    <View style={styles.statItem}>
                        <Text style={styles.statValue}>{user.totalReviews || 0}</Text>
                        <Text style={styles.statLabel}>{i18n.t('profile.stats.reviews')}</Text>
                    </View>
                </Card>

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
                                <View style={styles.reviewHeader}>
                                    <Rating rating={review.rating} size={14} showValue={false} />
                                    <Text style={styles.reviewDate}>{formatDate(review.createdAt?.toDate())}</Text>
                                </View>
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

const getStyles = (colors) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },
    centered: {
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: colors.divider,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: colors.textPrimary,
    },
    iconButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: colors.surface,
    },
    scrollContent: {
        paddingBottom: 40,
    },
    profileTop: {
        alignItems: 'center',
        paddingVertical: 30,
    },
    avatar: {
        marginBottom: 16,
        shadowColor: colors.black,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 5,
    },
    userName: {
        fontSize: 24,
        fontWeight: '700',
        color: colors.textPrimary,
        marginBottom: 8,
    },
    badgeRow: {
        flexDirection: 'row',
        gap: 8,
        marginBottom: 12,
    },
    location: {
        fontSize: 14,
        color: colors.textSecondary,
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
        marginBottom: 8,
    },
    reviewDate: {
        fontSize: 12,
        color: colors.textLight,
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
    backButtonText: {
        color: colors.white,
        fontWeight: '600',
    },
});

export default PublicProfileScreen;
