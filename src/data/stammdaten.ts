/**
 * STAMMDATEN (Fachkatalog der Uhrmacherwerkstatt)
 * ------------------------------------------------
 * Hier stehen die STANDARDWERTE aller Auswahllisten: Status, Leistungen,
 * Befund-Tags, Marken usw.
 *
 * Wichtig: Diese Werte sind nur der Ausgangspunkt. Beim ersten Start werden
 * sie in die Browser-Datenbank (IndexedDB) kopiert und können danach in der
 * App unter „Mehr → Stammdaten“ bearbeitet werden. Die App liest IMMER die
 * gespeicherte Version, nicht diese Datei direkt.
 *
 * Wer die Standardwerte dauerhaft ändern will (z. B. für eine neue
 * Installation), ändert sie hier und baut die App neu.
 */

/** Ein Auftragsstatus im Workflow. */
export interface StatusDef {
  /** Technischer Schlüssel – nicht ändern, die Programmlogik nutzt ihn. */
  id: string;
  /** Anzeigename (darf geändert werden). */
  name: string;
  /** Farbe des Statusbalkens (CSS-Farbe). */
  farbe: string;
  /** true = Sonderstatus außerhalb der normalen Reihenfolge. */
  sonder?: boolean;
  /** true = Auftrag gilt als abgeschlossen (nicht mehr in „Meine Aufgaben“). */
  abgeschlossen?: boolean;
}

/** Eine Leistungsart mit Standardpreis, Standardzeit und Arbeitsschritten. */
export interface LeistungDef {
  id: string;
  name: string;
  /** Standardpreis in Euro (brutto). */
  preis: number;
  /** Standardzeit in Minuten. */
  minuten: number;
  /** Arbeitsschritte, aus denen die Checkliste erzeugt wird. */
  schritte: string[];
}

/** Alle Stammdaten zusammen – so werden sie auch gespeichert. */
export interface Stammdaten {
  version: number;
  status: StatusDef[];
  leistungen: LeistungDef[];
  mitarbeiter: string[];
  befundTags: string[];
  lieferumfang: string[];
  fotoKategorien: string[];
  uhrentypen: string[];
  antriebe: string[];
  komplikationen: string[];
  marken: string[];
  gehaeuse: string[];
  glaeser: string[];
  baender: string[];
  lagerorte: string[];
  prioritaeten: string[];
  kundentypen: string[];
  kontaktwege: string[];
  /** Positionen der Zeitwaage. */
  zeitwaageLagen: string[];
  /** Endkontrolle als Checkliste. */
  endkontrolle: string[];
  /** Stundensatz für die Zeiterfassung in Euro. */
  stundensatz: number;
  /** Garantie auf Arbeit in Monaten. */
  garantieMonate: number;
  /** Mehrwertsteuersatz in Prozent. */
  mwst: number;
  /** Präfix der Auftragsnummer, z. B. „W“ → W-2026-0001. */
  nummernPraefix: string;
}

