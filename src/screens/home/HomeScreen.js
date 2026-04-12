// ===========================================
// HomeScreen — TerangaJob
// Écran d'accueil
// ===========================================

import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    FlatList,
    RefreshControl,
    ActivityIndicator,
    useWindowDimensions,
    Platform,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import Button from '../../components/ui/Button';
import Avatar from '../../components/ui/Avatar';
import TaskCard from '../../components/TaskCard';
import useNotifications from '../../hooks/useNotifications';
import { subscribeToTasks } from '../../services/taskService';
import { cacheGet, cacheSet, CACHE_KEYS } from '../../services/cacheService';
import useFavorites from '../../hooks/useFavorites';

import categories from '../../constants/categories';
import i18n from '../../i18n';
import { getCurrentLanguage } from '../../i18n';

const HomeScreen = ({ navigation }) => {
    const { userData, logout } = useAuth();
    const { colors, isDark } = useTheme();
    const insets = useSafeAreaInsets();
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const { unreadCount: unreadNotifs } = useNotifications();
    const { toggleFavorite, isFavorite } = useFavorites();

    const styles = getStyles(colors, insets);
    const { width } = useWindowDimensions();
    const isDesktopWeb = Platform.OS === 'web' && width > 768;
    const numColumns = isDesktopWeb ? 1 : (width > 768 ? 2 : 1);

    useEffect(() => {
        // 1. Charger immédiatement depuis le cache (stale-while-revalidate)
        const loadCached = async () => {
            const cached = await cacheGet(CACHE_KEYS.HOME_TASKS, true);
            if (cached && cached.length > 0) {
                setTasks(cached);
                setLoading(false); // Affichage instantané
            }
        };
        loadCached();

        // 2. Souscrire aux données live Firestore
        const unsubscribe = subscribeToTasks({ limit: 10 }, (updatedTasks) => {
            setTasks(updatedTasks);
            setLoading(false);
            setRefreshing(false);
            // Sauvegarder en cache pour la prochaine ouverture
            const serializable = updatedTasks.map(t => ({
                ...t,
                createdAt: t.createdAt?.toDate ? t.createdAt.toDate().toISOString() : t.createdAt,
                updatedAt: t.updatedAt?.toDate ? t.updatedAt.toDate().toISOString() : t.updatedAt,
            }));
            cacheSet(CACHE_KEYS.HOME_TASKS, serializable, 60);
        }, (err) => {
            console.error('[HomeScreen] Error subscribeToTasks:', err);
            setLoading(false);
            setRefreshing(false);
        });

        return () => unsubscribe();
    }, []);

    const onRefresh = async () => {
        setRefreshing(true);
        // Invalider le cache pour forcer un rechargement depuis Firestore
        const { invalidateConfigCache } = require('../../services/appConfigService');
        invalidateConfigCache();
        // Le subscribeToTasks va naturellement mettre à jour les données
        // On arrête le spinner après un délai raisonnable
        setTimeout(() => setRefreshing(false), 2000);
    };

    const handleLogout = async () => {
        await logout();
    };

    // Actions rapides
    const quickActions = [
        { icon: 'wallet-plus-outline', label: 'Recharger', color: colors.primary, onPress: () => navigation.navigate('Profile', { screen: 'Deposit' }) },
        { icon: 'bank-transfer-out', label: 'Retirer', color: colors.success, onPress: () => navigation.navigate('Profile', { screen: 'Withdraw' }) },
        { icon: 'clipboard-list-outline', label: 'Mes tâches', color: colors.warning, onPress: () => navigation.navigate('MyTasks') },
        { icon: 'account-group-outline', label: 'Parrainage', color: colors.accent, onPress: () => navigation.navigate('Profile', { screen: 'Referral' }) },
    ];

    const renderHeader = () => (
        <>
            <StatusBar style={isDark ? 'light' : 'dark'} />

            {/* Sur desktop web, le header/wallet/quickActions/searchBar sont dans le WebShell */}
            {!isDesktopWeb && (
                <>
                    {/* Header */}
                    <View style={styles.header}>
                        <View style={styles.headerTop}>
                            <TouchableOpacity
                                style={styles.userInfo}
                                onPress={() => navigation.navigate('Profile')}
                            >
                                <Avatar
                                    photoURL={userData?.photoURL}
                                    firstName={userData?.prenom}
                                    lastName={userData?.nom}
                                    size={44}
                                    isOnline={true}
                                    showStatus={true}
                                />
                                <View style={styles.greeting}>
                                    <Text style={styles.greetingLabel}>Bonjour 👋</Text>
                                    <Text style={styles.greetingName}>
                                        {userData?.prenom || 'Utilisateur'}
                                    </Text>
                                </View>
                            </TouchableOpacity>

                            <View style={styles.headerActions}>
                                <TouchableOpacity
                                    onPress={() => navigation.navigate('Notifications')}
                                    style={styles.iconButton}
                                >
                                    <MaterialCommunityIcons name="bell-outline" size={22} color={colors.textPrimary} />
                                    {unreadNotifs > 0 && (
                                        <View style={styles.notifBadge}>
                                            <Text style={styles.notifBadgeText}>
                                                {unreadNotifs > 9 ? '9+' : unreadNotifs}
                                            </Text>
                                        </View>
                                    )}
                                </TouchableOpacity>
                            </View>
                        </View>
                    </View>

                    {/* Carte Solde */}
                    <TouchableOpacity
                        style={styles.balanceCard}
                        onPress={() => navigation.navigate('Profile', { screen: 'Wallet' })}
                        activeOpacity={0.9}
                    >
                        <View style={styles.balanceTop}>
                            <Text style={styles.balanceLabel}>Solde disponible</Text>
                            <MaterialCommunityIcons name="chevron-right" size={20} color="rgba(255,255,255,0.7)" />
                        </View>
                        <Text style={styles.balanceAmount}>
                            {(userData?.walletBalance || 0).toLocaleString()} <Text style={styles.balanceCurrency}>FCFA</Text>
                        </Text>
                    </TouchableOpacity>

                    {/* Actions rapides circulaires */}
                    <View style={styles.quickActionsRow}>
                        {quickActions.map((action, index) => (
                            <TouchableOpacity
                                key={index}
                                style={styles.quickAction}
                                onPress={action.onPress}
                                activeOpacity={0.7}
                            >
                                <View style={[styles.quickActionIcon, { backgroundColor: action.color + '12' }]}>
                                    <MaterialCommunityIcons name={action.icon} size={24} color={action.color} />
                                </View>
                                <Text style={styles.quickActionLabel}>{action.label}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>

                    {/* Barre de recherche — masqué à la demande */}
                    {/* <TouchableOpacity
                        style={styles.searchBar}
                        onPress={() => navigation.navigate('Search')}
                    >
                        <MaterialCommunityIcons name="magnify" size={20} color={colors.textLight} />
                        <Text style={styles.searchPlaceholder}>{i18n.t('search.placeholder')}</Text>
                    </TouchableOpacity> */}
                </>
            )}

            {/* Catégories — masqué à la demande */}
            {/* <View style={styles.section}>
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
                            onPress={() => navigation.navigate('Search', { categoryId: cat.id })}
                        >
                            <View style={styles.categoryIcon}>
                                <MaterialCommunityIcons name={cat.icon} size={24} color={cat.color} />
                            </View>
                            <Text style={styles.categoryLabel} numberOfLines={1}>
                                {getCurrentLanguage() === 'wo' ? cat.labelWo : cat.labelFr}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            </View> */}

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
            <MaterialCommunityIcons name="clipboard-text-outline" size={48} color={colors.textLight} />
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
        <View style={{ height: 20 }} />
    );

    if (loading) {
        return (
            <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
                <StatusBar style={isDark ? 'light' : 'dark'} />
                <ActivityIndicator size="large" color={colors.primary} />
            </View>
        );
    }

    // On web: use View instead of SafeAreaView (no native safe areas)
    const Container = isDesktopWeb ? View : SafeAreaView;
    const containerProps = isDesktopWeb ? {} : { edges: ['top'] };

    return (
        <Container style={[styles.container, isDesktopWeb && { backgroundColor: 'transparent' }]} {...containerProps}>
            <FlatList
                key={numColumns}
                data={tasks}
                keyExtractor={(item) => item.id}
                numColumns={numColumns}
                renderItem={({ item }) => (
                    <View style={{ flex: 1, paddingHorizontal: isDesktopWeb ? 2 : 0 }}>
                        <TaskCard
                            task={item}
                            onPress={() => navigation.navigate('TaskDetail', { taskId: item.id })}
                            isFavorite={isFavorite(item.id)}
                            onToggleFavorite={toggleFavorite}
                        />
                    </View>
                )}
                ListHeaderComponent={renderHeader}
                ListHeaderComponentStyle={numColumns > 1 ? { alignSelf: 'center', width: '100%' } : null}
                ListFooterComponent={!isDesktopWeb ? renderFooter : null}
                ListEmptyComponent={renderEmpty}
                contentContainerStyle={[styles.listContent, isDesktopWeb && { paddingHorizontal: 0 }]}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />
                }
            />
        </Container>
    );
};

const getStyles = (colors, insets = { bottom: 0 }) => StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: colors.background,
    },
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },
    // Header
    header: {
        backgroundColor: colors.background,
        paddingTop: 8,
        paddingHorizontal: 20,
        paddingBottom: 4,
    },
    headerTop: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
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
    greetingLabel: {
        fontSize: 13,
        color: colors.textLight,
        fontWeight: '500',
    },
    greetingName: {
        fontSize: 18,
        fontWeight: '700',
        color: colors.textPrimary,
        marginTop: 1,
    },
    headerActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    iconButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
    },
    notifBadge: {
        position: 'absolute',
        top: 6,
        right: 6,
        backgroundColor: colors.error,
        width: 16,
        height: 16,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1.5,
        borderColor: colors.background,
    },
    notifBadgeText: {
        color: '#FFFFFF',
        fontSize: 8,
        fontWeight: '800',
    },
    // Carte Solde
    balanceCard: {
        backgroundColor: colors.primary,
        marginHorizontal: 16,
        marginTop: 16,
        borderRadius: 18,
        paddingHorizontal: 24,
        paddingVertical: 22,
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 12,
        elevation: 6,
    },
    balanceTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    balanceLabel: {
        fontSize: 14,
        color: 'rgba(255,255,255,0.75)',
        fontWeight: '500',
    },
    balanceAmount: {
        fontSize: 34,
        fontWeight: '800',
        color: '#FFFFFF',
    },
    balanceCurrency: {
        fontSize: 16,
        fontWeight: '600',
        color: 'rgba(255,255,255,0.7)',
    },
    // Actions rapides
    quickActionsRow: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        paddingHorizontal: 16,
        paddingTop: 24,
        paddingBottom: 8,
    },
    quickAction: {
        alignItems: 'center',
        width: 72,
    },
    quickActionIcon: {
        width: 52,
        height: 52,
        borderRadius: 26,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 8,
    },
    quickActionLabel: {
        fontSize: 11,
        fontWeight: '600',
        color: colors.textSecondary,
        textAlign: 'center',
    },
    // Barre de recherche
    searchBar: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.surface,
        borderRadius: 14,
        paddingHorizontal: 16,
        paddingVertical: 13,
        gap: 10,
        marginHorizontal: 16,
        marginTop: 16,
    },
    searchPlaceholder: {
        fontSize: 14,
        color: colors.textLight,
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
        marginBottom: 14,
    },
    sectionTitle: {
        fontSize: 17,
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
        gap: 14,
        paddingHorizontal: 4,
        paddingVertical: 4,
    },
    categoryItem: {
        alignItems: 'center',
        width: 72,
    },
    categoryIcon: {
        width: 52,
        height: 52,
        borderRadius: 16,
        backgroundColor: colors.surface,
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
    listContent: {
        paddingBottom: 20,
    },
});

export default HomeScreen;
