// firebaseConfig.js
// ===========================================
// Configuration Firebase pour TerangaJob
// ===========================================
// IMPORTANT : Remplacez les valeurs ci-dessous par les vôtres
// depuis la console Firebase : https://console.firebase.google.com
// ===========================================

import { initializeApp } from 'firebase/app';
import { initializeAuth, getReactNativePersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getFunctions } from 'firebase/functions';
import AsyncStorage from '@react-native-async-storage/async-storage';

const firebaseConfig = {
    apiKey: "AIzaSyDMYmAHIAizjkg9Wb8jVjRwS5yuLhaAHAo",
    authDomain: "terangajob-f3024.firebaseapp.com",
    projectId: "terangajob-f3024",
    storageBucket: "terangajob-f3024.firebasestorage.app",
    messagingSenderId: "645022095119",
    appId: "1:645022095119:web:5198cb3b03b020eb84907a",
    measurementId: "G-2EM1JKLBNG",
};

// Initialiser Firebase
const app = initializeApp(firebaseConfig);

// Initialiser Auth avec persistence AsyncStorage (pour React Native)
const auth = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage),
});

// Initialiser Firestore
const db = getFirestore(app);

// Initialiser Storage
const storage = getStorage(app);

// Initialiser Functions
const functions = getFunctions(app);

export { app, auth, db, storage, functions };