export const STANDARD_STAMMDATEN: Stammdaten = {
  version: 1,

  // Reihenfolge = Workflow. Die Sonderstatus stehen am Ende.
  status: [
    { id: 'angekuendigt', name: 'Angekündigt', farbe: '#8c96a3' },
    { id: 'eingegangen', name: 'Eingegangen / Annahme', farbe: '#5b7fa6' },
    { id: 'befundung', name: 'Befundung / Diagnose', farbe: '#4f6fb0' },
    { id: 'kv_erstellt', name: 'Kostenvoranschlag erstellt', farbe: '#6a5fb0' },
    { id: 'warten_freigabe', name: 'Warten auf Freigabe', farbe: '#b07a2a' },
    { id: 'freigegeben', name: 'Freigegeben', farbe: '#3f8f7a' },
    { id: 'warten_teile', name: 'Warten auf Ersatzteile', farbe: '#c4672e' },
    { id: 'revision', name: 'In Revision', farbe: '#2f6f9f' },
    { id: 'optik', name: 'Optische Aufbereitung', farbe: '#9a6aa8' },
    { id: 'regulierung', name: 'Regulierung & Gangprüfung', farbe: '#2b8a9a' },
    { id: 'dichtigkeit', name: 'Dichtigkeitsprüfung', farbe: '#2f7fb8' },
    { id: 'endkontrolle', name: 'Endkontrolle / QS', farbe: '#5a8f3c' },
    { id: 'fertig', name: 'Fertig – abholbereit / versandbereit', farbe: '#2e8b57' },
    { id: 'abgeschlossen', name: 'Abgeholt / Versendet', farbe: '#4a4f57', abgeschlossen: true },
    { id: 'abgelehnt', name: 'Abgelehnt – Rücksendung unrepariert', farbe: '#7d6b5d', sonder: true },
    { id: 'pausiert', name: 'Pausiert', farbe: '#a0a4aa', sonder: true },
    { id: 'reklamation', name: 'Reklamation / Garantiefall', farbe: '#b8423c', sonder: true },
    { id: 'storniert', name: 'Storniert', farbe: '#6b6f75', sonder: true, abgeschlossen: true },
  ],

  leistungen: [
    { id: 'vollrevision', name: 'Vollrevision/Service', preis: 450, minuten: 360,
      schritte: ['Zerlegen', 'Reinigen', 'Teile prüfen', 'Ölen', 'Montage', 'Regulieren', 'Dichtigkeit'] },
    { id: 'teilrevision', name: 'Teilrevision', preis: 220, minuten: 150,
      schritte: ['Teilzerlegung', 'Reinigen', 'Ölen', 'Montage', 'Regulieren'] },
    { id: 'kv', name: 'Kostenvoranschlag/Befund', preis: 35, minuten: 30,
      schritte: ['Sichtprüfung', 'Werk öffnen und prüfen', 'Befund notieren', 'KV schreiben'] },
    { id: 'batterie', name: 'Batteriewechsel (inkl. Dichtigkeitstest)', preis: 25, minuten: 15,
      schritte: ['Boden öffnen', 'Batterie tauschen', 'Dichtung prüfen', 'Dichtigkeitstest'] },
    { id: 'dichtpruefung', name: 'Dichtigkeitsprüfung', preis: 20, minuten: 15, schritte: ['Dichtigkeitstest'] },
    { id: 'dichtungen', name: 'Dichtungen erneuern', preis: 45, minuten: 30,
      schritte: ['Alte Dichtungen entfernen', 'Neue Dichtungen fetten und einsetzen', 'Dichtigkeitstest'] },
    { id: 'glas', name: 'Glaswechsel', preis: 90, minuten: 40, schritte: ['Glas ausbauen', 'Glas einpressen', 'Dichtigkeitstest'] },
    { id: 'krone', name: 'Krone/Tubus tauschen', preis: 120, minuten: 45, schritte: ['Krone/Tubus ausbauen', 'Neue Teile einsetzen', 'Dichtigkeitstest'] },
    { id: 'aufzugwelle', name: 'Aufzugwelle tauschen', preis: 80, minuten: 40, schritte: ['Welle ausbauen', 'Welle kürzen und einsetzen', 'Funktion prüfen'] },
    { id: 'zugfeder', name: 'Zugfeder tauschen', preis: 110, minuten: 60, schritte: ['Federhaus öffnen', 'Zugfeder tauschen', 'Federhaus ölen und schließen'] },
    { id: 'regulierung', name: 'Regulierung', preis: 40, minuten: 30, schritte: ['Zeitwaage vorher', 'Regulieren', 'Zeitwaage nachher'] },
    { id: 'entmagnetisieren', name: 'Entmagnetisieren', preis: 15, minuten: 10, schritte: ['Magnetismus messen', 'Entmagnetisieren', 'Gang prüfen'] },
    { id: 'ultraschall', name: 'Ultraschallreinigung Gehäuse/Band', preis: 30, minuten: 20, schritte: ['Band demontieren', 'Ultraschall', 'Trocknen'] },
    { id: 'polieren', name: 'Gehäuse polieren', preis: 140, minuten: 90,
      schritte: ['Band demontieren', 'Schleifen', 'Polieren', 'Ultraschall', 'Montage'] },
    { id: 'satinieren', name: 'Gehäuse satinieren/schleifen', preis: 120, minuten: 75,
      schritte: ['Abkleben', 'Schleifen', 'Satinieren', 'Ultraschall', 'Montage'] },
    { id: 'luenette', name: 'Lünette tauschen/aufbereiten', preis: 95, minuten: 45, schritte: ['Lünette demontieren', 'Aufbereiten/Tauschen', 'Montage'] },
    { id: 'laser', name: 'Laserschweißen (Dellen/Kanten)', preis: 160, minuten: 60, schritte: ['Stelle vorbereiten', 'Laserschweißen', 'Nachschleifen', 'Polieren'] },
    { id: 'band_kuerzen', name: 'Band kürzen/anpassen', preis: 15, minuten: 10, schritte: ['Handgelenk-Maß prüfen', 'Glieder entfernen/einsetzen'] },
    { id: 'bandreparatur', name: 'Bandreparatur (Stifte, Glieder, Schließe)', preis: 60, minuten: 40, schritte: ['Schaden prüfen', 'Teile tauschen', 'Funktion prüfen'] },
    { id: 'band_aufbereiten', name: 'Band aufbereiten', preis: 110, minuten: 75, schritte: ['Band zerlegen', 'Schleifen', 'Polieren', 'Ultraschall', 'Montage'] },
    { id: 'zifferblatt', name: 'Zifferblatt restaurieren', preis: 280, minuten: 120, schritte: ['Zifferblatt ausbauen', 'Restaurierung (extern/intern)', 'Einbauen'] },
    { id: 'zeiger', name: 'Zeiger restaurieren/tauschen', preis: 90, minuten: 45, schritte: ['Zeiger abnehmen', 'Restaurieren/Tauschen', 'Zeiger setzen'] },
    { id: 'leuchtmasse', name: 'Leuchtmasse erneuern', preis: 150, minuten: 90, schritte: ['Alte Masse entfernen', 'Neue Masse auftragen', 'Aushärten'] },
    { id: 'ausschalen', name: 'Werk ausschalen/einschalen', preis: 30, minuten: 20, schritte: ['Werk ausschalen', 'Werk einschalen'] },
    { id: 'chrono', name: 'Chronograph-Service', preis: 250, minuten: 150, schritte: ['Chrono-Mechanik zerlegen', 'Reinigen', 'Ölen', 'Montage', 'Nullstellung prüfen'] },
    { id: 'datum', name: 'Datumsschaltung reparieren', preis: 120, minuten: 60, schritte: ['Datumsscheibe prüfen', 'Schaltung reparieren', 'Schaltpunkt prüfen'] },
    { id: 'gravur', name: 'Gravur', preis: 45, minuten: 30, schritte: ['Text abstimmen', 'Gravieren'] },
    { id: 'gutachten', name: 'Wert-/Versicherungsgutachten', preis: 120, minuten: 60, schritte: ['Uhr prüfen', 'Fotos', 'Gutachten schreiben'] },
    { id: 'echtheit', name: 'Echtheitsprüfung', preis: 80, minuten: 45, schritte: ['Gehäuse prüfen', 'Werk prüfen', 'Ergebnis dokumentieren'] },
    { id: 'grossuhr', name: 'Großuhr-Service (Standuhr, Wanduhr, Pendule)', preis: 380, minuten: 480,
      schritte: ['Werk ausbauen', 'Zerlegen', 'Reinigen', 'Lager prüfen', 'Ölen', 'Montage', 'Abfall einstellen', 'Probelauf 7 Tage'] },
  ],

  mitarbeiter: ['Knut', 'David'],

  befundTags: [
    'läuft', 'steht', 'Gang vor', 'Gang nach', 'Aufzug defekt', 'Krone defekt/schwergängig',
    'Datum schaltet nicht', 'Chronograph-Fehler', 'Zeiger lose', 'Glas zerkratzt', 'Glas gesprungen',
    'Gehäuse zerkratzt', 'Dellen/Schlagstellen', 'Feuchtigkeit/Kondenswasser', 'Wasserschaden', 'Korrosion',
    'magnetisiert', 'Leuchtmasse defekt', 'Zifferblatt beschädigt', 'Band defekt', 'Schließe defekt',
    'fehlende Teile', 'Fremdteile vermutet', 'Vorreparatur erkennbar',
  ],

  lieferumfang: ['Originalbox', 'Papiere/Garantiekarte', 'Rechnung', 'Zusatzglieder', 'Ersatzband', 'Servicehefte', 'nur Uhr'],

  fotoKategorien: ['Eingang', 'Befund/Schaden', 'Werk', 'Vorher', 'Nachher', 'Versand/Übergabe'],

  uhrentypen: ['Armbanduhr', 'Taschenuhr', 'Standuhr', 'Wanduhr', 'Tischuhr/Pendule', 'Wecker'],
  antriebe: ['Handaufzug', 'Automatik', 'Quarz', 'Solar', 'Automatik-Quarz (Kinetic)', 'Funk'],
  komplikationen: [
    'Datum', 'Tag/Datum', 'Chronograph', 'Flyback', 'GMT/2. Zeitzone', 'Weltzeit', 'Mondphase', 'Gangreserve',
    'Kleine Sekunde', 'Wecker', 'Jahreskalender', 'Ewiger Kalender', 'Tourbillon', 'Repetition', 'Taucherlünette', 'Tachymeter',
  ],
  marken: [
    'Rolex', 'Tudor', 'Omega', 'Breitling', 'TAG Heuer', 'IWC', 'Cartier', 'Patek Philippe', 'Audemars Piguet',
    'Vacheron Constantin', 'Jaeger-LeCoultre', 'Panerai', 'Zenith', 'Hublot', 'Longines', 'Tissot', 'Oris', 'Sinn',
    'Nomos', 'Junghans', 'Glashütte Original', 'A. Lange & Söhne', 'Seiko', 'Grand Seiko', 'Citizen', 'Hamilton',
    'Breguet', 'Blancpain', 'Chopard', 'Sonstige',
  ],
  gehaeuse: ['Edelstahl', 'Gelbgold', 'Weißgold', 'Roségold', 'Platin', 'Titan', 'Keramik', 'Bicolor Stahl/Gold', 'vergoldet/plaqué', 'Bronze', 'Carbon', 'Silber'],
  glaeser: ['Saphir', 'Mineral', 'Acryl/Hesalit'],
  baender: ['Oyster', 'Jubilee', 'President', 'Stahlband sonstiges', 'Leder', 'Kautschuk', 'Textil/NATO', 'Milanaise', 'Goldband', 'ohne Band'],
  lagerorte: ['Werkbank', 'Tresor', 'Kiste', 'Ausgang'],
  prioritaeten: ['Normal', 'Eilig', 'Express'],
  kundentypen: ['Privatkunde', 'Geschäftskunde/Händler', 'Juwelier'],
  kontaktwege: ['Telefon', 'E-Mail', 'WhatsApp', 'Brief'],

  zeitwaageLagen: ['ZO', 'ZU', '3U', '6U', '9U', '12U'],
  endkontrolle: ['Gang ok', 'Datum ok', 'Krone dicht', 'Optik ok', 'Band ok', 'gereinigt', 'Fotos nachher gemacht'],

  stundensatz: 75,
  garantieMonate: 24,
  mwst: 19,
  nummernPraefix: 'W',
};

/** Tiefe Kopie, damit niemand versehentlich die Standardwerte verändert. */
export function standardKopie(): Stammdaten {
  return structuredClone(STANDARD_STAMMDATEN);
}
