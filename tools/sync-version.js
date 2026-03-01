const fs = require('fs');
const path = require('path');
const { initializeApp } = require('firebase/app');
const { getFirestore, doc, setDoc, serverTimestamp } = require('firebase/firestore');

// --- CONFIGURATION FIREBASE ---
// On réutilise la config de votre projet
const firebaseConfig = {
    apiKey: "AIzaSyDMYmAHIAizjkg9Wb8jVjRwS5yuLhaAHAo",
    authDomain: "terangajob-f3024.firebaseapp.com",
    projectId: "terangajob-f3024",
    storageBucket: "terangajob-f3024.firebasestorage.app",
    messagingSenderId: "645022095119",
    appId: "1:645022095119:web:5198cb3b03b020eb84907a",
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function syncVersion() {
    try {
        // 1. Lire le fichier app.json pour récupérer la version actuelle (remonter d'un niveau car le script est dans tools/)
        const appJsonPath = path.join(__dirname, '..', 'app.json');
        const appJson = JSON.parse(fs.readFileSync(appJsonPath, 'utf8'));

        const currentVersion = appJson.expo.version;
        const apkUrl = process.argv[2]; // On récupère l'URL de l'APK passée en argument

        if (!apkUrl) {
            console.error("❌ Erreur: Vous devez fournir l'URL de l'APK.");
            console.log("Usage: node sync-version.js https://lien-de-votre-apk.com/app.apk");
            process.exit(1);
        }

        console.log(`📡 Synchronisation de la version ${currentVersion} vers Firebase...`);

        // 2. Mettre à jour le document dans Firestore
        await setDoc(doc(db, "settings", "appVersion"), {
            minVersion: currentVersion,
            apkUrl: apkUrl,
            updatedAt: serverTimestamp()
        }, { merge: true });

        console.log("✅ Succès ! La base de données a été mise à jour.");
        console.log(`🚀 Désormais, tous les utilisateurs ayant une version inférieure à ${currentVersion} verront l'écran de mise à jour.`);

        process.exit(0);
    } catch (error) {
        console.error("❌ Erreur lors de la synchronisation :", error.message);
        process.exit(1);
    }
}

syncVersion();
