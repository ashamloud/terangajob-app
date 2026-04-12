// ===========================================
// SearchScreen.js — TerangaJob
// Recherche de tâches et prestataires — UI Premium
// ===========================================

import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
    View, Text, StyleSheet, FlatList, TextInput,
    TouchableOpacity, ActivityIndicator, ScrollView, Alert, Platform,
    useWindowDimensions, Animated,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import TaskCard from '../../components/TaskCard';
import CategoryPicker from '../../components/CategoryPicker';
import { getAvailableTasks } from '../../services/taskService';
import regions from '../../constants/regions';
import useFavorites from '../../hooks/useFavorites';

import { useTheme } from '../../contexts/ThemeContext';

const SearchScreen = ({ route, navigation }) => {
    const { colors } = useTheme();
    const insets = useSafeAreaInsets();
    const { toggleFavorite, isFavorite } = useFavorites();
    const [query, setQuery] = useState('');
    const [selectedCategory, setSelectedCategory] = useState(null);
    const [selectedRegion, setSelectedRegion] = useState('');
    const [selectedVille, setSelectedVille] = useState('');
    const [showFilters, setShowFilters] = useState(false);
    const [budgetMin, setBudgetMin] = useState('');
    const [budgetMax, setBudgetMax] = useState('');
    const [sortBy, setSortBy] = useState('recent');
    const [urgentOnly, setUrgentOnly] = useState(false);

    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searched, setSearched] = useState(false);

    const filterAnim = useRef(new Animated.Value(0)).current;

    const styles = getStyles(colors, insets);
    const { width } = useWindowDimensions();
    const isDesktopWeb = Platform.OS === 'web' && width > 768;
    const Container = isDesktopWeb ? View : SafeAreaView;
    const containerProps = isDesktopWeb ? {} : { edges: ['top'] };

    // Animation du panneau filtres
    useEffect(() => {
        Animated.timing(filterAnim, {
            toValue: showFilters ? 1 : 0,
            duration: 280,
            useNativeDriver: false,
        }).start();
    }, [showFilters]);

    // Compter le nombre de filtres actifs
    const activeFilterCount = [
        selectedRegion,
        selectedVille,
        budgetMin,
        budgetMax,
        urgentOnly,
        sortBy !== 'recent',
    ].filter(Boolean).length;

    React.useEffect(() => {
        // Appliquer la catégorie passée en paramètre
        if (route?.params?.categoryId) {
            setSelectedCategory(route.params.categoryId);
        }
        handleSearch();
    }, [route?.params?.categoryId]);

    const handleSearch = useCallback(async () => {
        setLoading(true);
        setSearched(true);
        const result = await getAvailableTasks({
            category: selectedCategory || undefined,
            region: selectedRegion || undefined,
            ville: selectedVille || undefined
        });
        if (result.success) {
            let filtered = result.tasks;

            if (query.trim()) {
                filtered = filtered.filter((t) =>
                    t.title.toLowerCase().includes(query.toLowerCase()) ||
                    (t.description || '').toLowerCase().includes(query.toLowerCase())
                );
            }

            if (budgetMin) {
                const min = parseFloat(budgetMin);
                if (!isNaN(min)) filtered = filtered.filter((t) => (t.budget || 0) >= min);
            }

            if (budgetMax) {
                const max = parseFloat(budgetMax);
                if (!isNaN(max)) filtered = filtered.filter((t) => (t.budget || 0) <= max);
            }

            if (urgentOnly) {
                filtered = filtered.filter((t) => t.isUrgent);
            }

            if (sortBy === 'budgetDesc') {
                filtered.sort((a, b) => (b.budget || 0) - (a.budget || 0));
            } else if (sortBy === 'budgetAsc') {
                filtered.sort((a, b) => (a.budget || 0) - (b.budget || 0));
            }

            setTasks(filtered);
        } else {
            console.error('Erreur recherche:', result.error);
            if (result.error?.includes('index')) {
                Alert.alert(
                    "Index Firestore manquant",
                    `Cette recherche nécessite un index. Voici le message complet de Firebase :\n\n${result.error}`,
                    [{ text: "OK" }]
                );
            }
        }
        setLoading(false);
    }, [query, selectedCategory, selectedRegion, selectedVille, budgetMin, budgetMax, sortBy, urgentOnly]);

    const handleSearchRef = useRef(handleSearch);
    useEffect(() => {
        handleSearchRef.current = handleSearch;
    }, [handleSearch]);

    const handleCategorySelect = async (cat) => {
        setSelectedCategory(cat);
        setTimeout(() => handleSearchRef.current(), 0);
    };

    const resetFilters = () => {
        setSelectedRegion('');
        setSelectedVille('');
        setBudgetMin('');
        setBudgetMax('');
        setSortBy('recent');
        setUrgentOnly(false);
        setTimeout(() => handleSearchRef.current(), 0);
    };

    const currentRegionObj = regions.find(r => r.name === selectedRegion);
    const availableVilles = currentRegionObj ? currentRegionObj.villes : [];

    const filterPanelMaxHeight = filterAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [0, 600],
    });
    const filterPanelOpacity = filterAnim.interpolate({
        inputRange: [0, 0.3, 1],
        outputRange: [0, 0, 1],
    });

    // ── Chip composant réutilisable ──
    const Chip = ({ label, active, onPress, icon }) => (
        <TouchableOpacity
            style={[styles.chip, active && styles.chipActive]}
            onPress={onPress}
            activeOpacity={0.7}
        >
            {icon && (
                <MaterialCommunityIcons
                    name={icon}
                    size={14}
                    color={active ? '#FFFFFF' : colors.textSecondary}
                    style={{ marginRight: 4 }}
                />
            )}
            <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {label}
            </Text>
        </TouchableOpacity>
    );

    return (
        <Container style={[styles.container, isDesktopWeb && { backgroundColor: 'transparent' }]} {...containerProps}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.title}>Recherche</Text>
                {activeFilterCount > 0 && (
                    <TouchableOpacity style={styles.resetAllBtn} onPress={resetFilters}>
                        <MaterialCommunityIcons name="filter-remove" size={16} color={colors.error} />
                        <Text style={styles.resetAllText}>Réinitialiser</Text>
                    </TouchableOpacity>
                )}
            </View>

            {/* Barre de recherche premium */}
            <View style={styles.searchContainer}>
                <View style={styles.searchBar}>
                    <MaterialCommunityIcons name="magnify" size={22} color={colors.primary} />
                    <TextInput
                        style={styles.searchInput}
                        placeholder="Chercher une tâche..."
                        placeholderTextColor={colors.textLight}
                        value={query}
                        onChangeText={setQuery}
                        onSubmitEditing={handleSearch}
                        returnKeyType="search"
                    />
                    {query.length > 0 && (
                        <TouchableOpacity onPress={() => { setQuery(''); setTimeout(() => handleSearchRef.current(), 0); }}>
                            <MaterialCommunityIcons name="close-circle" size={20} color={colors.textLight} />
                        </TouchableOpacity>
                    )}
                </View>
                <TouchableOpacity
                    style={[
                        styles.filterBtn,
                        showFilters && styles.filterBtnOpen,
                        activeFilterCount > 0 && styles.filterBtnActive,
                    ]}
                    onPress={() => setShowFilters(!showFilters)}
                    activeOpacity={0.7}
                >
                    <MaterialCommunityIcons
                        name={showFilters ? 'close' : 'tune-variant'}
                        size={22}
                        color={activeFilterCount > 0 || showFilters ? '#FFFFFF' : colors.primary}
                    />
                    {activeFilterCount > 0 && !showFilters && (
                        <View style={styles.filterBadge}>
                            <Text style={styles.filterBadgeText}>{activeFilterCount}</Text>
                        </View>
                    )}
                </TouchableOpacity>
            </View>

            {/* Panneau de filtres animé */}
            <Animated.View style={[
                styles.filtersWrapper,
                {
                    maxHeight: filterPanelMaxHeight,
                    opacity: filterPanelOpacity,
                    overflow: 'hidden',
                },
            ]}>
                <View style={styles.filtersPanel}>
                    {/* ── Région ── */}
                    <View style={styles.filterSection}>
                        <View style={styles.filterLabelRow}>
                            <MaterialCommunityIcons name="map-marker-radius" size={16} color={colors.primary} />
                            <Text style={styles.filterLabel}>Région</Text>
                        </View>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
                            <Chip
                                label="Toutes"
                                active={!selectedRegion}
                                onPress={() => { setSelectedRegion(''); setSelectedVille(''); handleSearch(); }}
                                icon="earth"
                            />
                            {regions.map(r => (
                                <Chip
                                    key={r.id}
                                    label={r.name}
                                    active={selectedRegion === r.name}
                                    onPress={() => { setSelectedRegion(r.name); setSelectedVille(''); setTimeout(() => handleSearchRef.current(), 0); }}
                                />
                            ))}
                        </ScrollView>
                    </View>

                    {/* ── Ville ── */}
                    {selectedRegion && availableVilles.length > 0 && (
                        <View style={styles.filterSection}>
                            <View style={styles.filterLabelRow}>
                                <MaterialCommunityIcons name="city" size={16} color={colors.primary} />
                                <Text style={styles.filterLabel}>Ville / Département</Text>
                            </View>
                            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
                                <Chip
                                    label="Toutes"
                                    active={!selectedVille}
                                    onPress={() => { setSelectedVille(''); setTimeout(() => handleSearchRef.current(), 0); }}
                                />
                                {availableVilles.map((ville, idx) => (
                                    <Chip
                                        key={idx}
                                        label={ville}
                                        active={selectedVille === ville}
                                        onPress={() => { setSelectedVille(ville); setTimeout(() => handleSearchRef.current(), 0); }}
                                    />
                                ))}
                            </ScrollView>
                        </View>
                    )}

                    {/* ── Budget ── */}
                    <View style={styles.filterSection}>
                        <View style={styles.filterLabelRow}>
                            <MaterialCommunityIcons name="cash" size={16} color={colors.primary} />
                            <Text style={styles.filterLabel}>Budget (FCFA)</Text>
                        </View>
                        <View style={styles.budgetRow}>
                            <View style={styles.budgetInputWrapper}>
                                <MaterialCommunityIcons name="arrow-down" size={14} color={colors.textLight} />
                                <TextInput
                                    style={styles.budgetInput}
                                    placeholder="Min"
                                    placeholderTextColor={colors.textLight}
                                    value={budgetMin}
                                    onChangeText={setBudgetMin}
                                    keyboardType="numeric"
                                    onSubmitEditing={handleSearch}
                                />
                            </View>
                            <View style={styles.budgetDash}>
                                <View style={styles.budgetDashLine} />
                            </View>
                            <View style={styles.budgetInputWrapper}>
                                <MaterialCommunityIcons name="arrow-up" size={14} color={colors.textLight} />
                                <TextInput
                                    style={styles.budgetInput}
                                    placeholder="Max"
                                    placeholderTextColor={colors.textLight}
                                    value={budgetMax}
                                    onChangeText={setBudgetMax}
                                    keyboardType="numeric"
                                    onSubmitEditing={handleSearch}
                                />
                            </View>
                        </View>
                    </View>

                    {/* ── Tri ── */}
                    <View style={styles.filterSection}>
                        <View style={styles.filterLabelRow}>
                            <MaterialCommunityIcons name="sort" size={16} color={colors.primary} />
                            <Text style={styles.filterLabel}>Trier par</Text>
                        </View>
                        <View style={styles.chipsRow}>
                            {[
                                { id: 'recent', label: 'Récentes', icon: 'clock-outline' },
                                { id: 'budgetDesc', label: 'Budget ↓', icon: 'trending-down' },
                                { id: 'budgetAsc', label: 'Budget ↑', icon: 'trending-up' },
                            ].map(s => (
                                <Chip
                                    key={s.id}
                                    label={s.label}
                                    active={sortBy === s.id}
                                    icon={s.icon}
                                    onPress={() => { setSortBy(s.id); setTimeout(() => handleSearchRef.current(), 0); }}
                                />
                            ))}
                        </View>
                    </View>

                    {/* ── Urgence ── */}
                    <View style={styles.filterSection}>
                        <TouchableOpacity
                            style={[styles.urgentToggle, urgentOnly && styles.urgentToggleActive]}
                            onPress={() => { setUrgentOnly(!urgentOnly); setTimeout(() => handleSearchRef.current(), 0); }}
                            activeOpacity={0.7}
                        >
                            <MaterialCommunityIcons
                                name="lightning-bolt"
                                size={18}
                                color={urgentOnly ? '#FFFFFF' : colors.warning}
                            />
                            <Text style={[styles.urgentToggleText, urgentOnly && styles.urgentToggleTextActive]}>
                                Urgentes uniquement
                            </Text>
                            <View style={[styles.toggleDot, urgentOnly && styles.toggleDotActive]}>
                                <View style={[styles.toggleDotInner, urgentOnly && styles.toggleDotInnerActive]} />
                            </View>
                        </TouchableOpacity>
                    </View>
                </View>
            </Animated.View>

            {/* Filtres catégorie */}
            <View style={styles.categoryRow}>
                <CategoryPicker
                    mode="horizontal"
                    selected={selectedCategory}
                    onSelect={handleCategorySelect}
                    showAll
                />
            </View>

            {/* Résultats */}
            {loading ? (
                <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 60 }} />
            ) : searched ? (
                <FlatList
                    data={tasks}
                    keyExtractor={(item) => item.id}
                    renderItem={({ item }) => (
                        <View style={{ paddingHorizontal: 16 }}>
                            <TaskCard
                                task={item}
                                onPress={() => navigation.navigate('TaskDetail', { taskId: item.id, task: item })}
                                isFavorite={isFavorite(item.id)}
                                onToggleFavorite={toggleFavorite}
                            />
                        </View>
                    )}
                    ListHeaderComponent={
                        <View style={styles.resultHeader}>
                            <MaterialCommunityIcons name="format-list-bulleted" size={16} color={colors.textSecondary} />
                            <Text style={styles.resultCount}>
                                {tasks.length} résultat{tasks.length !== 1 ? 's' : ''} trouvé{tasks.length !== 1 ? 's' : ''}
                            </Text>
                        </View>
                    }
                    ListEmptyComponent={
                        <View style={styles.empty}>
                            <View style={styles.emptyIconBg}>
                                <MaterialCommunityIcons name="magnify-close" size={48} color={colors.primary} />
                            </View>
                            <Text style={styles.emptyText}>Aucun résultat trouvé</Text>
                            <Text style={styles.emptySubtext}>Essayez un autre mot-clé ou modifiez vos filtres</Text>
                        </View>
                    }
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 20) + 80 }}
                />
            ) : (
                <View style={styles.placeholder}>
                    <View style={styles.placeholderIconBg}>
                        <MaterialCommunityIcons name="magnify" size={48} color={colors.primary} />
                    </View>
                    <Text style={styles.placeholderText}>Recherchez une tâche ou choisissez une catégorie</Text>
                </View>
            )}
        </Container>
    );
};

