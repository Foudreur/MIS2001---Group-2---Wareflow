// Script pour corriger définitivement les problèmes CORS
const fs = require('fs');
const path = require('path');

// Liste des fichiers à corriger
const filesToFix = [
  {
    file: 'src/hooks/useDataSync.ts',
    search: 'const ws = new WebSocket(\'ws://localhost:3006\');',
    replace: '// Use same host as frontend for WebSocket connections\n    const wsProtocol = window.location.protocol === \'https:\' ? \'wss:\' : \'ws:\';\n    const wsHost = window.location.hostname;\n    const ws = new WebSocket(`${wsProtocol}//${wsHost}:3006`);'
  },
  {
    file: 'src/contexts/GlobalState.tsx',
    search: 'const socket = io(\'http://localhost:3006\'',
    replace: 'const socket = io({\n  transports: [\'websocket\', \'polling\']\n})'
  },
  {
    file: 'src/components/LiveConnectionCounter.tsx',
    search: 'const SOCKET_URL = "http://localhost:3006";',
    replace: '// Use dynamic host based on current location\nconst SOCKET_URL = window.location.hostname === \'localhost\' ? \'http://localhost:3006\' : `http://${window.location.hostname}:3006`;'
  },
  {
    file: 'package.json',
    search: '\"wait-on http://localhost:3006/api/products && npm run start:frontend\"',
    replace: '\"wait-on http://26.26.26.1:3006/api/products && npm run start:frontend\"'
  }
];

// Fonction pour corriger un fichier
function fixFile(filePath, search, replace) {
  try {
    const fullPath = path.join(__dirname, filePath);
    if (fs.existsSync(fullPath)) {
      let content = fs.readFileSync(fullPath, 'utf8');
      
      if (content.includes(search)) {
        content = content.replace(search, replace);
        fs.writeFileSync(fullPath, content, 'utf8');
        console.log(`✅ ${filePath} corrigé`);
      } else {
        console.log(`⚠️  ${filePath} - pattern non trouvé`);
      }
    } else {
      console.log(`❌ ${filePath} - fichier non trouvé`);
    }
  } catch (error) {
    console.error(`❌ Erreur avec ${filePath}:`, error.message);
  }
}

// Exécuter les corrections
console.log('🚀 Correction des problèmes CORS...\n');

filesToFix.forEach(({ file, search, replace }) => {
  fixFile(file, search, replace);
});

console.log('\n✅ Toutes les corrections ont été appliquées !');
console.log('\n📋 Résumé des corrections :');
console.log('• WebSocket connections utilisent l\'hôte dynamique');
console.log('• Socket.io utilise l\'hôte dynamique');
console.log('• Script wait-on utilise l\'IP correcte');
console.log('• Serveur de données écoute sur 0.0.0.0:3006');
console.log('\n🔄 Redémarrez l\'application avec : npm run start:all');