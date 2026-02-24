// ===========================================
// reviewService.js — TerangaJob
// Système de reviews/notes entre utilisateurs
// ===========================================

import {
    collection,
    doc,
    addDoc,
    getDocs,
    getDoc,
    updateDoc,
    query,
    where,
    orderBy,
    limit,
    serverTimestamp,
} from 'firebase/firestore';
import { db } from '../../firebaseConfig';

const REVIEWS_COLLECTION = 'reviews';

// ===========================================
// CRÉER UNE REVIEW
// ===========================================
export const createReview = async (taskId, reviewerId, targetId, rating, comment = '') => {
    try {
        // Vérifier s'il n'y a pas déjà une review pour cette tâche
        const existingQ = query(
            collection(db, REVIEWS_COLLECTION),
            where('taskId', '==', taskId),
            where('reviewerId', '==', reviewerId)
        );
        const existing = await getDocs(existingQ);
        if (!existing.empty) {
            return { success: false, error: 'Vous avez déjà laissé un avis pour cette tâche.' };
        }

        // Créer la review
        const reviewData = {
            taskId,
            reviewerId,
            targetId,
            rating,
            comment,
            createdAt: serverTimestamp(),
        };

        await addDoc(collection(db, REVIEWS_COLLECTION), reviewData);

        // Mettre à jour le rating moyen de l'utilisateur cible
        await updateUserRating(targetId);

        return { success: true };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

// ===========================================
// RÉCUPÉRER LES REVIEWS D'UN UTILISATEUR
// ===========================================
export const getReviewsForUser = async (userId, limitCount = 20) => {
    try {
        const q = query(
            collection(db, REVIEWS_COLLECTION),
            where('targetId', '==', userId),
            orderBy('createdAt', 'desc'),
            limit(limitCount)
        );
        const snapshot = await getDocs(q);
        const reviews = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        return { success: true, reviews };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

// ===========================================
// RÉCUPÉRER LES REVIEWS D'UNE TÂCHE
// ===========================================
export const getReviewsForTask = async (taskId) => {
    try {
        const q = query(
            collection(db, REVIEWS_COLLECTION),
            where('taskId', '==', taskId),
            orderBy('createdAt', 'desc')
        );
        const snapshot = await getDocs(q);
        const reviews = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        return { success: true, reviews };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

// ===========================================
// METTRE À JOUR LE RATING MOYEN UTILISATEUR
// ===========================================
const updateUserRating = async (userId) => {
    try {
        const q = query(
            collection(db, REVIEWS_COLLECTION),
            where('targetId', '==', userId)
        );
        const snapshot = await getDocs(q);

        if (snapshot.empty) return;

        const total = snapshot.docs.reduce((sum, d) => sum + (d.data().rating || 0), 0);
        const average = total / snapshot.size;

        await updateDoc(doc(db, 'users', userId), {
            rating: Math.round(average * 10) / 10, // 1 décimale
            totalReviews: snapshot.size,
        });
    } catch (error) {
        console.log('Erreur mise à jour rating:', error);
    }
};
