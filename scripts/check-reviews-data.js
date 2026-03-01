// ===========================================
// check-reviews-data.js
// Vérification de la qualité des données dans les reviews
// ===========================================

import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs } from 'firebase/firestore';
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

async function checkReviews() {
    console.log('--- VÉRIFICATION DES REVIEWS ---');
    const reviewsRef = collection(db, 'reviews');
    const snapshot = await getDocs(reviewsRef);

    snapshot.forEach(doc => {
        const data = doc.data();
        console.log(`ID: ${doc.id} | ReviewerID: ${data.reviewerId} | Name: ${data.reviewerName} | Photo: ${data.reviewerPhotoURL ? 'OUI' : 'NON'}`);
    });

    console.log('--- FIN ---');
}

checkReviews().catch(console.error).then(() => process.exit(0));
