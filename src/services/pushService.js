// ===========================================
// pushService.js — TerangaJob
// Notifications push avec Expo
//
// ⚠️ IMPORTANT: expo-notifications ne fonctionne
// PAS dans Expo Go depuis SDK 53.
// Ce fichier est un stub qui ne fait rien dans Expo Go.
// Pour activer les push: utiliser un dev build
// (npx expo run:android) et décommenter le code.
// ===========================================

// ===========================================
// ENREGISTRER POUR LES NOTIFICATIONS PUSH
// Stub : ne fait rien dans Expo Go
// ===========================================
export const registerForPushNotifications = async (uid) => {
    console.log('[Push] Non disponible dans Expo Go — utiliser un dev build');
    return { success: false, error: 'Push notifications require a development build' };
};

// ===========================================
// ENVOYER UNE NOTIFICATION PUSH (via API Expo)
// ===========================================
export const sendPushNotification = async (expoPushToken, title, body, data = {}) => {
    try {
        const message = {
            to: expoPushToken,
            sound: 'default',
            title,
            body,
            data,
        };

        await fetch('https://exp.host/--/api/v2/push/send', {
            method: 'POST',
            headers: {
                Accept: 'application/json',
                'Accept-encoding': 'gzip, deflate',
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(message),
        });

        return { success: true };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

// ===========================================
// LISTENERS (stubs pour Expo Go)
// ===========================================
export const addNotificationReceivedListener = (callback) => {
    return { remove: () => { } };
};

export const addNotificationResponseListener = (callback) => {
    return { remove: () => { } };
};
