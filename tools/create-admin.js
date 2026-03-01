const { initializeApp } = require('firebase/app');
const { getAuth, createUserWithEmailAndPassword } = require('firebase/auth');
const { getFirestore, doc, setDoc, serverTimestamp } = require('firebase/firestore');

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
const auth = getAuth(app);
const db = getFirestore(app);

async function createAdmin(email, password) {
    try {
        console.log(`Création du compte pour: ${email}...`);

        // 1. Créer le compte Auth
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const uid = userCredential.user.uid;
        console.log(`Compte Auth créé avec succès (UID: ${uid}).`);

        // 2. Créer le document Firestore
        console.log("Configuration des droits admin dans Firestore...");
        await setDoc(doc(db, "users", uid), {
            uid: uid,
            email: email,
            prenom: "Admin",
            nom: "TerangaJob",
            role: 'admin',
            isAdmin: true,
            createdAt: serverTimestamp(),
            isVerified: true
        });

        console.log(`Succès total ! L'utilisateur ${email} est créé et est administrateur.`);
        console.log("Vous pouvez maintenant vous connecter avec ces identifiants.");
    } catch (error) {
        if (error.code === 'auth/email-already-in-use') {
            console.log("L'utilisateur existe déjà. Tentative de mise à jour des droits admin...");
            // Si l'utilisateur existe déjà, on essaye juste de mettre à jour ses droits
            // Note: On ne peut pas récupérer l'UID via l'email facilement sans Admin SDK,
            // mais on a déjà fait un script make-admin.js qui le fait via query.
            console.log("Utilisez make-admin.js pour cet utilisateur s'il existe déjà.");
        } else {
            console.error("Erreur lors de la création :", error.message);
        }
    }
}

createAdmin("ashamloud@gmail.com", "gueladio12");
