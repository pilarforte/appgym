const CACHE = 'gymlog-v58';
const FILES = ['./', 'img/ejercicios/remo-sentado.jpg', 'img/ejercicios/triceps-lateral-a-una-mano-en-polea.jpg', 'img/ejercicios/abdominales-en-banco-declinado.jpg', 'img/ejercicios/abductores.jpg', 'img/ejercicios/aductores.jpg', 'img/ejercicios/aperturas.jpg', 'img/ejercicios/aperturas-en-polea.jpg', 'img/ejercicios/bicicleta-estatica.jpg', 'img/ejercicios/caminar-en-cinta-inclinada.jpg', 'img/ejercicios/correr-en-cinta.jpg', 'img/ejercicios/crunch-con-giro.jpg', 'img/ejercicios/crunch-en-maquina.jpg', 'img/ejercicios/curl-en-polea.jpg', 'img/ejercicios/curl-femoral-con-fitball.jpg', 'img/ejercicios/curl-femoral-tumbado.jpg', 'img/ejercicios/curl-martillo.jpg', 'img/ejercicios/curl-predicador.jpg', 'img/ejercicios/dominadas-asistidas.jpg', 'img/ejercicios/elevacion-de-piernas-en-silla-romana.jpg', 'img/ejercicios/eliptica.jpg', 'img/ejercicios/escaladora.jpg', 'img/ejercicios/extension-de-cadera-a-45.jpg', 'img/ejercicios/extension-de-cuadriceps.jpg', 'img/ejercicios/extension-de-cuadriceps-reclinada.jpg', 'img/ejercicios/extension-de-triceps-en-polea.jpg', 'img/ejercicios/fondos-en-maquina.jpg', 'img/ejercicios/jalon-al-pecho.jpg', 'img/ejercicios/patada-de-gluteo-en-maquina.jpg', 'img/ejercicios/pec-deck.jpg', 'img/ejercicios/plancha.jpg', 'img/ejercicios/prensa.jpg', 'img/ejercicios/prensa-45-pies-anchos.jpg', 'img/ejercicios/press-en-maquina.jpg', 'img/ejercicios/press-en-maquina-tumbado.jpg', 'img/ejercicios/pullover-en-polea.jpg', 'img/ejercicios/remo-en-maquina.jpg', 'img/ejercicios/remo-en-polea-baja.jpg', 'img/ejercicios/sentadilla-hack.jpg', 'img/ejercicios/toques-de-talon-alternos.jpg', 'img/ejercicios/triceps-a-una-mano-en-polea.jpg', 'img/prueba.svg', 'img/ti-brazos.png', 'img/ti-piernas.png', 'img/ti-espalda.png', 'img/ti-pecho.png', 'img/ti-abdominales.png','index.html', 'style.css', 'app.js', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];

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
