// ===========================================
// Service de stockage — TerangaJob
// Upload de fichiers vers Firebase Storage
// ===========================================

import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { storage } from '../../firebaseConfig';

// ===========================================
// COMPRESSION D'IMAGE
// ===========================================
const compressImage = async (uri, maxWidth = 800, quality = 0.7) => {
    try {
        const ImageManipulator = require('expo-image-manipulator');
        if (ImageManipulator && ImageManipulator.manipulateAsync) {
            const result = await ImageManipulator.manipulateAsync(
                uri,
                [{ resize: { width: maxWidth } }],
                { compress: quality, format: ImageManipulator.SaveFormat.JPEG }
            );
            return result.uri;
        }
        return uri;
    } catch (e) {
        // Si expo-image-manipulator n'est pas installé, on continue sans compression
        console.log('Compression non disponible, upload direct');
        return uri;
    }
};

// ===========================================
// UPLOAD D'IMAGE GÉNÉRIQUE
// ===========================================
export const uploadImage = async (uri, storagePath, onProgress) => {
    try {
        // Compresser l'image avant upload
        const compressedUri = await compressImage(uri);

        // Convertir l'URI locale en blob (méthode la plus robuste pour React Native)
        console.log(`Préparation upload vers : ${storagePath}`);
        const blob = await new Promise((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            xhr.onload = function () {
                resolve(xhr.response);
            };
            xhr.onerror = function (e) {
                console.error('Erreur XHR blob conversion:', e);
                reject(new TypeError('La conversion de l\'image en blob a échoué.'));
            };
            xhr.responseType = 'blob';
            xhr.open('GET', compressedUri, true);
            xhr.send(null);
        });

        // Créer la référence dans Storage
        const storageRef = ref(storage, storagePath);

        // Upload avec suivi de progression
        return new Promise((resolve, reject) => {
            const uploadTask = uploadBytesResumable(storageRef, blob);

            uploadTask.on(
                'state_changed',
                (snapshot) => {
                    const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
                    if (onProgress) onProgress(progress);
                },
                (error) => {
                    console.error('Erreur Firebase Storage Details:', error);
                    // On ferme le blob pour libérer la mémoire
                    try { blob.close(); } catch (e) { }
                    reject({
                        success: false,
                        error: `Firebase Storage: ${error.code || 'Inconnu'} - ${error.message}`
                    });
                },
                async () => {
                    const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
                    // Libérer la mémoire
                    try { blob.close(); } catch (e) { }
                    resolve({ success: true, url: downloadURL });
                }
            );
        });
    } catch (error) {
        console.error('Erreur catch globale upload:', error);
        return { success: false, error: error.message };
    }
};

// ===========================================
// UPLOAD PHOTO DE PROFIL
// ===========================================
export const uploadProfilePhoto = async (uid, imageUri, onProgress) => {
    const path = `users/${uid}/profile_photo.jpg`;
    return uploadImage(imageUri, path, onProgress);
};

// ===========================================
// UPLOAD DOCUMENT D'IDENTITÉ (CNI / Passeport)
// ===========================================
export const uploadIdentityDocument = async (uid, imageUri, onProgress) => {
    const timestamp = Date.now();
    const path = `users/${uid}/identity_${timestamp}.jpg`;
    return uploadImage(imageUri, path, onProgress);
};

// ===========================================
// UPLOAD PHOTO DE TÂCHE
// ===========================================
export const uploadTaskPhoto = async (taskId, imageUri, index, onProgress) => {
    const path = `tasks/${taskId}/photo_${index}.jpg`;
    return uploadImage(imageUri, path, onProgress);
};

// ===========================================
// UPLOAD MESSAGE VOCAL
// ===========================================
export const uploadVoiceMessage = async (conversationId, audioUri, onProgress) => {
    const timestamp = Date.now();
    const path = `messages/${conversationId}/voice_${timestamp}.m4a`;
    return uploadImage(audioUri, path, onProgress);
};
