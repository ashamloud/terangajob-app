// ===========================================
// TaskCard.js — TerangaJob
// Carte d'affichage d'une tâche — Design élégant
// ===========================================

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, Platform } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import categories from '../constants/categories';
import { useTheme } from '../contexts/ThemeContext';
import Avatar from './ui/Avatar';

const AnimatedTouchableOpacity = Animated.createAnimatedComponent(TouchableOpacity);

const TaskCard = ({ task, onPress, onLongPress, style, isFavorite, onToggleFavorite }) => {
    const navigation = useNavigation();
    const { colors } = useTheme();
    const styles = getStyles(colors);

    const category = categories.find((c) => c.id === task.category);

    const formatBudget = (amount, type) => {
        if (!amount) return 'À négocier';
        const formatted = new Intl.NumberFormat('fr-SN').format(amount);
        if (type === 'hourly') return `${formatted} F/h`;
        if (type === 'negotiable') return 'Négociable';
        return `${formatted} FCFA`;
    };

    const formatDate = (timestamp) => {
        if (!timestamp) return '';
        const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
        const now = new Date();
        const diff = Math.floor((now - date) / 1000 / 60);
        if (diff < 1) return "À l'instant";
        if (diff < 60) return `Il y a ${diff} min`;
        if (diff < 1440) return `Il y a ${Math.floor(diff / 60)}h`;
        return `Il y a ${Math.floor(diff / 1440)}j`;
    };

    const statusConfig = {
        open: { label: 'Disponible', color: '#10B981', bg: '#10B98115', icon: 'clock-outline' },
        assigned: { label: 'Assignée', color: '#F59E0B', bg: '#F59E0B15', icon: 'account-check' },
        in_progress: { label: 'En cours', color: '#3B82F6', bg: '#3B82F615', icon: 'progress-clock' },
        done: { label: 'Fait', color: '#8B5CF6', bg: '#8B5CF615', icon: 'check-circle' },
        completed: { label: 'Terminée', color: '#6B7280', bg: '#6B728015', icon: 'check-all' },
        cancelled: { label: 'Annulée', color: '#EF4444', bg: '#EF444415', icon: 'close-circle' },
    };

    const status = statusConfig[task.status] || statusConfig.open;
    const budgetText = formatBudget(task.budget, task.budgetType);
    const isNegotiable = task.budgetType === 'negotiable' || !task.budget;

    const scale = React.useRef(new Animated.Value(1)).current;

    const handlePressIn = () => {
        Animated.spring(scale, {
            toValue: 1.04, // Effet de Zoom vers l'extérieur
            useNativeDriver: Platform.OS !== 'web',
            speed: 30,     // Plus rapide
            bounciness: 8, // Léger rebond
        }).start();
    };

    const handlePressOut = () => {
        Animated.spring(scale, {
            toValue: 1,
            friction: 5,
            tension: 50,
            useNativeDriver: Platform.OS !== 'web',
        }).start();
    };

    return (
        <AnimatedTouchableOpacity
            style={[styles.card, style, { transform: [{ scale }] }]}
            onPress={onPress}
            onLongPress={onLongPress}
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            activeOpacity={0.85}
        >
            {/* Left accent bar */}
            <View style={[styles.accentBar, { backgroundColor: status.color }]} />

            <View style={styles.cardContent}>
                {/* Header: Category + Status + Urgence */}
                <View style={styles.header}>
                    <View style={styles.headerLeft}>
                        {category && (
                            <View style={[styles.categoryBadge, { backgroundColor: category.color + '15' }]}>
                                <MaterialCommunityIcons
                                    name={category.icon || 'briefcase'}
                                    size={13}
                                    color={category.color || colors.primary}
                                />
                                <Text style={[styles.categoryLabel, { color: category.color || colors.primary }]}>
                                    {category.labelFr || task.category}
                                </Text>
                            </View>
                        )}
                        {task.isMultiUser && (
                            <View style={styles.multiBadge}>
                                <MaterialCommunityIcons name="account-group" size={12} color="#8B5CF6" />
                                <Text style={styles.multiText}>
                                    Collectif{task.maxProviders ? ` (${task.assignedProviders?.length || 0}/${task.maxProviders})` : ''}
                                </Text>
                            </View>
                        )}
                    </View>
                    <View style={styles.headerRight}>
                        {task.isUrgent && (
                            <View style={styles.urgentBadge}>
                                <MaterialCommunityIcons name="lightning-bolt" size={11} color="#DC2626" />
                                <Text style={styles.urgentText}>Urgent</Text>
                            </View>
                        )}
                        <View style={[styles.statusBadge, { backgroundColor: status.bg }]}>
                            <MaterialCommunityIcons name={status.icon} size={11} color={status.color} />
                            <Text style={[styles.statusText, { color: status.color }]}>
                                {status.label}
                            </Text>
                        </View>
                        {onToggleFavorite && (
                            <TouchableOpacity
                                onPress={() => onToggleFavorite(task.id)}
                                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                                style={{ marginLeft: 6, padding: 2 }}
                            >
                                <MaterialCommunityIcons
                                    name={isFavorite ? 'heart' : 'heart-outline'}
                                    size={18}
                                    color={isFavorite ? '#EF4444' : colors.textLight}
                                />
                            </TouchableOpacity>
                        )}
                    </View>
                </View>

                {/* Title */}
                <Text style={styles.title} numberOfLines={2}>
                    {task.title}
                </Text>

                {/* Description */}
                {task.description ? (
                    <Text style={styles.description} numberOfLines={2}>
                        {task.description}
                    </Text>
                ) : null}

                {/* Budget Banner */}
                <View style={[styles.budgetBanner, isNegotiable && styles.budgetBannerNegotiable]}>
                    <MaterialCommunityIcons
                        name={isNegotiable ? 'handshake-outline' : 'cash'}
                        size={16}
                        color={isNegotiable ? '#F59E0B' : colors.primary}
                    />
                    <Text style={[styles.budgetText, isNegotiable && styles.budgetTextNegotiable]}>
                        {budgetText}
                    </Text>
                </View>

                {/* Footer */}
                <View style={styles.footer}>
                    <View style={styles.footerLeft}>
                        {/* Author */}
                        <TouchableOpacity
                            style={styles.authorSection}
                            onPress={() => {
                                if (task.clientId) {
                                    navigation.navigate('PublicProfile', { userId: task.clientId });
                                }
                            }}
                        >
                            <Avatar
                                photoURL={task.clientPhotoURL}
                                firstName={task.clientName || '?'}
                                size={22}
                            />
                            <Text style={styles.authorName} numberOfLines={1}>
                                {task.clientName || 'Utilisateur'}
                            </Text>
                            {task.clientVerified && (
                                <MaterialCommunityIcons name="check-decagram" size={12} color="#10B981" />
                            )}
                        </TouchableOpacity>

                        <View style={styles.metaRow}>
                            <View style={[styles.metaItem, { flex: 1 }]}>
                                <MaterialCommunityIcons name="map-marker-outline" size={14} color={colors.textLight} />
                                <Text style={styles.metaText} numberOfLines={1}>
                                    {[task.zone, task.ville, task.region].filter(Boolean).join(', ') || 'Sénégal'}
                                </Text>
                            </View>
                            <View style={styles.metaDot} />
                            <View style={styles.metaItem}>
                                <MaterialCommunityIcons name="account-multiple-outline" size={12} color={colors.textLight} />
                                <Text style={styles.metaText}>{task.applicantsCount || 0}</Text>
                            </View>
                            <View style={styles.metaDot} />
                            <View style={styles.metaItem}>
                                <MaterialCommunityIcons name="eye-outline" size={12} color={colors.textLight} />
                                <Text style={styles.metaText}>{task.viewsCount || 0}</Text>
                            </View>
                        </View>
                    </View>

                    <Text style={styles.date}>{formatDate(task.createdAt)}</Text>
                </View>
            </View>
        </AnimatedTouchableOpacity>
    );
};

