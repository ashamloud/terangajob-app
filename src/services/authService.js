// ===========================================
// Service d'authentification — TerangaJob
// Gère l'inscription, connexion, OTP, etc.
// ===========================================

import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    sendPasswordResetEmail,
    sendEmailVerification,
    updateProfile,
    PhoneAuthProvider,
    GoogleAuthProvider,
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
    deleteDoc,
    writeBatch,
    runTransaction,
} from 'firebase/firestore';
import { auth, db } from '../../firebaseConfig';
import { generateReferralCode } from '../utils/helpers';
import { notifyUser } from './notificationService';
import { updateClientInTasks, updateApplicantInApplications } from './taskService';
import i18n from '../i18n';

// ===========================================
// VÉRIFICATION D'UNICITÉ INTERNE
// ===========================================
const checkUniqueField = async (field, value, excludeUid = null) => {
    if (!value) return true; // Les champs vides ne sont pas bloqués ici
    
    try {
        const q = query(
            collection(db, 'users'),
            where(field, '==', value)
        );
        const snapshot = await getDocs(q);
        
        if (snapshot.empty) return true;
        
        // S'il y a un résultat, vérifier que ce n'est pas le compte qu'on est en train de modifier
        if (excludeUid && snapshot.docs.length === 1 && snapshot.docs[0].id === excludeUid) {
            return true;
        }
        
        return false;
    } catch (error) {
        console.error(`[authService] Erreur unicité ${field}:`, error);
        return false; // Bloquer par sécurité en cas d'erreur de base de données
    }
};

