const { initializeApp } = require('firebase/app');
const { getFirestore, collection, query, where, getDocs, doc, updateDoc } = require('firebase/firestore');

const firebaseConfig = {
    apiKey: "AIzaSyDMYmAHIAizjkg9Wb8jVjRwS5yuLhaAHAo",
    authDomain: "terangajob-f3024.firebaseapp.com",
    projectId: "terangajob-f3024",
    storageBucket: "terangajob-f3024.firebasestorage.app",
    messagingSenderId: "645022095119",
    appId: "1:645022095119:web:5198cb3b03b020eb84907a",
    measurementId: "G-2EM1JKLBNG",
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function makeAdmin(email) {
    try {
        console.log(`Recherche de l'utilisateur avec l'email (insensible à la casse): ${email}...`);
        const usersRef = collection(db, "users");
        const querySnapshot = await getDocs(usersRef);

        let found = false;
        const normalizedEmail = email.toLowerCase();

        for (const userDoc of querySnapshot.docs) {
            const data = userDoc.data();
            if (data.email && data.email.toLowerCase() === normalizedEmail) {
                found = true;
                const userRef = doc(db, "users", userDoc.id);
                await updateDoc(userRef, {
                    role: 'admin',
                    isAdmin: true
                });
                console.log(`Document mis à jour: ${userDoc.id} (Email original: ${data.email})`);
            }
        }

        if (!found) {
            console.log("Aucun utilisateur trouvé avec cet email, même en ignorant la casse.");
        } else {
            console.log("Mise à jour terminée.");
        }
    } catch (error) {
        console.error("Erreur lors de la mise à jour :", error);
    }
}

makeAdmin("pgueye866@gmail.com");
