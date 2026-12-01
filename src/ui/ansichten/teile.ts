/**
 * FEHLENDE TEILE – Liste aller benötigten oder bestellten Ersatzteile
 * über alle Aufträge. Mit einem Tipp wird ein Teil weitergeschaltet
 * (benötigt → bestellt → geliefert).
 */
import { alleAuftraege, auftragSpeichern } from '../../data/db';
import { fehlendeTeile, teilWeiter } from '../../logik/auftrag';
import { datum } from '../../logik/format';
import { auftragZeile, leer, seitenKopf } from '../bausteine';
import { h, meldung } from '../dom';
import { kundenMap, zustand } from '../zustand';

export async function teileAnsicht(ziel: HTMLElement) {
  const [auftraege, kunden] = await Promise.all([alleAuftraege(), kundenMap()]);
  const liste = fehlendeTeile(auftraege);
  const benoetigt = liste.filter((x) => x.teil.status === 'benötigt');
  const bestellt = liste.filter((x) => x.teil.status === 'bestellt');

  const eintrag = ({ auftrag, teil }: (typeof liste)[number]) => {
    const info = h('div', { class: 'teil-info' },
      h('div', {},
        h('strong', {}, `${teil.menge}× ${teil.bezeichnung}`),
        h('small', {}, [teil.teilenummer, teil.lieferant, `gemeldet ${datum(teil.gemeldet.am)} von ${teil.gemeldet.von}`, teil.bestelltAm && `bestellt ${datum(teil.bestelltAm)}`].filter(Boolean).join(' · '))),
      h('button', {
        class: 'knopf klein-knopf primaer',
        onclick: async (e: Event) => {
          e.preventDefault();
          teilWeiter(teil);
          auftrag.verlauf.push({ am: new Date().toISOString(), von: zustand.person, text: `Ersatzteil „${teil.bezeichnung}“: ${teil.status}` });
          await auftragSpeichern(auftrag);
          meldung(`${teil.bezeichnung}: ${teil.status}`);
          await teileAnsicht(ziel);
        },
      }, teil.status === 'benötigt' ? 'Als bestellt markieren' : 'Als geliefert markieren'));
    return auftragZeile(auftrag, kunden.get(auftrag.kundeId), info);
  };

  ziel.replaceChildren(
    seitenKopf('Fehlende Teile', '#/', h('span', { class: 'zaehler' }, String(liste.length))),
    h('h2', { class: 'zwischen' }, `Zu bestellen (${benoetigt.length})`),
    benoetigt.length ? h('div', { class: 'liste' }, benoetigt.map(eintrag)) : leer('Nichts zu bestellen.'),
    h('h2', { class: 'zwischen' }, `Bestellt, Lieferung offen (${bestellt.length})`),
    bestellt.length ? h('div', { class: 'liste' }, bestellt.map(eintrag)) : leer('Keine offenen Bestellungen.'),
    h('p', { class: 'klein' }, 'Ein fehlendes Teil meldet man auf der Auftragskarte mit „⚠ Ersatzteil fehlt“.'),
  );
}
