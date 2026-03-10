import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../firebaseConfig';
import { Platform } from 'react-native';

const SETTINGS_COLLECTION = 'settings';
const APP_VERSION_DOC = 'appVersion';

/**
 * Checks if a mandatory update is required by comparing the current app version
 * with the one stored in Firebase Firestore.
 * On web, skip the update check entirely (not applicable).
 * 
 * @returns {Promise<{ isUpdateRequired: boolean, updateUrl?: string, newVersion?: string }>}
 */
export const checkForUpdate = async () => {
    try {
        // On web, updates are handled by Netlify deployments, no native update needed
        if (Platform.OS === 'web') {
            return { isUpdateRequired: false };
        }

        // Dynamically import expo-application to avoid web crashes
        const Application = require('expo-application');

        const docSnap = await getDoc(doc(db, SETTINGS_COLLECTION, APP_VERSION_DOC));

        if (!docSnap.exists()) {
            return { isUpdateRequired: false };
        }

        const data = docSnap.data();
        const requiredVersion = data.minVersion;
        const currentVersion = Application.nativeApplicationVersion || '1.0.0';

        const isOlder = compareVersions(currentVersion, requiredVersion) < 0;

        return {
            isUpdateRequired: isOlder,
            updateUrl: data.apkUrl,
            newVersion: requiredVersion
        };
    } catch (error) {
        // Silent on web — don't spam the console
        if (Platform.OS !== 'web') {
            console.error("Error checking for update:", error);
        }
        return { isUpdateRequired: false };
    }
};

/**
 * Downloads the APK from the given URL and launches the intent to install it.
 * Only works on Android.
 * 
 * @param {string} url - The URL of the APK file
 * @param {function} onProgress - Callback function for download progress (number 0-1)
 */
export const downloadAndInstallApk = async (url, onProgress) => {
    if (Platform.OS !== 'android') return;

    // Dynamically import native-only modules
    const FileSystem = require('expo-file-system');
    const IntentLauncher = require('expo-intent-launcher');

    try {
        const fileUri = `${FileSystem.documentDirectory}update.apk`;

        const downloadResumable = FileSystem.createDownloadResumable(
            url,
            fileUri,
            {},
            (downloadProgress) => {
                const progress = downloadProgress.totalBytesWritten / downloadProgress.totalBytesExpectedToWrite;
                if (onProgress) onProgress(progress);
            }
        );

        const { uri } = await downloadResumable.downloadAsync();

        const contentUri = await FileSystem.getContentUriAsync(uri);

        await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
            data: contentUri,
            flags: 1,
            type: 'application/vnd.android.package-archive',
        });

    } catch (error) {
        console.error("Error downloading/installing APK:", error);
        throw error;
    }
};

// Helper function to compare semver strings (e.g. "1.0.0" and "1.0.1")
const compareVersions = (v1, v2) => {
    if (!v1 || !v2) return 0;
    const parts1 = v1.split('.').map(Number);
    const parts2 = v2.split('.').map(Number);

    for (let i = 0; i < Math.max(parts1.length, parts2.length); i++) {
        const num1 = parts1[i] || 0;
        const num2 = parts2[i] || 0;
        if (num1 > num2) return 1;
        if (num1 < num2) return -1;
    }
    return 0;
};
