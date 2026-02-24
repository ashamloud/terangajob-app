# Idées de fonctionnalités supplémentaires — TerangaJob

> **Objectif** : améliorer l’expérience, la rétention et la monétisation.  
> **Tri par :** impact utilisateur 🎯 / complexité technique ⚙️ / rentabilité 💰

---

## 🎯 Fonctionnalités fort impact / complexité moyenne

### 1. **Géolocalisation & carte interactive**
- **Permet** : afficher les tâches sur une carte (Google Maps/OpenStreetMap)
- **Filtres** : rayon (km), région cliquable, “près de moi”
- **Impact** : très utile pour les prestataires mobiles
- **Complexité** : moyenne (API maps + permission localisation)
- **Bonus** : tri par distance, alertes “nouvelle tâche près de vous” 

### 2. **Alertes push personnalisables**
- **Permet** : abonnements à des catégories/régions/mots-clés
- **Notifications** : “Nouvelle tâche : Plomberie à Dakar”
- **Impact** : augmente la connexion et les candidatures
- **Complexité** : moyenne (stockage préférences + triggers Firestore)
- **Bonus** : mode “ne pas déranger”

### 3. **Chat avancé (pièces jointes + localisation)**
- **Permet** : envoyer images, documents, localisation GPS
- **Cas d’usage** : photos de chantier, devis, plans
- **Impact** : fluidifie la communication pré-tâche
- **Complexité** : moyenne (upload + preview + compression)
- **Bonus** : messages vocaux (si non déjà fait)

### 4. **Badges et niveaux gamifiés**
- **Permet** : “Débutant → Confirmé → Expert → Premium”
- **Conditions** : nombre de tâches, rating, ancienneté
- **Impact** : rétention, confiance, différenciation
- **Complexité** : moyenne (calculs + badges UI)
- **Bonus** : avantages (moins de commission, visibilité prioritaire)

---

## 💰 Fonctionnalités monétisation / rétention

### 5. **Frais de service & abonnements**
- **Permet** : commission variable (5% base), abonnement “Pro” (2% commission + badge)
- **Avantages Pro** : badge visible, statistiques, priorité
- **Impact** : revenus récurrents + fidélisation
- **Complexité** : moyenne (logique commission + UI abonnement)
- **Bonus** : essai gratuit 7 jours

### 6. **Pack “Mise en avant”**
- **Permet** : payer pour mettre sa tâche en tête de liste pendant 24/48h
- **Tarifs** : 500 F pour 24h, 800 F pour 48h
- **Impact** : revenus ponctuels + visibilité
- **Complexité** : faible (champ isPromoted + filtre)
- **Bonus** : statistiques de vues/clics

### 7. **Programme de parrainage rémunéré**
- **Permet** : bonus si le filleul complète sa première tâche
- **Montants** : 500 F pour parrain, 200 F pour filleul
- **Impact** : acquisition utilisateur virale
- **Complexité** : moyenne (suivi + attribution)
- **Bonus** : lien de partage automatique (WhatsApp/SMS)

---

## 🛡️ Fonctionnalités confiance / sécurité

### 8. **Vérification avancée des profils**
- **Permet** : vérification téléphone (SMS), email, pièce d’identité
- **Badges** : “Téléphone vérifié”, “Email vérifié”, “ID vérifié”
- **Impact** : confiance, moins d’arnaques
- **Complexité** : moyenne (services externes + UI)
- **Bonus** : obligation pour poster > 3 tâches/mois

### 9. **Système de litiges**
- **Permet** : ouvrir un litige (livraison non conforme, non-paiement)
- **Workflow** : discussion privée + admin arbitre
- **Impact** : sécurité, résolution amiable
- **Complexité** : élevée (dashboard admin + notifications)
- **Bonus** : médiation automatique (chatbot)

### 10. **Blacklist personnel**
- **Permet** : masquer les utilisateurs avec qui on ne veut plus travailler
- **Impact** : confort, évite les conflits
- **Complexité** : faible (array local + filtre)
- **Bonus** : signalement anonyme à l’admin

---

## 📊 Fonctionnalités analytics / aide

### 11. **Tableau de bord utilisateur**
- **Permet** : statistiques personnelles (tâches postées, gagnées, revenus)
- **Graphiques** : revenus mensuels, note moyenne, temps réponse
- **Impact** : transparence, aide à la décision
- **Complexité** : moyenne (requêtes + chart library)
- **Bonus** : export PDF pour déclarations

### 12. **Centre d’aide intelligent**
- **Permet** : FAQ dynamique, chatbot, tickets support
- **Impact** : réduction tickets support, autonomie
- **Complexité** : moyenne (CMS + chatbot simple)
- **Bonus** : tutoriels vidéo (comment postuler, vérifier profil)

---

## 🚀 Fonctionnalités avancées (post-MVP)

### 13. **Appels audio/vidéo intégrés**
- **Permet** : appeler directement depuis le chat (WebRTC)
- **Impact** : communication instantanée, confiance
- **Complexité** : élevée (WebRTC + serveur de signalisation)
- **Bonus** : enregistrement appels (consentement)

### 14. **IA de recommandation**
- **Permet** : “Vous pourriez aimer ces tâches” (ML simple)
- **Critères** : catégories, localisation, historique
- **Impact** : engagement, matching rapide
- **Complexité** : élevée (ML + pipeline données)
- **Bonus** : “Meilleurs profils pour cette tâche”

### 15. **Multi-pays (Côte d’Ivoire, Mali, etc.)**
- **Permet** : adapter monnaies, opérateurs, langues
- **Impact** : expansion, économies d’échelle
- **Complexité** : élevée (refactorisation + localisation)
- **Bonus** : drapeaux + indicatifs + taxes locales

---

## 📋 Feuille de route suggérée

### Mois 1–2 (post-MVP)
- Géolocalisation + carte
- Alertes push personnalisées
- Badges et niveaux

### Mois 3–4
- Abonnements Pro
- Parrainage rémunéré
- Vérifications avancées

### Mois 5–6
- Tableau de bord utilisateur
- Centre d’aide
- Blacklist personnel

### Mois 7+
- Appels audio/vidéo
- IA recommandation
- Expansion multi-pays

---

## 🎯 Priorisation rapide

| Fonctionnalité | Impact | Complexité | Rentabilité | Priorité |
|----------------|---------|-------------|--------------|-----------|
| Géolocalisation | 🎯🎯🎯 | ⚙️⚙️ | 💰 | Haute |
| Abonnements Pro | 🎯🎯 | ⚙️⚙️ | 💰💰💰 | Haute |
| Alertes perso | 🎯🎯🎯 | ⚙️⚙️ | 💰💰 | Haute |
| Badges gamifiés | 🎯🎯 | ⚙️ | 💰💰 | Moyenne |
| Parrainage rémunéré | 🎯🎯 | ⚙️⚙️ | 💰💰💰 | Moyenne |
| Chat avancé | 🎯🎯 | ⚙️⚙️ | 💰 | Moyenne |

> **Recommandé** : commencer par Géolocalisation + Alertes perso (impact utilisateur fort) + Abonnements Pro (rentabilité rapide).
