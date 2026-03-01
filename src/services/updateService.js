import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../firebaseConfig';
import * as Application from 'expo-application';
import * as FileSystem from 'expo-file-system';
import * as IntentLauncher from 'expo-intent-launcher';
import { Platform } from 'react-native';

const SETTINGS_COLLECTION = 'settings';
const APP_VERSION_DOC = 'appVersion';

/**
 * Checks if a mandatory update is required by comparing the current app version
 * with the one stored in Firebase Firestore.
 * 
 * @returns {Promise<{ isUpdateRequired: boolean, updateUrl?: string, newVersion?: string }>}
 */
export const checkForUpdate = async () => {
    try {
        const docSnap = await getDoc(doc(db, SETTINGS_COLLECTION, APP_VERSION_DOC));

        if (!docSnap.exists()) {
            // No version document found, assume no update required
            return { isUpdateRequired: false };
        }

        const data = docSnap.data();
        const requiredVersion = data.minVersion;
        const currentVersion = Application.nativeApplicationVersion || '1.0.0';

        // Simple version comparison (assumes format x.y.z)
        const isOlder = compareVersions(currentVersion, requiredVersion) < 0;

        return {
            isUpdateRequired: isOlder,
            updateUrl: data.apkUrl,
            newVersion: requiredVersion
        };
    } catch (error) {
        console.error("Error checking for update:", error);
        return { isUpdateRequired: false };
    }
};

/**
 * Downloads the APK from the given URL and launches the intent to install it.
 * 
 * @param {string} url - The URL of the APK file
 * @param {function} onProgress - Callback function for download progress (number 0-1)
 */
export const downloadAndInstallApk = async (url, onProgress) => {
    if (Platform.OS !== 'android') return;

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

        // Ensure file uri has scheme
        const contentUri = await FileSystem.getContentUriAsync(uri);

        // Launch intent to install APK
        await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
            data: contentUri,
            flags: 1, // FLAG_GRANT_READ_URI_PERMISSION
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
