// ===========================================
// notifications.js — Firebase Cloud Functions (TerangaJob)
// Push notifications automatiques
// ===========================================

const { onDocumentCreated } = require('firebase-functions/v2/firestore');
const admin = require('firebase-admin');

if (!admin.apps.length) admin.initializeApp();
const db = admin.firestore();

// ===========================================
// PUSH NOTIFICATION POUR UN NOUVEAU MESSAGE
// ===========================================
exports.sendPushOnNewMessage = onDocumentCreated(
    'conversations/{conversationId}/messages/{messageId}',
    async (event) => {
        const snap = event.data;
        if (!snap) return;

        const message = snap.data();
        const { conversationId } = event.params;

        try {
            // Récupérer la conversation pour trouver le destinataire
            const convDoc = await db.collection('conversations').doc(conversationId).get();
            if (!convDoc.exists) return;

            const conv = convDoc.data();
            const recipientId = conv.participants?.find((p) => p !== message.senderId);
            if (!recipientId) return;

            // Récupérer le push token du destinataire
            const recipientDoc = await db.collection('users').doc(recipientId).get();
            if (!recipientDoc.exists) return;

            const recipient = recipientDoc.data();
            const pushToken = recipient.pushToken;
            if (!pushToken) return;

            // Récupérer le nom de l'expéditeur
            const senderDoc = await db.collection('users').doc(message.senderId).get();
            const senderName = senderDoc.exists
                ? `${senderDoc.data().prenom} ${senderDoc.data().nom}`
                : 'Un utilisateur';

            // Envoyer via Expo Push API
            await fetch('https://exp.host/--/api/v2/push/send', {
                method: 'POST',
                headers: {
                    'Accept': 'application/json',
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    to: pushToken,
                    sound: 'default',
                    title: `💬 ${senderName}`,
                    body: message.text || 'Nouveau message',
                    data: { conversationId, type: 'message' },
                }),
            });

            console.log(`Push envoyé à ${recipientId} pour message dans ${conversationId}`);
        } catch (error) {
            console.error('Erreur push message:', error);
        }
    }
);

// ===========================================
// PUSH NOTIFICATION POUR MISE À JOUR DE TÂCHE
// ===========================================
exports.sendPushOnTaskUpdate = onDocumentCreated(
    'notifications/{notificationId}',
    async (event) => {
        const snap = event.data;
        if (!snap) return;

        const notification = snap.data();
        if (!notification.userId) return;

        try {
            // Récupérer le push token
            const userDoc = await db.collection('users').doc(notification.userId).get();
            if (!userDoc.exists) return;

            const user = userDoc.data();
            const pushToken = user.pushToken;
            if (!pushToken) return;

            // Envoyer via Expo Push API
            await fetch('https://exp.host/--/api/v2/push/send', {
                method: 'POST',
                headers: {
                    'Accept': 'application/json',
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    to: pushToken,
                    sound: 'default',
                    title: notification.title,
                    body: notification.body,
                    data: notification.data || {},
                }),
            });

            console.log(`Push envoyé à ${notification.userId} : ${notification.title}`);
        } catch (error) {
            console.error('Erreur push notification:', error);
        }
    }
);

// ===========================================
// PUSH NOTIFICATION POUR TOUS SUR NOUVELLE TÂCHE
// ===========================================
exports.notifyAllOnNewTask = onDocumentCreated(
    'tasks/{taskId}',
    async (event) => {
        const snap = event.data;
        if (!snap) return;

        const task = snap.data();
        const { taskId } = event.params;

        try {
            // Récupérer tous les utilisateurs avec un push token
            // Note: Si vous avez beaucoup d'utilisateurs, il faudra paginer
            const usersSnapshot = await db.collection('users')
                .where('pushToken', '!=', '')
                .get();

            if (usersSnapshot.empty) return;

            const pushMessages = [];
            usersSnapshot.forEach((doc) => {
                const userData = doc.data();
                // Ne pas notifier l'auteur de la tâche
                if (doc.id !== task.clientId && userData.pushToken) {
                    pushMessages.push({
                        to: userData.pushToken,
                        sound: 'default',
                        title: '🚀 Nouvelle tâche disponible !',
                        body: `${task.title} - ${task.budget.toLocaleString()} FCFA (${task.region})`,
                        data: { taskId, type: 'new_task' },
                    });
                }
            });

            if (pushMessages.length === 0) return;

            // Envoyer par lots de 100 (limite de l'API Expo)
            const chunks = [];
            while (pushMessages.length > 0) {
                chunks.push(pushMessages.splice(0, 100));
            }

            for (const chunk of chunks) {
                await fetch('https://exp.host/--/api/v2/push/send', {
                    method: 'POST',
                    headers: {
                        'Accept': 'application/json',
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(chunk),
                });
            }

            console.log(`Notification envoyée à ${pushMessages.length} utilisateurs pour la tâche ${taskId}`);
        } catch (error) {
            console.error('Erreur notifyAllOnNewTask:', error);
        }
    }
);
