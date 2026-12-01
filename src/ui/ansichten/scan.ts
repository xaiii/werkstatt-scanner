/**
 * SCAN-ANSICHT
 * Kamera-Vorschau mit Zielrahmen. Sobald ein QR-Code erkannt wird, öffnet
 * sich die Auftragskarte. Darunter die manuelle Eingabe als Rückfallebene
 * (z. B. wenn der Aufkleber beschädigt ist).
 */
import { alleAuftraege } from '../../data/db';
import { nummerAusText } from '../../logik/auftrag';
import { h, meldung } from '../dom';
import { scannerStarten } from '../scanner';
import { seitenKopf } from '../bausteine';
import { beimVerlassen } from '../router';

/** Wird vom Router aufgerufen, wenn die Ansicht verlassen wird. */
let stopp: (() => void) | null = null;
export function scanBeenden() {
  stopp?.();
  stopp = null;
}

export async function scanAnsicht(ziel: HTMLElement) {
  const ids = (await alleAuftraege()).map((a) => a.id);
  const video = h('video', { class: 'scan-video', playsinline: true, muted: true, 'aria-label': 'Kamerabild' });
  const hinweis = h('p', { class: 'scan-hinweis' }, 'QR-Code der Kiste in den Rahmen halten …');
  const eingabe = h('input', {
    type: 'text',
    inputmode: 'text',
    autocomplete: 'off',
    autocapitalize: 'characters',
    placeholder: 'z. B. 7 oder W-2026-0007',
    'aria-label': 'Auftragsnummer',
    'data-testid': 'nummer-eingabe',
  });

  const oeffnen = (text: string): boolean => {
    const nr = nummerAusText(text, ids);
    if (nr && ids.includes(nr)) {
      scanBeenden();
      location.hash = `#/a/${encodeURIComponent(nr)}`;
      return true;
    }
    meldung(nr ? `Auftrag ${nr} gibt es auf diesem Gerät nicht.` : 'Keine gültige Auftragsnummer erkannt.', 'fehler');
    return false;
  };

  ziel.replaceChildren(
    seitenKopf('Scannen', '#/'),
    h('div', { class: 'scan-rahmen' }, video, h('div', { class: 'zielrahmen', 'aria-hidden': 'true' })),
    hinweis,
    h('form', {
      class: 'manuell',
      onsubmit: (e: Event) => { e.preventDefault(); oeffnen(eingabe.value); },
    },
      h('label', { class: 'feld-name' }, 'Oder Auftragsnummer eintippen'),
      h('div', { class: 'eingabe-reihe' }, eingabe, h('button', { class: 'knopf primaer', type: 'submit' }, 'Öffnen'))),
    h('p', { class: 'klein' }, 'Tipp: Unter „Mehr → Demo-QR-Codes“ gibt es Codes zum Ausprobieren.'),
  );

  scanBeenden();
  beimVerlassen(scanBeenden);
  const gestartet = scannerStarten({
    video,
    gefunden: (text) => oeffnen(text),
    fehler: (text) => {
      hinweis.textContent = text;
      hinweis.classList.add('fehler');
      video.parentElement?.classList.add('ohne-kamera');
    },
  });
  stopp = await gestartet;
  // Falls die Ansicht schon verlassen wurde, während die Kamera startete
  if (!location.hash.startsWith('#/scan')) scanBeenden();
}
