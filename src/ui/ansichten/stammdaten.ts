/**
 * STAMMDATEN BEARBEITEN
 * ---------------------
 * Alle Auswahllisten sind hier änderbar – ohne Programmierung:
 *  - Leistungen mit Preis, Zeit und Arbeitsschritten
 *  - Status: Name und Farbe
 *  - Listen (Tags, Marken, Mitarbeiter …): ein Eintrag pro Zeile
 *  - Zahlen: Stundensatz, Garantie, MwSt.
 * Gespeichert wird in der Browser-Datenbank (Bereich „meta“).
 */
import { stammdatenSpeichern } from '../../data/db';
import { standardKopie, type Stammdaten } from '../../data/stammdaten';
import { neueId } from '../../logik/auftrag';
import { zahlLesen } from '../../logik/format';
import { seitenKopf } from '../bausteine';
import { feld, h, meldung } from '../dom';
import { personLaden, zustand } from '../zustand';

/** Listen, die als „ein Eintrag pro Zeile“ bearbeitet werden. */
const LISTEN: [keyof Stammdaten, string][] = [
  ['mitarbeiter', 'Mitarbeiter'],
  ['befundTags', 'Eingangsbefund (Tags)'],
  ['lieferumfang', 'Lieferumfang'],
  ['fotoKategorien', 'Foto-Kategorien'],
  ['lagerorte', 'Lagerorte'],
  ['prioritaeten', 'Prioritäten'],
  ['marken', 'Marken'],
  ['uhrentypen', 'Uhrentypen'],
  ['antriebe', 'Antriebe'],
  ['komplikationen', 'Komplikationen'],
  ['gehaeuse', 'Gehäusematerial'],
  ['glaeser', 'Glas'],
  ['baender', 'Band'],
  ['kundentypen', 'Kundentypen'],
  ['kontaktwege', 'Kontaktwege'],
  ['endkontrolle', 'Endkontrolle (Checkliste)'],
  ['zeitwaageLagen', 'Zeitwaage-Lagen'],
];

