# 🚨 Système d'Alerte Stock avec Resend

Ce système d'alerte par email permet de recevoir des notifications automatiques lorsque les stocks de produits deviennent critiques ou sont épuisés.

## 📧 Configuration Requise

### 1. API Key Resend
Le système utilise votre clé API Resend :
```
re_Lf55oENd_PJjpvhRV3qN2Xtvy9tu8Sbni
```

### 2. Démarrage du Serveur

**Terminal 1 - Frontend React :**
```bash
cd flowforge-supplychain-main
npm install
npm run dev
```

**Terminal 2 - Backend Email Server :**
```bash
cd flowforge-supplychain-main/server
npm install
npm start
```

## 🛠️ Fonctionnalités Implémentées

### ✅ Interface Utilisateur
- [x] Champ de saisie d'email avec sauvegarde automatique
- [x] Bouton de sauvegarde d'email
- [x] Interface de monitoring automatique
- [x] Tableau des alertes avec actions
- [x] Cartes de résumé des alertes

### ✅ Système d'Email
- [x] Serveur Express avec endpoint d'envoi d'emails
- [x] Intégration complète avec Resend API
- [x] Templates d'email professionnels
- [x] Gestion des erreurs et retours d'état

### ✅ Surveillance Automatique
- [x] Service de monitoring des stocks
- [x] Vérification automatique toutes les 5 minutes
- [x] Prévention des alertes répétées (cooldown 24h)
- [x] Enregistrement des alertes dans la base de données

### ✅ Types d'Alerte
1. **🔴 Stock Épuisé** - Produit complètement épuisé
2. **🟡 Stock Critique** - Stock en dessous du seuil de réapprovisionnement
3. **⚠️ Déplétion Inhabituelle** - Baisse rapide du stock

## 📋 Messages d'Alerte

Les emails incluent :
- Nom du produit concerné
- Quantité de stock actuelle
- Seuil d'alerte
- Type d'alerte
- Date de l'alerte
- Message d'action urgente

**Exemple de message :**
> "Le produit 'iPhone 14' est complètement épuisé. Il n'y a plus de stock disponible. 📦 Veuillez réapprovisionner rapidement !"

## 🎯 Utilisation

### Configuration Initiale
1. Accédez à la page "Stock Alerts"
2. Saisissez votre adresse email dans le champ dédié
3. Cliquez sur "Save Email"

### Monitoring Automatique
1. Activez le switch "Auto Monitoring"
2. Le système vérifiera automatiquement les stocks toutes les 5 minutes
3. Les alertes critiques déclencheront des emails automatiques

### Envoi Manuel d'Alerte
1. Dans le tableau des alertes, cliquez sur l'icône 📧 d'un produit
2. Un email d'alerte sera envoyé immédiatement

## 🔧 Dépannage

### Serveur Non Accessible
```bash
# Vérifier que le serveur fonctionne
curl http://localhost:3001/api/health
```

### Email Non Reçu
- Vérifiez votre dossier spam
- Assurez-vous que l'adresse email est correcte
- Vérifiez les logs du serveur pour les erreurs

### Monitoring Automatique
- Le système n'envoie qu'une alerte par produit toutes les 24 heures
- Les alertes sont enregistrées dans la base de données
- Utilisez "Check Now" pour forcer une vérification

## 📊 Base de Données

Les alertes sont stockées dans la table `stockAlerts` avec :
- ID du produit
- Type d'alerte
- Stock actuel
- Seuil d'alerte
- Date et heure
- Statut d'acquittement

## 🚀 Prochaines Étapes

Le système est entièrement fonctionnel et prêt à l'emploi. Pour le tester :

1. Démarrez le serveur backend
2. Configurez votre email dans l'interface
3. Réduisez manuellement les stocks d'un produit pour déclencher une alerte
4. Vérifiez votre boîte email pour recevoir l'alerte

---

**Développé pour FlowForge Supply Chain**  
*Système d'alerte intelligent avec Resend API*