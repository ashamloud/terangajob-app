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
        const q = query(
            collection(db, NOTIFICATIONS_COLLECTION),
            where('uid', '==', uid),
            // orderBy('createdAt', 'desc'),
            limit(limitCount)
        );
        const snapshot = await getDocs(q);
        const notifications = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        return { success: true, notifications };
    } catch (error) {
        return { success: false, error: error.message };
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
    const q = query(
        collection(db, NOTIFICATIONS_COLLECTION),
        where('uid', '==', uid),
        // orderBy('createdAt', 'desc'),
        limit(30)
    );

    return onSnapshot(q, (snapshot) => {
        const notifications = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        onUpdate(notifications);
    }, onError);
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
