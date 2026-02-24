// ===========================================
// Service d'authentification — TerangaJob
// Gère l'inscription, connexion, OTP, etc.
// ===========================================

import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    sendPasswordResetEmail,
    updateProfile,
    PhoneAuthProvider,
    signInWithCredential,
} from 'firebase/auth';
import {
    doc,
    setDoc,
    getDoc,
    updateDoc,
    getDocs,
    collection,
    query,
    where,
    serverTimestamp,
    increment,
} from 'firebase/firestore';
import { auth, db } from '../../firebaseConfig';
import { generateReferralCode } from '../utils/helpers';

// ===========================================
// INSCRIPTION PAR EMAIL
// ===========================================
export const registerWithEmail = async (email, password, userData) => {
    try {
        // 1. Créer le compte Firebase Auth
        const userCredential = await createUserWithEmailAndPassword(
            auth,
            email,
            password
        );
        const user = userCredential.user;

        // 2. Mettre à jour le profil Auth
        await updateProfile(user, {
            displayName: `${userData.prenom} ${userData.nom}`,
        });

        // 3. Créer le document utilisateur dans Firestore
        const userDoc = {
            uid: user.uid,
            nom: userData.nom,
            prenom: userData.prenom,
            telephone: userData.telephone || '',
            email: email,
            photoURL: '',
            region: userData.region || '',
            ville: userData.ville || '',
            role: userData.role || 'les_deux',
            isVerified: false,
            identityDocumentURL: '',
            rating: 0,
            totalReviews: 0,
            level: 'debutant',
            walletBalance: 0,
            createdAt: serverTimestamp(),
            isOnline: true,
            lastSeen: serverTimestamp(),
            referralCode: generateReferralCode(),
            referredBy: userData.referredBy || '',
            isBanned: false,
        };

        await setDoc(doc(db, 'users', user.uid), userDoc);

        // 4. Récompenser le parrain si code présent
        if (userData.referredBy) {
            processReferralReward(userData.referredBy).catch(() => { });
        }

        return { success: true, user: { ...userDoc, uid: user.uid } };
    } catch (error) {
        return { success: false, error: getErrorMessage(error.code) };
    }
};

// ===========================================
// CONNEXION PAR EMAIL
// ===========================================
export const loginWithEmail = async (email, password) => {
    try {
        const userCredential = await signInWithEmailAndPassword(
            auth,
            email,
            password
        );
        const user = userCredential.user;

        // Mettre à jour le statut en ligne
        await updateDoc(doc(db, 'users', user.uid), {
            isOnline: true,
            lastSeen: serverTimestamp(),
        });

        // Récupérer les données complètes de l'utilisateur
        const userDocSnap = await getDoc(doc(db, 'users', user.uid));
        if (userDocSnap.exists()) {
            return { success: true, user: { uid: user.uid, ...userDocSnap.data() } };
        }

        return { success: true, user: { uid: user.uid, email: user.email } };
    } catch (error) {
        return { success: false, error: getErrorMessage(error.code) };
    }
};

// ===========================================
// ENVOI OTP PAR TÉLÉPHONE
// Note : Nécessite un build de développement (pas Expo Go)
// ===========================================
export const sendPhoneOTP = async (phoneNumber, recaptchaVerifier) => {
    try {
        const phoneProvider = new PhoneAuthProvider(auth);
        const verificationId = await phoneProvider.verifyPhoneNumber(
            phoneNumber,
            recaptchaVerifier
        );
        return { success: true, verificationId };
    } catch (error) {
        return { success: false, error: getErrorMessage(error.code) };
    }
};

// ===========================================
// VÉRIFICATION OTP
// ===========================================
export const verifyOTP = async (verificationId, code) => {
    try {
        const credential = PhoneAuthProvider.credential(verificationId, code);
        const userCredential = await signInWithCredential(auth, credential);
        const user = userCredential.user;

        // Vérifier si l'utilisateur existe déjà dans Firestore
        const userDocSnap = await getDoc(doc(db, 'users', user.uid));

        if (userDocSnap.exists()) {
            // Utilisateur existant — connexion
            await updateDoc(doc(db, 'users', user.uid), {
                isOnline: true,
                lastSeen: serverTimestamp(),
            });
            return {
                success: true,
                isNewUser: false,
                user: { uid: user.uid, ...userDocSnap.data() },
            };
        } else {
            // Nouvel utilisateur — il faudra compléter le profil
            return {
                success: true,
                isNewUser: true,
                user: { uid: user.uid, telephone: user.phoneNumber },
            };
        }
    } catch (error) {
        return { success: false, error: getErrorMessage(error.code) };
    }
};

