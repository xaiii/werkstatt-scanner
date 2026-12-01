import { describe, expect, it } from 'vitest';
import { demoErzeugen } from '../../src/data/demo';
import { standardKopie } from '../../src/data/stammdaten';
import { istUeberfaellig } from '../../src/logik/auftrag';

const sd = standardKopie();
const heute = new Date(2026, 11, 1, 12);
const demo = demoErzeugen(sd, heute);

describe('Demo-Daten', () => {
  it('enthalten 25 Aufträge mit eindeutigen Nummern', () => {
    expect(demo.auftraege).toHaveLength(25);
    expect(new Set(demo.auftraege.map((a) => a.id)).size).toBe(25);
    expect(demo.auftraege[0].id).toBe('W-2026-0001');
  });
  it('decken alle Hauptstatus und die geforderten Sonderfälle ab', () => {
    const status = new Set(demo.auftraege.map((a) => a.status));
    for (const s of sd.status.filter((x) => !x.sonder)) expect(status, s.id).toContain(s.id);
    expect(status).toContain('reklamation'); // Garantiefall
    expect(demo.auftraege.filter((a) => istUeberfaellig(a, sd, heute))).toHaveLength(2);
    expect(demo.auftraege.some((a) => a.uhr.typ === 'Standuhr')).toBe(true);
  });
  it('haben mehrere Feinart-MERS-Aufträge in 2–3 Sammellieferungen', () => {
    const fm = demo.auftraege.filter((a) => a.kundeId === 'k-feinart');
    expect(fm.length).toBeGreaterThanOrEqual(8);
    expect(fm.every((a) => a.kommissionsNr?.startsWith('FM-'))).toBe(true);
    const chargen = new Set(fm.map((a) => a.charge));
    expect(chargen.size).toBeGreaterThanOrEqual(2);
    expect(chargen.size).toBeLessThanOrEqual(3);
  });
  it('verwenden nur Fantasie-Telefonnummern und Demo-Seriennummern', () => {
    expect(demo.kunden.every((k) => !k.telefon || k.telefon.includes('555'))).toBe(true);
    expect(demo.auftraege.every((a) => !a.uhr.seriennummer || a.uhr.seriennummer.startsWith('DEMO-'))).toBe(true);
  });
  it('verknüpfen Fotos und Kunden korrekt', () => {
    const ids = new Set(demo.auftraege.map((a) => a.id));
    expect(demo.fotos.every((f) => ids.has(f.auftragId))).toBe(true);
    const kunden = new Set(demo.kunden.map((k) => k.id));
    expect(demo.auftraege.every((a) => kunden.has(a.kundeId))).toBe(true);
    expect(demo.fotos.some((f) => f.kategorie === 'Vorher')).toBe(true);
    expect(demo.fotos.some((f) => f.kategorie === 'Nachher')).toBe(true);
  });
});
