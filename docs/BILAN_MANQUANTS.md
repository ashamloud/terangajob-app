# Bilan TerangaJob — Ce qui manque par phase

> **État actuel** : Phase 1 à 5 partiellement implémentées.  
> **Prêt pour un MVP** : Oui, avec des limites (push, paiement réel, admin).  
> **Recommandé avant lancement** : compléter les points critiques ⚠️ et ❌.

---

## Phase 1 : Authentification & Base — ✅ **Complète**

- ✅ Connexion email/téléphone + OTP
- ✅ Inscription (rôle, région, ville)
- ✅ Onboarding
- ✅ Navigation (tab + stack)
- ✅ Thème clair/sombre
- ✅ Structure Firebase (Firestore, Storage)

**Manque :** rien de critique.

---

## Phase 2 : Fonctionnalités Core — ⚠️ **Globalement OK, détails à finir**

### ✅ Présent
- ✅ Profil utilisateur (édition, photo, compétences, bio)
- ✅ Vérification identité (upload CNI/passeport, statut pending)
- ✅ Création tâche (3 étapes, urgence, catégories)
- ✅ Liste tâches (disponibles, filtres catégorie)
- ✅ Recherche plein texte + filtres
- ✅ Système de candidature (modal, anti-doublon, notifications)

### ⚠️ À améliorer / finaliser
- **Affichage candidatures dans le détail tâche** : liste des candidats avec profil
- **Gestion des statuts tâche** : UI client pour accepter/refuser un candidat
- **Notifications in-app** : déjà là, mais à lier plus aux changements de statut

**Manque :** rien de bloquant.

---

## Phase 3 : Communication & Paiement — ⚠️ **Architecture OK, intégrations externes manquantes**

### ✅ Présent
- ✅ Messagerie temps réel (texte, Firestore, conversations, read status)
- ✅ Escrow (blocage, libération, remboursement, commission)
- ✅ Wallet interne (solde, historique, UI)
- ✅ Moyens de paiement listés (Orange, Wave, Free)

### ❌ Manquant (critique pour production)
- **Passerelles CinetPay/PayDunya** : pas d’SDK ni d’API calls
- **Audio dans la messagerie** : pas d’enregistrement/lecture vocal
- **Recharge wallet réelle** : actuellement créditée immédiatement sans paiement externe
- **Notifications push** : stub (nécessite dev build)

**Recommandé avant lancement :** intégrer au moins une passerelle de paiement (CinetPay ou Wave) et activer les push dans un dev build.

---

## Phase 4 : Engagement & Sécurité — ⚠️ **Fondations là, flux incomplets**

### ✅ Présent
- ✅ Système d’évaluation (reviews, étoiles, commentaire, mise à jour auto)
- ✅ Notifications in-app (CRUD, temps réel, navigation)
- ✅ Parrainage (génération code, stockage referredBy, champ optionnel)
- ✅ Champ `isBanned` dans les utilisateurs

### ⚠️ À finaliser
- **Parrainage** : pas de récompense, pas d’écran de partage, pas de suivi
- **Notifications push** : voir phase 3

### ❌ Manquant
- **Modération** : pas d’UI pour signaler un utilisateur/tâche
- **Admin/modération** : pas de dashboard ni de workflow de bannissement
- **Signalement (report)** : clés i18n présentes mais aucun écran ni service

**Recommandé avant lancement :** ajouter un écran “Signaler” sur les profils/tâches + backend pour gérer les signaux.

---

## Phase 5 : Finalisation — ⚠️ **i18n excellente, reste admin et perfs**

### ✅ Présent
- ✅ Internationalisation complète (Français / Wolof, 219 clés, switch persistant)
- ✅ Optimisations basiques (FlatList, useCallback, limites Firestore)

### ⚠️ À améliorer
- **Performance 3G/offline** : pas de cache images, pas de détection réseau, pas de lazy loading
- **Compression images** : upload direct sans redimensionnement
- **Stratégie réseau** : pas de mode bas débit, pas d’indicateur hors ligne

### ❌ Manquant (critique pour gestion)
- **Panel d’administration web** : totalement absent
  - Gestion des utilisateurs (bannir, vérifier)
  - Modération des tâches et signalements
  - Stats/ventilation (tâches, utilisateurs, transactions)
  - Validation des pièces d’identité

**Recommandé avant lancement :** développer un mini dashboard web (React/Next.js) sécurisé avec routes admin.

---

## Résumé par criticité

### 🔴 Bloquant pour production
- Passerelle de paiement (CinetPay/Wave)
- Dashboard admin (modération, validation identité)

### 🟡 Fortement recommandé
- Notifications push (dev build)
- Signalement/modération UI
- Améliorations perfs 3G (cache, lazy)

### 🟢 Améliorations post-MVP
- Audio messagerie
- Parrainage récompensé
- Mode offline avancé

---

## Prochaines étapes suggérées

1. **Intégrer CinetPay** (API + recharge wallet)
2. **Créer dashboard admin** (React/Next.js + Firebase Admin)
3. **Activer push notifications** (dev build)
4. **Ajouter écran “Signaler”** + backend
5. **Optimiser images/cache** pour 3G
6. **Finaliser flux parrainage** (bonus, partage)

> **Avec ces 6 points, TerangaJob sera production-ready.**
