// Garde l'appli dans l'appareil pour qu'elle s'ouvre même sans réseau.
// Réseau d'abord (toujours la dernière version), copie locale si pas de réseau.
const CACHE = 'maison-v5';
const FICHIERS = ['index.html', 'famille.html', 'style.css', 'catalogue.js', 'commun.js', 'installation.js', 'lui.js', 'famille.js', 'qrcode.js', 'qr.js', 'affiche.html', 'affiche.js', 'icone-lui-512.png', 'icone-famille-512.png',
  'icone-lui-180.png', 'icone-famille-180.png', 'serveur/Code.gs', 'serveur/gas-mock.js', 'polices/lexend.woff2'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then(cles => Promise.all(cles.filter(c => c !== CACHE).map(c => caches.delete(c)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // le serveur Google n'est jamais mis en cache
  e.respondWith(
    fetch(e.request)
      .then(r => { const copie = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copie)); return r; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
