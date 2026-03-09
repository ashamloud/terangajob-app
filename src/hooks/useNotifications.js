// ===========================================
// useNotifications.js — TerangaJob
// Hook pour les notifications en temps réel
// ===========================================

import { useState, useEffect } from 'react';
import { subscribeToNotifications } from '../services/notificationService';
import { useAuth } from '../contexts/AuthContext';

const useNotifications = () => {
    const { user } = useAuth();
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!user?.uid) {
            setLoading(false);
            return;
        }

        const unsubscribe = subscribeToNotifications(
            user.uid,
            (newNotifs) => {
                setNotifications(newNotifs);
                setUnreadCount(newNotifs.filter(n => !n.read).length);
                setLoading(false);
            },
            (error) => {
                console.error('[useNotifications] Error:', error);
                setLoading(false);
            }
        );

        return () => unsubscribe();
    }, [user?.uid]);

    return {
        notifications,
        unreadCount,
        loading,
    };
};

export default useNotifications;
