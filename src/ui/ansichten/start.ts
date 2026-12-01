/**
 * STARTBILDSCHIRM
 * Großer „Scannen“-Knopf, darunter „Meine Aufgaben heute“ mit
 * Umschalter zwischen den Personen. Überfällige Aufträge stehen oben (rot).
 */
import { alleAuftraege } from '../../data/db';
import { aufgabenFuer, fehlendeTeile, istUeberfaellig } from '../../logik/auftrag';
import { datum } from '../../logik/format';
import { auftragZeile, leer } from '../bausteine';
import { h } from '../dom';
import { kundenMap, personSetzen, zustand } from '../zustand';

export async function startAnsicht(ziel: HTMLElement) {
  const [auftraege, kunden] = await Promise.all([alleAuftraege(), kundenMap()]);
  const sd = zustand.sd;
  const aufgaben = aufgabenFuer(auftraege, zustand.person, sd);
  const ueberfaellig = aufgaben.filter((a) => istUeberfaellig(a, sd)).length;
  const teile = fehlendeTeile(auftraege).length;

  const personWahl = h('div', { class: 'segment', role: 'tablist', 'aria-label': 'Person' },
    sd.mitarbeiter.map((p) =>
      h('button', {
        role: 'tab',
        class: p === zustand.person ? 'an' : '',
        'aria-selected': String(p === zustand.person),
        onclick: () => { personSetzen(p); startAnsicht(ziel); },
      }, p)));

  const heute = new Date();
  const begruessung = heute.getHours() < 11 ? 'Guten Morgen' : heute.getHours() < 18 ? 'Guten Tag' : 'Guten Abend';

  ziel.replaceChildren(
    h('section', { class: 'start-held' },
      h('p', { class: 'datum-zeile' }, `${begruessung}, ${zustand.person} · ${datum(heute)}`),
      h('a', { href: '#/scan', class: 'scan-knopf', 'data-testid': 'scan-knopf' },
        h('span', { class: 'scan-symbol', 'aria-hidden': 'true' }, scanSymbol()),
        h('span', {}, 'Scannen')),
      h('div', { class: 'schnell-reihe' },
        h('a', { href: '#/neu', class: 'schnell' }, '＋ Neuer Auftrag'),
        h('a', { href: '#/teile', class: `schnell${teile ? ' hinweis' : ''}` }, `Fehlende Teile${teile ? ` (${teile})` : ''}`))),
    h('section', { class: 'aufgaben' },
      h('div', { class: 'abschnitt-kopf' },
        h('h2', {}, 'Meine Aufgaben heute'),
        personWahl),
      ueberfaellig ? h('p', { class: 'warnung' }, `${ueberfaellig} überfällige${ueberfaellig === 1 ? 'r Auftrag' : ' Aufträge'}`) : null,
      aufgaben.length
        ? h('div', { class: 'liste' }, aufgaben.map((a) => auftragZeile(a, kunden.get(a.kundeId))))
        : leer(`Keine offenen Aufgaben für ${zustand.person}. 🎉`)),
  );
}

/** Stilisiertes Scan-Symbol (SVG) */
function scanSymbol() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 48 48');
  svg.setAttribute('width', '44');
  svg.setAttribute('height', '44');
  svg.innerHTML = `<g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round">
    <path d="M6 16V8a2 2 0 0 1 2-2h8M32 6h8a2 2 0 0 1 2 2v8M42 32v8a2 2 0 0 1-2 2h-8M16 42H8a2 2 0 0 1-2-2v-8"/>
    <path d="M12 24h24" opacity=".7"/></g>
    <g fill="currentColor"><rect x="14" y="13" width="7" height="7" rx="1"/><rect x="27" y="13" width="7" height="7" rx="1"/><rect x="14" y="28" width="7" height="7" rx="1"/><rect x="28" y="29" width="3" height="3"/><rect x="32" y="32" width="3" height="3"/></g>`;
  return svg;
}
