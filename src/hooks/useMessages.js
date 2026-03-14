// ===========================================
// useMessages.js — TerangaJob
// Hook pour la messagerie en temps réel
// ===========================================

import { useState, useEffect, useCallback } from 'react';
import {
    subscribeToConversations,
    subscribeToMessages,
    sendMessage as sendMsg,
    getOrCreateConversation,
    markMessagesAsRead,
} from '../services/messageService';
import { useAuth } from '../contexts/AuthContext';

// Hook pour lister les conversations
export const useConversations = () => {
    const { user } = useAuth();
    const [conversations, setConversations] = useState([]);
    const [unreadMessagesCount, setUnreadMessagesCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (!user?.uid) {
            setLoading(false);
            return;
        }

        const unsubscribe = subscribeToConversations(
            user.uid,
            (newConvs) => {
                // Trier par date du dernier message
                const sorted = [...newConvs].sort((a, b) => {
                    const timeA = a.lastMessageAt?.toDate ? a.lastMessageAt.toDate() : new Date(0);
                    const timeB = b.lastMessageAt?.toDate ? b.lastMessageAt.toDate() : new Date(0);
                    return timeB - timeA;
                });

                setConversations(sorted);

                // Calculer le total des messages non lus pour cet utilisateur
                const unread = sorted.reduce((acc, conv) => {
                    return acc + (conv.unreadCount?.[user.uid] || 0);
                }, 0);

                setUnreadMessagesCount(unread);
                setLoading(false);
            },
            (err) => {
                setError(err.message);
                setLoading(false);
            }
        );

        return () => unsubscribe();
    }, [user?.uid]);

    return { conversations, unreadMessagesCount, loading, error };
};

// Hook pour un chat (messages d'une conversation)
export const useChat = (conversationId) => {
    const { user } = useAuth();
    const [messages, setMessages] = useState([]);
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (!conversationId) return;

        const unsubscribe = subscribeToMessages(
            conversationId,
            (updatedMessages) => {
                setMessages(updatedMessages);
                setLoading(false);

                // Marquer les nouveaux messages reçus comme lus en temps réel
                if (user?.uid) {
                    const hasUnreadFromOther = updatedMessages.some(m => !m.read && m.senderId !== user.uid);
                    if (hasUnreadFromOther) {
                        markMessagesAsRead(conversationId, user.uid);
                    }
                }
            },
            (err) => {
                setError(err.message);
                setLoading(false);
            }
        );

        // Marquer comme lu à l'ouverture initiale (force synchronisation unreadCount)
        if (user?.uid) {
            markMessagesAsRead(conversationId, user.uid);
        }

        return () => unsubscribe();
    }, [conversationId, user?.uid]);

    const sendMessage = async (content, type = 'text') => {
        if (!content.trim() || !user?.uid) return { success: false };
        setSending(true);
        const result = await sendMsg(conversationId, user.uid, content, type);
        setSending(false);
        return result;
    };

    return { messages, loading, sending, error, sendMessage };
};

// Hook pour démarrer une conversation avec un autre utilisateur
export const useStartConversation = () => {
    const { user } = useAuth();
    const [loading, setLoading] = useState(false);

    const startConversation = async (otherUserId, taskId = null) => {
        if (!user?.uid) return { success: false };
        setLoading(true);
        const result = await getOrCreateConversation(user.uid, otherUserId, taskId);
        setLoading(false);
        return result;
    };

    return { startConversation, loading };
};

export default useConversations;
