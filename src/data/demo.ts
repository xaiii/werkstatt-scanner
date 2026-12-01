/**
 * DEMO-DATEN
 * ----------
 * 25 ERFUNDENE Aufträge, verteilt über alle Status. Alle Namen,
 * Telefonnummern und Seriennummern sind Fantasie (Telefonnummern im
 * Bereich 555, Seriennummern beginnen mit „DEMO“).
 *
 * Alle Termine werden relativ zum heutigen Tag berechnet, damit die Demo
 * immer „aktuell“ aussieht (z. B. bleiben die zwei überfälligen Aufträge
 * überfällig, egal wann man die App öffnet).
 */
import type { Auftrag, Foto, Kunde } from './typen';
import type { Stammdaten } from './stammdaten';
import { schritteErzeugen, richtpreis } from '../logik/auftrag';
import { tagePlus } from '../logik/format';
import { uhrBild } from './platzhalter';

export const DEMO_KUNDEN: Kunde[] = [
  { id: 'k-feinart', typ: 'Geschäftskunde/Händler', name: 'Feinart MERS', firma: 'Feinart MERS Uhrenhandel GmbH',
    telefon: '02841 555-0100', email: 'service@feinart-mers.example', adresse: 'Musterallee 12, 47441 Moers',
    kontaktweg: 'E-Mail', notizen: 'Sammellieferungen, eigene Kommissionsnummern. Freigabe bis 300 € ohne Rückfrage.' },
  { id: 'k-albers', typ: 'Privatkunde', name: 'Henrike Albers', telefon: '0151 555-2231', kontaktweg: 'Telefon' },
  { id: 'k-korbach', typ: 'Privatkunde', name: 'Matthias Korbach', telefon: '0172 555-8790', email: 'm.korbach@example.org', kontaktweg: 'E-Mail' },
  { id: 'k-sander', typ: 'Privatkunde', name: 'Dr. Elif Sander', telefon: '02841 555-4410', kontaktweg: 'Telefon',
    notizen: 'Sammlerin, legt Wert auf Originalteile.' },
  { id: 'k-wiebeck', typ: 'Privatkunde', name: 'Jonas Wiebeck', telefon: '0160 555-3312', kontaktweg: 'WhatsApp' },
  { id: 'k-brandhorst', typ: 'Juwelier', name: 'Juwelier Brandhorst', firma: 'Brandhorst Schmuck & Zeit', telefon: '0203 555-7781',
    email: 'werkstatt@brandhorst.example', kontaktweg: 'E-Mail' },
  { id: 'k-lorenzen', typ: 'Juwelier', name: 'Goldschmiede Lorenzen', telefon: '02066 555-1909', kontaktweg: 'Telefon' },
  { id: 'k-terhoeven', typ: 'Privatkunde', name: 'Gisela ter Hoeven', telefon: '02841 555-6620', kontaktweg: 'Telefon',
    notizen: 'Standuhr (Erbstück), Abholung/Lieferung durch uns.' },
];

/** Kurzform eines Demo-Auftrags; wird unten zu einem vollständigen Auftrag ausgebaut. */
interface Vorlage {
  marke: string; modell: string; ref?: string; kaliber?: string; typ?: string; antrieb?: string;
  gehaeuse?: string; band?: string; wert?: number; kompl?: string[];
  kunde: string; komm?: string; charge?: string;
  leistungen: string[]; befund: string[]; status: string; prio?: string;
  /** Deadline in Tagen ab heute (negativ = überfällig) */
  frist: number; wer: 'Knut' | 'David'; lager: string; kiste?: string;
  kundenNotiz?: string; interneNotiz?: string;
}

const C1 = 'Charge 2026-11-A', C2 = 'Charge 2026-11-B', C3 = 'Charge 2026-12-A';

