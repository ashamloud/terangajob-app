import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs, query, where } from "firebase/firestore";
import dotenv from "dotenv";
import fs from "fs";

// Load environment variables from dashboard/.env.local
const envContent = fs.readFileSync("dashboard/.env.local", "utf8");
const env = {};
envContent.split("\n").forEach(line => {
    const [key, value] = line.split("=");
    if (key && value) {
        env[key.trim()] = value.trim().replace(/"/g, "");
    }
});

const firebaseConfig = {
    apiKey: env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: env.NEXT_PUBLIC_FIREBASE_APP_ID
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function diagnose() {
    console.log("Fetching withdrawals...");
    const snapshot = await getDocs(collection(db, "withdrawals"));
    console.log(`Total withdrawals: ${snapshot.size}`);

    const statuses = {};
    for (const doc of snapshot.docs) {
        const data = doc.data();
        const status = data.status;
        statuses[status] = (statuses[status] || 0) + 1;

        if (data.phoneNumber && typeof data.phoneNumber !== 'string') {
            console.log(`WARNING: Withdrawal ${doc.id} has phoneNumber of type ${typeof data.phoneNumber}: ${data.phoneNumber}`);
        }

        if (data.userName && typeof data.userName !== 'string') {
            console.log(`WARNING: Withdrawal ${doc.id} has userName of type ${typeof data.userName}`);
        }

        if (status === 'pending') {
            // ...
            // ... (rest of the diagnostic for pending remains)
            console.log(`\n--- Pending Withdrawal Found ---`);
            console.log(`ID: ${doc.id}`);
            console.log(`UID: ${data.uid}`);
            console.log(`Amount: ${data.amount} (Type: ${typeof data.amount})`);
            console.log(`Method: ${data.method} (Type: ${typeof data.method})`);
            console.log(`Phone: ${data.phoneNumber} (Type: ${typeof data.phoneNumber})`);
            console.log(`Status: ${data.status} (Type: ${typeof data.status})`);
            console.log(`Created: ${data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : 'N/A'}`);

            // Check user
            const userSnap = await getDocs(query(collection(db, "users"), where("uid", "==", data.uid)));
            if (userSnap.empty) {
                console.log(`USER NOT FOUND: ${data.uid}`);
            } else {
                const userData = userSnap.docs[0].data();
                console.log(`User Name: ${userData.prenom} ${userData.nom} (Type: ${typeof (userData.prenom + userData.nom)})`);
            }
            console.log(`-------------------------------\n`);
        } else if (status !== 'completed' && status !== 'rejected') {
            console.log(`Unexpected status found: "${status}" in doc ${doc.id} (Type: ${typeof status})`);
        }
    }

    console.log("Status distribution:", statuses);
}

diagnose().catch(console.error);
