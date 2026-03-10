// ===========================================
// FavoritesScreen.js — TerangaJob
// Affichage des tâches sauvegardées
// ===========================================

import React, { useState, useEffect } from 'react';
import {
    View, Text, StyleSheet, FlatList, ActivityIndicator,
    Platform, useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import TaskCard from '../../components/TaskCard';
import useFavorites from '../../hooks/useFavorites';
import { useTheme } from '../../contexts/ThemeContext';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../../firebaseConfig';

const FavoritesScreen = ({ navigation }) => {
    const { colors } = useTheme();
    const { favoriteIds, loading: favsLoading, toggleFavorite, isFavorite } = useFavorites();
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const { width } = useWindowDimensions();
    const isDesktopWeb = Platform.OS === 'web' && width > 768;
    const Container = isDesktopWeb ? View : SafeAreaView;
    const containerProps = isDesktopWeb ? {} : { edges: ['top'] };

    const styles = getStyles(colors);

    // Charger les tâches depuis les IDs favoris
    useEffect(() => {
        const loadTasks = async () => {
            if (favsLoading) return;
            if (favoriteIds.length === 0) {
                setTasks([]);
                setLoading(false);
                return;
            }

            setLoading(true);
            try {
                const taskDocs = await Promise.all(
                    favoriteIds.map(async (taskId) => {
                        try {
                            const snap = await getDoc(doc(db, 'tasks', taskId));
                            if (snap.exists()) {
                                return { id: snap.id, ...snap.data() };
                            }
                            return null;
                        } catch {
                            return null;
                        }
                    })
                );
                setTasks(taskDocs.filter(Boolean));
            } catch (error) {
                console.error('[Favorites] Load error:', error);
            }
            setLoading(false);
        };

        loadTasks();
    }, [favoriteIds, favsLoading]);

    const renderEmpty = () => (
        <View style={styles.emptyState}>
            <View style={styles.emptyIconBg}>
                <MaterialCommunityIcons name="heart-outline" size={48} color={colors.primary} />
            </View>
            <Text style={styles.emptyTitle}>Aucun favori</Text>
            <Text style={styles.emptySubtext}>
                Appuyez sur le cœur ❤️ sur une tâche pour la sauvegarder ici.
            </Text>
        </View>
    );

    return (
        <Container style={[styles.container, isDesktopWeb && { backgroundColor: 'transparent' }]} {...containerProps}>
            <View style={styles.header}>
                <MaterialCommunityIcons name="heart" size={22} color="#EF4444" />
                <Text style={styles.title}>Mes Favoris</Text>
                <Text style={styles.count}>{favoriteIds.length}</Text>
            </View>

            {loading ? (
                <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 60 }} />
            ) : (
                <FlatList
                    data={tasks}
                    keyExtractor={(item) => item.id}
                    renderItem={({ item }) => (
                        <View style={{ paddingHorizontal: 16 }}>
                            <TaskCard
                                task={item}
                                onPress={() => navigation.navigate('TaskDetail', { taskId: item.id })}
                                isFavorite={isFavorite(item.id)}
                                onToggleFavorite={toggleFavorite}
                            />
                        </View>
                    )}
                    ListEmptyComponent={renderEmpty}
                    contentContainerStyle={tasks.length === 0 ? { flexGrow: 1 } : { paddingBottom: 80 }}
                    showsVerticalScrollIndicator={false}
                />
            )}
        </Container>
    );
};

const getStyles = (colors) => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
        flexDirection: 'row', alignItems: 'center', gap: 10,
        paddingHorizontal: 16, paddingVertical: 14,
        backgroundColor: colors.white, borderBottomWidth: 1,
        borderBottomColor: colors.divider,
    },
    title: {
        fontSize: 20, fontWeight: '800', color: colors.textPrimary, flex: 1,
    },
    count: {
        fontSize: 14, fontWeight: '700', color: colors.white,
        backgroundColor: '#EF4444', borderRadius: 12,
        paddingHorizontal: 10, paddingVertical: 2, overflow: 'hidden',
    },
    emptyState: {
        flex: 1, alignItems: 'center', justifyContent: 'center',
        paddingHorizontal: 40, gap: 12,
    },
    emptyIconBg: {
        width: 90, height: 90, borderRadius: 45,
        backgroundColor: colors.primarySurface,
        alignItems: 'center', justifyContent: 'center', marginBottom: 8,
    },
    emptyTitle: {
        fontSize: 18, fontWeight: '700', color: colors.textPrimary,
    },
    emptySubtext: {
        fontSize: 14, color: colors.textSecondary,
        textAlign: 'center', lineHeight: 20,
    },
});

export default FavoritesScreen;
