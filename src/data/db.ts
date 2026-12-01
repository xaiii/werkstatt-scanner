/**
 * DATENBANK (IndexedDB im Browser)
 * --------------------------------
 * IndexedDB ist eine Datenbank, die jeder moderne Browser mitbringt.
 * Die Daten bleiben auf dem Gerät gespeichert – auch offline und nach
 * einem Neustart. Es gibt keinen Server.
 *
 * Wir haben vier „Object Stores“ (vergleichbar mit Tabellen):
 *   auftraege – Aufträge, Schlüssel = Auftragsnummer
 *   kunden    – Kunden, Schlüssel = id
 *   fotos     – Fotos (groß, daher getrennt), Index auf auftragId
 *   meta      – Einstellungen wie Stammdaten und die aktive Person
 *
 * Die IndexedDB-Schnittstelle arbeitet mit Ereignissen. Die kleinen Helfer
 * unten verpacken sie in Promises, damit wir bequem `await` nutzen können.
 */
import type { Auftrag, Foto, Kunde } from './typen';
import { standardKopie, type Stammdaten } from './stammdaten';

const DB_NAME = 'werkbank-scanner';
const DB_VERSION = 1;

type StoreName = 'auftraege' | 'kunden' | 'fotos' | 'meta';

let dbPromise: Promise<IDBDatabase> | null = null;

/** Datenbank öffnen (beim ersten Mal werden die Stores angelegt). */
export function oeffnen(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('auftraege')) db.createObjectStore('auftraege', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('kunden')) db.createObjectStore('kunden', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('fotos')) {
        const fotos = db.createObjectStore('fotos', { keyPath: 'id' });
        fotos.createIndex('auftragId', 'auftragId');
      }
      if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

/** Nur für Tests: Verbindung schließen und vergessen. */
export async function schliessen() {
  if (dbPromise) (await dbPromise).close();
  dbPromise = null;
}

/** Ein IDBRequest als Promise. */
function alsPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/** Eine Transaktion ausführen und warten, bis sie komplett gespeichert ist. */
async function transaktion<T>(stores: StoreName[], modus: IDBTransactionMode, arbeit: (tx: IDBTransaction) => Promise<T> | T): Promise<T> {
  const db = await oeffnen();
  const tx = db.transaction(stores, modus);
  const fertig = new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
  const ergebnis = await arbeit(tx);
  await fertig;
  return ergebnis;
}

/* ---------------- Aufträge ---------------- */

export function alleAuftraege(): Promise<Auftrag[]> {
  return transaktion(['auftraege'], 'readonly', (tx) => alsPromise(tx.objectStore('auftraege').getAll()));
}

export function auftragLaden(id: string): Promise<Auftrag | undefined> {
  return transaktion(['auftraege'], 'readonly', (tx) => alsPromise(tx.objectStore('auftraege').get(id)));
}

export function auftragSpeichern(a: Auftrag): Promise<void> {
  return transaktion(['auftraege'], 'readwrite', (tx) => {
    tx.objectStore('auftraege').put(structuredClone(a));
  });
}

/* ---------------- Kunden ---------------- */

export function alleKunden(): Promise<Kunde[]> {
  return transaktion(['kunden'], 'readonly', (tx) => alsPromise(tx.objectStore('kunden').getAll()));
}

export function kundeSpeichern(k: Kunde): Promise<void> {
  return transaktion(['kunden'], 'readwrite', (tx) => {
    tx.objectStore('kunden').put(structuredClone(k));
  });
}

/* ---------------- Fotos ---------------- */

export function fotosZu(auftragId: string): Promise<Foto[]> {
  return transaktion(['fotos'], 'readonly', async (tx) => {
    const liste = await alsPromise(tx.objectStore('fotos').index('auftragId').getAll(auftragId));
    return liste.sort((a, b) => a.am.localeCompare(b.am));
  });
}

export function fotoLaden(id: string): Promise<Foto | undefined> {
  return transaktion(['fotos'], 'readonly', (tx) => alsPromise(tx.objectStore('fotos').get(id)));
}

export function fotoSpeichern(f: Foto): Promise<void> {
  return transaktion(['fotos'], 'readwrite', (tx) => {
    tx.objectStore('fotos').put(f);
  });
}

export function fotoLoeschen(id: string): Promise<void> {
  return transaktion(['fotos'], 'readwrite', (tx) => {
    tx.objectStore('fotos').delete(id);
  });
}

/* ---------------- Meta: Stammdaten & Einstellungen ---------------- */

export function metaLesen<T>(schluessel: string): Promise<T | undefined> {
  return transaktion(['meta'], 'readonly', (tx) => alsPromise(tx.objectStore('meta').get(schluessel)));
}

export function metaSchreiben(schluessel: string, wert: unknown): Promise<void> {
  return transaktion(['meta'], 'readwrite', (tx) => {
    tx.objectStore('meta').put(structuredClone(wert), schluessel);
  });
}

/**
 * Stammdaten laden. Fehlen sie (erster Start), werden die Standardwerte
 * gespeichert. Felder, die in einer neueren App-Version dazugekommen sind,
 * werden aus den Standardwerten ergänzt.
 */