const VORLAGEN: Vorlage[] = [
  // ---- Feinart MERS, drei Sammellieferungen ----
  { marke: 'Rolex', modell: 'Submariner Date', ref: '16610', kaliber: 'Rolex 3135', antrieb: 'Automatik', gehaeuse: 'Edelstahl', band: 'Oyster', wert: 9500, kompl: ['Datum', 'Taucherlünette'],
    kunde: 'k-feinart', komm: 'FM-24117', charge: C1, leistungen: ['vollrevision', 'polieren'], befund: ['läuft', 'Gang nach', 'Gehäuse zerkratzt'],
    status: 'revision', prio: 'Eilig', frist: 4, wer: 'Knut', lager: 'Werkbank', kiste: '12', kundenNotiz: 'Lünette bitte nicht polieren.', interneNotiz: 'Rotorlager leicht ausgeschlagen.' },
  { marke: 'Omega', modell: 'Speedmaster Professional', ref: '3570.50', kaliber: 'Omega 1861', antrieb: 'Handaufzug', gehaeuse: 'Edelstahl', band: 'Stahlband sonstiges', wert: 4800, kompl: ['Chronograph', 'Tachymeter'],
    kunde: 'k-feinart', komm: 'FM-24118', charge: C1, leistungen: ['vollrevision', 'chrono'], befund: ['läuft', 'Chronograph-Fehler'],
    status: 'warten_teile', frist: 9, wer: 'Knut', lager: 'Kiste', kiste: '13', interneNotiz: 'Chrono-Herzstück verschlissen.' },
  { marke: 'Tudor', modell: 'Black Bay 58', ref: '79030N', kaliber: 'Tudor MT5402', antrieb: 'Automatik', gehaeuse: 'Edelstahl', band: 'Stahlband sonstiges', wert: 3300, kompl: ['Taucherlünette'],
    kunde: 'k-feinart', komm: 'FM-24119', charge: C1, leistungen: ['polieren', 'band_aufbereiten'], befund: ['läuft', 'Gehäuse zerkratzt', 'Dellen/Schlagstellen'],
    status: 'optik', frist: -3, wer: 'David', lager: 'Werkbank', kiste: '14', interneNotiz: 'Delle an Hornkante 2 Uhr – evtl. Laser.' },
  { marke: 'Breitling', modell: 'Navitimer', ref: 'A23322', kaliber: 'Valjoux 7750', antrieb: 'Automatik', gehaeuse: 'Edelstahl', band: 'Leder', wert: 3900, kompl: ['Chronograph', 'Tag/Datum'],
    kunde: 'k-feinart', komm: 'FM-24120', charge: C1, leistungen: ['vollrevision', 'chrono'], befund: ['steht', 'Aufzug defekt'],
    status: 'regulierung', frist: 2, wer: 'Knut', lager: 'Werkbank', kiste: '15' },
  { marke: 'Rolex', modell: 'Datejust 36', ref: '16233', kaliber: 'Rolex 3135', antrieb: 'Automatik', gehaeuse: 'Bicolor Stahl/Gold', band: 'Jubilee', wert: 7200, kompl: ['Datum'],
    kunde: 'k-feinart', komm: 'FM-24121', charge: C1, leistungen: ['vollrevision', 'polieren', 'band_aufbereiten'], befund: ['läuft', 'Gehäuse zerkratzt', 'Band defekt'],
    status: 'fertig', frist: -1, wer: 'Knut', lager: 'Ausgang', kiste: '16' },
  { marke: 'IWC', modell: 'Pilot Mark XVIII', ref: 'IW327001', kaliber: 'Sellita SW300', antrieb: 'Automatik', gehaeuse: 'Edelstahl', band: 'Leder', wert: 3100, kompl: ['Datum'],
    kunde: 'k-feinart', komm: 'FM-24188', charge: C2, leistungen: ['kv'], befund: ['steht', 'Feuchtigkeit/Kondenswasser'],
    status: 'warten_freigabe', frist: 14, wer: 'Knut', lager: 'Tresor', kiste: '21' },
  { marke: 'Omega', modell: 'Seamaster Diver 300M', ref: '2531.80', kaliber: 'Omega 1120', antrieb: 'Automatik', gehaeuse: 'Titan', band: 'Stahlband sonstiges', wert: 2600, kompl: ['Datum', 'Taucherlünette'],
    kunde: 'k-feinart', komm: 'FM-24189', charge: C2, leistungen: ['vollrevision', 'dichtungen'], befund: ['läuft', 'Gang vor', 'magnetisiert'],
    status: 'befundung', frist: 18, wer: 'Knut', lager: 'Kiste', kiste: '22' },
  { marke: 'TAG Heuer', modell: 'Carrera Calibre 16', ref: 'CV2014', kaliber: 'Valjoux 7750', antrieb: 'Automatik', gehaeuse: 'Edelstahl', band: 'Leder', wert: 1900, kompl: ['Chronograph', 'Tag/Datum'],
    kunde: 'k-feinart', komm: 'FM-24190', charge: C2, leistungen: ['vollrevision', 'glas'], befund: ['läuft', 'Glas gesprungen'],
    status: 'freigegeben', frist: 12, wer: 'Knut', lager: 'Kiste', kiste: '23' },
  { marke: 'Cartier', modell: 'Santos Galbée', ref: '1564', kaliber: 'Cartier 049 (ETA)', antrieb: 'Automatik', gehaeuse: 'Edelstahl', band: 'Stahlband sonstiges', wert: 2800, kompl: ['Datum'],
    kunde: 'k-feinart', komm: 'FM-24191', charge: C2, leistungen: ['satinieren', 'polieren', 'ultraschall'], befund: ['läuft', 'Gehäuse zerkratzt'],
    status: 'optik', frist: 6, wer: 'David', lager: 'Werkbank', kiste: '24' },
  { marke: 'Rolex', modell: 'GMT-Master II', ref: '16710', kaliber: 'Rolex 3185', antrieb: 'Automatik', gehaeuse: 'Edelstahl', band: 'Oyster', wert: 12500, kompl: ['GMT/2. Zeitzone', 'Datum'],
    kunde: 'k-feinart', komm: 'FM-24240', charge: C3, leistungen: ['vollrevision'], befund: [],
    status: 'angekuendigt', frist: 25, wer: 'Knut', lager: 'Tresor' },
  { marke: 'Panerai', modell: 'Luminor Marina', ref: 'PAM00111', kaliber: 'OP XI', antrieb: 'Handaufzug', gehaeuse: 'Edelstahl', band: 'Leder', wert: 4200, kompl: ['Kleine Sekunde'],
    kunde: 'k-feinart', komm: 'FM-24241', charge: C3, leistungen: ['vollrevision', 'leuchtmasse'], befund: [],
    status: 'angekuendigt', frist: 28, wer: 'Knut', lager: 'Tresor' },
  { marke: 'Zenith', modell: 'El Primero Chronomaster', ref: '03.2040.400', kaliber: 'Zenith El Primero 400', antrieb: 'Automatik', gehaeuse: 'Edelstahl', band: 'Leder', wert: 5200, kompl: ['Chronograph', 'Datum'],
    kunde: 'k-feinart', komm: 'FM-24242', charge: C3, leistungen: ['vollrevision', 'chrono'], befund: ['läuft', 'Gang nach'],
    status: 'eingegangen', frist: 21, wer: 'Knut', lager: 'Kiste', kiste: '31' },

  // ---- Privatkunden ----
  { marke: 'Omega', modell: 'Constellation', ref: '168.005', kaliber: 'Omega 561', antrieb: 'Automatik', gehaeuse: 'vergoldet/plaqué', band: 'Leder', wert: 1400, kompl: ['Datum'],
    kunde: 'k-albers', leistungen: ['vollrevision', 'glas'], befund: ['steht', 'Glas zerkratzt', 'Vorreparatur erkennbar'],
    status: 'kv_erstellt', frist: 20, wer: 'Knut', lager: 'Kiste', kiste: '05', kundenNotiz: 'Uhr vom Vater – Erinnerungsstück.' },
  { marke: 'Nomos', modell: 'Tangente', ref: '139', kaliber: 'Nomos Alpha', antrieb: 'Handaufzug', gehaeuse: 'Edelstahl', band: 'Leder', wert: 1300, kompl: ['Kleine Sekunde'],
    kunde: 'k-korbach', leistungen: ['teilrevision', 'regulierung'], befund: ['läuft', 'Gang vor', 'magnetisiert'],
    status: 'dichtigkeit', frist: 3, wer: 'Knut', lager: 'Werkbank', kiste: '07' },
  { marke: 'Patek Philippe', modell: 'Calatrava', ref: '3919', kaliber: 'Patek 215 PS', antrieb: 'Handaufzug', gehaeuse: 'Gelbgold', band: 'Leder', wert: 16000, kompl: ['Kleine Sekunde'],
    kunde: 'k-sander', leistungen: ['vollrevision'], befund: ['läuft', 'Gang nach'],
    status: 'warten_freigabe', prio: 'Normal', frist: 30, wer: 'Knut', lager: 'Tresor', kiste: '03', kundenNotiz: 'Nur Originalteile verwenden.' },
  { marke: 'Seiko', modell: 'Prospex SKX007', ref: 'SKX007K', kaliber: 'Seiko 7S26', antrieb: 'Automatik', gehaeuse: 'Edelstahl', band: 'Kautschuk', wert: 250, kompl: ['Tag/Datum', 'Taucherlünette'],
    kunde: 'k-wiebeck', leistungen: ['dichtungen', 'luenette'], befund: ['läuft', 'Feuchtigkeit/Kondenswasser'],
    status: 'endkontrolle', frist: 1, wer: 'David', lager: 'Werkbank', kiste: '08' },
  { marke: 'Junghans', modell: 'Max Bill Automatic', ref: '027/3500', kaliber: 'J800.1', antrieb: 'Automatik', gehaeuse: 'Edelstahl', band: 'Leder', wert: 800, kompl: [],
    kunde: 'k-wiebeck', leistungen: ['glas', 'band_kuerzen'], befund: ['läuft', 'Glas gesprungen'],
    status: 'abgeschlossen', frist: -20, wer: 'David', lager: 'Ausgang' },
  { marke: 'Longines', modell: 'Conquest', ref: 'L3.777.4', kaliber: 'L888', antrieb: 'Automatik', gehaeuse: 'Edelstahl', band: 'Stahlband sonstiges', wert: 1100, kompl: ['Datum'],
    kunde: 'k-korbach', leistungen: ['kv'], befund: ['steht', 'Wasserschaden', 'Korrosion'],
    status: 'abgelehnt', frist: 5, wer: 'Knut', lager: 'Ausgang', kiste: '09', interneNotiz: 'Kunde lehnt KV (690 €) ab – unrepariert zurück.' },
  { marke: 'Rolex', modell: 'Oyster Perpetual 34', ref: '114200', kaliber: 'Rolex 3130', antrieb: 'Automatik', gehaeuse: 'Edelstahl', band: 'Oyster', wert: 5200, kompl: [],
    kunde: 'k-sander', leistungen: ['vollrevision'], befund: ['läuft', 'Gang nach', 'Datum schaltet nicht'],
    status: 'reklamation', prio: 'Eilig', frist: 7, wer: 'Knut', lager: 'Werkbank', kiste: '02',
    interneNotiz: 'Garantiefall: Revision vor 5 Monaten, Gang jetzt −15 s/Tag.', kundenNotiz: 'Garantie – kostenfrei.' },

  // ---- Juweliere ----
  { marke: 'Cartier', modell: 'Tank Française', ref: 'W51008Q3', kaliber: 'Cartier 057 (Quarz)', antrieb: 'Quarz', gehaeuse: 'Edelstahl', band: 'Stahlband sonstiges', wert: 1800, kompl: [],
    kunde: 'k-brandhorst', komm: 'BH-7731', leistungen: ['batterie', 'ultraschall'], befund: ['steht'],
    status: 'eingegangen', frist: 2, wer: 'David', lager: 'Werkbank', kiste: '41' },
  { marke: 'Breitling', modell: 'Superocean', ref: 'A17360', kaliber: 'Breitling 17 (ETA 2824-2)', antrieb: 'Automatik', gehaeuse: 'Edelstahl', band: 'Kautschuk', wert: 2400, kompl: ['Datum', 'Taucherlünette'],
    kunde: 'k-brandhorst', komm: 'BH-7732', leistungen: ['krone', 'dichtungen'], befund: ['läuft', 'Krone defekt/schwergängig'],
    status: 'warten_teile', frist: -5, wer: 'Knut', lager: 'Kiste', kiste: '42', interneNotiz: 'Krone bei Lieferant bestellt, Lieferzeit unklar.' },
  { marke: 'Tissot', modell: 'PRX Powermatic 80', ref: 'T137.407', kaliber: 'Powermatic 80', antrieb: 'Automatik', gehaeuse: 'Edelstahl', band: 'Stahlband sonstiges', wert: 650, kompl: ['Datum'],
    kunde: 'k-lorenzen', leistungen: ['band_kuerzen', 'polieren'], befund: ['läuft', 'Gehäuse zerkratzt'],
    status: 'befundung', frist: 8, wer: 'David', lager: 'Werkbank', kiste: '51' },
  { marke: 'Jaeger-LeCoultre', modell: 'Reverso Classic', ref: 'Q2508410', kaliber: 'JLC 822', antrieb: 'Handaufzug', gehaeuse: 'Edelstahl', band: 'Leder', wert: 5600, kompl: [],
    kunde: 'k-lorenzen', leistungen: ['vollrevision', 'gravur'], befund: ['läuft', 'Gang nach'],
    status: 'revision', frist: 10, wer: 'Knut', lager: 'Werkbank', kiste: '52', kundenNotiz: 'Gravur Rückseite: „E. & M. 1996“' },
  { marke: 'Sinn', modell: '556 I', ref: '556.010', kaliber: 'Sellita SW200-1', antrieb: 'Automatik', gehaeuse: 'Edelstahl', band: 'Stahlband sonstiges', wert: 1200, kompl: ['Datum'],
    kunde: 'k-lorenzen', leistungen: ['vollrevision'], befund: ['läuft', 'Gang vor'],
    status: 'regulierung', frist: 5, wer: 'Knut', lager: 'Werkbank', kiste: '53' },

  // ---- Großuhr ----
  { marke: 'Sonstige', modell: 'Standuhr Westminster (Hermle-Werk)', ref: '—', kaliber: 'Hermle 1161-853', typ: 'Standuhr', antrieb: 'Handaufzug', gehaeuse: 'Bronze', band: 'ohne Band', wert: 2200, kompl: [],
    kunde: 'k-terhoeven', leistungen: ['grossuhr'], befund: ['steht', 'Vorreparatur erkennbar'],
    status: 'revision', prio: 'Normal', frist: 15, wer: 'Knut', lager: 'Werkbank', kundenNotiz: 'Lieferung durch uns, Aufbau vor Ort.' },
];

