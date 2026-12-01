/**
 * EINSTIEGSPUNKT DER APP
 * ----------------------
 * 1. Datenbank öffnen, Stammdaten laden, beim ersten Start Demo-Daten anlegen
 * 2. Routen (Ansichten) registrieren
 * 3. Bei jeder Änderung der Adresse (#/…) die passende Ansicht zeichnen
 * 4. Service Worker anmelden (Offline-Betrieb)
 */
import './styles.css';
import { demoErzeugen } from './data/demo';
import { demoLadenWennLeer, stammdatenLaden } from './data/db';
import { auftragAnsicht } from './ui/ansichten/auftrag';
import { demoQrAnsicht } from './ui/ansichten/demoqr';
import { etikettAnsicht } from './ui/ansichten/etikett';
import { listenAnsicht } from './ui/ansichten/liste';
import { mehrAnsicht } from './ui/ansichten/mehr';
import { neuAnsicht } from './ui/ansichten/neu';
import { scanAnsicht } from './ui/ansichten/scan';
import { stammdatenAnsicht } from './ui/ansichten/stammdaten';
import { startAnsicht } from './ui/ansichten/start';
import { teileAnsicht } from './ui/ansichten/teile';
import { navigieren, route } from './ui/router';
import { personLaden, zustand } from './ui/zustand';

// Reihenfolge: Die erste Route ist auch die Rückfallebene für unbekannte Adressen.
route(/^\/$/, startAnsicht, 'start');
route(/^\/scan/, scanAnsicht, 'scan');
route(/^\/a\/([^?]+)/, auftragAnsicht, 'liste');
route(/^\/liste/, listenAnsicht, 'liste');
route(/^\/neu/, neuAnsicht, 'neu');
route(/^\/etikett\/([^?]+)/, etikettAnsicht, 'neu');
route(/^\/teile/, teileAnsicht, 'mehr');
route(/^\/demo-qr/, demoQrAnsicht, 'mehr');
route(/^\/mehr/, mehrAnsicht, 'mehr');
route(/^\/stammdaten/, stammdatenAnsicht, 'mehr');

async function starten() {
  const inhalt = document.getElementById('inhalt')!;
  zustand.sd = await stammdatenLaden();
  await demoLadenWennLeer(zustand.sd, (sd) => demoErzeugen(sd));
  personLaden();

  window.addEventListener('hashchange', () => {
    window.scrollTo(0, 0);
    navigieren(inhalt);
  });
  await navigieren(inhalt);
  document.body.classList.add('bereit');
}

starten().catch((e) => {
  console.error(e);
  document.getElementById('inhalt')!.textContent = `Die App konnte nicht starten: ${(e as Error).message}`;
});

// Service Worker nur im fertigen Build (nicht beim Entwickeln, sonst
// sieht man Änderungen erst nach dem zweiten Neuladen).
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('Service Worker:', e));
  });
}
