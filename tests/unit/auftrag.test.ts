import { beforeEach, describe, expect, it } from 'vitest';
import { standardKopie } from '../../src/data/stammdaten';
import type { Auftrag } from '../../src/data/typen';
import {
  arbeitswert, aufgabenFuer, fehlendeTeile, filtern, garantieEnde, istUeberfaellig, kvAbweichung, leererAuftrag,
  naechsteNummer, naechsterStatus, nummerAusText, qrLink, schritteErzeugen, schrittUmschalten, statusSetzen,
  teilMelden, teilWeiter, timerStarten, timerStoppen, zeitSumme,
} from '../../src/logik/auftrag';

const sd = standardKopie();
const JETZT = new Date(2026, 11, 1, 10, 0);
let a: Auftrag;

beforeEach(() => {
  a = leererAuftrag('W-2026-0001', sd, 'Knut', JETZT);
});

describe('Auftragsnummer', () => {
  it('zählt pro Jahr hoch', () => {
    expect(naechsteNummer([], 'W', JETZT)).toBe('W-2026-0001');
    expect(naechsteNummer(['W-2026-0001', 'W-2026-0009', 'W-2025-0040'], 'W', JETZT)).toBe('W-2026-0010');
  });
  it('liest Nummern aus QR-Inhalt und Eingabe', () => {
    const ids = ['W-2025-0007', 'W-2026-0007', 'W-2026-0012'];
    expect(nummerAusText('https://x.github.io/werkstatt-scanner/#/a/W-2026-0012', ids)).toBe('W-2026-0012');
    expect(nummerAusText('w-2026-0007', ids)).toBe('W-2026-0007');
    expect(nummerAusText('7', ids)).toBe('W-2026-0007'); // neuestes Jahr gewinnt
    expect(nummerAusText('0012', ids)).toBe('W-2026-0012');
    expect(nummerAusText('99', ids)).toBeNull();
    expect(nummerAusText('Hallo', ids)).toBeNull();
  });
  it('baut den QR-Link aus der aktuellen Adresse', () => {
    expect(qrLink('https://x.github.io/werkstatt-scanner/#/liste', 'W-2026-0003')).toBe('https://x.github.io/werkstatt-scanner/#/a/W-2026-0003');
  });
});

describe('Arbeitsschritte', () => {
  it('erzeugt die Checkliste aus den Leistungen', () => {
    const s = schritteErzeugen(['vollrevision', 'polieren'], sd);
    expect(s.map((x) => x.text)).toEqual([
      'Zerlegen', 'Reinigen', 'Teile prüfen', 'Ölen', 'Montage', 'Regulieren', 'Dichtigkeit',
      'Band demontieren', 'Schleifen', 'Polieren', 'Ultraschall', 'Montage',
    ]);
  });
  it('behält Häkchen, wenn Leistungen ergänzt werden', () => {
    a.leistungen = ['vollrevision'];
    a.schritte = schritteErzeugen(a.leistungen, sd);
    schrittUmschalten(a, a.schritte[0].id, 'Knut', JETZT);
    const neu = schritteErzeugen(['vollrevision', 'glas'], sd, a.schritte);
    expect(neu[0].erledigt?.von).toBe('Knut');
    expect(neu.some((x) => x.leistungId === 'glas')).toBe(true);
  });
  it('Abhaken speichert Zeitstempel und Person, zweiter Tipp nimmt es zurück', () => {
    a.schritte = schritteErzeugen(['batterie'], sd);
    schrittUmschalten(a, a.schritte[1].id, 'David', JETZT);
    expect(a.schritte[1].erledigt).toEqual({ am: JETZT.toISOString(), von: 'David' });
    schrittUmschalten(a, a.schritte[1].id, 'David', JETZT);
    expect(a.schritte[1].erledigt).toBeUndefined();
  });
});

describe('Status-Workflow', () => {
  it('schlägt den nächsten sinnvollen Status vor', () => {
    a.leistungen = ['polieren'];
    a.status = 'freigegeben';
    // keine fehlenden Teile, keine Werk-Leistung → direkt Optik
    expect(naechsterStatus(a, sd)).toBe('optik');
    a.leistungen = ['vollrevision'];
    expect(naechsterStatus(a, sd)).toBe('revision');
    a.status = 'revision';
    expect(naechsterStatus(a, sd)).toBe('regulierung'); // Optik übersprungen
  });
  it('wartet auf Ersatzteile nur, wenn Teile fehlen', () => {
    a.leistungen = ['vollrevision'];
    a.status = 'freigegeben';
    teilMelden(a, { bezeichnung: 'Zugfeder' }, 'Knut', sd, JETZT);
    expect(a.status).toBe('warten_teile');
    expect(a.verlauf.at(-1)?.text).toContain('Ersatzteil fehlt: Zugfeder');
    expect(naechsterStatus(a, sd)).toBe('revision');
  });
  it('Pausiert kehrt zum vorherigen Status zurück', () => {
    statusSetzen(a, 'revision', 'Knut', sd, JETZT);
    statusSetzen(a, 'pausiert', 'Knut', sd, JETZT);
    expect(naechsterStatus(a, sd)).toBe('revision');
  });
  it('Abgelehnt führt zur Rücksendung, Abgeschlossen hat keinen Nachfolger', () => {
    a.status = 'abgelehnt';
    expect(naechsterStatus(a, sd)).toBe('fertig');
    a.status = 'abgeschlossen';
    expect(naechsterStatus(a, sd)).toBeNull();
  });
  it('protokolliert jeden Wechsel mit Person und Zeit', () => {
    statusSetzen(a, 'befundung', 'David', sd, JETZT);
    expect(a.verlauf.at(-1)).toMatchObject({ von: 'David', status: 'befundung', am: JETZT.toISOString() });
    expect(a.verlauf.at(-1)?.text).toBe('Status: Eingegangen / Annahme → Befundung / Diagnose');
  });
});

