/**
 * GESCHÄFTSLOGIK RUND UM DEN AUFTRAG
 * ----------------------------------
 * Hier stehen nur „reine“ Funktionen: Sie bekommen Daten hinein und geben
 * ein Ergebnis zurück, ohne Bildschirm oder Datenbank anzufassen.
 * Dadurch lassen sie sich einfach automatisch testen (siehe tests/unit).
 *
 * Funktionen, die einen Auftrag verändern, ändern das übergebene Objekt
 * direkt und geben es zur Bequemlichkeit zurück. Speichern muss der Aufrufer.
 */
import type { Stammdaten, StatusDef } from '../data/stammdaten';
import type { Auftrag, Arbeitsschritt, Ersatzteil, Kunde } from '../data/typen';
import { heuteIso } from './format';

/** Kurze zufällige ID für Fotos, Teile, Schritte … */
export function neueId(praefix = ''): string {
  return praefix + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
}

/* ------------------------------------------------------------------ */
/* Auftragsnummer                                                      */
/* ------------------------------------------------------------------ */

/**
 * Nächste freie Auftragsnummer im Format W-2026-0001.
 * Gezählt wird pro Jahr: Die höchste vorhandene Nummer des Jahres + 1.
 */
export function naechsteNummer(vorhandene: string[], praefix = 'W', jetzt = new Date()): string {
  const jahr = jetzt.getFullYear();
  const muster = new RegExp(`^${praefix}-${jahr}-(\\d+)$`);
  const max = vorhandene.reduce((m, id) => {
    const treffer = id.match(muster);
    return treffer ? Math.max(m, Number(treffer[1])) : m;
  }, 0);
  return `${praefix}-${jahr}-${String(max + 1).padStart(4, '0')}`;
}

/**
 * Aus dem Inhalt eines QR-Codes (oder einer Eingabe) die Auftragsnummer lesen.
 * Erlaubt sind:
 *  - ein kompletter Link wie https://…/werkstatt-scanner/#/a/W-2026-0007
 *  - die Nummer selbst: „W-2026-0007“ (auch klein geschrieben)
 *  - nur die laufende Nummer: „7“ oder „0007“ (dann wird `vorhandene` durchsucht)
 * Gibt null zurück, wenn nichts passt.
 */
export function nummerAusText(text: string, vorhandene: string[] = []): string | null {
  const t = text.trim();
  if (!t) return null;
  const voll = t.match(/([A-Za-z]+-\d{4}-\d{1,6})/);
  if (voll) {
    const kandidat = voll[1].toUpperCase();
    const treffer = vorhandene.find((v) => v.toUpperCase() === kandidat);
    return treffer ?? kandidat;
  }
  if (/^\d{1,6}$/.test(t)) {
    const nr = Number(t);
    // Neueste zuerst durchsuchen, damit bei mehreren Jahren die aktuelle gewinnt
    const treffer = [...vorhandene].sort().reverse().find((v) => Number(v.split('-').pop()) === nr);
    return treffer ?? null;
  }
  return null;
}

/** Link, der im QR-Code steht. Öffnet direkt die Auftragskarte. */
export function qrLink(basisUrl: string, auftragId: string): string {
  const basis = basisUrl.split('#')[0];
  return `${basis}#/a/${encodeURIComponent(auftragId)}`;
}

/* ------------------------------------------------------------------ */
/* Arbeitsschritte                                                     */
/* ------------------------------------------------------------------ */

/**
 * Checkliste aus den gewählten Leistungen erzeugen.
 * Bereits vorhandene Schritte (mit Häkchen) bleiben erhalten; für neu
 * hinzugekommene Leistungen werden die Schritte angehängt.
 */
export function schritteErzeugen(leistungIds: string[], sd: Stammdaten, vorhandene: Arbeitsschritt[] = []): Arbeitsschritt[] {
  const ergebnis = vorhandene.filter((s) => leistungIds.includes(s.leistungId));
  for (const lid of leistungIds) {
    if (ergebnis.some((s) => s.leistungId === lid)) continue;
    const leistung = sd.leistungen.find((l) => l.id === lid);
    if (!leistung) continue;
    const texte = leistung.schritte.length ? leistung.schritte : [leistung.name];
    texte.forEach((text, i) => ergebnis.push({ id: `${lid}-${i}`, leistungId: lid, text }));
  }
  return ergebnis;
}

