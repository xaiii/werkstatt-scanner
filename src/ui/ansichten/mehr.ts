/**
 * „MEHR“-BEREICH
 * - Navigation zu Fehlende Teile, Demo-QR-Codes, Stammdaten
 * - Datensicherung: Export/Import als JSON-Datei, Demo-Daten zurücksetzen
 * - Hinweis zur Installation auf dem Homescreen
 */
import { demoErzeugen } from '../../data/demo';
import { demoEinspielen, exportieren, importieren, sicherungPruefen, stammdatenLaden, type Sicherung } from '../../data/db';
import { heuteIso } from '../../logik/format';
import { seitenKopf } from '../bausteine';
import { h, herunterladen, meldung } from '../dom';
import { personLaden, zustand } from '../zustand';

export function mehrAnsicht(ziel: HTMLElement) {
  const dateiEingabe = h('input', { type: 'file', accept: 'application/json,.json', hidden: true, 'data-testid': 'import-datei' });
  dateiEingabe.addEventListener('change', async () => {
    const datei = dateiEingabe.files?.[0];
    dateiEingabe.value = '';
    if (!datei) return;
    try {
      const daten = JSON.parse(await datei.text()) as Sicherung;
      const fehler = sicherungPruefen(daten);
      if (fehler) return meldung(fehler, 'fehler');
      if (!confirm(`Sicherung vom ${new Date(daten.exportiertAm).toLocaleString('de-DE')} mit ${daten.auftraege.length} Aufträgen einspielen?\n\nACHTUNG: Alle Daten auf diesem Gerät werden ersetzt.`)) return;
      await importieren(daten);
      zustand.sd = await stammdatenLaden();
      personLaden();
      meldung(`${daten.auftraege.length} Aufträge importiert`);
      location.hash = '#/';
    } catch (e) {
      meldung(`Import fehlgeschlagen: ${(e as Error).message}`, 'fehler');
    }
  });

  const exportKnopf = async () => {
    const daten = await exportieren();
    const blob = new Blob([JSON.stringify(daten, null, 1)], { type: 'application/json' });
    herunterladen(`werkbank-sicherung_${heuteIso()}.json`, blob);
    meldung(`${daten.auftraege.length} Aufträge und ${daten.fotos.length} Fotos exportiert`);
  };

  const demoKnopf = async () => {
    if (!confirm('Alle Aufträge, Kunden und Fotos auf diesem Gerät löschen und die Demo-Daten neu laden?')) return;
    await demoEinspielen(zustand.sd, (sd) => demoErzeugen(sd));
    meldung('Demo-Daten neu geladen');
    location.hash = '#/';
  };

  const link = (href: string, titel: string, text: string) =>
    h('a', { class: 'mehr-eintrag', href }, h('strong', {}, titel), h('span', {}, text), h('span', { class: 'pfeil', 'aria-hidden': 'true' }, '›'));

  ziel.replaceChildren(
    seitenKopf('Mehr'),
    h('nav', { class: 'mehr-liste' },
      link('#/teile', 'Fehlende Teile', 'Alle benötigten und bestellten Ersatzteile'),
      link('#/demo-qr', 'Demo-QR-Codes', 'QR-Codes aller Aufträge zum Ausprobieren und Drucken'),
      link('#/stammdaten', 'Stammdaten', 'Leistungen, Preise, Zeiten, Tags und Listen bearbeiten')),
    h('section', { class: 'abschnitt' },
      h('h3', {}, 'Daten sichern & übertragen'),
      h('p', { class: 'klein' }, 'Alle Daten liegen nur auf diesem Gerät. Mit dem Export entsteht eine JSON-Datei (inkl. Fotos), die man auf einem anderen Gerät wieder importieren kann.'),
      h('div', { class: 'knopf-raster' },
        h('button', { class: 'knopf primaer', onclick: exportKnopf, 'data-testid': 'export' }, '⇩ Export (JSON)'),
        h('button', { class: 'knopf sekundaer', onclick: () => dateiEingabe.click() }, '⇧ Import'),
        dateiEingabe),
      h('button', { class: 'knopf gefahr breit', onclick: demoKnopf }, 'Demo-Daten neu laden')),
    h('section', { class: 'abschnitt' },
      h('h3', {}, 'Auf dem Homescreen installieren'),
      h('p', { class: 'klein' }, 'iPhone (Safari): Teilen-Symbol → „Zum Home-Bildschirm“. Android (Chrome): Menü ⋮ → „App installieren“. Danach startet die App wie eine normale App und funktioniert auch offline.')),
    h('p', { class: 'klein mittig' }, `Werkbank-Scanner · Prototyp B · angemeldet als ${zustand.person}`),
  );
}
