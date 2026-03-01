// cloudinaryConfig.js
// ===========================================
// Configuration Cloudinary pour le stockage d'images
// ===========================================

const cloudinaryConfig = {
    cloudName: process.env.EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME,
    uploadPreset: process.env.EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET,
    apiKey: process.env.EXPO_PUBLIC_CLOUDINARY_API_KEY,
};

export default cloudinaryConfig;