/** Schritt abhaken bzw. Häkchen wieder entfernen. */
export function schrittUmschalten(a: Auftrag, schrittId: string, person: string, jetzt = new Date()): Auftrag {
  const s = a.schritte.find((x) => x.id === schrittId);
  if (!s) return a;
  s.erledigt = s.erledigt ? undefined : { am: jetzt.toISOString(), von: person };
  a.geaendert = jetzt.toISOString();
  return a;
}

export function offeneSchritte(a: Auftrag): Arbeitsschritt[] {
  return a.schritte.filter((s) => !s.erledigt);
}

/* ------------------------------------------------------------------ */
/* Status                                                              */
/* ------------------------------------------------------------------ */

export function statusDef(sd: Stammdaten, id: string): StatusDef {
  return sd.status.find((s) => s.id === id) ?? { id, name: id, farbe: '#888' };
}

export function istAbgeschlossen(a: Auftrag, sd: Stammdaten): boolean {
  return !!statusDef(sd, a.status).abgeschlossen;
}

/** Hat der Auftrag Leistungen aus der optischen Aufbereitung? */
const OPTIK_LEISTUNGEN = ['polieren', 'satinieren', 'luenette', 'laser', 'band_aufbereiten', 'ultraschall'];
const REVISION_LEISTUNGEN = ['vollrevision', 'teilrevision', 'chrono', 'zugfeder', 'aufzugwelle', 'datum', 'grossuhr', 'zifferblatt', 'zeiger', 'leuchtmasse', 'ausschalen'];

/**
 * Vorschlag für den nächsten Status („Weiter zu: …“).
 * Grundsätzlich der nächste Status in der Workflow-Reihenfolge, aber mit
 * sinnvollen Abkürzungen:
 *  - „Warten auf Ersatzteile“ wird übersprungen, wenn keine Teile fehlen.
 *  - „In Revision“ wird übersprungen, wenn keine Werk-Leistung gebucht ist.
 *  - „Optische Aufbereitung“ wird übersprungen, wenn keine Optik-Leistung gebucht ist.
 *  - Aus „Warten auf Ersatzteile“ geht es weiter, sobald alles geliefert ist.
 *  - Aus „Pausiert“ geht es zurück zum Status vor der Pause.
 *  - „Abgelehnt“ führt zu „Fertig – versandbereit“ (Rücksendung unrepariert).
 *  - „Reklamation“ führt zurück in die Revision.
 * Gibt null zurück, wenn der Auftrag abgeschlossen ist.
 */
export function naechsterStatus(a: Auftrag, sd: Stammdaten): string | null {
  const aktuell = statusDef(sd, a.status);
  if (aktuell.abgeschlossen) return null;

  if (a.status === 'pausiert') {
    // Letzten Status vor der Pause aus dem Verlauf holen
    const vorher = [...a.verlauf].reverse().find((v) => v.status && v.status !== 'pausiert');
    return vorher?.status ?? 'eingegangen';
  }
  if (a.status === 'abgelehnt') return 'fertig';
  if (a.status === 'reklamation') return 'revision';

  const hauptfolge = sd.status.filter((s) => !s.sonder).map((s) => s.id);
  const fehlenTeile = a.teile.some((t) => t.status === 'benötigt' || t.status === 'bestellt');
  const hatOptik = a.leistungen.some((l) => OPTIK_LEISTUNGEN.includes(l));
  const hatRevision = a.leistungen.some((l) => REVISION_LEISTUNGEN.includes(l));

  let i = hauptfolge.indexOf(a.status);
  while (i >= 0 && i < hauptfolge.length - 1) {
    i++;
    const kandidat = hauptfolge[i];
    if (kandidat === 'warten_teile' && !fehlenTeile) continue;
    if (kandidat === 'revision' && !hatRevision) continue;
    if (kandidat === 'optik' && !hatOptik) continue;
    return kandidat;
  }
  return null;
}

/** Status setzen und im Verlauf protokollieren. */
export function statusSetzen(a: Auftrag, neu: string, person: string, sd: Stammdaten, jetzt = new Date(), notiz?: string): Auftrag {
  if (a.status === neu) return a;
  const alt = statusDef(sd, a.status).name;
  a.status = neu;
  a.verlauf.push({
    am: jetzt.toISOString(),
    von: person,
    status: neu,
    text: `Status: ${alt} → ${statusDef(sd, neu).name}${notiz ? ` (${notiz})` : ''}`,
  });
  if (statusDef(sd, neu).abgeschlossen && neu === 'abgeschlossen') a.abgeschlossenAm = jetzt.toISOString();
  a.geaendert = jetzt.toISOString();
  return a;
}

/* ------------------------------------------------------------------ */
/* Termine & Aufgaben                                                  */
/* ------------------------------------------------------------------ */

