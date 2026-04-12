// ===========================================
// Service de stockage — TerangaJob
// Upload de fichiers vers Firebase Storage
// ===========================================

import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { storage } from '../../firebaseConfig';
import cloudinaryConfig from '../../cloudinaryConfig';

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
        return uri;
    }
};

// ===========================================
// UPLOAD VERS CLOUDINARY
// ===========================================
export const uploadImageToCloudinary = async (uri, folder = 'general') => {
    try {
        const cloudName = cloudinaryConfig.cloudName.trim();
        const uploadPreset = cloudinaryConfig.uploadPreset.trim();

        // Compresser l'image avant upload
        const compressedUri = await compressImage(uri);

        const data = new FormData();
        data.append('file', {
            uri: compressedUri,
            type: 'image/jpeg',
            name: 'upload.jpg',
        });
        data.append('upload_preset', uploadPreset);
        data.append('folder', `terangajob/${folder}`);

        const response = await fetch(
            `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
            {
                method: 'POST',
                body: data,
            }
        );

        const result = await response.json();

        if (result.error) {
            console.error('[Cloudinary] Erreur serveur:', result.error);
            return { success: false, error: `Cloudinary: ${result.error.message}` };
        }

        return { success: true, url: result.secure_url };
    } catch (error) {
        console.error('[Cloudinary] Erreur :', error);
        return { success: false, error: `Erreur connexion Cloudinary: ${error.message}` };
    }
};

// ===========================================
// UPLOAD D'IMAGE GÉNÉRIQUE
// ===========================================
export const uploadImage = async (uri, storagePath, onProgress, useCloudinary = true) => {
    // Si Cloudinary est activé, on l'utilise
    if (useCloudinary && cloudinaryConfig.cloudName !== 'VOTRE_CLOUD_NAME') {
        const folder = storagePath.split('/')[0];
        return uploadImageToCloudinary(uri, folder);
    }

    try {
        // 1. Compresser l'image avant upload
        const compressedUri = await compressImage(uri);

        // 2. Convertir l'URI locale en blob (méthode fetch plus moderne et fiable)
        let blob;
        try {
            const response = await fetch(compressedUri);
            blob = await response.blob();
        } catch (blobError) {
            console.error('[Storage] Erreur conversion blob:', blobError);
            // Fallback XHR si fetch échoue (certains environnements RN anciens)
            blob = await new Promise((resolve, reject) => {
                const xhr = new XMLHttpRequest();
                xhr.onload = () => resolve(xhr.response);
                xhr.onerror = (e) => reject(new TypeError('XHR fallback failed'));
                xhr.responseType = 'blob';
                xhr.open('GET', compressedUri, true);
                xhr.send(null);
            });
        }

        // 3. Créer la référence dans Storage
        const storageRef = ref(storage, storagePath);

        // 4. Upload avec suivi de progression
        return new Promise((resolve, reject) => {
            const uploadTask = uploadBytesResumable(storageRef, blob);

            uploadTask.on(
                'state_changed',
                (snapshot) => {
                    const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
                    if (onProgress) onProgress(progress);
                },
                (error) => {
                    console.error('[Storage] Erreur Firebase :', error.code, error.message);

                    let customError = error.message;
                    if (error.code === 'storage/unauthorized') {
                        customError = "Accès refusé. Vérifiez vos règles de sécurité Firebase Storage.";
                    } else if (error.code === 'storage/retry-limit-exceeded') {
                        customError = "Temps d'attente dépassé. Vérifiez votre connexion.";
                    } else if (error.code === 'storage/project-not-found') {
                        customError = "Projet Firebase non trouvé ou Storage non activé.";
                    }

                    try { blob.close(); } catch (e) { }
                    reject({ success: false, error: customError });
                },
                async () => {
                    try {
                        const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
                        try { blob.close(); } catch (e) { }
                        resolve({ success: true, url: downloadURL });
                    } catch (urlError) {
                        reject({ success: false, error: "Impossible de récupérer l'URL du fichier." });
                    }
                }
            );
        });
    } catch (error) {
        console.error('[Storage] Erreur globale:', error);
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
// Ne pas compresser ni passer par Cloudinary (c'est de l'audio, pas une image)
// ===========================================
export const uploadVoiceMessage = async (conversationId, audioUri, onProgress) => {
    const timestamp = Date.now();
    const path = `messages/${conversationId}/voice_${timestamp}.m4a`;
    // Upload direct vers Firebase Storage sans compression ni Cloudinary
    try {
        let blob;
        try {
            const response = await fetch(audioUri);
            blob = await response.blob();
        } catch (blobError) {
            blob = await new Promise((resolve, reject) => {
                const xhr = new XMLHttpRequest();
                xhr.onload = () => resolve(xhr.response);
                xhr.onerror = () => reject(new TypeError('XHR fallback failed'));
                xhr.responseType = 'blob';
                xhr.open('GET', audioUri, true);
                xhr.send(null);
            });
        }

        const storageRef = ref(storage, path);
        return new Promise((resolve, reject) => {
            const uploadTask = uploadBytesResumable(storageRef, blob);
            uploadTask.on(
                'state_changed',
                (snapshot) => {
                    const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
                    if (onProgress) onProgress(progress);
                },
                (error) => {
                    try { blob.close(); } catch (_) { }
                    reject({ success: false, error: error.message });
                },
                async () => {
                    try {
                        const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
                        try { blob.close(); } catch (_) { }
                        resolve({ success: true, url: downloadURL });
                    } catch (urlError) {
                        reject({ success: false, error: "Impossible de récupérer l'URL du fichier." });
                    }
                }
            );
        });
    } catch (error) {
        return { success: false, error: error.message };
    }
};
