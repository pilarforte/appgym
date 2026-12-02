const CACHE = 'gymlog-v29';
const FILES = ['./', 'img/ejercicios/aperturas-en-polea.jpg', 'img/ejercicios/aperturas.jpg', 'img/ejercicios/cruces-en-polea.jpg', 'img/ejercicios/curl-en-polea.jpg', 'img/ejercicios/curl-martillo.jpg', 'img/ejercicios/curl-predicador.jpg', 'img/ejercicios/dominadas-asistidas.jpg', 'img/ejercicios/extension-de-triceps-en-polea.jpg', 'img/ejercicios/fondos-en-maquina.jpg', 'img/ejercicios/jalon-al-pecho.jpg', 'img/ejercicios/pec-deck.jpg', 'img/ejercicios/press-en-maquina-tumbado.jpg', 'img/ejercicios/press-en-maquina.jpg', 'img/ejercicios/pullover-en-polea.jpg', 'img/ejercicios/remo-en-maquina.jpg', 'img/ejercicios/remo-en-polea-baja.jpg', 'img/ejercicios/triceps-a-una-mano-en-polea.jpg', 'img/ejercicios/triceps-con-barra-en-polea.jpg', 'img/prueba.svg', 'img/ti-brazos.png', 'img/nav-train.png', 'img/nav-progress.png', 'img/nav-settings.png', 'img/ti-piernas.png', 'img/ti-espalda.png', 'img/ti-pecho.png', 'img/ti-abdominales.png','index.html', 'style.css', 'app.js', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Red primero (para recibir actualizaciones), caché si no hay conexión
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' }).then(r => {
      const copy = r.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
      return r;
    }).catch(() => caches.match(e.request))
  );
});
