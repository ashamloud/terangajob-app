// ===========================================
// useTasks.js — TerangaJob
// Hook pour la gestion des tâches
// ===========================================

import { useState, useEffect, useCallback } from 'react';
import {
    getAvailableTasks,
    getMyTasks,
    getAssignedTasks,
    createTask,
    updateTask,
    updateTaskStatus,
    deleteTask,
    applyToTask,
    subscribeToTasks,
    archiveTask,
} from '../services/taskService';
import { useAuth } from '../contexts/AuthContext';

const useTasks = (mode = 'available') => {
    const { user } = useAuth();
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [refreshing, setRefreshing] = useState(false);

    // Charger les tâches selon le mode
    const loadTasks = useCallback(async (filters = {}) => {
        setLoading(true);
        setError(null);
        try {
            let result;
            switch (mode) {
                case 'mine':
                    result = await getMyTasks(user?.uid);
                    break;
                case 'assigned':
                    result = await getAssignedTasks(user?.uid);
                    break;
                default:
                    result = await getAvailableTasks(filters);
            }
            if (result.success) {
                setTasks(result.tasks);
            } else {
                setError(result.error);
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, [mode, user?.uid]);

    useEffect(() => {
        if (mode === 'available') {
            // Écoute en temps réel pour les tâches disponibles
            const unsubscribe = subscribeToTasks({}, (updatedTasks) => {
                setTasks(updatedTasks);
                setLoading(false);
            }, (err) => {
                setError(err.message);
                setLoading(false);
            });
            return () => unsubscribe();
        } else {
            loadTasks();
        }
    }, [mode, loadTasks]);

    // Créer une tâche
    const create = async (taskData) => {
        const result = await createTask(user?.uid, taskData);
        if (result.success) {
            await loadTasks();
        }
        return result;
    };

    // Mettre à jour une tâche
    const update = async (taskId, data) => {
        const result = await updateTask(taskId, data);
        if (result.success) {
            setTasks((prev) =>
                prev.map((t) => (t.id === taskId ? { ...t, ...data } : t))
            );
        }
        return result;
    };

    // Changer le statut
    const changeStatus = async (taskId, status, assignedTo) => {
        const result = await updateTaskStatus(taskId, status, assignedTo);
        if (result.success) {
            setTasks((prev) =>
                prev.map((t) => (t.id === taskId ? { ...t, status, assignedTo } : t))
            );
        }
        return result;
    };

    // Supprimer une tâche
    const remove = async (taskId) => {
        const result = await deleteTask(taskId);
        if (result.success) {
            setTasks((prev) => prev.filter((t) => t.id !== taskId));
        }
        return result;
    };

    // Archiver une tâche
    const archive = async (taskId) => {
        const result = await archiveTask(taskId, user?.uid);
        if (result.success) {
            setTasks((prev) => prev.filter((t) => t.id !== taskId));
        }
        return result;
    };

    // Postuler à une tâche
    const apply = async (taskId, message) => {
        return applyToTask(taskId, user?.uid, message);
    };

    // Rafraîchir
    const refresh = async () => {
        setRefreshing(true);
        await loadTasks();
        setRefreshing(false);
    };

    return {
        tasks,
        loading,
        error,
        refreshing,
        create,
        update,
        changeStatus,
        remove,
        apply,
        archive,
        refresh,
        reload: loadTasks,
    };
};

export default useTasks;
