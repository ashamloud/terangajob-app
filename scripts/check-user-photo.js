// ===========================================
// check-user-photo.js
// Vérification de la photo d'un utilisateur spécifique
// ===========================================

import { initializeApp } from 'firebase/app';
import { getFirestore, doc, getDoc } from 'firebase/firestore';
import * as dotenv from 'dotenv';

dotenv.config();

const firebaseConfig = {
    apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function checkUser() {
    const uid = 'wLD2aVIxJFbJQVDTY6f0de7wrW22';
    console.log(`--- VÉRIFICATION DE L'UTILISATEUR ${uid} ---`);
    const userSnap = await getDoc(doc(db, 'users', uid));

    if (userSnap.exists()) {
        const data = userSnap.data();
        console.log(`Nom: ${data.prenom} ${data.nom}`);
        console.log(`Photo: ${data.photoURL ? data.photoURL : 'AUCUNE'}`);
    } else {
        console.log('Utilisateur non trouvé.');
    }
}

checkUser().catch(console.error).then(() => process.exit(0));
