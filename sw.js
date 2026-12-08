// Service worker: cache offline do app.
// IMPORTANTE: ao publicar uma atualização, incremente CACHE (ex.: 'apiario-v2').
const CACHE = 'apiario-v2';

const ARQUIVOS = [
  './',
  './index.html',
  './css/style.css',
  './js/storage.js',
  './js/parser.js',
  './js/finance.js',
  './js/app.js',
  './manifest.webmanifest',
  './icon.svg'
];

self.addEventListener('install', (evento) => {
  evento.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(ARQUIVOS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    caches.keys()
      .then((chaves) => Promise.all(chaves.filter((c) => c !== CACHE).map((c) => caches.delete(c))))
      .then(() => self.clients.claim())
  );
});

// Estratégia: cache primeiro; se não houver, busca na rede e guarda.
self.addEventListener('fetch', (evento) => {
  if (evento.request.method !== 'GET') return;

  evento.respondWith(
    caches.match(evento.request).then((emCache) => {
      if (emCache) return emCache;
      return fetch(evento.request)
        .then((resposta) => {
          const copia = resposta.clone();
          caches.open(CACHE).then((cache) => cache.put(evento.request, copia));
          return resposta;
        })
        .catch(() => caches.match('./index.html'));
    })
  );
});
