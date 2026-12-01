/**
 * DEMO-QR-CODES
 * Zeigt die QR-Codes aller Aufträge, damit man das Scannen sofort
 * ausprobieren kann: Seite am Laptop öffnen und mit dem Handy scannen.
 */
import { alleAuftraege } from '../../data/db';
import { statusBadge, seitenKopf } from '../bausteine';
import { h } from '../dom';
import { linkFuer, qrDataUrl } from '../qr';
import { kundenMap } from '../zustand';

export async function demoQrAnsicht(ziel: HTMLElement) {
  const [auftraege, kunden] = await Promise.all([alleAuftraege(), kundenMap()]);
  auftraege.sort((a, b) => a.id.localeCompare(b.id));
  const karten = await Promise.all(auftraege.map(async (a) =>
    h('a', { class: 'qr-karte', href: `#/a/${encodeURIComponent(a.id)}` },
      h('img', { src: await qrDataUrl(linkFuer(a.id), 220), alt: `QR-Code ${a.id}`, width: 160, height: 160 }),
      h('strong', {}, a.id),
      h('span', {}, `${a.uhr.marke} ${a.uhr.modell}`),
      h('small', {}, kunden.get(a.kundeId)?.name ?? ''),
      statusBadge(a.status))));

  ziel.replaceChildren(
    seitenKopf('Demo-QR-Codes', '#/mehr', h('button', { class: 'kopf-aktion', onclick: () => window.print() }, 'Drucken')),
    h('p', { class: 'einleitung' },
      'So probierst du das Scannen aus: Diese Seite am Laptop öffnen, am Handy die App öffnen, „Scannen“ tippen und einen Code vor die Kamera halten. ',
      'Die Codes funktionieren auch mit der normalen iPhone-Kamera – sie öffnen den Auftrag direkt.'),
    h('div', { class: 'qr-raster druckbereich' }, karten),
  );
}
