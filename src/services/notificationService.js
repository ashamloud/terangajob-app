// ===========================================
// notificationService.js — TerangaJob
// Notifications push avec Expo + Firestore
// ===========================================

import {
    collection,
    doc,
    addDoc,
    getDoc,
    getDocs,
    updateDoc,
    query,
    where,
    orderBy,
    limit,
    onSnapshot,
    serverTimestamp,
    deleteDoc,
    writeBatch,
} from 'firebase/firestore';
import { db } from '../../firebaseConfig';
import { sendPushNotification } from './pushService';

const NOTIFICATIONS_COLLECTION = 'notifications';

// ===========================================
// CRÉER UNE NOTIFICATION EN BASE
// ===========================================
export const createNotification = async (uid, notification) => {
    try {
        // 1. Sauvegarder dans Firestore (Historique in-app)
        await addDoc(collection(db, NOTIFICATIONS_COLLECTION), {
            uid,
            title: notification.title,
            body: notification.body,
            type: notification.type, // message | task | payment | system
            data: notification.data || {},
            read: false,
            createdAt: serverTimestamp(),
        });

        // 2. Envoyer une notification Push (Alerte système)
        const userSnap = await getDoc(doc(db, 'users', uid));
        if (userSnap.exists()) {
            const userData = userSnap.data();
            if (userData.pushToken) {
                await sendPushNotification(
                    userData.pushToken,
                    notification.title,
                    notification.body,
                    { ...notification.data, type: notification.type }
                );
            }
        }

        return { success: true };
    } catch (error) {
        console.error('[NotificationService] Error:', error);
        return { success: false, error: error.message };
    }
};

// ===========================================
// RÉCUPÉRER LES NOTIFICATIONS D'UN UTILISATEUR
// ===========================================
export const getUserNotifications = async (uid, limitCount = 30) => {
    try {
        let snapshot;
        try {
            const q = query(
                collection(db, NOTIFICATIONS_COLLECTION),
                where('uid', '==', uid),
                orderBy('createdAt', 'desc'),
                limit(limitCount)
            );
            snapshot = await getDocs(q);
        } catch (indexError) {
            console.warn('[Notifications] Index manquant, fallback:', indexError.message);
            const q = query(
                collection(db, NOTIFICATIONS_COLLECTION),
                where('uid', '==', uid),
                limit(limitCount)
            );
            snapshot = await getDocs(q);
        }
        const notifications = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        notifications.sort((a, b) => {
            const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(0);
            const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(0);
            return dateB - dateA;
        });
        return { success: true, notifications };
    } catch (error) {
        console.error("Error getUserNotifications:", error);
        return { success: false, error: error.message, notifications: [] };
    }
};

// ===========================================
// MARQUER UNE NOTIFICATION COMME LUE
// ===========================================
export const markNotificationAsRead = async (notificationId) => {
    try {
        await updateDoc(doc(db, NOTIFICATIONS_COLLECTION, notificationId), {
            read: true,
        });
        return { success: true };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

// ===========================================
// MARQUER TOUTES LES NOTIFICATIONS COMME LUES
// ===========================================
export const markAllNotificationsAsRead = async (uid) => {
    try {
        const q = query(
            collection(db, NOTIFICATIONS_COLLECTION),
            where('uid', '==', uid),
            where('read', '==', false)
        );
        const snapshot = await getDocs(q);
        const updates = snapshot.docs.map((d) =>
            updateDoc(doc(db, NOTIFICATIONS_COLLECTION, d.id), { read: true })
        );
        await Promise.all(updates);
        return { success: true };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

// ===========================================
// ÉCOUTER LES NOTIFICATIONS EN TEMPS RÉEL
// ===========================================
export const subscribeToNotifications = (uid, onUpdate, onError) => {
    // Utiliser une requête simple sans orderBy pour éviter les erreurs d'index
    // On triera côté client pour garantir la fiabilité du temps réel
    const q = query(
        collection(db, NOTIFICATIONS_COLLECTION),
        where('uid', '==', uid),
        limit(50)
    );

    return onSnapshot(q, (snapshot) => {
        const notifications = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        // Tri côté client
        notifications.sort((a, b) => {
            const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(0);
            const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(0);
            return dateB - dateA;
        });
        onUpdate(notifications);
    }, (error) => {
        console.error('[Notifications] subscribe error:', error);
        if (onError) onError(error);
    });
};

// ===========================================
// SUPPRIMER UNE NOTIFICATION
// ===========================================
export const deleteNotification = async (notificationId) => {
    try {
        await deleteDoc(doc(db, NOTIFICATIONS_COLLECTION, notificationId));
        return { success: true };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

// ===========================================
// SUPPRIMER TOUTES LES NOTIFICATIONS D'UN UTILISATEUR
// ===========================================
export const deleteAllNotifications = async (uid) => {
    try {
        const q = query(
            collection(db, NOTIFICATIONS_COLLECTION),
            where('uid', '==', uid)
        );
        const snapshot = await getDocs(q);
        const batch = writeBatch(db);
        snapshot.docs.forEach((d) => {
            batch.delete(d.ref);
        });
        await batch.commit();
        return { success: true };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

// ===========================================
// COMPTER LES NOTIFICATIONS NON LUES
// ===========================================
export const getUnreadCount = async (uid) => {
    try {
        const q = query(
            collection(db, NOTIFICATIONS_COLLECTION),
            where('uid', '==', uid),
            where('read', '==', false)
        );
        const snapshot = await getDocs(q);
        return { success: true, count: snapshot.size };
    } catch (error) {
        return { success: false, count: 0 };
    }
};

// ===========================================
// ENVOYER UNE NOTIFICATION À UN UTILISATEUR
// (helper utilisé par d'autres services)
// ===========================================
export const notifyUser = async (uid, type, title, body, data = {}) => {
    return createNotification(uid, { type, title, body, data });
};
