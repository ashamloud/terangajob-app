// ===========================================
// notificationService.js — TerangaJob
// Notifications push avec Expo + Firestore
// ===========================================

import {
    collection,
    doc,
    addDoc,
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

const NOTIFICATIONS_COLLECTION = 'notifications';

// ===========================================
// CRÉER UNE NOTIFICATION EN BASE
// ===========================================
export const createNotification = async (uid, notification) => {
    try {
        await addDoc(collection(db, NOTIFICATIONS_COLLECTION), {
            uid,
            title: notification.title,
            body: notification.body,
            type: notification.type, // message | task | payment | system
            data: notification.data || {},
            read: false,
            createdAt: serverTimestamp(),
        });
        return { success: true };
    } catch (error) {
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
    // Essayer d'abord avec orderBy, sinon fallback sans
    try {
        const q = query(
            collection(db, NOTIFICATIONS_COLLECTION),
            where('uid', '==', uid),
            orderBy('createdAt', 'desc'),
            limit(30)
        );

        return onSnapshot(q, (snapshot) => {
            const notifications = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
            onUpdate(notifications);
        }, (error) => {
            console.warn('[Notifications] onSnapshot with orderBy failed, trying fallback:', error.message);
            // Fallback: query sans orderBy
            const qFallback = query(
                collection(db, NOTIFICATIONS_COLLECTION),
                where('uid', '==', uid),
                limit(30)
            );
            return onSnapshot(qFallback, (snapshot2) => {
                const notifications = snapshot2.docs.map((d) => ({ id: d.id, ...d.data() }));
                notifications.sort((a, b) => {
                    const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(0);
                    const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(0);
                    return dateB - dateA;
                });
                onUpdate(notifications);
            }, onError);
        });
    } catch (err) {
        // Ultime fallback
        const qSimple = query(
            collection(db, NOTIFICATIONS_COLLECTION),
            where('uid', '==', uid),
            limit(30)
        );
        return onSnapshot(qSimple, (snapshot) => {
            const notifications = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
            notifications.sort((a, b) => {
                const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(0);
                const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(0);
                return dateB - dateA;
            });
            onUpdate(notifications);
        }, onError);
    }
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
