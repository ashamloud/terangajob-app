// ===========================================
// HomeScreen — TerangaJob
// Écran d'accueil avec tâches réelles Firestore
// ===========================================

import React, { useState, useEffect, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    FlatList,
    RefreshControl,
    ActivityIndicator,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Avatar from '../../components/ui/Avatar';
import TaskCard from '../../components/TaskCard';
import colors from '../../constants/colors';
import categories from '../../constants/categories';
import i18n from '../../i18n';
import { changeLanguage, getCurrentLanguage } from '../../i18n';
import { getAvailableTasks } from '../../services/taskService';
import { getUnreadCount } from '../../services/notificationService';

const HomeScreen = ({ navigation }) => {
    const { userData, logout } = useAuth();
    const { colors } = useTheme(); // Récupération du thème actuel
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [unreadNotifs, setUnreadNotifs] = useState(0);

    // On génère les styles dynamiquement
    const styles = getStyles(colors);

    // Charger les tâches
    const loadTasks = useCallback(async () => {
        try {
            const result = await getAvailableTasks({ limit: 10 });
            if (result.success) setTasks(result.tasks);
        } catch (e) {
            console.log('Erreur chargement tâches:', e);
        }
        setLoading(false);
    }, []);

    // Charger le compteur de notifications
    const loadNotifCount = useCallback(async () => {
        if (userData?.uid) {
            const result = await getUnreadCount(userData.uid);
            if (result.success) setUnreadNotifs(result.count);
        }
    }, [userData?.uid]);

    useEffect(() => {
        loadTasks();
        loadNotifCount();
    }, [loadTasks, loadNotifCount]);

    const onRefresh = async () => {
        setRefreshing(true);
        await Promise.all([loadTasks(), loadNotifCount()]);
        setRefreshing(false);
    };

    const handleLanguageToggle = async () => {
        const currentLang = getCurrentLanguage();
        const newLang = currentLang === 'fr' ? 'wo' : 'fr';
        await changeLanguage(newLang);
        navigation.reset({ index: 0, routes: [{ name: 'HomeMain' }] });
    };

    const handleLogout = async () => {
        await logout();
    };

    const renderHeader = () => (
        <>
            <StatusBar style="light" />

            {/* En-tête */}
            <View style={styles.header}>
                <View style={styles.headerTop}>
                    <View style={styles.userInfo}>
                        <Avatar
                            photoURL={userData?.photoURL}
                            firstName={userData?.prenom}
                            lastName={userData?.nom}
                            size={48}
                            isOnline={true}
                            showStatus={true}
                        />
                        <View style={styles.greeting}>
                            <Text style={styles.greetingText}>
                                {i18n.t('home.greeting', { name: userData?.prenom || 'Utilisateur' })}
                            </Text>
                            <View style={styles.verificationRow}>
                                {userData?.isVerified ? (
                                    <Badge label={i18n.t('profile.verified')} variant="success" icon="check-decagram" size="sm" />
                                ) : (
                                    <Badge label={i18n.t('profile.notVerified')} variant="warning" icon="alert-circle" size="sm" />
                                )}
                            </View>
                        </View>
                    </View>

                    <View style={styles.headerActions}>
                        {/* Bouton notifications */}
                        <TouchableOpacity
                            onPress={() => navigation.navigate('Notifications')}
                            style={styles.notifButton}
                        >
                            <MaterialCommunityIcons name="bell-outline" size={22} color={colors.white} />
                            {unreadNotifs > 0 && (
                                <View style={styles.notifBadge}>
                                    <Text style={styles.notifBadgeText}>
                                        {unreadNotifs > 9 ? '9+' : unreadNotifs}
                                    </Text>
                                </View>
                            )}
                        </TouchableOpacity>

                        {/* Bouton de langue */}
                        <TouchableOpacity onPress={handleLanguageToggle} style={styles.langButton}>
                            <Text style={styles.langText}>
                                {getCurrentLanguage() === 'fr' ? 'WO' : 'FR'}
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Barre de recherche */}
                <TouchableOpacity
                    style={styles.searchBar}
                    onPress={() => navigation.navigate('Search')}
                >
                    <MaterialCommunityIcons name="magnify" size={20} color={colors.textSecondary} />
                    <Text style={styles.searchPlaceholder}>{i18n.t('search.placeholder')}</Text>
                </TouchableOpacity>
            </View>

            {/* Catégories */}
            <View style={styles.section}>
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>{i18n.t('home.categories')}</Text>
                    <TouchableOpacity onPress={() => navigation.navigate('Search')}>
                        <Text style={styles.seeAll}>{i18n.t('common.seeAll')}</Text>
                    </TouchableOpacity>
                </View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoriesRow}>
                    {categories.slice(0, 8).map((cat) => (
                        <TouchableOpacity
                            key={cat.id}
                            style={styles.categoryItem}
                            onPress={() => navigation.navigate('Search')}
                        >
                            <View style={[styles.categoryIcon, { backgroundColor: cat.color + '15' }]}>
                                <MaterialCommunityIcons name={cat.icon} size={24} color={cat.color} />
                            </View>
                            <Text style={styles.categoryLabel} numberOfLines={1}>
                                {getCurrentLanguage() === 'wo' ? cat.labelWo : cat.labelFr}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            </View>

            {/* Titre tâches récentes */}
            <View style={styles.section}>
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>{i18n.t('home.recentTasks')}</Text>
                    <TouchableOpacity onPress={() => navigation.navigate('TaskList')}>
                        <Text style={styles.seeAll}>{i18n.t('common.seeAll')}</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </>
    );

    const renderEmpty = () => (
        <View style={styles.emptyState}>
            <MaterialCommunityIcons name="clipboard-text-outline" size={60} color={colors.textLight} />
            <Text style={styles.emptyText}>
                {i18n.locale === 'wo'
                    ? 'Liggéey amul fi léegi. Dellu ci gannaaw.'
                    : 'Aucune tâche disponible pour le moment.'}
            </Text>
            <Text style={styles.emptySubtext}>
                {i18n.locale === 'wo'
                    ? 'Tâches yi dinañu feeñ fii.'
                    : 'Les tâches publiées apparaîtront ici.'}
            </Text>
        </View>
    );

    const renderFooter = () => (
        <View style={styles.section}>
            <Button
                title={i18n.t('auth.logout')}
                onPress={handleLogout}
                variant="outline"
                icon="logout"
            />
        </View>
    );

    if (loading) {
        return (
            <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
                <StatusBar style="light" />
                <ActivityIndicator size="large" color={colors.primary} />
            </View>
        );
    }

    return (
        <FlatList
            style={styles.container}
            data={tasks}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
                <View style={{ paddingHorizontal: 16, marginBottom: 12 }}>
                    <TaskCard
                        task={item}
                        onPress={() => navigation.navigate('TaskDetail', { taskId: item.id, task: item })}
                    />
                </View>
            )}
            ListHeaderComponent={renderHeader}
            ListEmptyComponent={renderEmpty}
            ListFooterComponent={renderFooter}
            refreshControl={
                <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />
            }
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 30 }}
        />
    );
};