/** Bis zu welchem Anteil die Arbeitsschritte in einem Status schon erledigt sind. */
const FORTSCHRITT: Record<string, number> = {
  revision: 0.45, optik: 0.6, regulierung: 0.85, dichtigkeit: 0.92, endkontrolle: 1, fertig: 1, abgeschlossen: 1, reklamation: 1,
};

/** Demo-Daten für ein leeres Gerät erzeugen. `heute` ist für Tests veränderbar. */
export function demoErzeugen(sd: Stammdaten, heute = new Date()): { kunden: Kunde[]; auftraege: Auftrag[]; fotos: Foto[] } {
  const jahr = heute.getFullYear();
  const hauptfolge = sd.status.filter((s) => !s.sonder).map((s) => s.id);
  const fotos: Foto[] = [];
  const tagMinus = (tage: number, stunde = 9) => {
    const d = new Date(heute);
    d.setDate(d.getDate() - tage);
    d.setHours(stunde, 15, 0, 0);
    return d.toISOString();
  };

  const auftraege = VORLAGEN.map((v, i): Auftrag => {
    const id = `${sd.nummernPraefix}-${jahr}-${String(i + 1).padStart(4, '0')}`;
    const eingang = 20 - (i % 7); // vor so vielen Tagen eingegangen
    const kunde = DEMO_KUNDEN.find((k) => k.id === v.kunde)!;

    // Verlauf: alle Status bis zum aktuellen nachspielen
    let pfad: string[];
    if (v.status === 'abgelehnt') pfad = ['eingegangen', 'befundung', 'kv_erstellt', 'warten_freigabe', 'abgelehnt'];
    else if (v.status === 'reklamation') pfad = ['eingegangen', 'reklamation'];
    else pfad = hauptfolge.slice(0, hauptfolge.indexOf(v.status) + 1);
    if (v.status !== 'angekuendigt' && pfad[0] === 'angekuendigt') pfad = pfad.slice(1);
    const verlauf = pfad.map((status, j) => ({
      am: tagMinus(Math.max(0, eingang - Math.round((j * eingang) / pfad.length)), 9 + (j % 7)),
      von: j === 0 ? 'David' : v.wer,
      status,
      text: j === 0
        ? (status === 'angekuendigt' ? `Lieferung angekündigt (${v.charge ?? 'Einzelauftrag'})` : 'Auftrag angelegt, Eingangsfotos gemacht')
        : `Status: ${sd.status.find((s) => s.id === pfad[j - 1])?.name} → ${sd.status.find((s) => s.id === status)?.name}`,
    }));

    const leistungen = v.leistungen;
    const schritte = schritteErzeugen(leistungen, sd);
    const anteil = FORTSCHRITT[v.status] ?? 0;
    const erledigt = Math.round(schritte.length * anteil);
    schritte.slice(0, erledigt).forEach((s, j) => {
      s.erledigt = { am: tagMinus(Math.max(0, 4 - j), 10 + (j % 6)), von: v.wer };
    });

    const preis = richtpreis({ leistungen }, sd);
    const rang = hauptfolge.indexOf(v.status);
    const mitKv = rang >= hauptfolge.indexOf('kv_erstellt') || ['abgelehnt', 'reklamation'].includes(v.status);
    const fertig = ['fertig', 'abgeschlossen'].includes(v.status);

    const a: Auftrag = {
      id,
      kundeId: v.kunde,
      kistenNr: v.kiste,
      kommissionsNr: v.komm,
      charge: v.charge,
      uhr: {
        typ: v.typ ?? 'Armbanduhr', antrieb: v.antrieb, marke: v.marke, modell: v.modell, referenz: v.ref,
        seriennummer: v.status === 'angekuendigt' ? undefined : `DEMO-${(48213 + i * 977).toString(36).toUpperCase()}`,
        kaliber: v.kaliber, gehaeuse: v.gehaeuse, band: v.band, glas: v.typ ? 'Mineral' : 'Saphir',
        wasserdicht: v.typ ? undefined : v.kompl?.includes('Taucherlünette') ? '30 bar' : '5 bar',
        wert: v.wert, komplikationen: v.kompl ?? [],
      },
      leistungen,
      befundTags: v.befund,
      lieferumfang: kunde.typ === 'Privatkunde' ? ['Originalbox', 'Papiere/Garantiekarte'] : ['nur Uhr'],
      status: v.status,
      prioritaet: v.prio ?? (v.frist < 4 ? 'Eilig' : 'Normal'),
      deadline: tagePlus(v.frist, heute),
      zustaendig: v.wer,
      lagerort: v.lager === 'Kiste' && v.kiste ? `Kiste ${v.kiste}` : v.lager,
      kundenNotiz: v.kundenNotiz,
      interneNotiz: v.interneNotiz,
      schritte,
      endkontrolle: {},
      verlauf,
      zeiten: [],
      zeitwaage: [],
      dichtigkeit: [],
      teile: [],
      kvBetrag: mitKv ? (v.status === 'abgelehnt' ? 690 : v.status === 'reklamation' ? 0 : preis) : undefined,
      endbetrag: fertig ? preis + (i % 2 ? 0 : 35) : undefined,
      rechnungsNr: v.status === 'abgeschlossen' ? `R-${jahr}-0${200 + i}` : undefined,
      zahlungsstatus: v.status === 'abgeschlossen' ? 'bezahlt' : fertig ? 'Rechnung gestellt' : 'offen',
      garantieMonate: sd.garantieMonate,
      abgeschlossenAm: v.status === 'abgeschlossen' ? tagMinus(2) : v.status === 'reklamation' ? tagMinus(150) : undefined,
      erstellt: verlauf[0].am,
      geaendert: verlauf[verlauf.length - 1].am,
    };

    // Zeiterfassung für Aufträge, an denen schon gearbeitet wurde
    if (anteil > 0) {
      const anzahl = 1 + (i % 3);
      for (let z = 0; z < anzahl; z++) {
        const start = new Date(tagMinus(3 - z, 8 + z * 2));
        a.zeiten.push({ start: start.toISOString(), ende: new Date(start.getTime() + (35 + ((i * 17 + z * 23) % 80)) * 60000).toISOString(), von: v.wer });
      }
    }

    // Zeitwaage: „vor“ bei allen Werk-Aufträgen ab Revision, „nach“ ab Regulierung
    if (rang >= hauptfolge.indexOf('revision') && v.typ !== 'Standuhr' && v.leistungen.some((l) => ['vollrevision', 'teilrevision', 'chrono'].includes(l))) {
      a.zeitwaage.push({ phase: 'vor', am: tagMinus(5), von: 'Knut', lagen: { ZO: 12, ZU: 9, '3U': -4, '6U': -8, '9U': 2, '12U': -6 }, amplitude: 214, abfall: 1.4 });
      if (rang >= hauptfolge.indexOf('regulierung')) {
        a.zeitwaage.push({ phase: 'nach', am: tagMinus(1), von: 'Knut', lagen: { ZO: 3, ZU: 2, '3U': -1, '6U': -2, '9U': 1, '12U': 0 }, amplitude: 286, abfall: 0.3 });
      }
    }
    if (rang >= hauptfolge.indexOf('endkontrolle')) {
      a.dichtigkeit.push({ druck: v.kompl?.includes('Taucherlünette') ? 10 : 5, bestanden: true, am: tagMinus(1), von: 'Knut' });
    }
    if (fertig) sd.endkontrolle.forEach((p) => (a.endkontrolle[p] = { am: tagMinus(1), von: v.wer }));

    // Ersatzteile für die wartenden Aufträge
    if (v.status === 'warten_teile') {
      const teil = v.marke === 'Omega'
        ? { bezeichnung: 'Chrono-Herzstück', teilenummer: 'DEMO-1861-207', lieferant: 'Teilegroßhandel Muster', status: 'bestellt' as const, bestelltAm: tagePlus(-6, heute) }
        : { bezeichnung: 'Krone mit Tubus, verschraubt', teilenummer: 'DEMO-B-CR17', lieferant: 'Herstellerservice', status: 'benötigt' as const };
      a.teile.push({ id: `t-demo-${i}`, menge: 1, ek: 48, vk: 89, ...teil, gemeldet: { am: tagMinus(7), von: 'Knut' } });
    }

    // Fotos: jedes eingegangene Stück hat ein Eingangsfoto
    if (v.status !== 'angekuendigt') {
      const variante = v.typ === 'Standuhr' ? 'grossuhr' : 'eingang';
      fotos.push({ id: `f-${id}-eingang`, auftragId: id, kategorie: 'Eingang', daten: uhrBild(`${v.marke} · Eingang`, variante), am: verlauf[0].am, von: 'David' });
    }
    if (v.leistungen.some((l) => ['polieren', 'satinieren', 'band_aufbereiten'].includes(l)) && v.status !== 'angekuendigt') {
      fotos.push({ id: `f-${id}-vorher`, auftragId: id, kategorie: 'Vorher', daten: uhrBild(`${v.marke} · Vorher`, 'vorher'), am: tagMinus(4), von: 'David' });
      if (anteil >= 0.6 && v.status !== 'optik') {
        fotos.push({ id: `f-${id}-nachher`, auftragId: id, kategorie: 'Nachher', daten: uhrBild(`${v.marke} · Nachher`, 'nachher', '#c9a66b'), am: tagMinus(1), von: 'David' });
      }
    }
    if (v.befund.includes('Chronograph-Fehler') || v.status === 'reklamation') {
      fotos.push({ id: `f-${id}-werk`, auftragId: id, kategorie: 'Werk', daten: uhrBild(`${v.kaliber ?? v.marke} · Werk`, 'werk'), am: tagMinus(3), von: 'Knut' });
    }
    return a;
  });

  // Tudor (überfällig, Optik) bekommt ein Nachher-Foto, damit der Vergleich in der Demo sofort klappt
  const tudor = auftraege[2];
  fotos.push({ id: `f-${tudor.id}-nachher`, auftragId: tudor.id, kategorie: 'Nachher', daten: uhrBild('Tudor · Nachher (Zwischenstand)', 'nachher', '#c9a66b'), am: tagMinus(0, 8), von: 'David' });

  return { kunden: structuredClone(DEMO_KUNDEN), auftraege, fotos };
}
