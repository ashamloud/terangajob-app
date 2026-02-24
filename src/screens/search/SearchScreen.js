// ===========================================
// SearchScreen.js — TerangaJob
// Recherche de tâches et prestataires
// ===========================================

import React, { useState, useCallback } from 'react';
import {
    View, Text, StyleSheet, FlatList, TextInput,
    TouchableOpacity, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import colors from '../../constants/colors';
import TaskCard from '../../components/TaskCard';
import CategoryPicker from '../../components/CategoryPicker';
import { getAvailableTasks } from '../../services/taskService';

import { useTheme } from '../../contexts/ThemeContext';

const SearchScreen = ({ navigation }) => {
    const { colors } = useTheme(); // On récupère les couleurs du thème actuel
    const [query, setQuery] = useState('');
    const [selectedCategory, setSelectedCategory] = useState(null);
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searched, setSearched] = useState(false);

    // On génère les styles dynamiquement
    const styles = getStyles(colors);

    const handleSearch = useCallback(async () => {
        setLoading(true);
        setSearched(true);
        const result = await getAvailableTasks({ category: selectedCategory || undefined });
        if (result.success) {
            const filtered = query.trim()
                ? result.tasks.filter((t) =>
                    t.title.toLowerCase().includes(query.toLowerCase()) ||
                    (t.description || '').toLowerCase().includes(query.toLowerCase())
                )
                : result.tasks;
            setTasks(filtered);
        }
        setLoading(false);
    }, [query, selectedCategory]);

    const handleCategorySelect = async (cat) => {
        setSelectedCategory(cat);
        setLoading(true);
        setSearched(true);
        const result = await getAvailableTasks({ category: cat || undefined });
        if (result.success) setTasks(result.tasks);
        setLoading(false);
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <View style={styles.header}>
                <Text style={styles.title}>Recherche</Text>
            </View>

            {/* Barre de recherche */}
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
                    <TouchableOpacity onPress={() => { setQuery(''); setTasks([]); setSearched(false); }}>
                        <MaterialCommunityIcons name="close-circle" size={18} color={colors.textLight} />
                    </TouchableOpacity>
                )}
            </View>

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
                        <TaskCard
                            task={item}
                            onPress={() => navigation.navigate('TaskDetail', { taskId: item.id, task: item })}
                        />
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
                    contentContainerStyle={{ paddingBottom: 100 }}
                />
            ) : (
                <View style={styles.placeholder}>
                    <MaterialCommunityIcons name="magnify" size={72} color={colors.textLight} />
                    <Text style={styles.placeholderText}>Recherchez une tâche ou choisissez une catégorie</Text>
                </View>
            )}
        </SafeAreaView>
    );
};

const getStyles = (colors) => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 4 },
    title: { fontSize: 22, fontWeight: '800', color: colors.textPrimary },
    searchBar: {
        flexDirection: 'row', alignItems: 'center', gap: 10,
        backgroundColor: colors.white, borderRadius: 14,
        paddingHorizontal: 14, paddingVertical: 12,
        marginHorizontal: 16, marginVertical: 10,
        shadowColor: colors.black, shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
    },
    searchInput: { flex: 1, fontSize: 15, color: colors.textPrimary },
    categoryRow: { paddingVertical: 6 },
    resultCount: { fontSize: 13, color: colors.textSecondary, paddingHorizontal: 16, marginVertical: 6 },
    empty: { alignItems: 'center', paddingTop: 60 },
    emptyText: { fontSize: 16, fontWeight: '600', color: colors.textSecondary, marginTop: 16 },
    emptySubtext: { fontSize: 13, color: colors.textLight, marginTop: 4 },
    placeholder: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, paddingHorizontal: 40 },
    placeholderText: { fontSize: 15, color: colors.textLight, textAlign: 'center', lineHeight: 22 },
});

export default SearchScreen;