const getStyles = (colors) => StyleSheet.create({
    card: {
        backgroundColor: colors.card,
        borderRadius: 14,
        marginVertical: 8,
        marginHorizontal: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 3,
        flexDirection: 'row',
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: colors.divider,
    },
    accentBar: {
        width: 4,
        borderTopLeftRadius: 16,
        borderBottomLeftRadius: 16,
    },
    cardContent: {
        flex: 1,
        padding: 14,
        paddingLeft: 12,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 10,
    },
    headerLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        flex: 1,
        flexWrap: 'wrap',
    },
    headerRight: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginLeft: 8,
    },
    categoryBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 12,
        gap: 4,
    },
    categoryLabel: {
        fontSize: 10,
        fontWeight: '700',
        textTransform: 'uppercase',
        letterSpacing: 0.3,
    },
    multiBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#8B5CF615',
        paddingHorizontal: 7,
        paddingVertical: 3,
        borderRadius: 12,
        gap: 3,
    },
    multiText: {
        fontSize: 10,
        fontWeight: '600',
        color: '#8B5CF6',
    },
    urgentBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FEE2E2',
        paddingHorizontal: 6,
        paddingVertical: 3,
        borderRadius: 10,
        gap: 2,
    },
    urgentText: {
        fontSize: 9,
        fontWeight: '800',
        color: '#DC2626',
        textTransform: 'uppercase',
    },
    statusBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 7,
        paddingVertical: 3,
        borderRadius: 10,
        gap: 3,
    },
    statusText: {
        fontSize: 10,
        fontWeight: '700',
    },
    title: {
        fontSize: 15,
        fontWeight: '700',
        color: colors.textPrimary,
        marginBottom: 4,
        lineHeight: 21,
    },
    description: {
        fontSize: 13,
        color: colors.textSecondary,
        marginBottom: 10,
        lineHeight: 18,
    },
    budgetBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: colors.primaryLight + 'CC',
        paddingHorizontal: 10,
        paddingVertical: 7,
        borderRadius: 8,
        marginBottom: 10,
        alignSelf: 'flex-start',
    },
    budgetBannerNegotiable: {
        backgroundColor: '#F59E0B10',
    },
    budgetText: {
        fontSize: 14,
        fontWeight: '800',
        color: colors.primary,
    },
    budgetTextNegotiable: {
        color: '#F59E0B',
        fontWeight: '700',
    },
    footer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-end',
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: colors.divider,
        paddingTop: 12,
        marginTop: 2,
    },
    footerLeft: {
        flex: 1,
        gap: 6,
        marginRight: 12,
    },
    authorSection: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
    },
    authorName: {
        fontSize: 12,
        fontWeight: '600',
        color: colors.textSecondary,
        maxWidth: 120,
    },
    metaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    metaItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
    },
    metaText: {
        fontSize: 11,
        color: colors.textLight,
    },
    metaDot: {
        width: 3,
        height: 3,
        borderRadius: 1.5,
        backgroundColor: colors.textLight,
        opacity: 0.4,
    },
    date: {
        fontSize: 10,
        color: colors.textLight,
        fontWeight: '500',
        marginLeft: 8,
        flexShrink: 0,
    },
});

export default TaskCard;
