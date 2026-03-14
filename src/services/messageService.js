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
    deleteDoc,
    writeBatch,
    Timestamp,
} from 'firebase/firestore';
import { db } from '../../firebaseConfig';
import { notifyUser } from './notificationService';

const CONVERSATIONS_COLLECTION = 'conversations';
const MESSAGES_COLLECTION = 'messages';

// ===========================================
// SUPPRIMER UN MESSAGE
// ===========================================
export const deleteMessage = async (conversationId, messageId) => {
    try {
        await deleteDoc(doc(db, CONVERSATIONS_COLLECTION, conversationId, MESSAGES_COLLECTION, messageId));
        return { success: true };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

// ===========================================
// SUPPRIMER UNE CONVERSATION (SOFT DELETE)
// ===========================================
export const deleteConversation = async (conversationId, uid) => {
    try {
        const convRef = doc(db, CONVERSATIONS_COLLECTION, conversationId);
        const convDoc = await getDoc(convRef);

        if (!convDoc.exists()) return { success: false, error: 'Conversation introuvable' };

        const participants = convDoc.data().participants || [];
        const updatedParticipants = participants.filter(p => p !== uid);

        if (updatedParticipants.length === 0) {
            // Hard delete if no participants left
            await deleteDoc(convRef);
        } else {
            // Soft delete by removing user from participants
            await updateDoc(convRef, {
                participants: updatedParticipants
            });
        }

        return { success: true };
    } catch (error) {
        console.error('Erreur deleteConversation:', error);
        return { success: false, error: error.message };
    }
};

// ===========================================
// NETTOYAGE DES ANCIENNES DISCUSSIONS (15 JOURS)
// ===========================================
export const cleanupOldConversations = async () => {
    try {
        const fifteenDaysAgo = new Timestamp(
            Math.floor((Date.now() - 15 * 24 * 60 * 60 * 1000) / 1000),
            0
        );

        const q = query(
            collection(db, CONVERSATIONS_COLLECTION),
            where('lastMessageAt', '<', fifteenDaysAgo)
        );

        const snapshot = await getDocs(q);
        if (snapshot.empty) return { success: true, count: 0 };

        const batch = writeBatch(db);
        let count = 0;

        for (const conversationDoc of snapshot.docs) {
            // Dans Firestore, pour supprimer une sous-collection, on doit supprimer chaque document
            // Par simplicité, on supprime au moins la conversation parente
            batch.delete(doc(db, CONVERSATIONS_COLLECTION, conversationDoc.id));
            count++;
        }

        await batch.commit();
        return { success: true, count };
    } catch (error) {
        console.error('Erreur cleanup conversations:', error);
        return { success: false, error: error.message };
    }
};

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

        // 1. Ajouter le message
        await addDoc(
            collection(db, CONVERSATIONS_COLLECTION, conversationId, MESSAGES_COLLECTION),
            message
        );

        // 2. Récupérer la conversation pour connaître le destinataire
        const convSnap = await getDoc(doc(db, CONVERSATIONS_COLLECTION, conversationId));
        if (convSnap.exists()) {
            const convData = convSnap.data();
            const recipientId = convData.participants.find(p => p !== senderId);

            // 3. Mettre à jour la conversation
            const getLastMessageLabel = (msgType) => {
                switch (msgType) {
                    case 'audio': return '🎙️ Message vocal';
                    case 'image': return '📷 Photo';
                    case 'offer': return '💼 Offre';
                    default: return content;
                }
            };

            const updateData = {
                lastMessage: type === 'text' ? content : getLastMessageLabel(type),
                lastMessageAt: serverTimestamp(),
                lastMessageBy: senderId,
            };

            // Incrémenter le compteur non lu pour le destinataire
            if (recipientId) {
                updateData[`unreadCount.${recipientId}`] = (convData.unreadCount?.[recipientId] || 0) + 1;
            }

            await updateDoc(doc(db, CONVERSATIONS_COLLECTION, conversationId), updateData);

            // 4. Notifier le destinataire (Fire & Forget)
            if (recipientId) {
                // On n'attend pas le getDoc du senderName pour envoyer la notif, on utilise un titre générique 
                // ou on le fait en parallèle pour la rapidité.
                const getNotifText = (msgType) => {
                    switch (msgType) {
                        case 'audio': return 'Vous a envoyé un message vocal';
                        case 'image': return 'Vous a envoyé une photo';
                        case 'offer': return 'Vous a envoyé une offre';
                        default: return content;
                    }
                };

                notifyUser(
                    recipientId,
                    'message',
                    `Nouveau message`,
                    type === 'text' ? content : getNotifText(type),
                    { conversationId, senderId }
                ).catch(err => console.error('[Message Notification Error]:', err));
            }
        }

        return { success: true };
    } catch (error) {
        console.error('Erreur sendMessage:', error);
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
