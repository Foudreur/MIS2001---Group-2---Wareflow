# Guide d'Accès Mobile - MIS 2

## Configuration pour l'accès depuis votre téléphone mobile

### 1. Prérequis
- ✅ Votre ordinateur et votre téléphone doivent être connectés au **même réseau Wi-Fi**
- ✅ Les serveurs backend doivent être démarrés

### 2. Configuration de l'Application

**Les modifications suivantes ont été appliquées :**

#### Frontend (Vite)
- ✅ Script `dev` mis à jour avec `vite --host` (package.json)
- ✅ Serveur écoute sur `0.0.0.0:5000` (vite.config.ts)
- ✅ Proxy configuré pour les différents serveurs backend

#### Backend (Express)
- ✅ Serveurs écoutent déjà sur `0.0.0.0` (serveurs 3001, 3004, 3006)

#### API Client Dynamique
- ✅ Création de `src/utils/api-client.ts`
- ✅ URLs déterminées dynamiquement basées sur `window.location.hostname`
- ✅ Compatible avec localhost et accès réseau

### 3. Instructions de Démarrage

#### Option A: Démarrage complet (recommandé)
```bash
# Dans le terminal principal
npm run start:all
```

#### Option B: Démarrage manuel
```bash
# Terminal 1 - Serveur de données (port 3006)
npm run start:data

# Terminal 2 - Serveur d'alertes stock (port 3001)
npm run start:api

# Terminal 3 - Frontend (port 5000)
npm run dev
```

### 4. Accès depuis le Mobile

#### Trouvez l'adresse IP de votre ordinateur :
```bash
# Windows
ipconfig

# macOS/Linux
ifconfig
```

#### Accès depuis votre téléphone :
- Ouvrez le navigateur sur votre téléphone
- Accédez à : `http://VOTRE_IP_ORDINATEUR:5000`

**Exemple :** Si votre IP est `192.168.1.100`, accédez à :
```
http://192.168.1.100:5000
```

### 5. Serveurs Backend Accessibles

- **Frontend** : `http://VOTRE_IP:5000`
- **API Stock Alerts** : `http://VOTRE_IP:3001`
- **API Monitoring** : `http://VOTRE_IP:3004`
- **API Données** : `http://VOTRE_IP:3006`

### 6. Résolution de Problèmes

#### Le téléphone ne peut pas se connecter :
1. Vérifiez que les deux appareils sont sur le même Wi-Fi
2. Vérifiez que le pare-feu autorise les connexions entrantes sur les ports 5000, 3001, 3004, 3006
3. Redémarrez les serveurs si nécessaire

#### Les API ne fonctionnent pas :
- Vérifiez que tous les serveurs backend sont démarrés
- Les URLs sont maintenant dynamiques et fonctionneront automatiquement

### 7. Fonctionnalités Testées sur Mobile

- ✅ Navigation dans l'application
- ✅ Affichage des stocks et alertes
- ✅ Envoi d'emails d'alerte
- ✅ Monitoring système
- ✅ Scan QR code (si HTTPS activé)

### 8. Notes Importantes

- **QR Scanner** : Nécessite HTTPS pour l'accès caméra sur mobile. En développement, utilisez `localhost` ou activez HTTPS.
- **Performance** : L'application est optimisée pour mobile avec interface responsive
- **Données** : Toutes les données sont synchronisées en temps réel

---

## Dépannage Rapide

**Erreur "Cannot connect to server" :**
```bash
# Vérifiez que tous les ports sont ouverts
npx kill-port 3001 3004 3006 5000
npm run start:all
```

**Le QR scanner ne fonctionne pas sur mobile :**
- Utilisez HTTPS ou accédez via `localhost` depuis l'ordinateur
- Ou utilisez la fonction d'upload d'image QR

Pour toute question, consultez les logs des serveurs dans les terminaux correspondants.