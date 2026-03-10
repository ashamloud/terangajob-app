// ===========================================
// SearchScreen.js — TerangaJob
// Recherche de tâches et prestataires
// ===========================================

import React, { useState, useCallback } from 'react';
import {
    View, Text, StyleSheet, FlatList, TextInput,
    TouchableOpacity, ActivityIndicator, ScrollView, Alert, Platform,
    useWindowDimensions,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import TaskCard from '../../components/TaskCard';
import CategoryPicker from '../../components/CategoryPicker';
import { getAvailableTasks } from '../../services/taskService';
import regions from '../../constants/regions';
import useFavorites from '../../hooks/useFavorites';

import { useTheme } from '../../contexts/ThemeContext';

const SearchScreen = ({ navigation }) => {
    const { colors } = useTheme(); // On récupère les couleurs du thème actuel
    const insets = useSafeAreaInsets();
    const { toggleFavorite, isFavorite } = useFavorites();
    const [query, setQuery] = useState('');
    const [selectedCategory, setSelectedCategory] = useState(null);
    const [selectedRegion, setSelectedRegion] = useState('');
    const [selectedVille, setSelectedVille] = useState('');
    const [showFilters, setShowFilters] = useState(false);
    const [budgetMin, setBudgetMin] = useState('');
    const [budgetMax, setBudgetMax] = useState('');
    const [sortBy, setSortBy] = useState('recent'); // recent, budgetDesc, budgetAsc
    const [urgentOnly, setUrgentOnly] = useState(false);

    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searched, setSearched] = useState(false);

    // On génère les styles dynamiquement
    const styles = getStyles(colors, insets);
    const { width } = useWindowDimensions();
    const isDesktopWeb = Platform.OS === 'web' && width > 768;
    const Container = isDesktopWeb ? View : SafeAreaView;
    const containerProps = isDesktopWeb ? {} : { edges: ['top'] };

    // Charger les tâches au montage
    React.useEffect(() => {
        handleSearch();
    }, []);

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

            // Filtre par texte (titre/description)
            if (query.trim()) {
                filtered = filtered.filter((t) =>
                    t.title.toLowerCase().includes(query.toLowerCase()) ||
                    (t.description || '').toLowerCase().includes(query.toLowerCase())
                );
            }

            // Filtre budget min
            if (budgetMin) {
                const min = parseFloat(budgetMin);
                if (!isNaN(min)) filtered = filtered.filter((t) => (t.budget || 0) >= min);
            }

            // Filtre budget max
            if (budgetMax) {
                const max = parseFloat(budgetMax);
                if (!isNaN(max)) filtered = filtered.filter((t) => (t.budget || 0) <= max);
            }

            // Filtre urgence uniquement
            if (urgentOnly) {
                filtered = filtered.filter((t) => t.isUrgent);
            }

            // Tri
            if (sortBy === 'budgetDesc') {
                filtered.sort((a, b) => (b.budget || 0) - (a.budget || 0));
            } else if (sortBy === 'budgetAsc') {
                filtered.sort((a, b) => (a.budget || 0) - (b.budget || 0));
            }
            // 'recent' = already sorted by Firestore (default)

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

    const handleCategorySelect = async (cat) => {
        setSelectedCategory(cat);
        // On ne recharge pas automatiquement si on a des filtres avancés,
        // on laisse le useEffect ou le handleSearch faire le travail.
        // Mais pour la fluidité, on déclenche une recherche.
        setTimeout(() => handleSearch(), 0);
    };

    // Obtenir la liste des villes pour la région sélectionnée
    const currentRegionObj = regions.find(r => r.name === selectedRegion);
    const availableVilles = currentRegionObj ? currentRegionObj.villes : [];

    return (
        <Container style={[styles.container, isDesktopWeb && { backgroundColor: 'transparent' }]} {...containerProps}>
            <View style={styles.header}>
                <Text style={styles.title}>Recherche</Text>
            </View>

            {/* Barre de recherche et Filtres */}
            <View style={styles.searchContainer}>
                <View style={styles.searchBar}>
                    <MaterialCommunityIcons name="magnify" size={20} color={colors.textLight} />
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
                        <TouchableOpacity onPress={() => { setQuery(''); setTimeout(handleSearch, 0); }}>
                            <MaterialCommunityIcons name="close-circle" size={18} color={colors.textLight} />
                        </TouchableOpacity>
                    )}
                </View>
                <TouchableOpacity
                    style={[styles.filterBtn, (selectedRegion || selectedVille || budgetMin || budgetMax || urgentOnly || sortBy !== 'recent') && styles.filterBtnActive]}
                    onPress={() => setShowFilters(!showFilters)}
                >
                    <MaterialCommunityIcons
                        name="tune-variant"
                        size={22}
                        color={(selectedRegion || selectedVille || budgetMin || budgetMax || urgentOnly || sortBy !== 'recent') ? '#fff' : colors.primary}
                    />
                </TouchableOpacity>
            </View>

            {/* Panneau de filtres déroulant */}
            {showFilters && (
                <View style={styles.filtersPanel}>
                    <Text style={styles.filterLabel}>Région</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
                        <TouchableOpacity
                            style={[styles.filterChip, !selectedRegion && styles.filterChipActive]}
                            onPress={() => { setSelectedRegion(''); setSelectedVille(''); handleSearch(); }}
                        >
                            <Text style={[styles.filterChipText, !selectedRegion && styles.filterChipTextActive]}>Toutes</Text>
                        </TouchableOpacity>
                        {regions.map(r => (
                            <TouchableOpacity
                                key={r.id}
                                style={[styles.filterChip, selectedRegion === r.name && styles.filterChipActive]}
                                onPress={() => { setSelectedRegion(r.name); setSelectedVille(''); setTimeout(handleSearch, 0); }}
                            >
                                <Text style={[styles.filterChipText, selectedRegion === r.name && styles.filterChipTextActive]}>{r.name}</Text>
                            </TouchableOpacity>
                        ))}
                    </ScrollView>

                    {selectedRegion && availableVilles.length > 0 && (
                        <>
                            <Text style={styles.filterLabel}>Ville / Département</Text>
                            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
                                <TouchableOpacity
                                    style={[styles.filterChip, !selectedVille && styles.filterChipActive]}
                                    onPress={() => { setSelectedVille(''); setTimeout(handleSearch, 0); }}
                                >
                                    <Text style={[styles.filterChipText, !selectedVille && styles.filterChipTextActive]}>Toutes</Text>
                                </TouchableOpacity>
                                {availableVilles.map((ville, idx) => (
                                    <TouchableOpacity
                                        key={idx}
                                        style={[styles.filterChip, selectedVille === ville && styles.filterChipActive]}
                                        onPress={() => { setSelectedVille(ville); setTimeout(handleSearch, 0); }}
                                    >
                                        <Text style={[styles.filterChipText, selectedVille === ville && styles.filterChipTextActive]}>{ville}</Text>
                                    </TouchableOpacity>
                                ))}
                            </ScrollView>
                        </>
                    )}
                </View>
            )}

            {/* Panneau filtres avancés */}
            {showFilters && (
                <View style={styles.filtersPanel}>
                    {/* Budget range */}
                    <Text style={styles.filterLabel}>Budget (FCFA)</Text>
                    <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
                        <TextInput
                            style={[styles.budgetInput, { flex: 1 }]}
                            placeholder="Min"
                            placeholderTextColor={colors.textLight}
                            value={budgetMin}
                            onChangeText={setBudgetMin}
                            keyboardType="numeric"
                            onSubmitEditing={handleSearch}
                        />
                        <Text style={{ alignSelf: 'center', color: colors.textLight }}>—</Text>
                        <TextInput
                            style={[styles.budgetInput, { flex: 1 }]}
                            placeholder="Max"
                            placeholderTextColor={colors.textLight}
                            value={budgetMax}
                            onChangeText={setBudgetMax}
                            keyboardType="numeric"
                            onSubmitEditing={handleSearch}
                        />
                    </View>

                    {/* Sort */}
                    <Text style={styles.filterLabel}>Trier par</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
                        {[
                            { id: 'recent', label: '🕐 Récentes' },
                            { id: 'budgetDesc', label: '💰 Budget ↓' },
                            { id: 'budgetAsc', label: '💰 Budget ↑' },
                        ].map(s => (
                            <TouchableOpacity
                                key={s.id}
                                style={[styles.filterChip, sortBy === s.id && styles.filterChipActive]}
                                onPress={() => { setSortBy(s.id); setTimeout(handleSearch, 0); }}
                            >
                                <Text style={[styles.filterChipText, sortBy === s.id && styles.filterChipTextActive]}>{s.label}</Text>
                            </TouchableOpacity>
                        ))}
                    </ScrollView>

                    {/* Urgence toggle */}
                    <TouchableOpacity
                        style={[styles.filterChip, { marginTop: 8, alignSelf: 'flex-start' }, urgentOnly && styles.filterChipActive]}
                        onPress={() => { setUrgentOnly(!urgentOnly); setTimeout(handleSearch, 0); }}
                    >
                        <Text style={[styles.filterChipText, urgentOnly && styles.filterChipTextActive]}>⚡ Urgentes uniquement</Text>
                    </TouchableOpacity>

                    {/* Reset */}
                    {(budgetMin || budgetMax || urgentOnly || sortBy !== 'recent') && (
                        <TouchableOpacity
                            style={{ marginTop: 10, alignSelf: 'center' }}
                            onPress={() => {
                                setBudgetMin(''); setBudgetMax(''); setSortBy('recent'); setUrgentOnly(false);
                                setTimeout(handleSearch, 0);
                            }}
                        >
                            <Text style={{ color: colors.error, fontSize: 13, fontWeight: '600' }}>✕ Réinitialiser les filtres</Text>
                        </TouchableOpacity>
                    )}
                </View>
            )}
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
                        <Text style={styles.resultCount}>
                            {tasks.length} résultat{tasks.length !== 1 ? 's' : ''}
                        </Text>
                    }
                    ListEmptyComponent={
                        <View style={styles.empty}>
                            <MaterialCommunityIcons name="magnify-close" size={64} color={colors.textLight} />
                            <Text style={styles.emptyText}>Aucun résultat trouvé</Text>
                            <Text style={styles.emptySubtext}>Essayez un autre mot-clé ou catégorie</Text>
                        </View>
                    }
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 20) + 80 }}
                />
            ) : (
                <View style={styles.placeholder}>
                    <MaterialCommunityIcons name="magnify" size={72} color={colors.textLight} />
                    <Text style={styles.placeholderText}>Recherchez une tâche ou choisissez une catégorie</Text>
                </View>
            )}
        </Container>
    );
};

