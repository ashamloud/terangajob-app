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
import { notifyUser } from './notificationService';

const REVIEWS_COLLECTION = 'reviews';

export const createReview = async (taskId, reviewerId, targetId, rating, comment = '', reviewerName = '', reviewerPhotoURL = '') => {
    try {
        if (!taskId || !reviewerId || !targetId) {
            console.error('Données manquantes pour createReview:', { taskId, reviewerId, targetId });
            return { success: false, error: 'Données de la revue incomplètes.' };
        }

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
            reviewerName,
            reviewerPhotoURL,
            targetId,
            rating,
            comment,
            createdAt: serverTimestamp(),
        };

        const result = await addDoc(collection(db, REVIEWS_COLLECTION), reviewData);

        // Mettre à jour le rating moyen de l'utilisateur cible
        await updateUserRating(targetId);

        // Envoyer une notification au destinataire
        try {
            const notifTitle = "Nouvel avis reçu ⭐";
            const notifBody = `${reviewerName || 'Quelqu\'un'} vous a laissé un avis de ${rating} étoiles.`;
            await notifyUser(targetId, 'system', notifTitle, notifBody, {
                type: 'review',
                reviewerId: reviewerId,
                rating: rating
            });
        } catch (notifError) {
            console.warn('[reviewService] Erreur notification:', notifError);
        }

        return { success: true, id: result.id };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

// ===========================================
// RÉCUPÉRER LES REVIEWS D'UN UTILISATEUR
// ===========================================
export const getReviewsForUser = async (userId, limitCount = 20) => {
    try {
        // Requête simple sans orderBy pour éviter l'index composite Firestore
        const q = query(
            collection(db, REVIEWS_COLLECTION),
            where('targetId', '==', userId),
            limit(limitCount)
        );
        const snapshot = await getDocs(q);
        const reviews = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));

        // Tri côté client par date décroissante
        reviews.sort((a, b) => {
            const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(a.createdAt || 0);
            const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(b.createdAt || 0);
            return dateB - dateA;
        });

        return { success: true, reviews };
    } catch (error) {
        console.error('Erreur getReviewsForUser:', error);
        return { success: false, error: error.message, reviews: [] };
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
        if (!userId) {
            console.warn('updateUserRating: userId est manquant');
            return;
        }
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
        console.error('Erreur mise à jour rating:', error);
    }
};
