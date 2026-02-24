// ===========================================
// MyTasksScreen.js — TerangaJob
// Mes tâches créées + tâches assignées
// ===========================================

import React, { useState } from 'react';
import {
    View, Text, StyleSheet, FlatList, TouchableOpacity,
    RefreshControl, ActivityIndicator, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import colors from '../../constants/colors';
import TaskCard from '../../components/TaskCard';
import useTasks from '../../hooks/useTasks';
import { useTheme } from '../../contexts/ThemeContext';
import { updateTaskStatus, deleteTask as deleteTaskService } from '../../services/taskService';
import i18n from '../../i18n';

const TABS = [
    { id: 'mine', label: 'Mes publications' },
    { id: 'assigned', label: 'Missions acceptées' },
];

const MyTasksScreen = ({ navigation }) => {
    const [activeTab, setActiveTab] = useState('mine');
    const { colors } = useTheme(); // On récupère les couleurs du thème actuel
    const { tasks, loading, refreshing, refresh } = useTasks(activeTab);

    // On génère les styles dynamiquement
    const styles = getStyles(colors);

    // Trier les tâches par date (client-side car index Firestore manquant)
    const sortedTasks = [...tasks].sort((a, b) => {
        const timeA = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(a.createdAt || 0);
        const timeB = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(b.createdAt || 0);
        return timeB - timeA;
    });

    // Gérer les options d'une tâche
    const handleTaskOptions = (task) => {
        if (activeTab !== 'mine') return; // Seul le client peut gérer ses tâches

        Alert.alert(
            task.title,
            'Que souhaitez-vous faire ?',
            [
                { text: 'Annuler', style: 'cancel' },
                {
                    text: 'Changer le statut',
                    onPress: () => showStatusPicker(task)
                },
                {
                    text: 'Supprimer',
                    style: 'destructive',
                    onPress: () => confirmDelete(task)
                }
            ]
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
                        <TaskCard
                            task={item}
                            onPress={() => navigation.navigate('TaskDetail', { taskId: item.id, task: item })}
                            onLongPress={() => handleTaskOptions(item)}
                        />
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
                                {activeTab === 'mine' ? 'Aucune tâche publiée' : 'Aucune mission acceptée'}
                            </Text>
                            {activeTab === 'mine' && (
                                <TouchableOpacity
                                    style={styles.createBtn}
                                    onPress={() => navigation.navigate('CreateTask')}
                                >
                                    <Text style={styles.createBtnText}>Publier une tâche</Text>
                                </TouchableOpacity>
                            )}
                        </View>
                    }
                    contentContainerStyle={tasks.length === 0 ? { flexGrow: 1 } : { paddingBottom: 100 }}
                    showsVerticalScrollIndicator={false}
                />
            )}
        </SafeAreaView>
    );
};

const getStyles = (colors) => StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
        flexDirection: 'row', alignItems: 'center',
        paddingHorizontal: 16, paddingTop: 8, paddingBottom: 4, gap: 12
    },
    backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
    title: { fontSize: 22, fontWeight: '800', color: colors.textPrimary },
    tabs: { flexDirection: 'row', backgroundColor: colors.white, marginBottom: 8 },
    tab: { flex: 1, paddingVertical: 14, alignItems: 'center', borderBottomWidth: 3, borderBottomColor: 'transparent' },
    tabActive: { borderBottomColor: colors.primary },
    tabLabel: { fontSize: 14, fontWeight: '600', color: colors.textLight },
    tabLabelActive: { color: colors.primary },
    empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 80 },
    emptyText: { fontSize: 16, fontWeight: '600', color: colors.textSecondary, marginTop: 16, marginBottom: 20 },
    createBtn: { paddingHorizontal: 24, paddingVertical: 12, borderRadius: 24, backgroundColor: colors.primary },
    createBtnText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
});

export default MyTasksScreen;
