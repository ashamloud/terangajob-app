const admin = require('firebase-admin');
const fs = require('fs');
const path = require('path');

// 1. Lire les variables d'environnement passées par GitHub Actions
const serviceAccountString = process.env.FIREBASE_SERVICE_ACCOUNT;
const newVersion = process.env.NEW_VERSION;
const apkUrl = process.env.APK_URL;

if (!serviceAccountString || !newVersion || !apkUrl) {
    console.error("❌ Variables d'environnement manquantes (FIREBASE_SERVICE_ACCOUNT, NEW_VERSION, APK_URL)");
    process.exit(1);
}

// 2. Initialiser Firebase
const serviceAccount = JSON.parse(serviceAccountString);
admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

async function run() {
    try {
        console.log(`🚀 Mise à jour de la version vers ${newVersion}...`);
        
        // 3. Mettre à jour Firebase pour forcer le téléchargement chez les utilisateurs
        const docRef = db.collection('settings').doc('appVersion');
        await docRef.set({
            minVersion: newVersion,
            apkUrl: apkUrl,
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
        }, { merge: true });

        console.log(`✅ Base de données mise à jour !`);
        console.log(`👉 minVersion: ${newVersion}`);
        console.log(`👉 apkUrl: ${apkUrl}`);
        process.exit(0);
    } catch (error) {
        console.error("❌ Erreur Firebase:", error);
        process.exit(1);
    }
}

run();
