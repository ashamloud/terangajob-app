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
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (!user?.uid) return;

        const unsubscribe = subscribeToConversations(
            user.uid,
            (updatedConversations) => {
                setConversations(updatedConversations);
                setLoading(false);
            },
            (err) => {
                setError(err.message);
                setLoading(false);
            }
        );

        return () => unsubscribe();
    }, [user?.uid]);

    return { conversations, loading, error };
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
            },
            (err) => {
                setError(err.message);
                setLoading(false);
            }
        );

        // Marquer comme lu à l'ouverture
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