export async function stammdatenLaden(): Promise<Stammdaten> {
  const gespeichert = await metaLesen<Stammdaten>('stammdaten');
  const standard = standardKopie();
  if (!gespeichert) {
    await metaSchreiben('stammdaten', standard);
    return standard;
  }
  return { ...standard, ...gespeichert };
}

export function stammdatenSpeichern(sd: Stammdaten): Promise<void> {
  return metaSchreiben('stammdaten', sd);
}

/* ---------------- Export / Import ---------------- */

/** Format der Sicherungsdatei. */
export interface Sicherung {
  format: 'werkbank-scanner';
  version: 1;
  exportiertAm: string;
  stammdaten: Stammdaten;
  kunden: Kunde[];
  auftraege: Auftrag[];
  fotos: Foto[];
}

/** Alles als ein JavaScript-Objekt (wird dann als JSON-Datei gespeichert). */
export async function exportieren(): Promise<Sicherung> {
  return transaktion(['auftraege', 'kunden', 'fotos', 'meta'], 'readonly', async (tx) => ({
    format: 'werkbank-scanner' as const,
    version: 1 as const,
    exportiertAm: new Date().toISOString(),
    stammdaten: (await alsPromise(tx.objectStore('meta').get('stammdaten'))) ?? standardKopie(),
    kunden: await alsPromise(tx.objectStore('kunden').getAll()),
    auftraege: await alsPromise(tx.objectStore('auftraege').getAll()),
    fotos: await alsPromise(tx.objectStore('fotos').getAll()),
  }));
}

/** Prüft, ob ein eingelesenes Objekt eine gültige Sicherung ist. Gibt Fehlertext oder null zurück. */
export function sicherungPruefen(daten: unknown): string | null {
  const d = daten as Partial<Sicherung> | null;
  if (!d || typeof d !== 'object') return 'Die Datei enthält kein gültiges JSON-Objekt.';
  if (d.format !== 'werkbank-scanner') return 'Das ist keine Sicherung des Werkbank-Scanners.';
  if (d.version !== 1) return `Unbekannte Version der Sicherung (${String(d.version)}).`;
  if (!Array.isArray(d.auftraege) || !Array.isArray(d.kunden) || !Array.isArray(d.fotos)) return 'Die Sicherung ist unvollständig.';
  if (d.auftraege.some((a) => !a || typeof a.id !== 'string')) return 'Mindestens ein Auftrag hat keine Auftragsnummer.';
  return null;
}

/**
 * Sicherung einspielen. ALLE vorhandenen Daten werden ersetzt.
 * Läuft in einer einzigen Transaktion: Entweder alles klappt oder nichts.
 */
export async function importieren(s: Sicherung): Promise<void> {
  const fehler = sicherungPruefen(s);
  if (fehler) throw new Error(fehler);
  await transaktion(['auftraege', 'kunden', 'fotos', 'meta'], 'readwrite', (tx) => {
    const [auf, kun, fot, met] = ['auftraege', 'kunden', 'fotos', 'meta'].map((n) => tx.objectStore(n));
    auf.clear(); kun.clear(); fot.clear();
    s.auftraege.forEach((a) => auf.put(a));
    s.kunden.forEach((k) => kun.put(k));
    s.fotos.forEach((f) => fot.put(f));
    met.put(s.stammdaten ?? standardKopie(), 'stammdaten');
  });
}

/** Datenbank komplett leeren (z. B. vor dem Neuladen der Demo-Daten). */
export async function allesLoeschen(): Promise<void> {
  await transaktion(['auftraege', 'kunden', 'fotos', 'meta'], 'readwrite', (tx) => {
    ['auftraege', 'kunden', 'fotos', 'meta'].forEach((n) => tx.objectStore(n).clear());
  });
}

/* ---------------- Erststart ---------------- */

/**
 * Beim allerersten Start (leere Datenbank) die Demo-Daten einspielen,
 * damit man die App sofort ausprobieren kann.
 * Gibt true zurück, wenn Demo-Daten geladen wurden.
 */
export async function demoLadenWennLeer(sd: Stammdaten, erzeugen: (sd: Stammdaten) => { kunden: Kunde[]; auftraege: Auftrag[]; fotos: Foto[] }): Promise<boolean> {
  const schonGestartet = await metaLesen<boolean>('initialisiert');
  if (schonGestartet) return false;
  await demoEinspielen(sd, erzeugen);
  return true;
}

/** Demo-Daten einspielen (ersetzt Aufträge, Kunden und Fotos). */
export async function demoEinspielen(sd: Stammdaten, erzeugen: (sd: Stammdaten) => { kunden: Kunde[]; auftraege: Auftrag[]; fotos: Foto[] }) {
  const demo = erzeugen(sd);
  await transaktion(['auftraege', 'kunden', 'fotos', 'meta'], 'readwrite', (tx) => {
    const [auf, kun, fot] = ['auftraege', 'kunden', 'fotos'].map((n) => tx.objectStore(n));
    auf.clear(); kun.clear(); fot.clear();
    demo.auftraege.forEach((a) => auf.put(a));
    demo.kunden.forEach((k) => kun.put(k));
    demo.fotos.forEach((f) => fot.put(f));
    tx.objectStore('meta').put(true, 'initialisiert');
  });
}
