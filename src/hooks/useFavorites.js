// ===========================================
// useFavorites.js — TerangaJob
// Hook pour gérer les favoris en temps réel
// ===========================================

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import {
    addFavorite,
    removeFavorite,
    subscribeToFavorites,
} from '../services/favoritesService';

const useFavorites = () => {
    const { user } = useAuth();
    const [favoriteIds, setFavoriteIds] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!user?.uid) {
            setFavoriteIds([]);
            setLoading(false);
            return;
        }

        const unsubscribe = subscribeToFavorites(user.uid, (ids) => {
            setFavoriteIds(ids);
            setLoading(false);
        });

        return () => unsubscribe();
    }, [user?.uid]);

    const toggleFavorite = useCallback(async (taskId) => {
        if (!user?.uid) return;

        if (favoriteIds.includes(taskId)) {
            // Optimistic update
            setFavoriteIds((prev) => prev.filter((id) => id !== taskId));
            await removeFavorite(user.uid, taskId);
        } else {
            // Optimistic update
            setFavoriteIds((prev) => [...prev, taskId]);
            await addFavorite(user.uid, taskId);
        }
    }, [user?.uid, favoriteIds]);

    const isFavorite = useCallback((taskId) => {
        return favoriteIds.includes(taskId);
    }, [favoriteIds]);

    return {
        favoriteIds,
        loading,
        toggleFavorite,
        isFavorite,
    };
};

export default useFavorites;