// ===========================================
// INSCRIPTION PAR EMAIL
// ===========================================
export const registerWithEmail = async (email, password, userData) => {
    try {
        // 0. Vérifier l'unicité du numéro de téléphone s'il est fourni
        if (userData.telephone) {
            const isPhoneUnique = await checkUniqueField('telephone', userData.telephone);
            if (!isPhoneUnique) {
                return { success: false, error: 'Ce numéro de téléphone est déjà associé à un autre compte.' };
            }
        }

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

        // 3. Envoyer l'email de vérification
        await sendEmailVerification(user);

        // 4. Créer le document utilisateur dans Firestore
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
            referralRewardPaid: false,
            isBanned: false,
        };

        await setDoc(doc(db, 'users', user.uid), userDoc);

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
        // Optionnel : Si l'utilisateur a entré un nouvel email lors de cette étape, on pourrait vérifier son unicité ici
        if (userData.email) {
            const isEmailUnique = await checkUniqueField('email', userData.email, uid);
            if (!isEmailUnique) {
                return { success: false, error: 'Cet email est déjà utilisé par un autre compte.' };
            }
        }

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
            referralRewardPaid: false,
            isBanned: false,
        };

        await setDoc(doc(db, 'users', uid), userDoc);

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
            try {
                // Remove listeners and updates first
                await updateDoc(doc(db, 'users', user.uid), {
                    isOnline: false,
                    lastSeen: serverTimestamp(),
                });
            } catch (e) {
                console.warn('[authService] Error setting offline status', e);
            }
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
export const getUserProfilePublic = async (uid) => {
    try {
        const docSnap = await getDoc(doc(db, 'users', uid));
        if (docSnap.exists()) {
            return { success: true, user: { uid: docSnap.id, ...docSnap.data() } };
        }
        return { success: false, error: 'Utilisateur non trouvé' };
    } catch (error) {
        return { success: false, error: error.message };
    }
};
// ===========================================
// METTRE À JOUR LE PROFIL
// ===========================================
export const updateUserProfile = async (uid, data) => {
    try {
        // Empêcher un utilisateur de prendre le numéro de quelqu'un d'autre
        if (data.telephone) {
            const isPhoneUnique = await checkUniqueField('telephone', data.telephone, uid);
            if (!isPhoneUnique) {
                return { success: false, error: 'Ce numéro de téléphone est déjà utilisé par un autre utilisateur.' };
            }
        }

        await updateDoc(doc(db, 'users', uid), {
            ...data,
            lastSeen: serverTimestamp(),
        });

        // Propager les changements vers les tâches et candidatures si nécessaire
        if (data.prenom || data.nom || data.photoURL !== undefined || data.isVerified !== undefined) {
            updateClientInTasks(uid, data).catch(() => { });
            updateApplicantInApplications(uid, data).catch(() => { });
        }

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
// CONNEXION / INSCRIPTION GOOGLE
// ===========================================
export const loginWithGoogle = async (idToken, accessToken = null) => {
    try {
        const credential = GoogleAuthProvider.credential(idToken, accessToken);
        const userCredential = await signInWithCredential(auth, credential);
        const user = userCredential.user;

        // Vérifier si l'utilisateur existe dans Firestore
        const userDocSnap = await getDoc(doc(db, 'users', user.uid));

        if (userDocSnap.exists()) {
            await updateDoc(doc(db, 'users', user.uid), {
                isOnline: true,
                lastSeen: serverTimestamp(),
            });
            return { success: true, user: { uid: user.uid, ...userDocSnap.data() } };
        } else {
            // Créer un nouveau profil
            const [prenom, ...nomParts] = (user.displayName || 'Utilisateur').split(' ');
            const nom = nomParts.join(' ') || '';

            // Si Google a fourni un téléphone, vérifier s'il est unique
            let finalPhone = user.phoneNumber || '';
            if (finalPhone) {
                const isPhoneUnique = await checkUniqueField('telephone', finalPhone);
                if (!isPhoneUnique) {
                    finalPhone = ''; // Vider le numéro pour obliger l'utilisateur à en mettre un nouveau dans son profil
                }
            }

            const userDoc = {
                uid: user.uid,
                nom: nom,
                prenom: prenom,
                telephone: finalPhone,
                email: user.email,
                photoURL: user.photoURL || '',
                region: '',
                ville: '',
                role: 'les_deux',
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
                referredBy: '',
                referralRewardPaid: false,
                isBanned: false,
            };

            await setDoc(doc(db, 'users', user.uid), userDoc);
            return { success: true, user: userDoc };
        }
    } catch (error) {
        return { success: false, error: getErrorMessage(error.code) };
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
export const processReferralReward = async (referralCode, referredUserId = null) => {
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
        const REFERRAL_BONUS = 250; // FCFA

        // Protection anti double-paiement via transaction atomique
        if (referredUserId) {
            const referredRef = doc(db, 'users', referredUserId);
            const referrerRef = doc(db, 'users', referrerId);

            try {
                await runTransaction(db, async (transaction) => {
                    const referredSnap = await transaction.get(referredRef);
                    if (!referredSnap.exists()) throw new Error('Filleul introuvable');

                    const referredData = referredSnap.data();

                    // Vérification atomique : le filleul doit être vérifié ET non encore payé
                    if (!referredData.isVerified) throw new Error('Filleul non vérifié');
                    if (referredData.referralRewardPaid) throw new Error('ALREADY_PAID');

                    // Créditer le parrain
                    transaction.update(referrerRef, {
                        walletBalance: increment(REFERRAL_BONUS),
                    });

                    // Créditer le filleul et marquer comme payé
                    transaction.update(referredRef, {
                        walletBalance: increment(REFERRAL_BONUS),
                        referralRewardPaid: true,
                    });
                });
            } catch (txError) {
                if (txError.message === 'ALREADY_PAID') {
                    return { success: false, error: 'Ce bonus a déjà été versé.' };
                }
                throw txError;
            }

            // Notifications (hors transaction pour ne pas bloquer)
            notifyUser(
                referrerId,
                'payment',
                i18n.t('notifications.referralBonusTitle'),
                i18n.t('notifications.referralBonusBody', { amount: REFERRAL_BONUS })
            ).catch(() => { });

            notifyUser(
                referredUserId,
                'payment',
                'Bonus de parrainage reçu ! 🎁',
                `Félicitations ! Vous avez reçu ${REFERRAL_BONUS} FCFA de bonus de parrainage.`,
                { type: 'referral_bonus' }
            ).catch(() => { });
        } else {
            // Pas de filleul spécifique, juste créditer le parrain
            await updateDoc(doc(db, 'users', referrerId), {
                walletBalance: increment(REFERRAL_BONUS),
            });

            notifyUser(
                referrerId,
                'payment',
                i18n.t('notifications.referralBonusTitle'),
                i18n.t('notifications.referralBonusBody', { amount: REFERRAL_BONUS })
            ).catch(() => { });
        }

        return { success: true, referrerId, bonus: REFERRAL_BONUS };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

/**
 * S'assure qu'un utilisateur possède un code de parrainage (génère si manquant)
 */
export const ensureReferralCode = async (uid) => {
    try {
        const userRef = doc(db, 'users', uid);
        const userSnap = await getDoc(userRef);

        if (userSnap.exists()) {
            const data = userSnap.data();
            if (!data.referralCode) {
                const newCode = generateReferralCode();
                await updateDoc(userRef, { referralCode: newCode });
                return { success: true, referralCode: newCode };
            }
            return { success: true, referralCode: data.referralCode };
        }
        return { success: false, error: 'Utilisateur non trouvé' };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

/**
 * Like ou Unlike un profil utilisateur
 */
export const toggleLikeProfile = async (likerId, targetId) => {
    try {
        if (!likerId || !targetId || likerId === targetId) {
            return { success: false, error: 'Opération invalide' };
        }

        const likeId = `${likerId}_${targetId}`;
        const likeRef = doc(db, 'profileLikes', likeId);
        const likeSnap = await getDoc(likeRef);

        const targetUserRef = doc(db, 'users', targetId);

        if (likeSnap.exists()) {
            // Retirer le like
            await deleteDoc(likeRef);
            await updateDoc(targetUserRef, {
                likesCount: increment(-1)
            });
            return { success: true, liked: false };
        } else {
            // Ajouter le like
            await setDoc(likeRef, {
                likerId,
                targetId,
                createdAt: serverTimestamp()
            });
            await updateDoc(targetUserRef, {
                likesCount: increment(1)
            });
            return { success: true, liked: true };
        }
    } catch (error) {
        console.error('[authService] Error toggleLikeProfile:', error);
        return { success: false, error: error.message };
    }
};

/**
 * Vérifie si un utilisateur a déjà liké un profil
 */
export const checkIfLiked = async (likerId, targetId) => {
    try {
        if (!likerId || !targetId) return { success: true, liked: false };
        const likeId = `${likerId}_${targetId}`;
        const likeSnap = await getDoc(doc(db, 'profileLikes', likeId));
        return { success: true, liked: likeSnap.exists() };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

/**
 * Supprime le compte utilisateur (Auth + Firestore)
 */
export const deleteAccount = async () => {
    try {
        const user = auth.currentUser;
        if (!user) return { success: false, error: 'Utilisateur non connecté' };

        const uid = user.uid;

        // 1. Nettoyer les données Firestore AVANT de supprimer l'auth
        // (une fois l'auth supprimée, les requêtes Firestore échouent car l'utilisateur n'est plus authentifié)
        try {
            // Supprimer les notifications
            const notifsSnap = await getDocs(query(collection(db, 'notifications'), where('uid', '==', uid)));
            const batch1 = writeBatch(db);
            notifsSnap.docs.forEach(d => batch1.delete(d.ref));
            if (!notifsSnap.empty) await batch1.commit();

            // Supprimer les favoris
            const favsSnap = await getDocs(query(collection(db, 'favorites'), where('uid', '==', uid)));
            const batch2 = writeBatch(db);
            favsSnap.docs.forEach(d => batch2.delete(d.ref));
            if (!favsSnap.empty) await batch2.commit();

            // Supprimer les candidatures
            const appsSnap = await getDocs(query(collection(db, 'applications'), where('applicantId', '==', uid)));
            const batch3 = writeBatch(db);
            appsSnap.docs.forEach(d => batch3.delete(d.ref));
            if (!appsSnap.empty) await batch3.commit();

            // Supprimer le profil utilisateur
            await deleteDoc(doc(db, 'users', uid));
        } catch (firestoreError) {
            console.warn('[authService] Firestore cleanup error (non-critical):', firestoreError.message);
        }

        // 2. Supprimer l'Auth en dernier (peut échouer si requires-recent-login)
        await user.delete();

        return { success: true };
    } catch (error) {
        console.error('[authService] Error deleteAccount:', error);
        if (error.code === 'auth/requires-recent-login') {
            return { success: false, error: 'auth/requires-recent-login' };
        }
        return { success: false, error: error.message };
    }
};
