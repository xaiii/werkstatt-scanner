/**
 * GEMEINSAMER ZUSTAND DER APP
 * Hier liegen Dinge, die viele Ansichten brauchen: die Stammdaten und die
 * Person, die gerade am Handy arbeitet (Knut oder David).
 */
import type { Stammdaten } from '../data/stammdaten';
import type { Kunde } from '../data/typen';
import { alleKunden } from '../data/db';

export const zustand = {
  sd: null as unknown as Stammdaten,
  person: 'Knut',
  /** Merkt sich, ob gerade eine Liste mit Filtern offen war (für „Zurück“). */
  letzteListe: '#/liste',
};

const PERSON_SCHLUESSEL = 'werkbank-person';

/** Die aktive Person wird pro Gerät gemerkt (localStorage). */
export function personLaden() {
  try {
    const p = localStorage.getItem(PERSON_SCHLUESSEL);
    if (p && zustand.sd.mitarbeiter.includes(p)) zustand.person = p;
    else zustand.person = zustand.sd.mitarbeiter[0] ?? 'Werkstatt';
  } catch {
    zustand.person = zustand.sd.mitarbeiter[0] ?? 'Werkstatt';
  }
}

export function personSetzen(p: string) {
  zustand.person = p;
  try { localStorage.setItem(PERSON_SCHLUESSEL, p); } catch { /* privater Modus – egal */ }
}

/** Kunden als Map (id → Kunde) für schnelles Nachschlagen. */
export async function kundenMap(): Promise<Map<string, Kunde>> {
  return new Map((await alleKunden()).map((k) => [k.id, k]));
}

export function kundenName(k?: Kunde): string {
  if (!k) return 'Unbekannter Kunde';
  return k.name;
}
