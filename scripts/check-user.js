const { initializeApp } = require('firebase/app');
const { getFirestore, collection, query, where, getDocs } = require('firebase/firestore');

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

async function checkUser(email) {
    try {
        console.log(`Vérification des documents pour l'email: ${email}...`);
        const usersRef = collection(db, "users");
        const q = query(usersRef, where("email", "==", email));
        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
            console.log("Aucun document trouvé dans 'users' avec cet email.");
            return;
        }

        console.log(`Nombre de documents trouvés: ${querySnapshot.size}`);
        querySnapshot.forEach((doc) => {
            console.log("---");
            console.log(`Document ID: ${doc.id}`);
            console.log("Données:", JSON.stringify(doc.data(), null, 2));
        });
    } catch (error) {
        console.error("Erreur lors de la vérification :", error);
    }
}

checkUser("ashamloud@gmail.com");
