// firebaseConfig.js
// ===========================================
// Configuration Firebase pour TerangaJob
// Avec persistence offline activée
// ===========================================

import { initializeApp } from 'firebase/app';
import { initializeAuth, getReactNativePersistence, browserLocalPersistence } from 'firebase/auth';
import { initializeFirestore, memoryLocalCache } from 'firebase/firestore';
import { Platform } from 'react-native';
import { getStorage } from 'firebase/storage';
import { getFunctions } from 'firebase/functions';
import AsyncStorage from '@react-native-async-storage/async-storage';

const firebaseConfig = {
    apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
    measurementId: process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

// Initialiser Firebase
const app = initializeApp(firebaseConfig);

// Initialiser Auth avec persistence adaptée à la plateforme
// getReactNativePersistence pour Mobile, browserLocalPersistence pour Web
const auth = initializeAuth(app, {
    persistence: Platform.OS === 'web' 
        ? browserLocalPersistence 
        : getReactNativePersistence(AsyncStorage),
});

// Initialiser Firestore AVEC cache mémoire
// Firestore garde les données en mémoire pendant la session
// Le cacheService.js gère la persistance entre les sessions via AsyncStorage
const db = initializeFirestore(app, {
    localCache: memoryLocalCache(),
});

// Initialiser Storage
const storage = getStorage(app);

// Initialiser Functions
const functions = getFunctions(app);

// Configuration Supabase (Hybrid)
const supabaseConfig = {
    url: process.env.EXPO_PUBLIC_SUPABASE_URL,
    anonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
};

export { app, auth, db, storage, functions, supabaseConfig };
