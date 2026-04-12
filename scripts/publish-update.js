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
    credential: admin.credential.cert(serviceAccount),
    storageBucket: "terangajob-f3024.appspot.com" // Default Firebase Storage bucket
});

const db = admin.firestore();
const bucket = admin.storage().bucket();

async function run() {
    try {
        console.log(`🚀 Mise à jour de la version vers ${newVersion}...`);
        
        // 3. Uploader l'APK sur Firebase Storage pour assurer un téléchargement public (Bypass Repo Privé)
        console.log(`⏳ Upload de app.apk vers Firebase Storage...`);
        const destinationPath = `releases/TerangaJob_v${newVersion}.apk`;
        
        const [file] = await bucket.upload('app.apk', {
            destination: destinationPath,
            metadata: { contentType: 'application/vnd.android.package-archive' }
        });

        // Générer une URL de téléchargement signée valide pendant 10 ans
        const [generatedApkUrl] = await file.getSignedUrl({
            action: 'read',
            expires: '01-01-2035'
        });

        console.log(`✅ APK uploadé avec succès ! URL: ${generatedApkUrl}`);
        
        // 4. Mettre à jour Firebase avec la NOUVELLE URL Firebase Storage
        const docRef = db.collection('settings').doc('appVersion');
        await docRef.set({
            minVersion: newVersion,
            apkUrl: generatedApkUrl,
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
        }, { merge: true });

        console.log(`✅ Base de données mise à jour !`);
        console.log(`👉 minVersion: ${newVersion}`);
        console.log(`👉 apkUrl: ${generatedApkUrl}`);
        process.exit(0);
    } catch (error) {
        console.error("❌ Erreur Firebase:", error);
        process.exit(1);
    }
}

run();
