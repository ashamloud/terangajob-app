const { onCall, HttpsError } = require('firebase-functions/v2/https');
const admin = require('firebase-admin');
const paydunya = require('paydunya');

if (!admin.apps.length) admin.initializeApp();
const db = admin.firestore();

// ===========================================
// CONFIGURATION PAYDUNYA
// ===========================================
const setupPayDunya = () => {
    paydunya.setup.master_key = process.env.PAYDUNYA_MASTER_KEY;
    paydunya.setup.public_key = process.env.PAYDUNYA_PUBLIC_KEY;
    paydunya.setup.private_key = process.env.PAYDUNYA_PRIVATE_KEY;
    paydunya.setup.token = process.env.PAYDUNYA_TOKEN;
    paydunya.setup.mode = process.env.PAYDUNYA_MODE || 'test'; // 'test' ou 'live'

    // Configuration de la boutique
    paydunya.store.name = 'TerangaJob';
    paydunya.store.tagline = 'Votre marketplace de services au Sénégal';
    paydunya.store.phoneNumber = '338000000'; // À adapter
    paydunya.store.postalAddress = 'Dakar, Sénégal';
    paydunya.store.website_url = 'https://terangajob-f3024.firebaseapp.com';
    paydunya.store.logo_url = 'https://terangajob-f3024.firebaseapp.com/logo.png';
};

// ===========================================
// INITIER UN PAIEMENT (préparation pour CinetPay/Wave)
// ===========================================
exports.processPayment = onCall(async (request) => {
    const { userId, amount, provider, description } = request.data;

    if (!userId || !amount || !provider) {
        throw new HttpsError('invalid-argument', 'Paramètres manquants');
    }

    if (amount < 100) {
        throw new HttpsError('invalid-argument', 'Montant minimum : 100 FCFA');
    }

    try {
        // Créer une transaction en attente
        const transactionRef = await db.collection('transactions').add({
            userId,
            amount,
            provider, // 'orange_money' | 'wave' | 'paydunya'
            type: 'recharge',
            status: 'pending',
            description: description || 'Recharge portefeuille',
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });

        if (provider === 'paydunya') {
            setupPayDunya();
            const store = paydunya.store;
            const invoice = new paydunya.CheckoutInterface();

            invoice.addItem('Recharge Portefeuille TerangaJob', 1, amount, amount, 'Crédit pour votre compte TerangaJob');
            invoice.total_amount = amount;
            invoice.description = description || 'Recharge portefeuille';

            // Callback URLs
            invoice.return_url = 'https://terangajob-f3024.firebaseapp.com/payment/success';
            invoice.cancel_url = 'https://terangajob-f3024.firebaseapp.com/payment/cancel';

            // Custom data pour retrouver l'ID dans l'IPN
            invoice.addCustomData('transaction_id', transactionRef.id);
            invoice.addCustomData('user_id', userId);

            if (await invoice.create()) {
                return {
                    success: true,
                    transactionId: transactionRef.id,
                    paymentUrl: invoice.token // Rediriger l'utilisateur vers paydunya.checkout_url + invoice.token
                };
            } else {
                throw new Error(invoice.response_text || 'Erreur lors de la création de la facture PayDunya');
            }
        }

        // Pour les autres providers (CinetPay/Wave), simuler un succès pour le moment
        await transactionRef.update({ status: 'completed' });
        // ... reste du code existant ...

        // Créditer le wallet
        await db.collection('users').doc(userId).update({
            walletBalance: admin.firestore.FieldValue.increment(amount),
        });

        // Notifier l'utilisateur
        await db.collection('notifications').add({
            userId,
            type: 'payment',
            title: 'Recharge réussie 💰',
            body: `Votre portefeuille a été crédité de ${amount.toLocaleString()} FCFA via ${provider}.`,
            read: false,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });

        return { success: true, transactionId: transactionRef.id };
    } catch (error) {
        console.error('Erreur processPayment:', error);
        throw new HttpsError('internal', error.message);
    }
});

// ===========================================
// VÉRIFIER UN PAIEMENT (callback des providers)
// ===========================================
exports.verifyPayment = onCall(async (request) => {
    const { transactionId } = request.data;

    if (!transactionId) {
        throw new HttpsError('invalid-argument', 'ID transaction manquant');
    }

    try {
        const transactionDoc = await db.collection('transactions').doc(transactionId).get();

        if (!transactionDoc.exists) {
            throw new HttpsError('not-found', 'Transaction introuvable');
        }

        const transaction = transactionDoc.data();

        return {
            success: true,
            transaction: {
                id: transactionDoc.id,
                status: transaction.status,
                amount: transaction.amount,
                provider: transaction.provider,
            },
        };
    } catch (error) {
        console.error('Erreur verifyPayment:', error);
        throw new HttpsError('internal', error.message);
    }
});
// ===========================================
// WEBHOOK IPN PAYDUNYA (Callback asynchrone)
// ===========================================
const { onRequest } = require('firebase-functions/v2/https');

exports.paydunyaIPN = onRequest(async (req, res) => {
    // PayDunya envoie les données en POST
    const data = req.body;

    // Vérification sommaire (Idéalement, vérifier le hash si PayDunya en envoie un)
    // Ici on se base sur le statut envoyé par PayDunya
    const status = data.status;
    const token = data.token;
    const transactionId = data.custom_data ? data.custom_data.transaction_id : null;
    const userId = data.custom_data ? data.custom_data.user_id : null;

    console.log(`IPN Reçu: Status=${status}, Transaction=${transactionId}, User=${userId}`);

    if (status === 'completed' && transactionId && userId) {
        try {
            const transactionRef = db.collection('transactions').doc(transactionId);
            const transactionDoc = await transactionRef.get();

            if (transactionDoc.exists && transactionDoc.data().status === 'pending') {
                const amount = transactionDoc.data().amount;

                // 1. Mettre à jour la transaction
                await transactionRef.update({
                    status: 'completed',
                    paydunyaToken: token,
                    completedAt: admin.firestore.FieldValue.serverTimestamp()
                });

                // 2. Créditer le wallet de l'utilisateur
                await db.collection('users').doc(userId).update({
                    walletBalance: admin.firestore.FieldValue.increment(amount)
                });

                // 3. Envoyer une notification
                await db.collection('notifications').add({
                    userId,
                    type: 'payment',
                    title: 'Recharge réussie 💰',
                    body: `Votre portefeuille a été crédité de ${amount.toLocaleString()} FCFA via PayDunya.`,
                    read: false,
                    createdAt: admin.firestore.FieldValue.serverTimestamp()
                });

                console.log(`Transaction ${transactionId} confirmée avec succès`);
            }
        } catch (error) {
            console.error('Erreur traitement IPN:', error);
        }
    }

    // Toujours répondre 200 à PayDunya
    res.status(200).send('OK');
});