const getStyles = (colors, insets = { bottom: 0 }) => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },

    // Header
    header: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: 20, paddingTop: 10, paddingBottom: 4,
    },
    title: { fontSize: 24, fontWeight: '800', color: colors.textPrimary, letterSpacing: -0.3 },
    resetAllBtn: {
        flexDirection: 'row', alignItems: 'center', gap: 4,
        paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20,
        backgroundColor: colors.error + '10',
    },
    resetAllText: { fontSize: 12, fontWeight: '600', color: colors.error },

    // Search Bar
    searchContainer: {
        flexDirection: 'row', alignItems: 'center', gap: 10,
        marginHorizontal: 16, marginTop: 12, marginBottom: 8,
    },
    searchBar: {
        flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10,
        backgroundColor: colors.surface, borderRadius: 16,
        paddingHorizontal: 16, paddingVertical: 14,
        borderWidth: 1.5, borderColor: colors.divider,
        shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04, shadowRadius: 8, elevation: 2,
    },
    searchInput: { flex: 1, fontSize: 15, color: colors.textPrimary, fontWeight: '500' },
    filterBtn: {
        width: 50, height: 50, borderRadius: 16,
        backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center',
        borderWidth: 1.5, borderColor: colors.divider,
        shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04, shadowRadius: 8, elevation: 2,
    },
    filterBtnOpen: {
        backgroundColor: colors.primary, borderColor: colors.primary,
        transform: [{ rotate: '0deg' }],
    },
    filterBtnActive: {
        backgroundColor: colors.primary, borderColor: colors.primary,
    },
    filterBadge: {
        position: 'absolute', top: -4, right: -4,
        width: 20, height: 20, borderRadius: 10,
        backgroundColor: colors.error, alignItems: 'center', justifyContent: 'center',
        borderWidth: 2, borderColor: colors.background,
    },
    filterBadgeText: { fontSize: 10, fontWeight: '800', color: '#FFFFFF' },

    // Filters Panel
    filtersWrapper: {},
    filtersPanel: {
        marginHorizontal: 16,
        backgroundColor: colors.surface,
        borderRadius: 20,
        paddingVertical: 16,
        paddingHorizontal: 16,
        borderWidth: 1, borderColor: colors.divider,
        shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.06, shadowRadius: 12, elevation: 3,
        marginBottom: 8,
    },
    filterSection: {
        marginBottom: 14,
    },
    filterLabelRow: {
        flexDirection: 'row', alignItems: 'center', gap: 6,
        marginBottom: 10,
    },
    filterLabel: {
        fontSize: 13, fontWeight: '700', color: colors.textPrimary,
        letterSpacing: 0.2,
    },

    // Chips
    chipsRow: {
        flexDirection: 'row', flexWrap: 'wrap', gap: 8,
    },
    chip: {
        flexDirection: 'row', alignItems: 'center',
        paddingHorizontal: 14, paddingVertical: 9,
        borderRadius: 12, backgroundColor: colors.background,
        borderWidth: 1.5, borderColor: colors.divider,
    },
    chipActive: {
        backgroundColor: colors.primary, borderColor: colors.primary,
        shadowColor: colors.primary, shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25, shadowRadius: 4, elevation: 3,
    },
    chipText: { fontSize: 13, color: colors.textSecondary, fontWeight: '600' },
    chipTextActive: { color: '#FFFFFF', fontWeight: '700' },

    // Budget
    budgetRow: {
        flexDirection: 'row', alignItems: 'center', gap: 8,
    },
    budgetInputWrapper: {
        flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8,
        backgroundColor: colors.background, borderRadius: 12,
        paddingHorizontal: 12, paddingVertical: 10,
        borderWidth: 1.5, borderColor: colors.divider,
    },
    budgetInput: {
        flex: 1, fontSize: 14, color: colors.textPrimary, fontWeight: '500',
    },
    budgetDash: {
        width: 20, alignItems: 'center', justifyContent: 'center',
    },
    budgetDashLine: {
        width: 12, height: 2, backgroundColor: colors.textLight, borderRadius: 1,
    },

    // Urgent toggle
    urgentToggle: {
        flexDirection: 'row', alignItems: 'center', gap: 8,
        paddingHorizontal: 14, paddingVertical: 12,
        borderRadius: 14, backgroundColor: colors.warning + '10',
        borderWidth: 1.5, borderColor: colors.warning + '30',
    },
    urgentToggleActive: {
        backgroundColor: colors.warning, borderColor: colors.warning,
    },
    urgentToggleText: { flex: 1, fontSize: 13, fontWeight: '600', color: colors.warning },
    urgentToggleTextActive: { color: '#FFFFFF' },
    toggleDot: {
        width: 24, height: 24, borderRadius: 12,
        backgroundColor: colors.warning + '20', alignItems: 'center', justifyContent: 'center',
    },
    toggleDotActive: { backgroundColor: 'rgba(255,255,255,0.3)' },
    toggleDotInner: {
        width: 10, height: 10, borderRadius: 5, backgroundColor: colors.background,
    },
    toggleDotInnerActive: { backgroundColor: '#FFFFFF' },

    // Category
    categoryRow: { paddingVertical: 6 },

    // Results
    resultHeader: {
        flexDirection: 'row', alignItems: 'center', gap: 6,
        paddingHorizontal: 16, marginVertical: 8,
    },
    resultCount: { fontSize: 13, color: colors.textSecondary, fontWeight: '500' },

    // Empty
    empty: { alignItems: 'center', paddingTop: 60, paddingHorizontal: 40 },
    emptyIconBg: {
        width: 80, height: 80, borderRadius: 24,
        backgroundColor: colors.primary + '10',
        alignItems: 'center', justifyContent: 'center', marginBottom: 16,
    },
    emptyText: { fontSize: 18, fontWeight: '700', color: colors.textPrimary, marginBottom: 6 },
    emptySubtext: { fontSize: 14, color: colors.textSecondary, textAlign: 'center', lineHeight: 20 },

    // Placeholder
    placeholder: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, paddingHorizontal: 50 },
    placeholderIconBg: {
        width: 90, height: 90, borderRadius: 28,
        backgroundColor: colors.primary + '10',
        alignItems: 'center', justifyContent: 'center',
    },
    placeholderText: { fontSize: 16, color: colors.textSecondary, textAlign: 'center', lineHeight: 24, fontWeight: '500' },
});

export default SearchScreen;
