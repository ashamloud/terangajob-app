// ===========================================
// ConversationsScreen.js — TerangaJob
// Liste des conversations avec noms réels
// ===========================================

import React, { useState, useEffect } from 'react';
import {
    View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Alert,
    Platform, useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { useConversations } from '../../hooks/useMessages';
import { useAuth } from '../../contexts/AuthContext';
import { getUserProfilePublic } from '../../services/authService';
import { deleteConversation } from '../../services/messageService';
import Avatar from '../../components/ui/Avatar';

import { useTheme } from '../../contexts/ThemeContext';

const ConversationsScreen = ({ navigation }) => {
    const { user } = useAuth();
    const { conversations, loading } = useConversations();
    const { colors } = useTheme(); // On récupère les couleurs du thème actuel
    const [participantProfiles, setParticipantProfiles] = useState({});
    const [selectedIds, setSelectedIds] = useState([]);

    const isSelectionMode = selectedIds.length > 0;

    // Trier les conversations par date (client-side car index Firestore manquant)
    const sortedConversations = [...conversations].sort((a, b) => {
        const timeA = a.lastMessageAt?.toDate ? a.lastMessageAt.toDate() : new Date(a.lastMessageAt || 0);
        const timeB = b.lastMessageAt?.toDate ? b.lastMessageAt.toDate() : new Date(b.lastMessageAt || 0);
        return timeB - timeA;
    });

    // On génère les styles dynamiquement
    const styles = getStyles(colors);
    const { width } = useWindowDimensions();
    const isDesktopWeb = Platform.OS === 'web' && width > 768;
    const Container = isDesktopWeb ? View : SafeAreaView;
    const containerProps = isDesktopWeb ? {} : { edges: ['top'] };

    // Charger les profils des participants
    useEffect(() => {
        const loadProfiles = async () => {
            const otherIds = conversations
                .map((c) => c.participants?.find((p) => p !== user?.uid))
                .filter(Boolean)
                .filter((id) => !participantProfiles[id]);

            const uniqueIds = [...new Set(otherIds)];
            if (uniqueIds.length === 0) return;

            const profiles = { ...participantProfiles };
            await Promise.all(
                uniqueIds.map(async (uid) => {
                    try {
                        const result = await getUserProfilePublic(uid);
                        if (result.success) {
                            profiles[uid] = result.user;
                        }
                    } catch (e) {
                        profiles[uid] = { prenom: 'Utilisateur', nom: '' };
                    }
                })
            );
            setParticipantProfiles(profiles);
        };

        if (conversations.length > 0) loadProfiles();
    }, [conversations]);

    const formatDate = (timestamp) => {
        if (!timestamp) return '';
        const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
        const now = new Date();
        const diff = Math.floor((now - date) / 1000 / 60);
        if (diff < 1) return "Maintenant";
        if (diff < 60) return `${diff}m`;
        if (diff < 1440) return `${Math.floor(diff / 60)}h`;
        return `${Math.floor(diff / 1440)}j`;
    };

    const getOtherParticipant = (conversation) => {
        return conversation.participants?.find((p) => p !== user?.uid) || null;
    };

    const toggleSelection = (id) => {
        if (selectedIds.includes(id)) {
            setSelectedIds(selectedIds.filter(selId => selId !== id));
        } else {
            setSelectedIds([...selectedIds, id]);
        }
    };

    const handleDeleteSelected = () => {
        Alert.alert(
            'Supprimer',
            `Supprimer ${selectedIds.length} conversation(s) ?`,
            [
                { text: 'Annuler', style: 'cancel' },
                {
                    text: 'Supprimer',
                    style: 'destructive',
                    onPress: async () => {
                        const idsToDelete = [...selectedIds];
                        setSelectedIds([]);
                        for (const id of idsToDelete) {
                            await deleteConversation(id, user.uid);
                        }
                    }
                }
            ]
        );
    };

    const renderConversation = ({ item }) => {
        const otherId = getOtherParticipant(item);
        const otherProfile = participantProfiles[otherId];
        const otherName = otherProfile
            ? `${otherProfile.prenom || ''} ${otherProfile.nom || ''}`.trim()
            : 'Chargement...';
        const unread = item.unreadCount?.[user?.uid] || 0;

        const isSelected = selectedIds.includes(item.id);

        return (
            <TouchableOpacity
                style={[
                    styles.conversationItem,
                    unread > 0 && styles.conversationUnread,
                    isSelected && { backgroundColor: colors.primary + '15' }
                ]}
                onPress={() => {
                    if (isSelectionMode) {
                        toggleSelection(item.id);
                    } else {
                        navigation.navigate('Chat', {
                            conversationId: item.id,
                            otherUserId: otherId,
                            otherUserName: otherName,
                        });
                    }
                }}
                onLongPress={() => toggleSelection(item.id)}
                activeOpacity={0.75}
            >
                <TouchableOpacity
                    onPress={() => {
                        if (otherId) {
                            navigation.navigate('PublicProfile', { userId: otherId });
                        }
                    }}
                >
                    <Avatar
                        photoURL={otherProfile?.photoURL}
                        firstName={otherProfile?.prenom || 'U'}
                        lastName={otherProfile?.nom}
                        size={52}
                        isOnline={otherProfile?.isOnline}
                        showStatus
                    />
                </TouchableOpacity>
                <View style={styles.convInfo}>
                    <View style={styles.convTopRow}>
                        <Text style={[styles.convName, unread > 0 && styles.convNameUnread]} numberOfLines={1}>
                            {otherName}
                        </Text>
                        <Text style={[styles.convTime, unread > 0 && { color: colors.primary }]}>
                            {formatDate(item.lastMessageAt)}
                        </Text>
                    </View>
                    <View style={styles.convBottomRow}>
                        <Text
                            style={[styles.lastMessage, unread > 0 && styles.lastMessageUnread]}
                            numberOfLines={1}
                        >
                            {item.lastMessageBy === user?.uid ? '✓ ' : ''}
                            {item.lastMessage || 'Nouvelle conversation'}
                        </Text>
                        {unread > 0 && !isSelected && (
                            <View style={styles.unreadBadge}>
                                <Text style={styles.unreadText}>{unread}</Text>
                            </View>
                        )}
                        {isSelected && (
                            <MaterialCommunityIcons name="check-circle" size={24} color={colors.primary} />
                        )}
                    </View>
                </View>
            </TouchableOpacity>
        );
    };

    return (
        <Container style={[styles.container, isDesktopWeb && { backgroundColor: 'transparent' }]} {...containerProps}>
            <View style={styles.header}>
                <View>
                    <Text style={styles.title}>
                        {isSelectionMode ? `${selectedIds.length} sélectionnée(s)` : 'Messages'}
                    </Text>
                    {!isSelectionMode && (
                        <Text style={styles.subtitle}>
                            {conversations.length} conversation{conversations.length !== 1 ? 's' : ''}
                        </Text>
                    )}
                </View>

                {isSelectionMode && (
                    <View style={{ flexDirection: 'row', gap: 16 }}>
                        <TouchableOpacity onPress={handleDeleteSelected}>
                            <MaterialCommunityIcons name="delete-outline" size={28} color={colors.error || '#F44336'} />
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => setSelectedIds([])}>
                            <MaterialCommunityIcons name="close" size={28} color={colors.textPrimary} />
                        </TouchableOpacity>
                    </View>
                )}
            </View>

            {loading ? (
                <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 60 }} />
            ) : (
                <FlatList
                    data={sortedConversations}
                    keyExtractor={(item) => item.id}
                    renderItem={renderConversation}
                    ListEmptyComponent={
                        <View style={styles.empty}>
                            <View style={styles.emptyIconBg}>
                                <MaterialCommunityIcons name="message-outline" size={48} color={colors.primary} />
                            </View>
                            <Text style={styles.emptyText}>Aucune conversation</Text>
                            <Text style={styles.emptySubtext}>
                                Contactez un prestataire depuis une tâche pour démarrer
                            </Text>
                        </View>
                    }
                    ItemSeparatorComponent={() => <View style={styles.separator} />}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={conversations.length === 0 ? { flexGrow: 1 } : { paddingBottom: 80 }}
                />
            )}
        </Container>
    );
};

