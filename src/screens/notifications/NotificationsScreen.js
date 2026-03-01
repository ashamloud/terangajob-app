// ===========================================
// NotificationsScreen.js — TerangaJob
// Liste des notifications
// ===========================================

import React, { useState, useEffect } from 'react';
import {
    View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Alert,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import {
    getUserNotifications,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    subscribeToNotifications,
    deleteNotification,
    deleteAllNotifications,
} from '../../services/notificationService';

const getNotifIcons = (colors) => ({
    message: { icon: 'message-text', color: colors.info },
    task: { icon: 'clipboard-check', color: colors.primary },
    payment: { icon: 'wallet', color: colors.success },
    system: { icon: 'shield-alert', color: colors.accent || '#FF4D4D' },
});

const NotificationsScreen = ({ navigation }) => {
    const { user } = useAuth();
    const { colors } = useTheme(); // On récupère les couleurs du thème actuel
    const insets = useSafeAreaInsets();
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);

    // On génère les styles dynamiquement
    const styles = getStyles(colors, insets);

    useEffect(() => {
        setLoading(true);
        const unsubscribe = subscribeToNotifications(
            user.uid,
            (newNotifs) => {
                setNotifications(newNotifs);
                setLoading(false);
            },
            (error) => {
                console.error("Subscription error:", error);
                setLoading(false);
            }
        );

        return () => unsubscribe();
    }, [user.uid]);

    const loadNotifications = async () => {
        // Cette fonction est maintenant utilisée surtout pour le manuel pull-to-refresh
        // Bien que l'onSnapshot s'en occupe déjà, gardons-le pour forcer un re-fetch si besoin.
        setLoading(true);
        const result = await getUserNotifications(user.uid);
        if (result.success) {
            setNotifications(result.notifications);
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

    const handleDelete = async (notifId) => {
        Alert.alert(
            "Supprimer",
            "Voulez-vous supprimer cette notification ?",
            [
                { text: "Annuler", style: "cancel" },
                {
                    text: "Supprimer",
                    style: "destructive",
                    onPress: async () => {
                        await deleteNotification(notifId);
                    }
                }
            ]
        );
    };

    const handleDeleteAll = async () => {
        Alert.alert(
            "Tout supprimer",
            "Voulez-vous supprimer toutes vos notifications ?",
            [
                { text: "Annuler", style: "cancel" },
                {
                    text: "Supprimer tout",
                    style: "destructive",
                    onPress: async () => {
                        await deleteAllNotifications(user.uid);
                    }
                }
            ]
        );
    };

    const formatDate = (timestamp) => {
        if (!timestamp) return "À l'instant";
        const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
        if (isNaN(date.getTime())) return "À l'instant";
        const now = new Date();
        const diff = Math.floor((now - date) / 1000 / 60);
        if (diff < 1) return "À l'instant";
        if (diff < 60) return `Il y a ${diff} min`;
        if (diff < 1440) return `Il y a ${Math.floor(diff / 60)}h`;
        return date.toLocaleDateString('fr-SN', { day: 'numeric', month: 'short' });
    };

    const unreadCount = notifications.filter((n) => !n.read).length;

    const NOTIF_ICONS = getNotifIcons(colors);

    const renderNotification = ({ item }) => {
        const { icon, color } = NOTIF_ICONS[item.type] || NOTIF_ICONS.system;
        return (
            <TouchableOpacity
                style={[styles.notifItem, !item.read && styles.notifUnread]}
                onPress={() => {
                    if (!item.read) handleMarkRead(item.id);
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
                <TouchableOpacity
                    style={styles.deleteBtn}
                    onPress={() => handleDelete(item.id)}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                    <MaterialCommunityIcons name="delete-outline" size={20} color={colors.textLight} />
                </TouchableOpacity>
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
                {notifications.length > 0 && (
                    <TouchableOpacity onPress={handleDeleteAll} style={{ marginLeft: 12 }}>
                        <MaterialCommunityIcons name="delete-sweep-outline" size={22} color={colors.textLight} />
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
                            <View style={styles.emptyIconContainer}>
                                <View style={styles.emptyIconRing}>
                                    <View style={styles.emptyIconInner}>
                                        <MaterialCommunityIcons name="bell-sleep-outline" size={48} color={colors.primary} />
                                    </View>
                                </View>
                            </View>
                            <Text style={styles.emptyTitle}>Aucune notification</Text>
                            <Text style={styles.emptySubtitle}>
                                Vous recevrez ici les alertes sur vos tâches, messages et paiements.
                            </Text>
                            <TouchableOpacity
                                style={styles.emptyAction}
                                onPress={() => navigation.navigate('MainTabs', { screen: 'Home' })}
                            >
                                <MaterialCommunityIcons name="compass-outline" size={18} color={colors.primary} />
                                <Text style={styles.emptyActionText}>Explorer les tâches</Text>
                            </TouchableOpacity>
                        </View>
                    }
                    contentContainerStyle={notifications.length === 0 ? { flexGrow: 1 } : { paddingBottom: Math.max(insets.bottom, 20) + 60 }}
                    showsVerticalScrollIndicator={false}
                />
            )}
        </SafeAreaView>
    );
};

const getStyles = (colors, insets = { bottom: 0 }) => StyleSheet.create({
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
    backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
    deleteBtn: { padding: 8, marginLeft: 4 },
    // Empty state premium design
    empty: {
        flex: 1, alignItems: 'center', justifyContent: 'center',
        paddingHorizontal: 40, paddingBottom: 60,
    },
    emptyIconContainer: {
        marginBottom: 28,
    },
    emptyIconRing: {
        width: 120, height: 120, borderRadius: 60,
        backgroundColor: colors.primary + '08',
        borderWidth: 2, borderColor: colors.primary + '15',
        alignItems: 'center', justifyContent: 'center',
    },
    emptyIconInner: {
        width: 88, height: 88, borderRadius: 44,
        backgroundColor: colors.primary + '12',
        alignItems: 'center', justifyContent: 'center',
    },
    emptyTitle: {
        fontSize: 20, fontWeight: '800', color: colors.textPrimary,
        marginBottom: 10, textAlign: 'center',
    },
    emptySubtitle: {
        fontSize: 14, color: colors.textSecondary, textAlign: 'center',
        lineHeight: 22, marginBottom: 28,
    },
    emptyAction: {
        flexDirection: 'row', alignItems: 'center', gap: 8,
        paddingHorizontal: 24, paddingVertical: 12,
        borderRadius: 24, backgroundColor: colors.primarySurface,
        borderWidth: 1.5, borderColor: colors.primary + '25',
    },
    emptyActionText: {
        fontSize: 14, fontWeight: '700', color: colors.primary,
    },
});

export default NotificationsScreen;
