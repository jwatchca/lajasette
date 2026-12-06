/* La Jasette du village : service worker minimal et prudent.
   Pages HTML : réseau d'abord, pour ne jamais servir une vieille version
   des nouvelles. Images : petit cache. Le reste passe par le réseau. */
const CACHE = 'lajasette-v1';
const CACHE_IMAGES = 'lajasette-images-v1';

self.addEventListener('install', function () {
  self.skipWaiting();
});

self.addEventListener('activate', function (evenement) {
  evenement.waitUntil(
    caches.keys().then(function (noms) {
      return Promise.all(noms.map(function (nom) {
        if (nom !== CACHE && nom !== CACHE_IMAGES) {
          return caches.delete(nom);
        }
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (evenement) {
  const requete = evenement.request;
  if (requete.method !== 'GET') {
    return;
  }
  const url = new URL(requete.url);
  if (url.origin !== self.location.origin) {
    return;
  }

  // Pages HTML : toujours le réseau d'abord, le cache en secours hors ligne.
  if (requete.mode === 'navigate' || requete.destination === 'document') {
    evenement.respondWith(
      fetch(requete).then(function (reponse) {
        const copie = reponse.clone();
        caches.open(CACHE).then(function (cache) {
          cache.put(requete, copie);
        });
        return reponse;
      }).catch(function () {
        return caches.match(requete, { ignoreSearch: true });
      })
    );
    return;
  }

  // Images : cache d'abord, réseau ensuite, et on garde une copie.
  if (requete.destination === 'image') {
    evenement.respondWith(
      caches.match(requete).then(function (enCache) {
        if (enCache) {
          return enCache;
        }
        return fetch(requete).then(function (reponse) {
          const copie = reponse.clone();
          caches.open(CACHE_IMAGES).then(function (cache) {
            cache.put(requete, copie);
          });
          return reponse;
        });
      })
    );
  }
});
