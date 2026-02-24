// ===========================================
// NotificationsScreen.js — TerangaJob
// Liste des notifications
// ===========================================

import React, { useState, useEffect } from 'react';
import {
    View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import colors from '../../constants/colors';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import {
    getUserNotifications,
    markNotificationAsRead,
    markAllNotificationsAsRead,
} from '../../services/notificationService';

const NOTIF_ICONS = {
    message: { icon: 'message-text', color: colors.info },
    task: { icon: 'clipboard-check', color: colors.primary },
    payment: { icon: 'wallet', color: colors.success },
    system: { icon: 'bell', color: colors.accent },
};

const NotificationsScreen = ({ navigation }) => {
    const { user } = useAuth();
    const { colors } = useTheme(); // On récupère les couleurs du thème actuel
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);

    // On génère les styles dynamiquement
    const styles = getStyles(colors);

    useEffect(() => {
        loadNotifications();
    }, []);

    const loadNotifications = async () => {
        setLoading(true);
        const result = await getUserNotifications(user.uid);
        if (result.success) {
            // Trier par date décroissante
            const sorted = result.notifications.sort((a, b) => {
                const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(a.createdAt || 0);
                const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(b.createdAt || 0);
                return dateB - dateA;
            });
            setNotifications(sorted);
        }
        setLoading(false);
    };

    const handleMarkRead = async (notifId) => {
        await markNotificationAsRead(notifId);
        setNotifications((prev) =>
            prev.map((n) => (n.id === notifId ? { ...n, read: true } : n))
        );
    };

    const handleMarkAllRead = async () => {
        await markAllNotificationsAsRead(user.uid);
        setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    };

    const formatDate = (timestamp) => {
        if (!timestamp) return '';
        const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
        const now = new Date();
        const diff = Math.floor((now - date) / 1000 / 60);
        if (diff < 1) return "À l'instant";
        if (diff < 60) return `Il y a ${diff} min`;
        if (diff < 1440) return `Il y a ${Math.floor(diff / 60)}h`;
        return date.toLocaleDateString('fr-SN', { day: 'numeric', month: 'short' });
    };

    const unreadCount = notifications.filter((n) => !n.read).length;

    const renderNotification = ({ item }) => {
        const { icon, color } = NOTIF_ICONS[item.type] || NOTIF_ICONS.system;
        return (
            <TouchableOpacity
                style={[styles.notifItem, !item.read && styles.notifUnread]}
                onPress={() => {
                    if (!item.read) handleMarkRead(item.id);
                    // Navigation selon le type
                    if (item.type === 'message' && item.data?.conversationId) {
                        navigation.navigate('Chat', { conversationId: item.data.conversationId });
                    } else if (item.type === 'task' && item.data?.taskId) {
                        navigation.navigate('TaskDetail', { taskId: item.data.taskId });
                    }
                }}
                activeOpacity={0.75}
            >
                <View style={[styles.notifIcon, { backgroundColor: color + '18' }]}>
                    <MaterialCommunityIcons name={icon} size={22} color={color} />
                </View>
                <View style={styles.notifContent}>
                    <Text style={[styles.notifTitle, !item.read && { fontWeight: '700' }]}>
                        {item.title}
                    </Text>
                    <Text style={styles.notifBody} numberOfLines={2}>{item.body}</Text>
                    <Text style={styles.notifDate}>{formatDate(item.createdAt)}</Text>
                </View>
                {!item.read && <View style={styles.unreadDot} />}
            </TouchableOpacity>
        );
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <View style={styles.header}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                        <MaterialCommunityIcons name="arrow-left" size={24} color={colors.textPrimary} />
                    </TouchableOpacity>
                    <Text style={styles.title}>Notifications</Text>
                </View>
                {unreadCount > 0 && (
                    <TouchableOpacity onPress={handleMarkAllRead}>
                        <Text style={styles.markAllRead}>Tout lire</Text>
                    </TouchableOpacity>
                )}
            </View>

            {unreadCount > 0 && (
                <View style={styles.unreadBanner}>
                    <Text style={styles.unreadBannerText}>
                        {unreadCount} notification{unreadCount > 1 ? 's' : ''} non lue{unreadCount > 1 ? 's' : ''}
                    </Text>
                </View>
            )}

            {loading ? (
                <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 60 }} />
            ) : (
                <FlatList
                    data={notifications}
                    keyExtractor={(item) => item.id}
                    renderItem={renderNotification}
                    onRefresh={loadNotifications}
                    refreshing={loading}
                    ListEmptyComponent={
                        <View style={styles.empty}>
                            <MaterialCommunityIcons name="bell-off-outline" size={72} color={colors.textLight} />
                            <Text style={styles.emptyText}>Aucune notification</Text>
                        </View>
                    }
                    contentContainerStyle={notifications.length === 0 ? { flexGrow: 1 } : { paddingBottom: 80 }}
                    showsVerticalScrollIndicator={false}
                />
            )}
        </SafeAreaView>
    );
};

const getStyles = (colors) => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: 16, paddingVertical: 12,
        backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.divider,
    },
    title: { fontSize: 22, fontWeight: '800', color: colors.textPrimary },
    markAllRead: { fontSize: 14, fontWeight: '600', color: colors.primary },
    unreadBanner: { backgroundColor: colors.primarySurface, paddingHorizontal: 16, paddingVertical: 8 },
    unreadBannerText: { fontSize: 13, color: colors.primary, fontWeight: '600' },
    notifItem: {
        flexDirection: 'row', alignItems: 'center', gap: 12,
        paddingHorizontal: 16, paddingVertical: 14,
        backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.divider,
    },
    notifUnread: { backgroundColor: colors.unreadBackground },
    notifIcon: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
    notifContent: { flex: 1 },
    notifTitle: { fontSize: 14, fontWeight: '600', color: colors.textPrimary, marginBottom: 2 },
    notifBody: { fontSize: 13, color: colors.textSecondary, lineHeight: 18 },
    notifDate: { fontSize: 11, color: colors.textLight, marginTop: 4 },
    unreadDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary },
    empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
    emptyText: { fontSize: 16, fontWeight: '600', color: colors.textSecondary },
    backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
});

export default NotificationsScreen;
