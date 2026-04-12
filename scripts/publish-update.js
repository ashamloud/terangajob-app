const admin = require('firebase-admin');
const fs = require('fs');
const https = require('https');
const FormData = require('form-data');

// 1. Lire les variables d'environnement passées par GitHub Actions
const serviceAccountString = process.env.FIREBASE_SERVICE_ACCOUNT;
const gitTagVersion = process.env.NEW_VERSION; // ex: 1.0.10 (tag git)

// Credentials Cloudinary (déjà utilisés dans l'app pour les images)
const CLOUDINARY_CLOUD_NAME = 'djyx3wvp9';
const CLOUDINARY_API_KEY = '818771134377455';
const CLOUDINARY_API_SECRET = process.env.CLOUDINARY_API_SECRET;

if (!serviceAccountString || !gitTagVersion) {
    console.error("❌ Variables d'environnement manquantes (FIREBASE_SERVICE_ACCOUNT, NEW_VERSION)");
    process.exit(1);
}

// 2. Initialiser Firebase (Firestore seulement)
const serviceAccount = JSON.parse(serviceAccountString);
admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

// Helper: Upload to Cloudinary using REST API (no SDK needed)
async function uploadToCloudinary(filePath, version) {
    return new Promise((resolve, reject) => {
        const fileBuffer = fs.readFileSync(filePath);
        const fileName = `TerangaJob_v${version}.apk`;

        // Generate Cloudinary signature
        const crypto = require('crypto');
        const timestamp = Math.floor(Date.now() / 1000);
        const publicId = `apk-releases/${fileName}`;
        const paramStr = `public_id=${publicId}&resource_type=raw&timestamp=${timestamp}${CLOUDINARY_API_SECRET}`;
        const signature = crypto.createHash('sha1').update(paramStr).digest('hex');

        const form = new FormData();
        form.append('file', fileBuffer, { filename: fileName, contentType: 'application/vnd.android.package-archive' });
        form.append('api_key', CLOUDINARY_API_KEY);
        form.append('timestamp', timestamp.toString());
        form.append('public_id', publicId);
        form.append('resource_type', 'raw');
        form.append('signature', signature);

        const options = {
            hostname: 'api.cloudinary.com',
            path: `/v1_1/${CLOUDINARY_CLOUD_NAME}/raw/upload`,
            method: 'POST',
            headers: form.getHeaders()
        };

        const req = https.request(options, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                try {
                    const parsed = JSON.parse(data);
                    if (parsed.secure_url) {
                        resolve(parsed.secure_url);
                    } else {
                        reject(new Error(`Cloudinary error: ${data}`));
                    }
                } catch (e) { reject(e); }
            });
        });

        req.on('error', reject);
        form.pipe(req);
    });
}

async function run() {
    try {
        console.log(`🚀 Publication de la version git tag: ${gitTagVersion}...`);

        // Récupèrer les métadonnées de la dernière build EAS
        const { execSync } = require('child_process');
        const easOutput = execSync('eas build:list --limit 1 --status finished --platform android --json --non-interactive').toString();
        const builds = JSON.parse(easOutput);
        const latestBuild = builds[0];

        if (!latestBuild) throw new Error('Aucune build EAS trouvée');

        // Utiliser la VRAIE version de l'APK compilé (pas le tag git)
        const apkUrl = latestBuild.artifacts?.buildUrl;
        const appVersion = latestBuild.appVersion; // ex: "1.0.2" - la vraie version dans l'APK

        if (!apkUrl) throw new Error('Impossible de récupérer le lien EAS');
        if (!appVersion) throw new Error('Impossible de récupérer la version EAS');

        console.log(`✅ Build EAS trouvé: version=${appVersion}, url=${apkUrl}`);

        // Mettre à jour Firestore avec la vraie version de l'APK
        const docRef = db.collection('settings').doc('appVersion');
        await docRef.set({
            minVersion: appVersion, // CORRECT: version réelle de l'APK
            apkUrl: apkUrl,
            gitTag: gitTagVersion, // Garder le tag git pour référence
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
        }, { merge: true });

        console.log(`✅ Base de données mise à jour !`);
        console.log(`👉 minVersion: ${appVersion} (version APK réelle)`);
        console.log(`👉 apkUrl: ${apkUrl}`);
        process.exit(0);
    } catch (error) {
        console.error("❌ Erreur:", error.message || error);
        process.exit(1);
    }
}

run();
