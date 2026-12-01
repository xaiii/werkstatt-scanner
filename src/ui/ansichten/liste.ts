/**
 * LISTENANSICHT aller Aufträge
 * Suche (Kunde, Marke, Referenz, Seriennummer, Kommissions- und
 * Auftragsnummer) plus Filter-Chips für Status, Person und Priorität
 * und eine Kundenauswahl.
 */
import { alleAuftraege } from '../../data/db';
import { filtern, istUeberfaellig, type Filter } from '../../logik/auftrag';
import { auftragZeile, leer, seitenKopf } from '../bausteine';
import { auswahl, chips, h } from '../dom';
import { kundenMap, zustand } from '../zustand';

/** Filter bleiben erhalten, wenn man aus einem Auftrag zurückkommt. */
const filter: Filter = { text: '', status: [], alle: false };

export async function listenAnsicht(ziel: HTMLElement) {
  zustand.letzteListe = '#/liste';
  const [auftraege, kunden] = await Promise.all([alleAuftraege(), kundenMap()]);
  const sd = zustand.sd;
  const ergebnisBox = h('div', { class: 'liste', 'data-testid': 'ergebnisse' });
  const zaehler = h('span', { class: 'zaehler' });

  const zeichnen = () => {
    const treffer = filtern(auftraege, filter, kunden, sd).sort((a, b) => {
      // Überfällige zuerst, dann nach Deadline
      const ua = istUeberfaellig(a, sd) ? 0 : 1, ub = istUeberfaellig(b, sd) ? 0 : 1;
      return ua - ub || (a.deadline ?? '9').localeCompare(b.deadline ?? '9');
    });
    zaehler.textContent = `${treffer.length} Auftr${treffer.length === 1 ? 'ag' : 'äge'}`;
    ergebnisBox.replaceChildren(...(treffer.length ? treffer.map((a) => auftragZeile(a, kunden.get(a.kundeId))) : [leer('Keine Aufträge gefunden.')]));
  };

  const suche = h('input', {
    type: 'search', placeholder: 'Suchen: Kunde, Marke, Ref., Serien-, Komm.-Nr. …', value: filter.text,
    'aria-label': 'Suche', 'data-testid': 'suche',
    oninput: (e: Event) => { filter.text = (e.target as HTMLInputElement).value; zeichnen(); },
  });

  // Status-Chips: nur Status zeigen, die tatsächlich vorkommen
  const vorhandeneStatus = sd.status.filter((s) => auftraege.some((a) => a.status === s.id));
  const statusNamen = vorhandeneStatus.map((s) => s.name);
  const statusChips = chips(statusNamen, vorhandeneStatus.filter((s) => filter.status?.includes(s.id)).map((s) => s.name), {
    name: 'Status',
    onchange: (namen) => { filter.status = vorhandeneStatus.filter((s) => namen.includes(s.name)).map((s) => s.id); zeichnen(); },
  });
  const personChips = chips(sd.mitarbeiter, filter.person ? [filter.person] : [], {
    einzeln: true, name: 'Person', onchange: (w) => { filter.person = w[0]; zeichnen(); },
  });
  const prioChips = chips(sd.prioritaeten, filter.prioritaet ? [filter.prioritaet] : [], {
    einzeln: true, name: 'Priorität', onchange: (w) => { filter.prioritaet = w[0]; zeichnen(); },
  });
  const kundenListe = [...kunden.values()].sort((a, b) => a.name.localeCompare(b.name, 'de'));
  const kundeWahl = auswahl([['', 'Alle Kunden'], ...kundenListe.map((k) => [k.id, k.name] as [string, string])], filter.kundeId ?? '', {
    'aria-label': 'Kunde',
    onchange: (e: Event) => { filter.kundeId = (e.target as HTMLSelectElement).value || undefined; zeichnen(); },
  });
  const alleSchalter = h('label', { class: 'schalter' },
    h('input', { type: 'checkbox', checked: filter.alle, onchange: (e: Event) => { filter.alle = (e.target as HTMLInputElement).checked; zeichnen(); } }),
    ' auch abgeschlossene');

  ziel.replaceChildren(
    seitenKopf('Aufträge', undefined, zaehler),
    h('div', { class: 'filter' },
      suche,
      h('div', { class: 'filter-zeile' }, h('span', { class: 'filter-name' }, 'Person'), personChips.el),
      h('div', { class: 'filter-zeile' }, h('span', { class: 'filter-name' }, 'Priorität'), prioChips.el),
      h('div', { class: 'filter-zeile' }, h('span', { class: 'filter-name' }, 'Kunde'), kundeWahl, alleSchalter),
      h('details', { class: 'filter-status', open: !!filter.status?.length },
        h('summary', {}, 'Status filtern'), statusChips.el)),
    ergebnisBox,
  );
  zeichnen();
}
