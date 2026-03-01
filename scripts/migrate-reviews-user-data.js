// ===========================================
// migrate-reviews-user-data.js
// Migration des données utilisateur dans les reviews existantes
// ===========================================

import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, doc, updateDoc, getDoc } from 'firebase/firestore';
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

async function migrateReviews() {
    console.log('--- DÉBUT DE LA MIGRATION DES REVIEWS ---');
    const reviewsRef = collection(db, 'reviews');
    const snapshot = await getDocs(reviewsRef);

    if (snapshot.empty) {
        console.log('Aucune review trouvée.');
        return;
    }

    console.log(`${snapshot.size} reviews à vérifier...`);

    let updatedCount = 0;
    const usersCache = {};

    for (const reviewDoc of snapshot.docs) {
        const reviewData = reviewDoc.data();
        const reviewerId = reviewData.reviewerId;

        if (!reviewerId) {
            console.log(`Review ${reviewDoc.id} ignorée : pas de reviewerId`);
            continue;
        }

        // Si déjà migrée avec les deux champs, on passe
        if (reviewData.reviewerName && reviewData.reviewerPhotoURL) {
            continue;
        }

        try {
            // Récupérer les infos du reviewer (cache pour perf)
            let user = usersCache[reviewerId];
            if (!user) {
                const userSnap = await getDoc(doc(db, 'users', reviewerId));
                if (userSnap.exists()) {
                    user = userSnap.data();
                    usersCache[reviewerId] = user;
                }
            }

            if (user) {
                const updateData = {};
                const name = `${user.prenom || ''} ${user.nom || ''}`.trim();

                if (!reviewData.reviewerName || reviewData.reviewerName === 'Utilisateur') {
                    updateData.reviewerName = name;
                }

                if (!reviewData.reviewerPhotoURL) {
                    updateData.reviewerPhotoURL = user.photoURL || '';
                }

                if (Object.keys(updateData).length > 0) {
                    await updateDoc(doc(db, 'reviews', reviewDoc.id), updateData);
                    updatedCount++;
                    console.log(`Review ${reviewDoc.id} mise à jour (${name})`);
                }
            } else {
                console.log(`Review ${reviewDoc.id} : utilisateur ${reviewerId} non trouvé`);
            }
        } catch (error) {
            console.error(`Erreur sur la review ${reviewDoc.id}:`, error);
        }
    }

    console.log(`--- MIGRATION TERMINÉE : ${updatedCount} reviews mises à jour ---`);
}

migrateReviews().catch(console.error).then(() => process.exit(0));