/** Überfällig = Deadline liegt vor heute und der Auftrag ist noch nicht fertig. */
export function istUeberfaellig(a: Auftrag, sd: Stammdaten, jetzt = new Date()): boolean {
  if (!a.deadline) return false;
  if (istAbgeschlossen(a, sd) || a.status === 'fertig' || a.status === 'storniert') return false;
  return a.deadline < heuteIso(jetzt);
}

const PRIO_RANG: Record<string, number> = { Express: 0, Eilig: 1, Normal: 2 };

/**
 * „Meine Aufgaben heute“: alle offenen Aufträge einer Person, die gerade
 * Arbeit verlangen. Sortierung: überfällig → Priorität → Deadline.
 * Wartende Aufträge (Freigabe, Ersatzteile, angekündigt, fertig) zählen
 * nicht als Aufgabe für heute.
 */
const KEINE_AUFGABE = ['angekuendigt', 'warten_freigabe', 'warten_teile', 'fertig', 'pausiert'];
export function aufgabenFuer(alle: Auftrag[], person: string, sd: Stammdaten, jetzt = new Date()): Auftrag[] {
  return alle
    .filter((a) => a.zustaendig === person && !istAbgeschlossen(a, sd) && !KEINE_AUFGABE.includes(a.status))
    .sort((x, y) => {
      const ux = istUeberfaellig(x, sd, jetzt) ? 0 : 1;
      const uy = istUeberfaellig(y, sd, jetzt) ? 0 : 1;
      if (ux !== uy) return ux - uy;
      const px = PRIO_RANG[x.prioritaet] ?? 3;
      const py = PRIO_RANG[y.prioritaet] ?? 3;
      if (px !== py) return px - py;
      return (x.deadline ?? '9999').localeCompare(y.deadline ?? '9999');
    });
}

/* ------------------------------------------------------------------ */
/* Zeiterfassung                                                       */
/* ------------------------------------------------------------------ */

export function laufenderTimer(a: Auftrag) {
  return a.zeiten.find((z) => !z.ende);
}

export function timerStarten(a: Auftrag, person: string, jetzt = new Date()): Auftrag {
  if (!laufenderTimer(a)) a.zeiten.push({ start: jetzt.toISOString(), von: person });
  a.geaendert = jetzt.toISOString();
  return a;
}

export function timerStoppen(a: Auftrag, jetzt = new Date()): Auftrag {
  const z = laufenderTimer(a);
  if (z) z.ende = jetzt.toISOString();
  a.geaendert = jetzt.toISOString();
  return a;
}

/** Gesamte erfasste Zeit in Millisekunden (laufender Timer zählt bis jetzt). */
export function zeitSumme(a: Auftrag, jetzt = new Date(), person?: string): number {
  return a.zeiten
    .filter((z) => !person || z.von === person)
    .reduce((summe, z) => summe + ((z.ende ? new Date(z.ende) : jetzt).getTime() - new Date(z.start).getTime()), 0);
}

/** Arbeitswert der erfassten Zeit in € (Stunden × Stundensatz). */
export function arbeitswert(ms: number, stundensatz: number): number {
  return Math.round((ms / 3600000) * stundensatz * 100) / 100;
}

/* ------------------------------------------------------------------ */
/* Ersatzteile                                                         */
/* ------------------------------------------------------------------ */

/**
 * „Ersatzteil fehlt“ melden: Teil anlegen und den Auftrag auf
 * „Warten auf Ersatzteile“ setzen (der Wechsel landet im Verlauf).
 */
export function teilMelden(
  a: Auftrag,
  teil: Pick<Ersatzteil, 'bezeichnung'> & Partial<Ersatzteil>,
  person: string,
  sd: Stammdaten,
  jetzt = new Date(),
): Ersatzteil {
  const neu: Ersatzteil = {
    id: neueId('t'),
    menge: 1,
    ...teil,
    status: 'benötigt',
    gemeldet: { am: jetzt.toISOString(), von: person },
  };
  a.teile.push(neu);
  statusSetzen(a, 'warten_teile', person, sd, jetzt, `Ersatzteil fehlt: ${neu.bezeichnung}`);
  a.geaendert = jetzt.toISOString();
  return neu;
}

const TEIL_FOLGE: Ersatzteil['status'][] = ['benötigt', 'bestellt', 'geliefert', 'verbaut'];

