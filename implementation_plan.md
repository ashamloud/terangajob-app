# Objectif : Finalisation de TerangaJob avec Alternatives Gratuites

Ce plan définit les étapes pour rendre l'application 100% fonctionnelle sans frais supplémentaires, en utilisant des méthodes manuelles pour le paiement et des outils gratuits pour le reste.

## Points de blocage & Solutions Gratuites

### 1. Stockage des photos (Firebase Storage)
> [!IMPORTANT]
> Firebase Storage nécessite l'activation du plan "Blaze" (pay-as-you-go). 
> **Le coût est de 0€** tant que vous restez sous 5 Go de stockage (ce qui est énorme pour un début). Une carte bancaire est demandée pour la vérification, mais rien ne sera débité si l'usage reste faible.

### 2. Paiements Automatisés avec PayDunya
Le rechargement du portefeuille sera entièrement automatisé via **PayDunya**.

- **Flux de recharge** :
    1. L'utilisateur saisit le montant dans l'app.
    2. Une facture PayDunya est générée (via Firebase Functions).
    3. L'utilisateur paye sur l'interface sécurisée de PayDunya.
    4. **Réception Automatique** : Dès que le paiement est confirmé, le solde de l'utilisateur est crédité sans intervention manuelle.
- **Commission TerangaJob** :
    - Une commission de **5%** sera prélevée sur chaque tâche terminée.
    - *Exemple : Pour une tâche de 10 000 F, le prestataire reçoit 9 500 F et l'app garde 500 F.*
### 4. Validation du Paiement par l'Auteur
> [!IMPORTANT]
> Une tâche marquée comme "Fait" par le prestataire ne déclenche pas le paiement automatiquement. 
> **Seul l'auteur (client)** peut valider le travail en changeant le statut en "Terminé", ce qui libère les fonds séquestrés.

### 3. Audio Messagerie
Nous allons utiliser `expo-av` (gratuit) pour permettre l'enregistrement et l'écoute de messages vocaux directement dans le chat.

---

## Modifications Proposées

### [Composant] Sécurisation du Flux de Paiement
#### [MODIFIER] [taskService.js](file:///c:/Users/Gueladio/Pictures/monprojet/src/services/taskService.js)
- Ajouter une vérification d'identité dans `updateTaskStatus` pour s'assurer que seul le `clientId` (ou un admin) peut passer une tâche à `completed`.

#### [MODIFIER] [TaskFooter.js](file:///c:/Users/Gueladio/Pictures/monprojet/src/components/tasks/TaskFooter.js)
- Améliorer le libellé du bouton pour les tâches en attente de validation (statut `done`).

### [Composant] Messagerie Audio
#### [NEW] [audioService.js](file:///c:/Users/Gueladio/Pictures/monprojet/src/services/audioService.js)
Création d'un service pour gérer l'enregistrement (permissions, stockage temporaire) et la lecture.

#### [MODIFY] [ChatScreen.js](file:///c:/Users/Gueladio/Pictures/monprojet/src/screens/messages/ChatScreen.js)
Ajout d'un bouton "Micro" qui remplace le bouton d'envoi quand le texte est vide.

---

### [Composant] Portefeuille (Wallet) & Paiement Automatisé
#### [MODIFY] [WalletScreen.js](file:///c:/Users/Gueladio/Pictures/monprojet/src/screens/profile/WalletScreen.js)
Intégration de la redirection PayDunya et gestion des succès automatisés.

#### [NEW] [Dashboard (Admin)](file:///c:/Users/Gueladio/Pictures/monprojet/dashboard/app/news/page.js)
Ajout d'outils pour l'envoi de messages groupés (News) et notifications personnelles.

---

### [Composant] Dashboard
#### [INFO] Déploiement Gratuit
Le dashboard peut être hébergé gratuitement sur **Vercel** ou **Firebase Hosting**.

---

## Plan de Vérification
1. Tester l'enregistrement audio et l'envoi dans le chat.
2. Simuler une recharge manuelle avec upload de photo.
3. Vérifier que la recharge apparaît bien dans le dashboard admin.
