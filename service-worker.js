// Service worker: permite instalar la app y abrir su interfaz sin conexión.
// Estrategia «red primero»: siempre intenta la versión más reciente y, si no hay internet, usa la copia guardada.
// Solo toca archivos del propio sitio; las llamadas a Firebase no pasan por aquí.
const CACHE = 'cft-sabores-fb-v1';
const ARCHIVOS = [
  './', './index.html', './manifest.webmanifest', './css/styles.css',
  './js/main.js', './js/ui.js', './js/state.js', './js/estados.js', './js/firebase-config.js',
  './js/firebase.js', './js/datos.js', './js/arranque.js',
  './js/views/catalogo.js', './js/views/carrito.js', './js/views/pedidos.js', './js/views/auth.js', './js/views/gestion.js',
  './icons/icon-192.png', './icons/icon-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARCHIVOS)));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  e.respondWith(
    fetch(request)
      .then((resp) => { const copia = resp.clone(); caches.open(CACHE).then((c) => c.put(request, copia)); return resp; })
      .catch(() => caches.match(request).then((r) => r || caches.match('./index.html')))
  );
});
