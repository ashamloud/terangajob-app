const { initializeApp } = require('firebase/app');
const { getFirestore, collection, getDocs, doc, getDoc, updateDoc, writeBatch } = require('firebase/firestore');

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

async function migrateTasks() {
    console.log("Démarrage de la migration des tâches...");

    try {
        const tasksSnapshot = await getDocs(collection(db, "tasks"));
        console.log(`Nombre de tâches à traiter : ${tasksSnapshot.size}`);

        let successCount = 0;
        let skipCount = 0;
        let errorCount = 0;

        for (const taskDoc of tasksSnapshot.docs) {
            const taskData = taskDoc.data();
            const taskId = taskDoc.id;

            if (!taskData.clientId) {
                console.log(`Tâche ${taskId} : Aucun clientId, passage.`);
                skipCount++;
                continue;
            }

            try {
                const userSnap = await getDoc(doc(db, "users", taskData.clientId));
                if (userSnap.exists()) {
                    const userData = userSnap.data();
                    const clientName = `${userData.prenom || ''} ${userData.nom || ''}`.trim() || 'Utilisateur';
                    const clientPhotoURL = userData.photoURL || '';
                    const clientVerified = userData.isVerified || false;

                    await updateDoc(doc(db, "tasks", taskId), {
                        clientName,
                        clientPhotoURL,
                        clientVerified
                    });

                    console.log(`Tâche ${taskId} : Mise à jour avec ${clientName} (${clientVerified ? 'Vérifié' : 'Non vérifié'})`);
                    successCount++;
                } else {
                    console.log(`Tâche ${taskId} : Utilisateur ${taskData.clientId} introuvable.`);
                    skipCount++;
                }
            } catch (err) {
                console.error(`Erreur sur la tâche ${taskId} :`, err.message);
                errorCount++;
            }
        }

        console.log("\n==============================");
        console.log("Migration terminée !");
        console.log(`- Succès : ${successCount}`);
        console.log(`- Ignorés : ${skipCount}`);
        console.log(`- Erreurs : ${errorCount}`);
        console.log("==============================\n");

    } catch (error) {
        console.error("Erreur globale lors de la migration :", error.message);
    }
}

migrateTasks();
