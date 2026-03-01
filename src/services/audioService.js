// ===========================================
// audioService.js — TerangaJob
// Gestion des messages vocaux avec expo-audio
// ===========================================

import { AudioModule, RecordingPresets } from 'expo-audio';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from '../../firebaseConfig';
import cloudinaryConfig from '../../cloudinaryConfig';

let recording = null;

// ===========================================
// DEMANDER LES PERMISSIONS
// ===========================================
export const requestAudioPermissions = async () => {
    try {
        const status = await AudioModule.requestRecordingPermissionsAsync();
        return status.granted;
    } catch (error) {
        console.error('Permission error:', error);
        return false;
    }
};

// ===========================================
// COMMENCER L'ENREGISTREMENT
// ===========================================
export const startRecording = async () => {
    try {
        // Demander la permission si non déjà fait
        const granted = await requestAudioPermissions();
        if (!granted) return { success: false, error: 'Permission non accordée' };

        // Arrêter tout enregistrement précédent
        if (recording) {
            try { await recording.stop(); } catch (e) { /* ignore */ }
            recording = null;
        }

        // Créer et démarrer l'enregistrement
        recording = new AudioModule.AudioRecorder(RecordingPresets.HIGH_QUALITY);
        await recording.prepareToRecordAsync();
        await recording.record();
        return { success: true };
    } catch (err) {
        console.error('Failed to start recording', err);
        recording = null;
        return { success: false, error: err.message };
    }
};

// ===========================================
// ARRÊTER ET RÉCUPÉRER L'URI
// ===========================================
export const stopRecording = async () => {
    try {
        if (!recording) return null;
        await recording.stop();
        const uri = recording.uri;
        recording = null;
        return uri;
    } catch (err) {
        console.error('Failed to stop recording', err);
        recording = null;
        return null;
    }
};

// ===========================================
// ANNULER L'ENREGISTREMENT
// ===========================================
export const cancelRecording = async () => {
    try {
        if (!recording) return;
        await recording.stop();
        recording = null;
    } catch (err) {
        console.error('Failed to cancel recording', err);
        recording = null;
    }
};

// ===========================================
// UPLOADER SUR CLOUDINARY (AUDIO)
// ===========================================
export const uploadAudioToCloudinary = async (uri) => {
    try {
        const cloudName = cloudinaryConfig.cloudName.trim();
        const uploadPreset = cloudinaryConfig.uploadPreset.trim();

        const data = new FormData();
        data.append('file', {
            uri: uri,
            type: 'audio/m4a',
            name: 'voice.m4a',
        });
        data.append('upload_preset', uploadPreset);
        data.append('api_key', cloudinaryConfig.apiKey);
        data.append('cloud_name', cloudName);
        data.append('resource_type', 'video');
        data.append('folder', 'terangajob/messages_vocaux');

        const response = await fetch(
            `https://api.cloudinary.com/v1_1/${cloudName}/video/upload`,
            {
                method: 'POST',
                body: data,
                headers: {
                    'Accept': 'application/json',
                },
            }
        );

        const result = await response.json();
        if (result.error) throw new Error(result.error.message);

        return { success: true, downloadURL: result.secure_url };
    } catch (error) {
        console.error('[Cloudinary Audio] Erreur:', error);
        return { success: false, error: error.message };
    }
};

// ===========================================
// UPLOADER LE VOCAL
// ===========================================
export const uploadAudioMessage = async (uri, path) => {
    if (cloudinaryConfig.cloudName !== 'VOTRE_CLOUD_NAME') {
        return uploadAudioToCloudinary(uri);
    }

    try {
        const response = await fetch(uri);
        const blob = await response.blob();

        const storageRef = ref(storage, path);
        await uploadBytes(storageRef, blob);
        const downloadURL = await getDownloadURL(storageRef);

        return { success: true, downloadURL };
    } catch (error) {
        console.error('Upload error:', error);
        return { success: false, error: error.message };
    }
};
