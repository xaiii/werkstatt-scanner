/*
 * SERVICE WORKER – macht die App offlinefähig.
 * ---------------------------------------------
 * Ein Service Worker ist ein kleines Skript, das der Browser im Hintergrund
 * zwischen App und Internet schaltet. Strategie:
 *  - Seitenaufrufe (HTML): erst Netz, bei Offline die gespeicherte Version.
 *    So kommt eine neue App-Version sofort an, offline geht es trotzdem.
 *  - Alles andere (JS, CSS, Bilder): erst Zwischenspeicher, sonst Netz
 *    (die Dateinamen enthalten einen Hash, ändern sich also bei jeder Version).
 * Bei größeren Änderungen an dieser Datei die VERSION erhöhen.
 */
const VERSION = 'werkbank-v1';
const VORAB = ['./', './index.html', './manifest.webmanifest', './icons/icon.svg', './icons/icon-192.png', './icons/apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(VORAB)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  // Alte Zwischenspeicher früherer Versionen löschen
  e.waitUntil(
    caches.keys()
      .then((namen) => Promise.all(namen.filter((n) => n !== VERSION).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const anfrage = e.request;
  if (anfrage.method !== 'GET' || new URL(anfrage.url).origin !== location.origin) return;

  if (anfrage.mode === 'navigate') {
    e.respondWith(
      fetch(anfrage)
        .then((antwort) => {
          const kopie = antwort.clone();
          caches.open(VERSION).then((c) => c.put('./', kopie));
          return antwort;
        })
        .catch(() => caches.match('./')),
    );
    return;
  }

  e.respondWith(
    caches.match(anfrage).then((gespeichert) =>
      gespeichert ||
      fetch(anfrage).then((antwort) => {
        if (antwort.ok) {
          const kopie = antwort.clone();
          caches.open(VERSION).then((c) => c.put(anfrage, kopie));
        }
        return antwort;
      }),
    ),
  );
});
