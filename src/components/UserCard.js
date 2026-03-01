// ===========================================
// UserCard.js — TerangaJob
// Carte d'affichage d'un prestataire
// ===========================================

import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';
import Avatar from './ui/Avatar';
import Rating from './ui/Rating';
import Badge from './ui/Badge';

const UserCard = ({ user, onPress, style, horizontal = false }) => {
    const { colors } = useTheme();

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
                style={[{
                    backgroundColor: colors.card, borderRadius: 12, padding: 12,
                    flexDirection: 'row', alignItems: 'center', gap: 10, width: 190,
                    marginRight: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.06, shadowRadius: 6, elevation: 2,
                }, style]}
                onPress={onPress}
                activeOpacity={0.85}
            >
                <Avatar photoURL={user.photoURL} firstName={user.prenom} lastName={user.nom} size={56} isOnline={user.isOnline} />
                <View style={{ flex: 1, gap: 2 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <Text style={{ fontSize: 14, fontWeight: '700', color: colors.textPrimary }} numberOfLines={1}>
                            {user.prenom} {user.nom}
                        </Text>
                        {user.isVerified && <MaterialCommunityIcons name="check-decagram" size={14} color={colors.verified} />}
                    </View>
                    <Rating value={user.rating || 0} size={12} />
                    <Text style={{ fontSize: 11, color: colors.textLight }}>({user.totalReviews || 0} avis)</Text>
                </View>
            </TouchableOpacity>
        );
    }

    return (
        <TouchableOpacity
            style={[{
                backgroundColor: colors.card, borderRadius: 14, padding: 14,
                marginHorizontal: 16, marginVertical: 6, flexDirection: 'row',
                alignItems: 'center', gap: 12, shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06,
                shadowRadius: 8, elevation: 3,
            }, style]}
            onPress={onPress}
            activeOpacity={0.85}
        >
            <View style={{ position: 'relative' }}>
                <Avatar uri={user.photoURL} name={`${user.prenom} ${user.nom}`} size={64} isOnline={user.isOnline} />
                {user.isVerified && (
                    <View style={{ position: 'absolute', bottom: -2, right: -2, backgroundColor: colors.white, borderRadius: 10 }}>
                        <MaterialCommunityIcons name="check-decagram" size={18} color={colors.verified} />
                    </View>
                )}
            </View>
            <View style={{ flex: 1, gap: 3 }}>
                <Text style={{ fontSize: 14, fontWeight: '700', color: colors.textPrimary }}>{user.prenom} {user.nom}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                    <MaterialCommunityIcons name={level.icon} size={12} color={level.color} />
                    <Text style={{ fontSize: 11, fontWeight: '600', color: level.color }}>{level.label}</Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Rating value={user.rating || 0} size={13} />
                    <Text style={{ fontSize: 11, color: colors.textLight }}>({user.totalReviews || 0})</Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                    <MaterialCommunityIcons name="map-marker" size={13} color={colors.textLight} />
                    <Text style={{ fontSize: 12, color: colors.textSecondary }} numberOfLines={1}>
                        {user.ville || user.region || 'Sénégal'}
                    </Text>
                </View>
            </View>
            <TouchableOpacity style={{
                width: 36, height: 36, borderRadius: 18,
                backgroundColor: colors.primarySurface, alignItems: 'center', justifyContent: 'center',
            }} onPress={onPress}>
                <MaterialCommunityIcons name="message-text" size={16} color={colors.primary} />
            </TouchableOpacity>
        </TouchableOpacity>
    );
};

export default UserCard;
