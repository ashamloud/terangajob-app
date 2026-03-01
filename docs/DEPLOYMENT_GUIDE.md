# TerangaJob — Guide de Déploiement

## 1. Dashboard Admin (Next.js) → Netlify

### Prérequis
- Compte [Netlify](https://netlify.com)
- Dépôt Git (GitHub/GitLab/Bitbucket)

### Étapes

1. **Poussez le code sur GitHub :**
```bash
cd dashboard
git init
git add .
git commit -m "Dashboard admin TerangaJob"
git remote add origin https://github.com/votre-username/terangajob-dashboard.git
git push -u origin main
```

2. **Sur Netlify :**
   - Cliquez **"Add new site" → "Import an existing project"**
   - Connectez votre dépôt GitHub
   - Configurez :
     - **Base directory** : `dashboard`
     - **Build command** : `npm run build`
     - **Publish directory** : `dashboard/.next`
   - Cliquez **"Deploy site"**

3. **Variables d'environnement (Settings → Environment variables) :**
```
NEXT_PUBLIC_FIREBASE_API_KEY=votre_cle
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=votre_projet.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=votre_projet
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=votre_projet.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=votre_id
NEXT_PUBLIC_FIREBASE_APP_ID=votre_app_id
```

4. **Plugin Next.js** : Installez le plugin `@netlify/plugin-nextjs` si nécessaire.

> **Astuce :** Activez les auto-déploiements pour publier automatiquement à chaque `git push`.

---

## 2. Application Mobile Android (APK) — EAS Build

### Prérequis
- Compte [Expo](https://expo.dev)
- EAS CLI installé : `npm install -g eas-cli`

### Étapes

1. **Connectez-vous :**
```bash
eas login
```

2. **Configurez EAS Build :**
```bash
eas build:configure
```
   Choisissez **Android** quand demandé.

3. **Construire l'APK (pour tests) :**
```bash
eas build --platform android --profile preview
```

4. **Construire l'AAB (pour Google Play) :**
```bash
eas build --platform android --profile production
```

5. **Téléchargez l'APK** depuis le lien fourni par EAS après le build.

### Configuration `eas.json`
```json
{
  "cli": { "version": ">= 3.0.0" },
  "build": {
    "preview": {
      "android": {
        "buildType": "apk"
      }
    },
    "production": {
      "android": {
        "buildType": "app-bundle"
      }
    }
  }
}
```

### Publication Google Play
1. Créez une app sur [Google Play Console](https://play.google.com/console)
2. Uploadez le fichier `.aab` dans la section **Production**
3. Remplissez la fiche (description, captures d'écran, icône)
4. Soumettez pour revue

---

## 3. Application Mobile iOS — EAS Build

### Prérequis
- Compte [Apple Developer](https://developer.apple.com) (99$/an)
- EAS CLI connecté

### Étapes

1. **Construire pour iOS :**
```bash
eas build --platform ios --profile production
```

2. **Soumission automatique :**
```bash
eas submit --platform ios
```

3. **Publication App Store :**
   - Allez sur [App Store Connect](https://appstoreconnect.apple.com)
   - Créez une nouvelle app
   - Remplissez la fiche
   - Soumettez le build transféré par EAS
   - Attendez la revue Apple (1-3 jours)

---

## Commandes utiles

| Action | Commande |
|--------|---------|
| Démarrer l'app mobile | `npx expo start` |
| Démarrer le dashboard | `cd dashboard && npm run dev` |
| Build Android APK | `eas build --platform android --profile preview` |
| Build iOS | `eas build --platform ios` |
| Soumettre iOS | `eas submit --platform ios` |
| Déployer dashboard | Push sur la branche `main` (auto-deploy Netlify) |