export function stammdatenAnsicht(ziel: HTMLElement) {
  // Wir arbeiten auf einer Kopie und speichern erst beim Klick auf „Speichern“
  const sd = structuredClone(zustand.sd);

  const zahlFeld = (schluessel: 'stundensatz' | 'garantieMonate' | 'mwst', name: string) => {
    const input = h('input', { type: 'text', inputmode: 'decimal', value: String(sd[schluessel]).replace('.', ',') });
    input.addEventListener('change', () => { const z = zahlLesen(input.value); if (z !== null) sd[schluessel] = z; });
    return feld(name, input);
  };

  // ---- Leistungen ----
  const leistungsBox = h('div', { class: 'leistungen-editor' });
  const leistungenZeichnen = () => leistungsBox.replaceChildren(...sd.leistungen.map((l, i) => {
    const name = h('input', { type: 'text', value: l.name, 'aria-label': 'Name' });
    const preis = h('input', { type: 'text', inputmode: 'decimal', value: String(l.preis).replace('.', ','), 'aria-label': 'Preis' });
    const minuten = h('input', { type: 'text', inputmode: 'numeric', value: String(l.minuten), 'aria-label': 'Minuten' });
    const schritte = h('textarea', { rows: Math.max(2, l.schritte.length), 'aria-label': 'Arbeitsschritte' }, l.schritte.join('\n'));
    name.addEventListener('change', () => (l.name = name.value.trim() || l.name));
    preis.addEventListener('change', () => (l.preis = zahlLesen(preis.value) ?? l.preis));
    minuten.addEventListener('change', () => (l.minuten = zahlLesen(minuten.value) ?? l.minuten));
    schritte.addEventListener('change', () => (l.schritte = schritte.value.split('\n').map((s) => s.trim()).filter(Boolean)));
    return h('details', { class: 'leistung' },
      h('summary', {}, h('span', {}, l.name), h('small', {}, `${String(l.preis).replace('.', ',')} € · ${l.minuten} min · ${l.schritte.length} Schritte`)),
      feld('Name', name),
      h('div', { class: 'zwei-spalten' }, feld('Standardpreis (€)', preis), feld('Standardzeit (Minuten)', minuten)),
      feld('Arbeitsschritte (einer pro Zeile)', schritte),
      h('button', {
        type: 'button', class: 'knopf gefahr klein-knopf',
        onclick: () => { if (confirm(`Leistung „${l.name}“ entfernen?`)) { sd.leistungen.splice(i, 1); leistungenZeichnen(); } },
      }, 'Leistung entfernen'));
  }));
  leistungenZeichnen();

  // ---- Status ----
  const statusBox = h('div', { class: 'status-editor' }, sd.status.map((s) => {
    const name = h('input', { type: 'text', value: s.name, 'aria-label': `Name ${s.id}` });
    const farbe = h('input', { type: 'color', value: s.farbe, 'aria-label': `Farbe ${s.id}` });
    name.addEventListener('change', () => (s.name = name.value.trim() || s.name));
    farbe.addEventListener('input', () => (s.farbe = farbe.value));
    return h('div', { class: 'status-zeile' }, farbe, name);
  }));

  // ---- Listen ----
  const listenFelder = LISTEN.map(([schluessel, titel]) => {
    const t = h('textarea', { rows: 4, 'data-liste': schluessel }, (sd[schluessel] as string[]).join('\n'));
    t.addEventListener('change', () => {
      (sd[schluessel] as string[]) = t.value.split('\n').map((s) => s.trim()).filter(Boolean);
    });
    return h('details', { class: 'liste-editor' }, h('summary', {}, titel, h('small', {}, ` (${(sd[schluessel] as string[]).length})`)), t);
  });

  const speichern = async () => {
    if (!sd.mitarbeiter.length) return meldung('Mindestens ein Mitarbeiter ist nötig.', 'fehler');
    await stammdatenSpeichern(sd);
    zustand.sd = sd;
    personLaden();
    meldung('Stammdaten gespeichert');
    stammdatenAnsicht(ziel);
  };

  const zuruecksetzen = async () => {
    if (!confirm('Alle Stammdaten auf die Standardwerte zurücksetzen?')) return;
    const standard = standardKopie();
    await stammdatenSpeichern(standard);
    zustand.sd = standard;
    personLaden();
    meldung('Standardwerte wiederhergestellt');
    stammdatenAnsicht(ziel);
  };

  ziel.replaceChildren(
    seitenKopf('Stammdaten', '#/mehr'),
    h('p', { class: 'klein' }, 'Änderungen gelten für neue Aufträge. Bestehende Checklisten bleiben, wie sie sind.'),
    h('section', { class: 'abschnitt' }, h('h3', {}, 'Allgemein'),
      h('div', { class: 'mess-raster' }, zahlFeld('stundensatz', 'Stundensatz (€)'), zahlFeld('garantieMonate', 'Garantie (Monate)'), zahlFeld('mwst', 'MwSt. (%)'))),
    h('section', { class: 'abschnitt' },
      h('div', { class: 'abschnitt-kopf' }, h('h3', {}, `Leistungen (${sd.leistungen.length})`),
        h('button', {
          class: 'knopf sekundaer klein-knopf',
          onclick: () => {
            sd.leistungen.push({ id: neueId('l-'), name: 'Neue Leistung', preis: 0, minuten: 30, schritte: [] });
            leistungenZeichnen();
            (leistungsBox.lastElementChild as HTMLDetailsElement).open = true;
          },
        }, '＋ Leistung')),
      leistungsBox),
    h('section', { class: 'abschnitt' }, h('h3', {}, 'Status (Name & Farbe)'), statusBox),
    h('section', { class: 'abschnitt' }, h('h3', {}, 'Auswahllisten'), h('p', { class: 'klein' }, 'Ein Eintrag pro Zeile.'), listenFelder),
    h('div', { class: 'speicher-leiste' },
      h('button', { class: 'knopf sekundaer', onclick: zuruecksetzen }, 'Standardwerte'),
      h('button', { class: 'knopf primaer', onclick: speichern, 'data-testid': 'stammdaten-speichern' }, 'Speichern')),
  );
}
