// ===========================================
// TaskListScreen.js — TerangaJob
// Liste des tâches disponibles
// ===========================================

import React, { useState } from 'react';
import {
    View, Text, StyleSheet, FlatList, TouchableOpacity,
    RefreshControl, ActivityIndicator,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import TaskCard from '../../components/TaskCard';
import CategoryPicker from '../../components/CategoryPicker';
import useTasks from '../../hooks/useTasks';

import { useTheme } from '../../contexts/ThemeContext';

const TaskListScreen = ({ navigation }) => {
    const { tasks, loading, refreshing, refresh } = useTasks('available');
    const { colors } = useTheme(); // On récupère les couleurs du thème actuel
    const insets = useSafeAreaInsets();
    const [selectedCategory, setSelectedCategory] = useState(null);

    // On génère les styles dynamiquement
    const styles = getStyles(colors, insets);

    const filtered = selectedCategory
        ? tasks.filter((t) => t.category === selectedCategory)
        : tasks;

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.title}>Tâches disponibles</Text>
                <TouchableOpacity
                    style={styles.filterBtn}
                    onPress={() => navigation.navigate('Search')}
                >
                    <MaterialCommunityIcons name="tune-variant" size={22} color={colors.primary} />
                </TouchableOpacity>
            </View>

            {/* Filtres par catégorie */}
            <View style={styles.categoryRow}>
                <CategoryPicker
                    mode="horizontal"
                    selected={selectedCategory}
                    onSelect={setSelectedCategory}
                    showAll
                />
            </View>

            {/* Compteur */}
            <Text style={styles.count}>{filtered.length} tâche{filtered.length !== 1 ? 's' : ''}</Text>

            {/* Liste */}
            {loading ? (
                <ActivityIndicator size="large" color={colors.primary} style={styles.loader} />
            ) : (
                <FlatList
                    data={filtered}
                    keyExtractor={(item) => item.id}
                    renderItem={({ item }) => (
                        <View style={{ paddingHorizontal: 16 }}>
                            <TaskCard
                                task={item}
                                onPress={() => navigation.navigate('TaskDetail', { taskId: item.id, task: item })}
                            />
                        </View>
                    )}
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={refresh}
                            colors={[colors.primary]}
                        />
                    }
                    ListEmptyComponent={
                        <View style={styles.empty}>
                            <MaterialCommunityIcons name="clipboard-text-off" size={64} color={colors.textLight} />
                            <Text style={styles.emptyText}>Aucune tâche disponible</Text>
                            <Text style={styles.emptySubtext}>Tirez vers le bas pour actualiser</Text>
                        </View>
                    }
                    contentContainerStyle={filtered.length === 0 ? styles.emptyContainer : [styles.listContent, { paddingBottom: Math.max(insets.bottom, 20) + 60 }]}
                    showsVerticalScrollIndicator={false}
                />
            )}
        </SafeAreaView>
    );
};

const getStyles = (colors, insets = { bottom: 0 }) => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingTop: 8,
        paddingBottom: 4,
    },
    title: { fontSize: 22, fontWeight: '800', color: colors.textPrimary },
    filterBtn: {
        width: 40, height: 40, borderRadius: 20,
        backgroundColor: colors.card, borderWidth: 1, borderColor: colors.divider,
        alignItems: 'center', justifyContent: 'center',
        shadowColor: colors.black, shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1, shadowRadius: 2, elevation: 2,
    },
    categoryRow: { paddingVertical: 10 },
    count: {
        fontSize: 13, color: colors.textSecondary,
        paddingHorizontal: 16, marginBottom: 6,
    },
    loader: { marginTop: 60 },
    listContent: { paddingBottom: 100 },
    emptyContainer: { flexGrow: 1 },
    empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 80 },
    emptyText: { fontSize: 16, fontWeight: '600', color: colors.textSecondary, marginTop: 16 },
    emptySubtext: { fontSize: 13, color: colors.textLight, marginTop: 4 },
});

export default TaskListScreen;
