/**
 * DATENMODELL
 * -----------
 * So sehen die Datensätze aus, die in der Browser-Datenbank gespeichert
 * werden. Alle Datumswerte sind ISO-Texte (z. B. „2026-12-01T09:30:00.000Z“),
 * weil sie sich so problemlos als JSON exportieren lassen.
 */

export interface Kunde {
  id: string;
  typ: string; // Privatkunde · Geschäftskunde/Händler · Juwelier
  name: string;
  firma?: string;
  telefon?: string;
  email?: string;
  adresse?: string;
  kontaktweg?: string;
  notizen?: string;
}

export interface Uhr {
  typ: string;
  antrieb?: string;
  marke: string;
  modell: string;
  referenz?: string;
  seriennummer?: string;
  kaliber?: string;
  baujahr?: string;
  gehaeuse?: string;
  glas?: string;
  band?: string;
  wasserdicht?: string; // z. B. „10 bar“
  wert?: number; // geschätzter Wert in €
  komplikationen: string[];
}

/** Wer hat wann etwas getan – für Checkliste und Verlauf. */
export interface Stempel {
  am: string;
  von: string;
}

export interface Arbeitsschritt {
  id: string;
  leistungId: string;
  text: string;
  erledigt?: Stempel;
}

export interface VerlaufEintrag extends Stempel {
  /** Neuer Status nach dem Wechsel (falls es ein Statuswechsel war). */
  status?: string;
  text: string;
}

export interface Zeitbuchung {
  start: string;
  ende?: string; // fehlt, solange der Timer läuft
  von: string;
}

export interface ZeitwaageMessung extends Stempel {
  phase: 'vor' | 'nach';
  /** Gangabweichung in s/Tag je Lage (ZO, ZU, 3U …). */
  lagen: Record<string, number | null>;
  amplitude?: number | null; // in Grad
  abfall?: number | null; // Abfallfehler in ms
}

export interface DichtigkeitsMessung extends Stempel {
  druck: number; // bar
  bestanden: boolean;
}

export type TeilStatus = 'benötigt' | 'bestellt' | 'geliefert' | 'verbaut';

export interface Ersatzteil {
  id: string;
  bezeichnung: string;
  teilenummer?: string;
  lieferant?: string;
  menge: number;
  ek?: number;
  vk?: number;
  status: TeilStatus;
  bestelltAm?: string;
  geliefertAm?: string;
  fotoId?: string;
  gemeldet: Stempel;
}

export interface Foto {
  id: string;
  auftragId: string;
  kategorie: string;
  /** Bild als Data-URL (JPEG oder SVG). */
  daten: string;
  am: string;
  von: string;
}

export interface Auftrag {
  /** Auftragsnummer, z. B. W-2026-0001 – gleichzeitig Inhalt des QR-Codes. */
  id: string;
  kundeId: string;
  kistenNr?: string;
  kommissionsNr?: string;
  charge?: string;
  uhr: Uhr;
  leistungen: string[]; // IDs aus den Stammdaten
  befundTags: string[];
  befundNotiz?: string;
  lieferumfang: string[];
  status: string;
  prioritaet: string;
  deadline?: string; // nur Datum: JJJJ-MM-TT
  zustaendig: string;
  lagerort: string;
  kundenNotiz?: string;
  interneNotiz?: string;
  schritte: Arbeitsschritt[];
  endkontrolle: Record<string, Stempel>;
  verlauf: VerlaufEintrag[];
  zeiten: Zeitbuchung[];
  zeitwaage: ZeitwaageMessung[];
  dichtigkeit: DichtigkeitsMessung[];
  teile: Ersatzteil[];
  kvBetrag?: number;
  endbetrag?: number;
  rechnungsNr?: string;
  zahlungsstatus?: string;
  garantieMonate?: number;
  /** Datum der Abholung/des Versands, Grundlage für das Garantie-Ende. */
  abgeschlossenAm?: string;
  erstellt: string;
  geaendert: string;
}
