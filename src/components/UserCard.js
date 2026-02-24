// ===========================================
// UserCard.js — TerangaJob
// Carte d'affichage d'un prestataire
// ===========================================

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import colors from '../constants/colors';
import Avatar from './ui/Avatar';
import Rating from './ui/Rating';
import Badge from './ui/Badge';

const UserCard = ({ user, onPress, style, horizontal = false }) => {
    const levelConfig = {
        debutant: { label: 'Débutant', color: colors.textLight, icon: 'seed' },
        confirme: { label: 'Confirmé', color: colors.info, icon: 'star-half' },
        expert: { label: 'Expert', color: colors.accent, icon: 'star' },
        premium: { label: 'Premium', color: colors.primary, icon: 'crown' },
    };

    const level = levelConfig[user.level] || levelConfig.debutant;

    if (horizontal) {
        return (
            <TouchableOpacity
                style={[styles.horizontalCard, style]}
                onPress={onPress}
                activeOpacity={0.85}
            >
                <Avatar
                    photoURL={user.photoURL}
                    firstName={user.prenom}
                    lastName={user.nom}
                    size={56}
                    isOnline={user.isOnline}
                />
                <View style={styles.horizontalInfo}>
                    <View style={styles.nameRow}>
                        <Text style={styles.name} numberOfLines={1}>
                            {user.prenom} {user.nom}
                        </Text>
                        {user.isVerified && (
                            <MaterialCommunityIcons name="check-decagram" size={14} color={colors.verified} />
                        )}
                    </View>
                    <Rating value={user.rating || 0} size={12} />
                    <Text style={styles.reviewCount}>({user.totalReviews || 0} avis)</Text>
                </View>
            </TouchableOpacity>
        );
    }

    return (
        <TouchableOpacity
            style={[styles.card, style]}
            onPress={onPress}
            activeOpacity={0.85}
        >
            {/* Avatar + Vérification */}
            <View style={styles.avatarSection}>
                <Avatar
                    uri={user.photoURL}
                    name={`${user.prenom} ${user.nom}`}
                    size={64}
                    isOnline={user.isOnline}
                />
                {user.isVerified && (
                    <View style={styles.verifiedBadge}>
                        <MaterialCommunityIcons name="check-decagram" size={18} color={colors.verified} />
                    </View>
                )}
            </View>

            {/* Infos principales */}
            <View style={styles.mainInfo}>
                <Text style={styles.name}>
                    {user.prenom} {user.nom}
                </Text>

                {/* Niveau */}
                <View style={styles.levelRow}>
                    <MaterialCommunityIcons name={level.icon} size={12} color={level.color} />
                    <Text style={[styles.levelText, { color: level.color }]}>{level.label}</Text>
                </View>

                {/* Rating */}
                <View style={styles.ratingRow}>
                    <Rating value={user.rating || 0} size={13} />
                    <Text style={styles.reviewCount}>({user.totalReviews || 0})</Text>
                </View>

                {/* Localisation */}
                <View style={styles.locationRow}>
                    <MaterialCommunityIcons name="map-marker" size={13} color={colors.textLight} />
                    <Text style={styles.locationText} numberOfLines={1}>
                        {user.ville || user.region || 'Sénégal'}
                    </Text>
                </View>
            </View>

            {/* Bouton Contacter */}
            <TouchableOpacity style={styles.contactBtn} onPress={onPress}>
                <MaterialCommunityIcons name="message-text" size={16} color={colors.primary} />
            </TouchableOpacity>
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    card: {
        backgroundColor: colors.card,
        borderRadius: 14,
        padding: 14,
        marginHorizontal: 16,
        marginVertical: 6,
        flexDirection: 'row',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 3,
        gap: 12,
    },
    horizontalCard: {
        backgroundColor: colors.card,
        borderRadius: 12,
        padding: 12,
        flexDirection: 'row',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 6,
        elevation: 2,
        gap: 10,
        width: 190,
        marginRight: 12,
    },
    avatarSection: {
        position: 'relative',
    },
    verifiedBadge: {
        position: 'absolute',
        bottom: -2,
        right: -2,
        backgroundColor: colors.white,
        borderRadius: 10,
    },
    mainInfo: {
        flex: 1,
        gap: 3,
    },
    horizontalInfo: {
        flex: 1,
        gap: 2,
    },
    nameRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    name: {
        fontSize: 14,
        fontWeight: '700',
        color: colors.textPrimary,
    },
    levelRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
    },
    levelText: {
        fontSize: 11,
        fontWeight: '600',
    },
    ratingRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    reviewCount: {
        fontSize: 11,
        color: colors.textLight,
    },
    locationRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
    },
    locationText: {
        fontSize: 12,
        color: colors.textSecondary,
    },
    contactBtn: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: colors.primarySurface,
        alignItems: 'center',
        justifyContent: 'center',
    },
});

export default UserCard;
