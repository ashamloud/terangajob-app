// ===========================================
// TaskCard.js — TerangaJob
// Carte d'affichage d'une tâche
// ===========================================

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import colors from '../constants/colors';
import categories from '../constants/categories';
import { useTheme } from '../contexts/ThemeContext';

const TaskCard = ({ task, onPress, onLongPress, style }) => {
    const { colors } = useTheme(); // On récupère les couleurs du thème actuel
    const styles = getStyles(colors);

    // Trouver la catégorie
    const category = categories.find((c) => c.id === task.category);

    // Formatter le budget
    const formatBudget = (amount, type) => {
        if (!amount) return 'À négocier';
        const formatted = new Intl.NumberFormat('fr-SN').format(amount);
        if (type === 'hourly') return `${formatted} F/h`;
        if (type === 'negotiable') return 'Négociable';
        return `${formatted} FCFA`;
    };

    // Formatter la date relative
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
        open: { label: 'Disponible', color: colors.success },
        assigned: { label: 'Assignée', color: colors.accent },
        in_progress: { label: 'En cours', color: colors.info },
        completed: { label: 'Terminée', color: colors.textLight },
        cancelled: { label: 'Annulée', color: colors.error },
    };

    const status = statusConfig[task.status] || statusConfig.open;

    return (
        <TouchableOpacity
            style={[styles.card, style]}
            onPress={onPress}
            onLongPress={onLongPress}
            activeOpacity={0.85}
        >
            {/* Header : catégorie + urgence */}
            <View style={styles.header}>
                <View style={[styles.categoryBadge, { backgroundColor: category?.color + '20' }]}>
                    <MaterialCommunityIcons
                        name={category?.icon || 'briefcase'}
                        size={14}
                        color={category?.color || colors.primary}
                    />
                    <Text style={[styles.categoryLabel, { color: category?.color || colors.primary }]}>
                        {category?.labelFr || task.category}
                    </Text>
                </View>
                <View style={styles.indicators}>
                    {task.isUrgent && (
                        <View style={styles.urgentBadge}>
                            <MaterialCommunityIcons name="lightning-bolt" size={12} color={colors.urgent} />
                            <Text style={styles.urgentText}>Urgent</Text>
                        </View>
                    )}
                    <View style={[styles.statusDot, { backgroundColor: status.color }]} />
                </View>
            </View>

            {/* Titre */}
            <Text style={styles.title} numberOfLines={2}>
                {task.title}
            </Text>

            {/* Description */}
            {task.description ? (
                <Text style={styles.description} numberOfLines={2}>
                    {task.description}
                </Text>
            ) : null}

            {/* Footer : localisation + budget + date */}
            <View style={styles.footer}>
                <View style={styles.footerLeft}>
                    <View style={styles.infoItem}>
                        <MaterialCommunityIcons name="map-marker" size={13} color={colors.textLight} />
                        <Text style={styles.infoText} numberOfLines={1}>
                            {task.ville || task.region || 'Sénégal'}
                        </Text>
                    </View>
                    <View style={styles.infoItem}>
                        <MaterialCommunityIcons name="account-multiple" size={13} color={colors.textLight} />
                        <Text style={styles.infoText}>{task.applicantsCount || 0} candidats</Text>
                    </View>
                </View>
                <View style={styles.footerRight}>
                    <Text style={styles.budget}>
                        {formatBudget(task.budget, task.budgetType)}
                    </Text>
                    <Text style={styles.date}>{formatDate(task.createdAt)}</Text>
                </View>
            </View>
        </TouchableOpacity>
    );
};

const getStyles = (colors) => StyleSheet.create({
    card: {
        backgroundColor: colors.card,
        borderRadius: 14,
        padding: 16,
        marginVertical: 6,
        shadowColor: colors.black,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 3,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    categoryBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 20,
        gap: 4,
    },
    categoryLabel: {
        fontSize: 11,
        fontWeight: '600',
    },
    indicators: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    urgentBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.urgentBackground,
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 10,
        gap: 2,
    },
    urgentText: {
        fontSize: 10,
        fontWeight: '700',
        color: colors.urgent,
    },
    statusDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    title: {
        fontSize: 15,
        fontWeight: '700',
        color: colors.textPrimary,
        marginBottom: 4,
        lineHeight: 22,
    },
    description: {
        fontSize: 13,
        color: colors.textSecondary,
        marginBottom: 12,
        lineHeight: 18,
    },
    footer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-end',
        marginTop: 8,
        borderTopWidth: 1,
        borderTopColor: colors.divider,
        paddingTop: 10,
    },
    footerLeft: {
        flex: 1,
        gap: 4,
    },
    infoItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    infoText: {
        fontSize: 12,
        color: colors.textLight,
    },
    footerRight: {
        alignItems: 'flex-end',
    },
    budget: {
        fontSize: 14,
        fontWeight: '800',
        color: colors.primary,
    },
    date: {
        fontSize: 11,
        color: colors.textLight,
        marginTop: 2,
    },
});

export default TaskCard;
