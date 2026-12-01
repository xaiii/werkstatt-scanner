/**
 * FORMATIERUNG
 * Alle Ausgaben in deutscher Schreibweise:
 * Datum TT.MM.JJJJ, Beträge „1.234,50 €“, Zeiten „2:05 h“.
 */

const zweistellig = (n: number) => String(n).padStart(2, '0');

/** ISO-Datum oder Date → „01.12.2026“. Leere Werte → „–“. */
export function datum(wert?: string | Date | null): string {
  if (!wert) return '–';
  // Reine Datumswerte (JJJJ-MM-TT) ohne Zeitzonen-Verschiebung lesen
  if (typeof wert === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(wert)) {
    const [j, m, t] = wert.split('-');
    return `${t}.${m}.${j}`;
  }
  const d = new Date(wert);
  if (Number.isNaN(d.getTime())) return '–';
  return `${zweistellig(d.getDate())}.${zweistellig(d.getMonth() + 1)}.${d.getFullYear()}`;
}

/** „01.12.2026, 14:05“ */
export function datumZeit(wert?: string | Date | null): string {
  if (!wert) return '–';
  const d = new Date(wert);
  if (Number.isNaN(d.getTime())) return '–';
  return `${datum(d)}, ${zweistellig(d.getHours())}:${zweistellig(d.getMinutes())}`;
}

const euroFormat = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });

/** 1234.5 → „1.234,50 €“ */
export function euro(betrag?: number | null): string {
  if (betrag === undefined || betrag === null || Number.isNaN(betrag)) return '–';
  // Intl setzt ein geschütztes Leerzeichen vor das €; für Tests vereinheitlichen
  return euroFormat.format(betrag).replace(/ /g, ' ');
}

/** Millisekunden → „2:05 h“ (Stunden:Minuten) */
export function dauer(ms: number): string {
  const minuten = Math.floor(ms / 60000);
  return `${Math.floor(minuten / 60)}:${zweistellig(minuten % 60)} h`;
}

/** Millisekunden → „01:02:03“ für die laufende Stoppuhr */
export function stoppuhr(ms: number): string {
  const s = Math.floor(ms / 1000);
  return `${zweistellig(Math.floor(s / 3600))}:${zweistellig(Math.floor((s % 3600) / 60))}:${zweistellig(s % 60)}`;
}

/** Deutsche Zahl mit Komma lesen: „-2,5“ → -2.5; leer → null */
export function zahlLesen(text: string): number | null {
  const t = text.trim().replace(/\s/g, '').replace(',', '.');
  if (t === '' || t === '-') return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

/** Zahl mit Komma ausgeben: 2.5 → „2,5“, mit Vorzeichen auf Wunsch. */
export function zahl(n?: number | null, vorzeichen = false): string {
  if (n === undefined || n === null) return '–';
  const s = String(n).replace('.', ',');
  return vorzeichen && n > 0 ? `+${s}` : s;
}

/** Heutiges Datum als JJJJ-MM-TT (lokale Zeit). */
export function heuteIso(jetzt = new Date()): string {
  return `${jetzt.getFullYear()}-${zweistellig(jetzt.getMonth() + 1)}-${zweistellig(jetzt.getDate())}`;
}

/** Datum um n Tage verschieben, Ergebnis JJJJ-MM-TT. */
export function tagePlus(n: number, von = new Date()): string {
  const d = new Date(von);
  d.setDate(d.getDate() + n);
  return heuteIso(d);
}