// ===========================================
// COMPLÉTER LE PROFIL (après inscription OTP)
// ===========================================
export const completeProfile = async (uid, userData) => {
    try {
        const userDoc = {
            uid: uid,
            nom: userData.nom,
            prenom: userData.prenom,
            telephone: userData.telephone || '',
            email: userData.email || '',
            photoURL: '',
            region: userData.region || '',
            ville: userData.ville || '',
            role: userData.role || 'les_deux',
            isVerified: false,
            identityDocumentURL: '',
            rating: 0,
            totalReviews: 0,
            level: 'debutant',
            walletBalance: 0,
            createdAt: serverTimestamp(),
            isOnline: true,
            lastSeen: serverTimestamp(),
            referralCode: generateReferralCode(),
            referredBy: userData.referredBy || '',
            isBanned: false,
        };

        await setDoc(doc(db, 'users', uid), userDoc);

        // Récompenser le parrain si code présent
        if (userData.referredBy) {
            processReferralReward(userData.referredBy).catch(() => { });
        }

        return { success: true, user: userDoc };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

// ===========================================
// RÉINITIALISATION MOT DE PASSE
// ===========================================
export const resetPassword = async (email) => {
    try {
        await sendPasswordResetEmail(auth, email);
        return { success: true };
    } catch (error) {
        return { success: false, error: getErrorMessage(error.code) };
    }
};

// ===========================================
// DÉCONNEXION
// ===========================================
export const logout = async () => {
    try {
        const user = auth.currentUser;
        if (user) {
            await updateDoc(doc(db, 'users', user.uid), {
                isOnline: false,
                lastSeen: serverTimestamp(),
            });
        }
        await signOut(auth);
        return { success: true };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

// ===========================================
// RÉCUPÉRER LE PROFIL UTILISATEUR
// ===========================================
export const getUserProfile = async (uid) => {
    try {
        const userDocSnap = await getDoc(doc(db, 'users', uid));
        if (userDocSnap.exists()) {
            return { success: true, user: { uid, ...userDocSnap.data() } };
        }
        return { success: false, error: 'Profil non trouvé' };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

// ===========================================
// METTRE À JOUR LE PROFIL
// ===========================================
export const updateUserProfile = async (uid, data) => {
    try {
        await updateDoc(doc(db, 'users', uid), {
            ...data,
            lastSeen: serverTimestamp(),
        });
        return { success: true };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

// ===========================================
// MESSAGES D'ERREUR EN FRANÇAIS
// ===========================================
const getErrorMessage = (errorCode) => {
    switch (errorCode) {
        case 'auth/email-already-in-use':
            return 'Cet email est déjà utilisé par un autre compte.';
        case 'auth/invalid-email':
            return 'L\'adresse email est invalide.';
        case 'auth/operation-not-allowed':
            return 'Ce type de connexion n\'est pas activé.';
        case 'auth/weak-password':
            return 'Le mot de passe est trop faible (minimum 6 caractères).';
        case 'auth/user-disabled':
            return 'Ce compte a été désactivé.';
        case 'auth/user-not-found':
            return 'Aucun compte trouvé avec cet identifiant.';
        case 'auth/wrong-password':
            return 'Mot de passe incorrect.';
        case 'auth/invalid-credential':
            return 'Identifiants incorrects.';
        case 'auth/too-many-requests':
            return 'Trop de tentatives. Veuillez réessayer plus tard.';
        case 'auth/invalid-verification-code':
            return 'Le code de vérification est incorrect.';
        case 'auth/invalid-verification-id':
            return 'La session de vérification a expiré. Renvoyez le code.';
        case 'auth/phone-number-already-exists':
            return 'Ce numéro de téléphone est déjà utilisé.';
        case 'auth/invalid-phone-number':
            return 'Le numéro de téléphone est invalide.';
        case 'auth/network-request-failed':
            return 'Erreur réseau. Vérifiez votre connexion internet.';
        default:
            return 'Une erreur est survenue. Veuillez réessayer.';
    }
};

// ===========================================
// RÉCUPÉRER LES FILLEULS (personnes parrainées)
// ===========================================
export const getReferrals = async (referralCode) => {
    try {
        if (!referralCode) return { success: true, referrals: [] };
        const q = query(
            collection(db, 'users'),
            where('referredBy', '==', referralCode)
        );
        const snapshot = await getDocs(q);
        const referrals = snapshot.docs.map((d) => ({ uid: d.id, ...d.data() }));
        return { success: true, referrals };
    } catch (error) {
        return { success: false, error: error.message, referrals: [] };
    }
};

// ===========================================
// RÉCOMPENSER LE PARRAIN
// ===========================================
export const processReferralReward = async (referralCode) => {
    try {
        if (!referralCode) return { success: false };

        // Trouver le parrain
        const q = query(
            collection(db, 'users'),
            where('referralCode', '==', referralCode)
        );
        const snapshot = await getDocs(q);
        if (snapshot.empty) return { success: false, error: 'Code parrainage invalide' };

        const referrerId = snapshot.docs[0].id;
        const REFERRAL_BONUS = 500; // FCFA

        // Créditer le parrain
        await updateDoc(doc(db, 'users', referrerId), {
            walletBalance: increment(REFERRAL_BONUS),
        });

        return { success: true, referrerId, bonus: REFERRAL_BONUS };
    } catch (error) {
        return { success: false, error: error.message };
    }
};