const getStyles = (colors) => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
        paddingHorizontal: 16, paddingVertical: 14,
        backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.divider,
    },
    title: { fontSize: 22, fontWeight: '800', color: colors.textPrimary },
    subtitle: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
    conversationItem: {
        flexDirection: 'row', alignItems: 'center', gap: 12,
        paddingHorizontal: 16, paddingVertical: 14, backgroundColor: colors.white,
    },
    conversationUnread: { backgroundColor: colors.unreadBackground },
    convInfo: { flex: 1 },
    convTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
    convName: { fontSize: 15, fontWeight: '600', color: colors.textPrimary, flex: 1 },
    convNameUnread: { fontWeight: '800' },
    convTime: { fontSize: 12, color: colors.textLight },
    convBottomRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    lastMessage: { fontSize: 14, color: colors.textSecondary, flex: 1 },
    lastMessageUnread: { color: colors.textPrimary, fontWeight: '600' },
    unreadBadge: {
        minWidth: 22, height: 22, borderRadius: 11,
        backgroundColor: colors.primary, alignItems: 'center',
        justifyContent: 'center', paddingHorizontal: 6,
    },
    unreadText: { fontSize: 11, fontWeight: '700', color: '#FFFFFF' },
    separator: { height: 1, backgroundColor: colors.divider, marginLeft: 78 },
    empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 40 },
    emptyIconBg: {
        width: 90, height: 90, borderRadius: 45,
        backgroundColor: colors.primarySurface, alignItems: 'center',
        justifyContent: 'center', marginBottom: 8,
    },
    emptyText: { fontSize: 18, fontWeight: '700', color: colors.textPrimary },
    emptySubtext: { fontSize: 14, color: colors.textSecondary, textAlign: 'center', lineHeight: 20 },
});

export default ConversationsScreen;
