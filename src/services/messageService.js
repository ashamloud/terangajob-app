// ===========================================
// messageService.js — TerangaJob
// Messagerie temps réel avec Firestore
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
    getDoc,
    arrayUnion,
} from 'firebase/firestore';
import { db } from '../../firebaseConfig';

const CONVERSATIONS_COLLECTION = 'conversations';
const MESSAGES_COLLECTION = 'messages';

// ===========================================
// CRÉER OU RÉCUPÉRER UNE CONVERSATION
// ===========================================
export const getOrCreateConversation = async (uid1, uid2, taskId = null) => {
    try {
        // Chercher une conversation existante entre les deux utilisateurs
        const participants = [uid1, uid2].sort();
        const q = query(
            collection(db, CONVERSATIONS_COLLECTION),
            where('participants', '==', participants)
        );
        const snapshot = await getDocs(q);

        if (!snapshot.empty) {
            const existing = snapshot.docs[0];
            return { success: true, conversationId: existing.id, ...existing.data() };
        }

        // Créer une nouvelle conversation
        const conversation = {
            participants,
            taskId: taskId || null,
            lastMessage: '',
            lastMessageAt: serverTimestamp(),
            lastMessageBy: '',
            unreadCount: { [uid1]: 0, [uid2]: 0 },
            createdAt: serverTimestamp(),
        };

        const docRef = await addDoc(collection(db, CONVERSATIONS_COLLECTION), conversation);
        return { success: true, conversationId: docRef.id, ...conversation };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

// ===========================================
// ENVOYER UN MESSAGE
// ===========================================
export const sendMessage = async (conversationId, senderId, content, type = 'text') => {
    try {
        const message = {
            conversationId,
            senderId,
            content,
            type, // text | image | offer
            createdAt: serverTimestamp(),
            read: false,
        };

        // Ajouter le message
        await addDoc(
            collection(db, CONVERSATIONS_COLLECTION, conversationId, MESSAGES_COLLECTION),
            message
        );

        // Mettre à jour la conversation
        await updateDoc(doc(db, CONVERSATIONS_COLLECTION, conversationId), {
            lastMessage: type === 'text' ? content : '📷 Photo',
            lastMessageAt: serverTimestamp(),
            lastMessageBy: senderId,
        });

        return { success: true };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

// ===========================================
// ÉCOUTER LES CONVERSATIONS D'UN UTILISATEUR
// ===========================================
export const subscribeToConversations = (uid, onUpdate, onError) => {
    const q = query(
        collection(db, CONVERSATIONS_COLLECTION),
        where('participants', 'array-contains', uid)
        // orderBy('lastMessageAt', 'desc') // Désactivé temporairement
    );

    return onSnapshot(q, (snapshot) => {
        const conversations = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        onUpdate(conversations);
    }, onError);
};

// ===========================================
// ÉCOUTER LES MESSAGES D'UNE CONVERSATION
// ===========================================
export const subscribeToMessages = (conversationId, onUpdate, onError) => {
    const q = query(
        collection(db, CONVERSATIONS_COLLECTION, conversationId, MESSAGES_COLLECTION),
        orderBy('createdAt', 'asc'),
        limit(100)
    );

    return onSnapshot(q, (snapshot) => {
        const messages = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        onUpdate(messages);
    }, onError);
};

// ===========================================
// MARQUER LES MESSAGES COMME LUS
// ===========================================
export const markMessagesAsRead = async (conversationId, uid) => {
    try {
        // Marquer les messages non lus comme lus
        const q = query(
            collection(db, CONVERSATIONS_COLLECTION, conversationId, MESSAGES_COLLECTION),
            where('read', '==', false),
            where('senderId', '!=', uid)
        );
        const snapshot = await getDocs(q);

        const batch = snapshot.docs.map((d) =>
            updateDoc(doc(db, CONVERSATIONS_COLLECTION, conversationId, MESSAGES_COLLECTION, d.id), {
                read: true,
            })
        );
        await Promise.all(batch);

        // Réinitialiser le compteur non lu
        await updateDoc(doc(db, CONVERSATIONS_COLLECTION, conversationId), {
            [`unreadCount.${uid}`]: 0,
        });

        return { success: true };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

// ===========================================
// RÉCUPÉRER TOUTES LES CONVERSATIONS (one-shot)
// ===========================================
export const getUserConversations = async (uid) => {
    try {
        const q = query(
            collection(db, CONVERSATIONS_COLLECTION),
            where('participants', 'array-contains', uid)
            // orderBy('lastMessageAt', 'desc')
        );
        const snapshot = await getDocs(q);
        const conversations = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        return { success: true, conversations };
    } catch (error) {
        return { success: false, error: error.message };
    }
};
