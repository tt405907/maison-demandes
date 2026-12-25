// Garde l'appli dans l'appareil pour qu'elle s'ouvre même sans réseau.
// Réseau d'abord (toujours la dernière version), copie locale si pas de réseau.
const CACHE = 'maison-v11';
const FICHIERS = ['index.html', 'famille.html', 'style.css', 'catalogue.js', 'nouveautes.js','commun.js', 'installation.js', 'lui.js', 'famille.js', 'notifications.js', 'qrcode.js', 'qr.js', 'affiche.html', 'affiche.js', 'icone-lui-512.png', 'icone-famille-512.png',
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
  // no-cache : on redemande toujours au serveur si le fichier a changé (GitHub Pages autorise sinon 10 min de vieille copie).
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' })
      .then(r => { const copie = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copie)); return r; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});

// Notifications envoyées par le serveur via Firebase : { data: { titre, message, urgent, tag } }.
// iPhone : chaque message reçu doit afficher une notification, sinon Apple coupe l'abonnement.
// tag : même étiquette = la nouvelle notification remplace l'ancienne (« Annulé » remplace « J'ai mal » au lieu de s'empiler).
self.addEventListener('push', (e) => {
  let j = {};
  try { j = e.data ? e.data.json() : {}; } catch (err) { j = { data: { message: e.data && e.data.text() } }; }
  const d = j.data || j.notification || {};
  const options = {
    body: d.message || d.body || '',
    icon: 'icone-famille-180.png',
    badge: 'icone-famille-180.png',
    requireInteraction: d.urgent === '1',
  };
  if (d.tag) { options.tag = d.tag; options.renotify = true; }
  e.waitUntil(self.registration.showNotification(d.titre || d.title || 'Famille', options));
});

// Toucher la notification : on revient sur l'appli famille si elle est ouverte, sinon on l'ouvre.
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((fenetres) => {
    const famille = fenetres.find(f => /famille\.html/.test(f.url));
    return famille ? famille.focus() : self.clients.openWindow('famille.html');
  }));
});
