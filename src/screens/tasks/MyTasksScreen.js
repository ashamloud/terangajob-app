// ===========================================
// MyTasksScreen.js — TerangaJob
// Mes tâches créées + tâches assignées
// ===========================================

import React, { useState } from 'react';
import {
    View, Text, StyleSheet, FlatList, TouchableOpacity,
    RefreshControl, ActivityIndicator, Alert,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import TaskCard from '../../components/TaskCard';
import useTasks from '../../hooks/useTasks';
import { useTheme } from '../../contexts/ThemeContext';
import { updateTaskStatus, deleteTask as deleteTaskService } from '../../services/taskService';
import i18n from '../../i18n';

const TABS = [
    { id: 'ongoing', label: 'En cours' },
    { id: 'mine', label: 'Mes publications' },
    { id: 'assigned', label: 'Missions acceptées' },
];

const MyTasksScreen = ({ route, navigation }) => {
    const { initialTab = 'ongoing' } = route.params || {};
    const [activeTab, setActiveTab] = useState(initialTab);
    const { colors, isDark } = useTheme(); // On récupère les couleurs du thème actuel
    const insets = useSafeAreaInsets();
    const { tasks, loading, refreshing, refresh, archive } = useTasks(activeTab);

    // On génère les styles dynamiquement
    const styles = getStyles(colors, insets);

    // Trier les tâches par date (client-side car index Firestore manquant)
    const sortedTasks = [...tasks].sort((a, b) => {
        const timeA = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(a.createdAt || 0);
        const timeB = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(b.createdAt || 0);
        return timeB - timeA;
    });

    const handleTaskOptions = (task) => {
        const isFinished = task.status === 'completed' || task.status === 'cancelled';

        if (activeTab !== 'mine' && !isFinished) return;

        const options = [
            { text: 'Annuler', style: 'cancel' }
        ];

        // Option d'archivage (pour tout le monde si fini)
        if (isFinished) {
            options.push({
                text: 'Archiver',
                onPress: async () => {
                    const res = await archive(task.id);
                    if (res.success) {
                        // Pas besoin de refresh, le hook filtre déjà
                        Alert.alert('Succès', 'La tâche a été archivée.');
                    } else {
                        Alert.alert('Erreur', res.error);
                    }
                }
            });
        }

        // Options admin/owner (seulement si non fini)
        if (activeTab === 'mine' && !isFinished) {
            options.push({
                text: 'Changer le statut',
                onPress: () => showStatusPicker(task)
            });
            options.push({
                text: 'Supprimer',
                style: 'destructive',
                onPress: () => confirmDelete(task)
            });
        }

        Alert.alert(
            task.title,
            isFinished ? 'Voulez-vous archiver cette tâche ?' : 'Que souhaitez-vous faire ?',
            options
        );
    };

    // Picker de statut
    const showStatusPicker = (task) => {
        const statuses = [
            { id: 'open', label: 'Ouverte' },
            { id: 'in_progress', label: 'En cours' },
            { id: 'completed', label: 'Terminée' },
            { id: 'cancelled', label: 'Annulée' },
        ];

        Alert.alert(
            'Modifier le statut',
            'Choisissez le nouveau statut :',
            [
                { text: 'Annuler', style: 'cancel' },
                ...statuses.map(s => ({
                    text: s.label + (task.status === s.id ? ' (Actuel)' : ''),
                    onPress: async () => {
                        if (task.status === s.id) return;
                        const res = await updateTaskStatus(task.id, s.id);
                        if (res.success) {
                            Alert.alert('Succès', 'Le statut a été mis à jour.');
                            refresh();
                        } else {
                            Alert.alert('Erreur', res.error);
                        }
                    }
                }))
            ]
        );
    };

    // Confirmer suppression
    const confirmDelete = (task) => {
        Alert.alert(
            'Supprimer la tâche',
            'Êtes-vous sûr de vouloir supprimer définitivement cette tâche ? Cette action est irréversible.',
            [
                { text: 'Annuler', style: 'cancel' },
                {
                    text: 'Supprimer',
                    style: 'destructive',
                    onPress: async () => {
                        const res = await deleteTaskService(task.id);
                        if (res.success) {
                            Alert.alert('Succès', 'La tâche a été supprimée.');
                            refresh();
                        } else {
                            Alert.alert('Erreur', res.error);
                        }
                    }
                }
            ]
        );
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <StatusBar style={isDark ? 'light' : 'dark'} />
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <MaterialCommunityIcons name="arrow-left" size={24} color={colors.textPrimary} />
                </TouchableOpacity>
                <Text style={styles.title}>Mes tâches</Text>
            </View>

            {/* Onglets */}
            <View style={styles.tabs}>
                {TABS.map((tab) => (
                    <TouchableOpacity
                        key={tab.id}
                        style={[styles.tab, activeTab === tab.id && styles.tabActive]}
                        onPress={() => setActiveTab(tab.id)}
                    >
                        <Text style={[styles.tabLabel, activeTab === tab.id && styles.tabLabelActive]}>
                            {tab.label}
                        </Text>
                    </TouchableOpacity>
                ))}
            </View>

            {loading ? (
                <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 60 }} />
            ) : (
                <FlatList
                    data={sortedTasks}
                    keyExtractor={(item) => item.id}
                    renderItem={({ item }) => (
                        <View style={{ paddingHorizontal: 16 }}>
                            <TaskCard
                                task={item}
                                onPress={() => navigation.navigate('TaskDetail', { taskId: item.id, task: item })}
                                onLongPress={() => handleTaskOptions(item)}
                            />
                        </View>
                    )}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[colors.primary]} />
                    }
                    ListEmptyComponent={
                        <View style={styles.empty}>
                            <MaterialCommunityIcons
                                name={activeTab === 'mine' ? 'clipboard-plus' : 'briefcase-check'}
                                size={64} color={colors.textLight}
                            />
                            <Text style={styles.emptyText}>
                                {activeTab === 'ongoing' ? 'Aucune tâche en cours' :
                                    activeTab === 'mine' ? 'Aucune tâche publiée' : 'Aucune mission acceptée'}
                            </Text>
                            {activeTab === 'mine' && (
                                <TouchableOpacity
                                    style={styles.createBtn}
                                    onPress={() => navigation.navigate('MainTabs', { screen: 'CreateTask' })}
                                >
                                    <Text style={styles.createBtnText}>Publier une tâche</Text>
                                </TouchableOpacity>
                            )}
                        </View>
                    }
                    contentContainerStyle={tasks.length === 0 ? { flexGrow: 1 } : { paddingBottom: Math.max(insets.bottom, 20) + 80 }}
                    showsVerticalScrollIndicator={false}
                />
            )}
        </SafeAreaView>
    );
};

const getStyles = (colors, insets = { bottom: 0 }) => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
        flexDirection: 'row', alignItems: 'center',
        paddingHorizontal: 16, paddingTop: 8, paddingBottom: 4, gap: 12
    },
    backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
    title: { fontSize: 22, fontWeight: '800', color: colors.textPrimary },
    tabs: { flexDirection: 'row', backgroundColor: colors.card, marginBottom: 8 },
    tab: { flex: 1, paddingVertical: 14, alignItems: 'center', borderBottomWidth: 3, borderBottomColor: 'transparent' },
    tabActive: { borderBottomColor: colors.primary },
    tabLabel: { fontSize: 14, fontWeight: '600', color: colors.textLight },
    tabLabelActive: { color: colors.primary },
    empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 80 },
    emptyText: { fontSize: 16, fontWeight: '600', color: colors.textSecondary, marginTop: 16, marginBottom: 20 },
    createBtn: { paddingHorizontal: 24, paddingVertical: 12, borderRadius: 24, backgroundColor: colors.primary },
    createBtnText: { fontSize: 14, fontWeight: '700', color: colors.textOnPrimary },
});

export default MyTasksScreen;
