// ===========================================
// useTasks.js — TerangaJob
// Hook pour la gestion des tâches
// Avec cache stale-while-revalidate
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
    subscribeToMyTasks,
    subscribeToAssignedTasks,
    archiveTask,
} from '../services/taskService';
import { useAuth } from '../contexts/AuthContext';
import { cacheGet, cacheSet, CACHE_KEYS } from '../services/cacheService';

const MODE_CACHE_MAP = {
    available: CACHE_KEYS.HOME_TASKS,
    mine: CACHE_KEYS.MY_TASKS,
    assigned: CACHE_KEYS.ASSIGNED_TASKS,
};

// Convertir les timestamps Firestore pour la sérialisation
const serializeTasks = (tasks) => tasks.map(t => ({
    ...t,
    createdAt: t.createdAt?.toDate ? t.createdAt.toDate().toISOString() : t.createdAt,
    updatedAt: t.updatedAt?.toDate ? t.updatedAt.toDate().toISOString() : t.updatedAt,
}));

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
        if (!user?.uid) return;

        let unsubscribe;
        setLoading(true);

        // Stale-while-revalidate: charger le cache d'abord
        const cacheKey = MODE_CACHE_MAP[mode];
        if (cacheKey) {
            cacheGet(cacheKey, true).then(cached => {
                if (cached && cached.length > 0) {
                    setTasks(cached);
                    setLoading(false);
                }
            });
        }

        const onUpdate = (updatedTasks) => {
            setTasks(updatedTasks);
            setLoading(false);
            setRefreshing(false);
            // Sauvegarder en cache
            if (cacheKey) {
                cacheSet(cacheKey, serializeTasks(updatedTasks), 60);
            }
        };

        const onError = (err) => {
            console.error(`[useTasks] Error in mode ${mode}:`, err);
            setError(err.message);
            setLoading(false);
            setRefreshing(false);
        };

        if (mode === 'available') {
            unsubscribe = subscribeToTasks({}, onUpdate, onError);
        } else if (mode === 'mine') {
            unsubscribe = subscribeToMyTasks(user.uid, onUpdate, onError);
        } else if (mode === 'assigned') {
            unsubscribe = subscribeToAssignedTasks(user.uid, onUpdate, onError);
        } else if (mode === 'ongoing') {
            // Mode combiné pour les tâches en cours
            let mineTasks = [];
            let assignedTasks = [];

            const updateCombined = () => {
                const combined = [...mineTasks, ...assignedTasks]
                    .filter(t => t.status === 'in_progress' || t.status === 'assigned' || t.status === 'done')
                    // Éviter les doublons si l'utilisateur s'assigne à lui-même (peu probable mais possible)
                    .filter((v, i, a) => a.findIndex(t => t.id === v.id) === i);
                setTasks(combined);
                setLoading(false);
                setRefreshing(false);
            };

            const unsubMine = subscribeToMyTasks(user.uid, (t) => {
                mineTasks = t;
                updateCombined();
            }, onError);

            const unsubAssigned = subscribeToAssignedTasks(user.uid, (t) => {
                assignedTasks = t;
                updateCombined();
            }, onError);

            unsubscribe = () => {
                unsubMine();
                unsubAssigned();
            };
        }

        return () => {
            if (unsubscribe) unsubscribe();
        };
    }, [mode, user?.uid]);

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
