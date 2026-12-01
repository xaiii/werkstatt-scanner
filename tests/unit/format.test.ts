import { describe, expect, it } from 'vitest';
import { datum, datumZeit, dauer, euro, stoppuhr, tagePlus, zahl, zahlLesen } from '../../src/logik/format';

describe('Formatierung (deutsch)', () => {
  it('Datum als TT.MM.JJJJ', () => {
    expect(datum('2026-03-07')).toBe('07.03.2026');
    expect(datum(new Date(2026, 11, 1, 23, 59))).toBe('01.12.2026');
    expect(datum(undefined)).toBe('–');
  });
  it('Datum mit Uhrzeit', () => {
    expect(datumZeit(new Date(2026, 0, 5, 8, 3))).toBe('05.01.2026, 08:03');
  });
  it('Beträge in € mit Komma und Tausenderpunkt', () => {
    expect(euro(1234.5)).toBe('1.234,50 €');
    expect(euro(0)).toBe('0,00 €');
    expect(euro(undefined)).toBe('–');
  });
  it('Dauer und Stoppuhr', () => {
    expect(dauer(125 * 60000)).toBe('2:05 h');
    expect(stoppuhr(3723000)).toBe('01:02:03');
  });
  it('Zahlen mit Komma lesen und schreiben', () => {
    expect(zahlLesen('-2,5')).toBe(-2.5);
    expect(zahlLesen(' 10 ')).toBe(10);
    expect(zahlLesen('')).toBeNull();
    expect(zahlLesen('abc')).toBeNull();
    expect(zahl(2.5, true)).toBe('+2,5');
    expect(zahl(-3, true)).toBe('-3');
  });
  it('Tage addieren', () => {
    expect(tagePlus(3, new Date(2026, 11, 30))).toBe('2027-01-02');
  });
});