const getStyles = (colors) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },
    // En-tête
    header: {
        backgroundColor: colors.primary,
        paddingTop: 50,
        paddingHorizontal: 20,
        paddingBottom: 20,
        borderBottomLeftRadius: 24,
        borderBottomRightRadius: 24,
    },
    headerTop: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 16,
    },
    userInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    greeting: {
        marginLeft: 12,
        flex: 1,
    },
    greetingText: {
        fontSize: 16,
        fontWeight: '700',
        color: '#FFFFFF', // Garder blanc car fond vert
        marginBottom: 4,
    },
    verificationRow: {
        flexDirection: 'row',
    },
    headerActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    notifButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
    },
    notifBadge: {
        position: 'absolute',
        top: 2,
        right: 2,
        backgroundColor: colors.secondary,
        width: 18,
        height: 18,
        borderRadius: 9,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1.5,
        borderColor: colors.primary,
    },
    notifBadgeText: {
        color: '#FFFFFF',
        fontSize: 9,
        fontWeight: '800',
    },
    langButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    langText: {
        color: '#FFFFFF',
        fontWeight: '800',
        fontSize: 13,
    },
    // Barre de recherche
    searchBar: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.white,
        borderRadius: 12,
        paddingHorizontal: 14,
        paddingVertical: 12,
        gap: 8,
    },
    searchPlaceholder: {
        fontSize: 14,
        color: colors.textSecondary,
    },
    // Sections
    section: {
        padding: 20,
        paddingBottom: 0,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: colors.textPrimary,
    },
    seeAll: {
        fontSize: 13,
        fontWeight: '600',
        color: colors.primary,
    },
    // Catégories
    categoriesRow: {
        gap: 12,
    },
    categoryItem: {
        alignItems: 'center',
        width: 72,
    },
    categoryIcon: {
        width: 56,
        height: 56,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 6,
    },
    categoryLabel: {
        fontSize: 11,
        color: colors.textSecondary,
        textAlign: 'center',
        fontWeight: '500',
    },
    // État vide
    emptyState: {
        alignItems: 'center',
        paddingVertical: 40,
        backgroundColor: colors.white,
        borderRadius: 16,
        marginHorizontal: 20,
    },
    emptyText: {
        fontSize: 15,
        fontWeight: '600',
        color: colors.textSecondary,
        marginTop: 12,
        textAlign: 'center',
    },
    emptySubtext: {
        fontSize: 13,
        color: colors.textLight,
        marginTop: 4,
        textAlign: 'center',
    },
});

export default HomeScreen;
