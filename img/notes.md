monprojet/
├── app.json
├── App.js
├── babel.config.js
├── package.json
├── firebaseConfig.js
├── src/
│   ├── navigation/
│   │   ├── AppNavigator.js          # Router principal
│   │   ├── AuthNavigator.js         # Écrans non connectés
│   │   └── MainNavigator.js         # Écrans connectés (tabs)
│   ├── screens/
│   │   ├── auth/
│   │   │   ├── LoginScreen.js       # Connexion email/téléphone
│   │   │   ├── RegisterScreen.js    # Inscription
│   │   │   ├── OTPScreen.js         # Vérification OTP
│   │   │   ├── OnboardingScreen.js  # Écran d'accueil premier lancement
│   │   │   └── ForgotPasswordScreen.js
│   │   ├── home/
│   │   │   └── HomeScreen.js
│   │   ├── tasks/
│   │   │   ├── TaskListScreen.js
│   │   │   ├── TaskDetailScreen.js  # + gestion candidatures
│   │   │   ├── CreateTaskScreen.js
│   │   │   └── MyTasksScreen.js
│   │   ├── search/
│   │   │   └── SearchScreen.js
│   │   ├── messages/
│   │   │   ├── ConversationsScreen.js
│   │   │   └── ChatScreen.js
│   │   ├── profile/
│   │   │   ├── ProfileScreen.js
│   │   │   ├── EditProfileScreen.js
│   │   │   ├── VerificationScreen.js
│   │   │   ├── WalletScreen.js
│   │   │   └── ReferralScreen.js    # Parrainage (code, partage, filleuls)
│   │   ├── report/
│   │   │   └── ReportScreen.js      # Signalement profil/tâche
│   │   └── notifications/
│   │       └── NotificationsScreen.js
│   ├── components/
│   │   ├── ui/
│   │   │   ├── Button.js
│   │   │   ├── Input.js
│   │   │   ├── Card.js
│   │   │   ├── Badge.js
│   │   │   ├── Avatar.js
│   │   │   ├── Rating.js
│   │   │   └── LoadingSpinner.js
│   │   ├── TaskCard.js
│   │   ├── UserCard.js
│   │   ├── MessageBubble.js
│   │   ├── CategoryPicker.js
│   │   └── ReviewModal.js           # Modal d'avis (étoiles + commentaire)
│   ├── contexts/
│   │   ├── AuthContext.js
│   │   ├── ThemeContext.js
│   │   └── NetworkContext.js        # Détection réseau + bannière offline
│   ├── hooks/
│   │   ├── useAuth.js
│   │   ├── useTasks.js
│   │   └── useMessages.js
│   ├── services/
│   │   ├── authService.js           # + getReferrals, processReferralReward
│   │   ├── taskService.js           # + acceptApplication, rejectApplication
│   │   ├── messageService.js
│   │   ├── paymentService.js
│   │   ├── storageService.js        # + compression images
│   │   ├── notificationService.js
│   │   ├── pushService.js           # Notifications push Expo
│   │   ├── reviewService.js         # Système d'avis
│   │   └── reportService.js         # Signalements
│   ├── constants/
│   │   ├── colors.js
│   │   ├── categories.js
│   │   ├── regions.js               # Régions et villes du Sénégal
│   │   └── theme.js
│   ├── i18n/
│   │   ├── index.js
│   │   ├── fr.json                  # Français (+ clés report, referral, network)
│   │   └── wo.json                  # Wolof (+ clés report, referral, network)
│   └── utils/
│       ├── validators.js
│       ├── formatters.js
│       └── helpers.js
├── assets/
│   ├── icon.png
│   ├── splash.png
│   └── adaptive-icon.png
└── functions/                       # Firebase Cloud Functions
    ├── package.json
    ├── index.js                     # Point d'entrée
    ├── auth.js                      # Trigger creation/suppression user
    ├── payments.js                  # Recharge wallet (CinetPay/Wave)
    ├── notifications.js             # Push auto sur messages/tâches
    └── escrow.js                    # Libération/remboursement séquestre













    Je vais analyser tout le projet pour lister précisément ce qui reste à faire avant un déploiement en production.

Ce qui reste avant déploiement — Résumé ultra-concis
🔴 Bloquant (doit être fait)
Passerelle paiement : intégrer CinetPay/Wave (API + recharge wallet)
Dashboard admin : modération, validation identité, bannissement
🟡 Fortement recommandé
Notifications push : activer dans un dev build
Écran “Signaler” : UI + backend pour modération
Optimisations 3G : cache images, lazy loading
🟢 Améliorations post-MVP
Audio messagerie
Parrainage rémunéré
Mode offline avancé
⏱️ Ordre suggéré (2–3 semaines)
CinetPay (1 semaine)
Dashboard admin (1 semaine)
Push + signalement (3–4 jours)
Optimisations 3G (3–4 jours)
Avec ces 4 points, TerangaJob est production-ready.