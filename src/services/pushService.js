import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '../../firebaseConfig';

// Configurer le comportement des notifications quand l'application est ouverte
Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
    }),
});

// ===========================================
// ENREGISTRER POUR LES NOTIFICATIONS PUSH
// ===========================================
export const registerForPushNotifications = async (uid) => {
    try {
        // Skip push registration on web — not supported without VAPID key
        if (Platform.OS === 'web') {
            return { success: false, error: 'Push notifications not supported on web' };
        }

        if (!Device.isDevice) {
            return { success: false, error: 'Must use physical device for push notifications' };
        }

        const { status: existingStatus } = await Notifications.getPermissionsAsync();
        let finalStatus = existingStatus;

        if (existingStatus !== 'granted') {
            const { status } = await Notifications.requestPermissionsAsync();
            finalStatus = status;
        }

        if (finalStatus !== 'granted') {
            return { success: false, error: 'Failed to get push token for push notification!' };
        }

        // Récupérer le token Expo
        const projectId = Constants?.expoConfig?.extra?.eas?.projectId || Constants?.easConfig?.projectId;
        if (!projectId) {
            console.error('[Push] Project ID non trouvé dans app.json');
        }

        const token = (await Notifications.getExpoPushTokenAsync({
            projectId: projectId,
        })).data;

        // Sauvegarder dans Firestore (setDoc + merge pour éviter l'erreur si le doc n'existe pas)
        if (uid) {
            await setDoc(doc(db, 'users', uid), {
                pushToken: token,
            }, { merge: true });
        }

        // Configuration Android
        if (Platform.OS === 'android') {
            Notifications.setNotificationChannelAsync('default', {
                name: 'default',
                importance: Notifications.AndroidImportance.MAX,
                vibrationPattern: [0, 250, 250, 250],
                lightColor: '#FF231F7C',
            });
        }

        return { success: true, token };
    } catch (error) {
        // Silence on web to avoid console spam
        if (Platform.OS !== 'web') {
            console.error('[Push] Erreur registration:', error);
        }
        return { success: false, error: error.message };
    }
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
// LISTENERS
// ===========================================
export const addNotificationReceivedListener = (callback) => {
    return Notifications.addNotificationReceivedListener(callback);
};

export const addNotificationResponseListener = (callback) => {
    return Notifications.addNotificationResponseListener(callback);
};
