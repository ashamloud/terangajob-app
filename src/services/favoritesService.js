// ===========================================
// favoritesService.js — TerangaJob
// Gestion des tâches favorites (Firestore)
// ===========================================

import {
    doc, setDoc, deleteDoc, collection,
    query, where, getDocs, onSnapshot, serverTimestamp,
} from 'firebase/firestore';
import { db } from '../../firebaseConfig';

const FAVORITES_COLLECTION = 'favorites';

// ===========================================
// AJOUTER UNE TÂCHE EN FAVORI
// ===========================================
export const addFavorite = async (uid, taskId) => {
    try {
        const docId = `${uid}_${taskId}`;
        await setDoc(doc(db, FAVORITES_COLLECTION, docId), {
            uid,
            taskId,
            createdAt: serverTimestamp(),
        });
        return { success: true };
    } catch (error) {
        console.error('[Favorites] Add error:', error);
        return { success: false, error: error.message };
    }
};

// ===========================================
// RETIRER UNE TÂCHE DES FAVORIS
// ===========================================
export const removeFavorite = async (uid, taskId) => {
    try {
        const docId = `${uid}_${taskId}`;
        await deleteDoc(doc(db, FAVORITES_COLLECTION, docId));
        return { success: true };
    } catch (error) {
        console.error('[Favorites] Remove error:', error);
        return { success: false, error: error.message };
    }
};

// ===========================================
// RÉCUPÉRER LES FAVORIS D'UN UTILISATEUR
// ===========================================
export const getUserFavorites = async (uid) => {
    try {
        const q = query(
            collection(db, FAVORITES_COLLECTION),
            where('uid', '==', uid)
        );
        const snapshot = await getDocs(q);
        const favoriteIds = snapshot.docs.map((d) => d.data().taskId);
        return { success: true, favoriteIds };
    } catch (error) {
        console.error('[Favorites] Get error:', error);
        return { success: false, favoriteIds: [] };
    }
};

// ===========================================
// ÉCOUTER LES FAVORIS EN TEMPS RÉEL
// ===========================================
export const subscribeToFavorites = (uid, onUpdate) => {
    const q = query(
        collection(db, FAVORITES_COLLECTION),
        where('uid', '==', uid)
    );

    return onSnapshot(q, (snapshot) => {
        const favoriteIds = snapshot.docs.map((d) => d.data().taskId);
        onUpdate(favoriteIds);
    }, (error) => {
        console.error('[Favorites] Subscribe error:', error);
    });
};