/** Teil eine Stufe weiterschalten: benötigt → bestellt → geliefert → verbaut. */
export function teilWeiter(t: Ersatzteil, jetzt = new Date()): Ersatzteil {
  const i = TEIL_FOLGE.indexOf(t.status);
  if (i < TEIL_FOLGE.length - 1) t.status = TEIL_FOLGE[i + 1];
  if (t.status === 'bestellt') t.bestelltAm = heuteIso(jetzt);
  if (t.status === 'geliefert') t.geliefertAm = heuteIso(jetzt);
  return t;
}

/** Alle noch nicht gelieferten Teile über alle Aufträge. */
export function fehlendeTeile(alle: Auftrag[]): { auftrag: Auftrag; teil: Ersatzteil }[] {
  return alle.flatMap((a) =>
    a.teile.filter((t) => t.status === 'benötigt' || t.status === 'bestellt').map((teil) => ({ auftrag: a, teil })),
  );
}

/* ------------------------------------------------------------------ */
/* Garantie & Kosten                                                   */
/* ------------------------------------------------------------------ */

/** Garantie-Ende = Abschlussdatum + Garantiemonate. */
export function garantieEnde(a: Auftrag, standardMonate: number): string | null {
  if (!a.abgeschlossenAm) return null;
  const d = new Date(a.abgeschlossenAm);
  d.setMonth(d.getMonth() + (a.garantieMonate ?? standardMonate));
  return heuteIso(d);
}

/** Summe der Standardpreise der gewählten Leistungen (als Richtwert für den KV). */
export function richtpreis(a: Pick<Auftrag, 'leistungen'>, sd: Stammdaten): number {
  return a.leistungen.reduce((s, id) => s + (sd.leistungen.find((l) => l.id === id)?.preis ?? 0), 0);
}

/** Abweichung Endbetrag ↔ Kostenvoranschlag in € (positiv = teurer). */
export function kvAbweichung(a: Auftrag): number | null {
  if (a.kvBetrag === undefined || a.endbetrag === undefined) return null;
  return Math.round((a.endbetrag - a.kvBetrag) * 100) / 100;
}

/* ------------------------------------------------------------------ */
/* Suche & Filter für die Listenansicht                                */
/* ------------------------------------------------------------------ */

export interface Filter {
  text?: string;
  status?: string[];
  person?: string;
  kundeId?: string;
  prioritaet?: string;
  /** true = auch abgeschlossene/stornierte zeigen */
  alle?: boolean;
}

/** Text, in dem die Volltextsuche sucht. */
export function suchtext(a: Auftrag, kunde?: Kunde): string {
  return [
    a.id, a.kommissionsNr, a.charge, a.kistenNr, a.uhr.marke, a.uhr.modell, a.uhr.referenz, a.uhr.seriennummer,
    a.uhr.kaliber, kunde?.name, kunde?.firma,
  ].filter(Boolean).join(' ').toLowerCase();
}

export function filtern(alle: Auftrag[], f: Filter, kunden: Map<string, Kunde>, sd: Stammdaten): Auftrag[] {
  const woerter = (f.text ?? '').toLowerCase().split(/\s+/).filter(Boolean);
  return alle.filter((a) => {
    if (!f.alle && !(f.status?.length) && istAbgeschlossen(a, sd)) return false;
    if (f.status?.length && !f.status.includes(a.status)) return false;
    if (f.person && a.zustaendig !== f.person) return false;
    if (f.kundeId && a.kundeId !== f.kundeId) return false;
    if (f.prioritaet && a.prioritaet !== f.prioritaet) return false;
    if (woerter.length) {
      const t = suchtext(a, kunden.get(a.kundeId));
      if (!woerter.every((w) => t.includes(w))) return false;
    }
    return true;
  });
}

/** Leerer Auftrag mit allen Pflichtfeldern – Grundlage für „Neuer Auftrag“. */
export function leererAuftrag(id: string, sd: Stammdaten, person: string, jetzt = new Date()): Auftrag {
  const iso = jetzt.toISOString();
  return {
    id,
    kundeId: '',
    uhr: { typ: sd.uhrentypen[0] ?? 'Armbanduhr', marke: '', modell: '', komplikationen: [] },
    leistungen: [],
    befundTags: [],
    lieferumfang: [],
    status: 'eingegangen',
    prioritaet: sd.prioritaeten[0] ?? 'Normal',
    zustaendig: person,
    lagerort: 'Werkbank',
    schritte: [],
    endkontrolle: {},
    verlauf: [{ am: iso, von: person, status: 'eingegangen', text: 'Auftrag angelegt (Annahme am Handy)' }],
    zeiten: [],
    zeitwaage: [],
    dichtigkeit: [],
    teile: [],
    zahlungsstatus: 'offen',
    erstellt: iso,
    geaendert: iso,
  };
}
