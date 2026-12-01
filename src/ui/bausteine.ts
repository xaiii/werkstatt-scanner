/**
 * WIEDERVERWENDBARE BAUSTEINE der Oberfläche
 * (Statusabzeichen, Auftragszeile in Listen, Seitenkopf …)
 */
import type { Auftrag, Kunde } from '../data/typen';
import { istUeberfaellig, offeneSchritte, statusDef } from '../logik/auftrag';
import { datum } from '../logik/format';
import { h } from './dom';
import { zustand } from './zustand';

/** Kleines farbiges Status-Etikett. */
export function statusBadge(statusId: string) {
  const s = statusDef(zustand.sd, statusId);
  return h('span', { class: 'status-badge', style: { '--farbe': s.farbe } }, s.name);
}

/** Prioritäts-Hinweis (nur bei Eilig/Express sichtbar). */
export function prioBadge(prio: string) {
  if (!prio || prio === 'Normal') return null;
  return h('span', { class: `prio prio-${prio.toLowerCase()}` }, prio);
}

/**
 * Eine Zeile für Listen: Nummer, Uhr, Kunde, Status, Deadline.
 * Ein Tipp öffnet die Auftragskarte.
 */
export function auftragZeile(a: Auftrag, kunde?: Kunde, zusatz?: Node | string | null) {
  const ueber = istUeberfaellig(a, zustand.sd);
  const naechster = offeneSchritte(a)[0];
  const s = statusDef(zustand.sd, a.status);
  return h('a', {
    href: `#/a/${encodeURIComponent(a.id)}`,
    class: `auftrag-zeile${ueber ? ' ueberfaellig' : ''}`,
    style: { '--farbe': s.farbe },
    'data-id': a.id,
  },
    h('div', { class: 'zeile-oben' },
      h('span', { class: 'nummer' }, a.id),
      prioBadge(a.prioritaet),
      h('span', { class: `termin${ueber ? ' rot' : ''}` }, ueber ? `überfällig seit ${datum(a.deadline)}` : a.deadline ? `bis ${datum(a.deadline)}` : '')),
    h('div', { class: 'zeile-titel' }, `${a.uhr.marke} ${a.uhr.modell}`),
    h('div', { class: 'zeile-unten' },
      statusBadge(a.status),
      h('span', { class: 'kunde' }, kunde?.name ?? ''),
      a.kommissionsNr ? h('span', { class: 'komm' }, a.kommissionsNr) : null),
    zusatz ?? (naechster ? h('div', { class: 'naechster' }, `Als Nächstes: ${naechster.text}`) : null));
}

/** Seitenkopf mit optionalem Zurück-Knopf. */
export function seitenKopf(titel: string, zurueck?: string, rechts?: Node | null) {
  return h('div', { class: 'seiten-kopf' },
    zurueck ? h('a', { href: zurueck, class: 'zurueck', 'aria-label': 'Zurück' }, '‹') : null,
    h('h1', {}, titel),
    rechts ?? null);
}

/** Leerer Zustand („Keine Aufträge“). */
export function leer(text: string) {
  return h('p', { class: 'leer' }, text);
}
