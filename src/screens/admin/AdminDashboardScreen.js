// ===========================================
// AdminDashboardScreen.js — TerangaJob
// Dashboard admin web (statistiques, utilisateurs, tâches)
// ===========================================

import React, { useState, useEffect } from 'react';
import {
    View, Text, StyleSheet, ScrollView, TouchableOpacity,
    ActivityIndicator, Platform, useWindowDimensions, FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import {
    collection, getDocs, query, where, orderBy, limit, getCountFromServer,
} from 'firebase/firestore';
import { db } from '../../../firebaseConfig';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import Avatar from '../../components/ui/Avatar';

const AdminDashboardScreen = ({ navigation }) => {
    const { userData, user } = useAuth();
    const { colors } = useTheme();
    const { width } = useWindowDimensions();
    const isDesktopWeb = Platform.OS === 'web' && width > 768;
    const Container = isDesktopWeb ? View : SafeAreaView;
    const containerProps = isDesktopWeb ? {} : { edges: ['top'] };

    const [stats, setStats] = useState(null);
    const [recentUsers, setRecentUsers] = useState([]);
    const [recentTasks, setRecentTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('overview');

    const styles = getStyles(colors, isDesktopWeb);

    // Vérifier admin
    const isAdmin = userData?.role === 'admin' || userData?.email === 'terangajob@gmail.com';

    useEffect(() => {
        if (isAdmin) loadDashboardData();
    }, [isAdmin]);

    const loadDashboardData = async () => {
        setLoading(true);
        try {
            // Stats agrégées
            const [usersSnap, tasksSnap, transactionsSnap] = await Promise.all([
                getCountFromServer(collection(db, 'users')),
                getCountFromServer(collection(db, 'tasks')),
                getCountFromServer(collection(db, 'transactions')),
            ]);

            // Tâches ouvertes
            const openTasksSnap = await getCountFromServer(
                query(collection(db, 'tasks'), where('status', '==', 'open'))
            );

            // Tâches complétées
            const completedTasksSnap = await getCountFromServer(
                query(collection(db, 'tasks'), where('status', '==', 'completed'))
            );

            setStats({
                totalUsers: usersSnap.data().count,
                totalTasks: tasksSnap.data().count,
                totalTransactions: transactionsSnap.data().count,
                openTasks: openTasksSnap.data().count,
                completedTasks: completedTasksSnap.data().count,
            });

            // Derniers utilisateurs
            const usersQ = query(collection(db, 'users'), orderBy('createdAt', 'desc'), limit(10));
            const usersRes = await getDocs(usersQ);
            setRecentUsers(usersRes.docs.map(d => ({ id: d.id, ...d.data() })));

            // Dernières tâches
            const tasksQ = query(collection(db, 'tasks'), orderBy('createdAt', 'desc'), limit(10));
            const tasksRes = await getDocs(tasksQ);
            setRecentTasks(tasksRes.docs.map(d => ({ id: d.id, ...d.data() })));

        } catch (error) {
            console.error('[Admin] Dashboard load error:', error);
        }
        setLoading(false);
    };

    if (!isAdmin) {
        return (
            <Container style={[styles.container, isDesktopWeb && { backgroundColor: 'transparent' }]} {...containerProps}>
                <View style={styles.accessDenied}>
                    <MaterialCommunityIcons name="shield-lock-outline" size={64} color={colors.error} />
                    <Text style={styles.accessDeniedTitle}>Accès refusé</Text>
                    <Text style={styles.accessDeniedText}>
                        Vous n'avez pas les permissions administrateur.
                    </Text>
                    <TouchableOpacity
                        style={styles.backBtn}
                        onPress={() => navigation.goBack()}
                    >
                        <Text style={styles.backBtnText}>Retour</Text>
                    </TouchableOpacity>
                </View>
            </Container>
        );
    }

    const StatCard = ({ icon, label, value, color, subValue }) => (
        <View style={[styles.statCard, { borderLeftColor: color }]}>
            <View style={[styles.statIconBg, { backgroundColor: color + '15' }]}>
                <MaterialCommunityIcons name={icon} size={22} color={color} />
            </View>
            <Text style={styles.statValue}>{value}</Text>
            <Text style={styles.statLabel}>{label}</Text>
            {subValue && <Text style={styles.statSub}>{subValue}</Text>}
        </View>
    );

    const formatDate = (timestamp) => {
        if (!timestamp) return '—';
        const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
        return date.toLocaleDateString('fr-SN', { day: 'numeric', month: 'short', year: 'numeric' });
    };

    const tabs = [
        { id: 'overview', label: 'Vue d\'ensemble', icon: 'view-dashboard' },
        { id: 'users', label: 'Utilisateurs', icon: 'account-group' },
        { id: 'tasks', label: 'Tâches', icon: 'clipboard-list' },
    ];

    return (
        <Container style={[styles.container, isDesktopWeb && { backgroundColor: 'transparent' }]} {...containerProps}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={{ padding: 4 }}>
                    <MaterialCommunityIcons name="arrow-left" size={24} color={colors.textPrimary} />
                </TouchableOpacity>
                <View style={{ flex: 1 }}>
                    <Text style={styles.headerTitle}>Dashboard Admin</Text>
                    <Text style={styles.headerSubtitle}>TerangaJob — Panel de gestion</Text>
                </View>
                <TouchableOpacity onPress={loadDashboardData} style={{ padding: 8 }}>
                    <MaterialCommunityIcons name="refresh" size={22} color={colors.primary} />
                </TouchableOpacity>
            </View>

            {/* Tabs */}
            <View style={styles.tabRow}>
                {tabs.map(tab => (
                    <TouchableOpacity
                        key={tab.id}
                        style={[styles.tab, activeTab === tab.id && styles.tabActive]}
                        onPress={() => setActiveTab(tab.id)}
                    >
                        <MaterialCommunityIcons
                            name={tab.icon}
                            size={16}
                            color={activeTab === tab.id ? colors.primary : colors.textLight}
                        />
                        <Text style={[styles.tabText, activeTab === tab.id && styles.tabTextActive]}>
                            {tab.label}
                        </Text>
                    </TouchableOpacity>
                ))}
            </View>

            {loading ? (
                <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 60 }} />
            ) : (
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.scrollContent}
                >
                    {/* OVERVIEW TAB */}
                    {activeTab === 'overview' && stats && (
                        <>
                            <View style={styles.statsGrid}>
                                <StatCard icon="account-group" label="Utilisateurs" value={stats.totalUsers} color="#3B82F6" />
                                <StatCard icon="clipboard-text" label="Total Tâches" value={stats.totalTasks} color="#8B5CF6" />
                                <StatCard icon="clock-outline" label="Tâches ouvertes" value={stats.openTasks} color="#10B981" />
                                <StatCard icon="check-circle" label="Complétées" value={stats.completedTasks} color="#F59E0B" />
                                <StatCard icon="swap-horizontal" label="Transactions" value={stats.totalTransactions} color="#EF4444" />
                                <StatCard
                                    icon="percent"
                                    label="Taux de complétion"
                                    value={stats.totalTasks > 0 ? Math.round((stats.completedTasks / stats.totalTasks) * 100) + '%' : '0%'}
                                    color="#06B6D4"
                                />
                            </View>

                            <Text style={styles.sectionTitle}>🕐 Derniers inscrits</Text>
                            {recentUsers.slice(0, 5).map(u => (
                                <TouchableOpacity
                                    key={u.id}
                                    style={styles.userRow}
                                    onPress={() => navigation.navigate('PublicProfile', { userId: u.id })}
                                >
                                    <Avatar photoURL={u.photoURL} firstName={u.prenom || 'U'} size={36} />
                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.userName}>{u.prenom} {u.nom}</Text>
                                        <Text style={styles.userEmail}>{u.email}</Text>
                                    </View>
                                    <Text style={styles.userDate}>{formatDate(u.createdAt)}</Text>
                                </TouchableOpacity>
                            ))}
                        </>
                    )}

                    {/* USERS TAB */}
                    {activeTab === 'users' && (
                        <>
                            <Text style={styles.sectionTitle}>👥 Tous les utilisateurs récents</Text>
                            {recentUsers.map(u => (
                                <TouchableOpacity
                                    key={u.id}
                                    style={styles.userRow}
                                    onPress={() => navigation.navigate('PublicProfile', { userId: u.id })}
                                >
                                    <Avatar photoURL={u.photoURL} firstName={u.prenom || 'U'} size={40} />
                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.userName}>{u.prenom} {u.nom}</Text>
                                        <Text style={styles.userEmail}>{u.email}</Text>
                                        <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
                                            {u.isVerified && (
                                                <View style={[styles.chip, { backgroundColor: '#10B98115' }]}>
                                                    <Text style={[styles.chipText, { color: '#10B981' }]}>✓ Vérifié</Text>
                                                </View>
                                            )}
                                            <View style={[styles.chip, { backgroundColor: colors.primarySurface }]}>
                                                <Text style={[styles.chipText, { color: colors.primary }]}>
                                                    {(u.walletBalance || 0).toLocaleString()} F
                                                </Text>
                                            </View>
                                        </View>
                                    </View>
                                    <Text style={styles.userDate}>{formatDate(u.createdAt)}</Text>
                                </TouchableOpacity>
                            ))}
                        </>
                    )}

                    {/* TASKS TAB */}
                    {activeTab === 'tasks' && (
                        <>
                            <Text style={styles.sectionTitle}>📋 Dernières tâches publiées</Text>
                            {recentTasks.map(t => {
                                const statusColors = {
                                    open: '#10B981', assigned: '#F59E0B', in_progress: '#3B82F6',
                                    completed: '#6B7280', cancelled: '#EF4444', done: '#8B5CF6',
                                };
                                return (
                                    <TouchableOpacity
                                        key={t.id}
                                        style={styles.taskRow}
                                        onPress={() => navigation.navigate('TaskDetail', { taskId: t.id })}
                                    >
                                        <View style={[styles.taskDot, { backgroundColor: statusColors[t.status] || '#6B7280' }]} />
                                        <View style={{ flex: 1 }}>
                                            <Text style={styles.taskTitle} numberOfLines={1}>{t.title}</Text>
                                            <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
                                                <Text style={styles.taskMeta}>
                                                    {t.budget ? `${t.budget.toLocaleString()} F` : 'Négociable'}
                                                </Text>
                                                <Text style={styles.taskMeta}>•</Text>
                                                <Text style={styles.taskMeta}>{t.status}</Text>
                                                <Text style={styles.taskMeta}>•</Text>
                                                <Text style={styles.taskMeta}>{t.region || 'Sénégal'}</Text>
                                            </View>
                                        </View>
                                        <Text style={styles.userDate}>{formatDate(t.createdAt)}</Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </>
                    )}
                </ScrollView>
            )}
        </Container>
    );
};

const getStyles = (colors, isDesktop) => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
        flexDirection: 'row', alignItems: 'center', gap: 12,
        paddingHorizontal: 16, paddingVertical: 14,
        backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.divider,
    },
    headerTitle: { fontSize: 18, fontWeight: '800', color: colors.textPrimary },
    headerSubtitle: { fontSize: 12, color: colors.textSecondary, marginTop: 1 },
    tabRow: {
        flexDirection: 'row', backgroundColor: colors.white,
        borderBottomWidth: 1, borderBottomColor: colors.divider, paddingHorizontal: 8,
    },
    tab: {
        flexDirection: 'row', alignItems: 'center', gap: 6,
        paddingHorizontal: 16, paddingVertical: 12,
        borderBottomWidth: 2, borderBottomColor: 'transparent',
    },
    tabActive: { borderBottomColor: colors.primary },
    tabText: { fontSize: 13, color: colors.textLight, fontWeight: '500' },
    tabTextActive: { color: colors.primary, fontWeight: '700' },
    scrollContent: { padding: 16, paddingBottom: 80 },
    statsGrid: {
        flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 24,
    },
    statCard: {
        flex: 1, minWidth: isDesktop ? 160 : 140, backgroundColor: colors.white,
        borderRadius: 14, padding: 16, borderLeftWidth: 4,
        shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04, shadowRadius: 4, elevation: 1,
    },
    statIconBg: {
        width: 38, height: 38, borderRadius: 12,
        alignItems: 'center', justifyContent: 'center', marginBottom: 10,
    },
    statValue: { fontSize: 26, fontWeight: '800', color: colors.textPrimary },
    statLabel: { fontSize: 12, color: colors.textSecondary, fontWeight: '500', marginTop: 2 },
    statSub: { fontSize: 11, color: colors.textLight, marginTop: 4 },
    sectionTitle: {
        fontSize: 16, fontWeight: '700', color: colors.textPrimary, marginBottom: 12, marginTop: 8,
    },
    userRow: {
        flexDirection: 'row', alignItems: 'center', gap: 12,
        backgroundColor: colors.white, borderRadius: 12, padding: 14, marginBottom: 8,
        borderWidth: 1, borderColor: colors.divider,
    },
    userName: { fontSize: 14, fontWeight: '600', color: colors.textPrimary },
    userEmail: { fontSize: 12, color: colors.textSecondary, marginTop: 1 },
    userDate: { fontSize: 11, color: colors.textLight, fontWeight: '500' },
    taskRow: {
        flexDirection: 'row', alignItems: 'center', gap: 12,
        backgroundColor: colors.white, borderRadius: 12, padding: 14, marginBottom: 8,
        borderWidth: 1, borderColor: colors.divider,
    },
    taskDot: { width: 10, height: 10, borderRadius: 5 },
    taskTitle: { fontSize: 14, fontWeight: '600', color: colors.textPrimary },
    taskMeta: { fontSize: 12, color: colors.textSecondary },
    chip: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
    chipText: { fontSize: 11, fontWeight: '600' },
    accessDenied: {
        flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, paddingHorizontal: 40,
    },
    accessDeniedTitle: { fontSize: 22, fontWeight: '800', color: colors.textPrimary },
    accessDeniedText: { fontSize: 14, color: colors.textSecondary, textAlign: 'center' },
    backBtn: {
        backgroundColor: colors.primary, borderRadius: 12,
        paddingHorizontal: 24, paddingVertical: 12, marginTop: 16,
    },
    backBtnText: { color: '#FFF', fontWeight: '700', fontSize: 14 },
});

export default AdminDashboardScreen;