const getStyles = (colors, insets = { bottom: 0 }) => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 4 },
    title: { fontSize: 22, fontWeight: '800', color: colors.textPrimary },
    searchContainer: {
        flexDirection: 'row', alignItems: 'center', gap: 10,
        marginHorizontal: 16, marginVertical: 10,
    },
    searchBar: {
        flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10,
        backgroundColor: colors.surface, borderRadius: 20,
        paddingHorizontal: 16, paddingVertical: 12,
        borderWidth: 1, borderColor: colors.divider,
    },
    filterBtn: {
        width: 48, height: 48, borderRadius: 24,
        backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center',
        borderWidth: 1, borderColor: colors.divider,
    },
    filterBtnActive: {
        backgroundColor: colors.primary,
    },
    filtersPanel: {
        backgroundColor: colors.white, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.divider,
        marginBottom: 10,
    },
    filterLabel: {
        fontSize: 13, fontWeight: '700', color: colors.textSecondary,
        paddingHorizontal: 16, marginBottom: 8, marginTop: 4,
    },
    filterScroll: { paddingHorizontal: 12, marginBottom: 8 },
    filterChip: {
        paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
        backgroundColor: colors.surface, marginHorizontal: 4,
        borderWidth: 1, borderColor: colors.divider,
    },
    filterChipActive: {
        backgroundColor: colors.primary, borderColor: colors.primary,
    },
    filterChipText: { fontSize: 13, color: colors.textSecondary, fontWeight: '500' },
    filterChipTextActive: { color: colors.white, fontWeight: '700' },
    searchInput: { flex: 1, fontSize: 15, color: colors.textPrimary },
    budgetInput: {
        backgroundColor: colors.surface, borderRadius: 12, paddingHorizontal: 14,
        paddingVertical: 10, fontSize: 14, color: colors.textPrimary,
        borderWidth: 1, borderColor: colors.divider,
    },
    categoryRow: { paddingVertical: 6 },
    resultCount: { fontSize: 13, color: colors.textSecondary, paddingHorizontal: 16, marginVertical: 6 },
    empty: { alignItems: 'center', paddingTop: 80 },
    emptyText: { fontSize: 18, fontWeight: '700', color: colors.textPrimary, marginTop: 16 },
    emptySubtext: { fontSize: 14, color: colors.textSecondary, marginTop: 6 },
    placeholder: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, paddingHorizontal: 50 },
    placeholderText: { fontSize: 16, color: colors.textSecondary, textAlign: 'center', lineHeight: 24, fontWeight: '500' },
});

export default SearchScreen;