describe('Termine und Aufgaben', () => {
  it('erkennt überfällige Aufträge, aber nicht fertige', () => {
    a.deadline = '2026-11-30';
    expect(istUeberfaellig(a, sd, JETZT)).toBe(true);
    a.status = 'fertig';
    expect(istUeberfaellig(a, sd, JETZT)).toBe(false);
    a.status = 'revision';
    a.deadline = '2026-12-01';
    expect(istUeberfaellig(a, sd, JETZT)).toBe(false); // heute fällig ist noch nicht überfällig
  });
  it('„Meine Aufgaben“: nur eigene, offene Arbeit, Überfällige zuerst', () => {
    const mk = (id: string, p: Partial<Auftrag>) => Object.assign(leererAuftrag(id, sd, 'Knut', JETZT), p);
    const liste = [
      mk('W-2026-0001', { status: 'revision', deadline: '2026-12-10' }),
      mk('W-2026-0002', { status: 'revision', deadline: '2026-11-20' }),
      mk('W-2026-0003', { status: 'revision', zustaendig: 'David' }),
      mk('W-2026-0004', { status: 'warten_freigabe' }),
      mk('W-2026-0005', { status: 'abgeschlossen' }),
      mk('W-2026-0006', { status: 'befundung', prioritaet: 'Express', deadline: '2026-12-20' }),
    ];
    expect(aufgabenFuer(liste, 'Knut', sd, JETZT).map((x) => x.id)).toEqual(['W-2026-0002', 'W-2026-0006', 'W-2026-0001']);
  });
});

describe('Zeiterfassung', () => {
  it('summiert Buchungen und berechnet den Arbeitswert', () => {
    timerStarten(a, 'Knut', new Date(2026, 11, 1, 8, 0));
    timerStarten(a, 'Knut', new Date(2026, 11, 1, 8, 30)); // zweiter Start ignoriert
    timerStoppen(a, new Date(2026, 11, 1, 9, 30));
    timerStarten(a, 'David', new Date(2026, 11, 1, 10, 0));
    expect(a.zeiten).toHaveLength(2);
    const jetzt = new Date(2026, 11, 1, 10, 30);
    expect(zeitSumme(a, jetzt)).toBe(120 * 60000);
    expect(zeitSumme(a, jetzt, 'David')).toBe(30 * 60000);
    expect(arbeitswert(zeitSumme(a, jetzt), 75)).toBe(150);
  });
});

describe('Ersatzteile, Kosten, Garantie', () => {
  it('Teile durchlaufen benötigt → bestellt → geliefert → verbaut', () => {
    const t = teilMelden(a, { bezeichnung: 'Glas' }, 'Knut', sd, JETZT);
    expect(fehlendeTeile([a])).toHaveLength(1);
    teilWeiter(t, JETZT);
    expect(t).toMatchObject({ status: 'bestellt', bestelltAm: '2026-12-01' });
    teilWeiter(t, JETZT);
    expect(t.status).toBe('geliefert');
    expect(fehlendeTeile([a])).toHaveLength(0);
    teilWeiter(t); teilWeiter(t);
    expect(t.status).toBe('verbaut');
  });
  it('Abweichung KV ↔ Endbetrag und Garantie-Ende', () => {
    a.kvBetrag = 450; a.endbetrag = 485;
    expect(kvAbweichung(a)).toBe(35);
    expect(garantieEnde(a, 24)).toBeNull();
    a.abgeschlossenAm = new Date(2026, 0, 15, 12).toISOString();
    expect(garantieEnde(a, 24)).toBe('2028-01-15');
    a.garantieMonate = 6;
    expect(garantieEnde(a, 24)).toBe('2026-07-15');
  });
});

describe('Suche und Filter', () => {
  it('findet über Kunde, Marke, Referenz, Seriennummer und Kommission', () => {
    const k = new Map([['k1', { id: 'k1', typ: 'Juwelier', name: 'Juwelier Test' }]]);
    const x = Object.assign(leererAuftrag('W-2026-0001', sd, 'Knut', JETZT), {
      kundeId: 'k1', kommissionsNr: 'FM-1', uhr: { typ: 'Armbanduhr', marke: 'Rolex', modell: 'Datejust', referenz: '16233', seriennummer: 'DEMO-X', komplikationen: [] },
    });
    const y = Object.assign(leererAuftrag('W-2026-0002', sd, 'David', JETZT), { uhr: { typ: 'Armbanduhr', marke: 'Omega', modell: 'Speedmaster', komplikationen: [] }, prioritaet: 'Eilig' });
    const alle = [x, y];
    expect(filtern(alle, { text: 'juwelier datejust' }, k, sd)).toEqual([x]);
    expect(filtern(alle, { text: '16233' }, k, sd)).toEqual([x]);
    expect(filtern(alle, { text: 'demo-x' }, k, sd)).toEqual([x]);
    expect(filtern(alle, { text: 'fm-1' }, k, sd)).toEqual([x]);
    expect(filtern(alle, { person: 'David' }, k, sd)).toEqual([y]);
    expect(filtern(alle, { prioritaet: 'Eilig' }, k, sd)).toEqual([y]);
    expect(filtern(alle, { kundeId: 'k1' }, k, sd)).toEqual([x]);
    y.status = 'abgeschlossen';
    expect(filtern(alle, {}, k, sd)).toEqual([x]);
    expect(filtern(alle, { alle: true }, k, sd)).toHaveLength(2);
    expect(filtern(alle, { status: ['abgeschlossen'] }, k, sd)).toEqual([y]);
  });
});
