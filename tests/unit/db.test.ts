import { beforeEach, describe, expect, it } from 'vitest';
import {
  alleAuftraege, allesLoeschen, auftragLaden, auftragSpeichern, demoLadenWennLeer, exportieren, fotosZu, importieren,
  sicherungPruefen, stammdatenLaden, stammdatenSpeichern,
} from '../../src/data/db';
import { demoErzeugen } from '../../src/data/demo';

// Demo-Nummern hängen vom aktuellen Jahr ab
const J = new Date().getFullYear();

beforeEach(async () => {
  await allesLoeschen();
});

describe('Datenbank (IndexedDB)', () => {
  it('legt beim ersten Start Stammdaten und Demo-Daten an – aber nur einmal', async () => {
    const sd = await stammdatenLaden();
    expect(sd.mitarbeiter).toEqual(['Knut', 'David']);
    expect(await demoLadenWennLeer(sd, (s) => demoErzeugen(s))).toBe(true);
    expect(await alleAuftraege()).toHaveLength(25);
    expect(await demoLadenWennLeer(sd, (s) => demoErzeugen(s))).toBe(false);
  });

  it('speichert Änderungen an Aufträgen und Stammdaten', async () => {
    const sd = await stammdatenLaden();
    await demoLadenWennLeer(sd, (s) => demoErzeugen(s));
    const a = (await auftragLaden(`W-${J}-0001`))!;
    a.interneNotiz = 'Test';
    await auftragSpeichern(a);
    expect((await auftragLaden(`W-${J}-0001`))?.interneNotiz).toBe('Test');

    sd.stundensatz = 82.5;
    sd.leistungen[0].preis = 499;
    await stammdatenSpeichern(sd);
    const neu = await stammdatenLaden();
    expect(neu.stundensatz).toBe(82.5);
    expect(neu.leistungen[0].preis).toBe(499);
  });

  it('Export und Import ergeben wieder denselben Datenbestand', async () => {
    const sd = await stammdatenLaden();
    await demoLadenWennLeer(sd, (s) => demoErzeugen(s));
    const sicherung = JSON.parse(JSON.stringify(await exportieren()));
    expect(sicherungPruefen(sicherung)).toBeNull();
    const fotoAnzahl = sicherung.fotos.length;

    await allesLoeschen();
    expect(await alleAuftraege()).toHaveLength(0);
    await importieren(sicherung);
    expect(await alleAuftraege()).toHaveLength(25);
    expect((await fotosZu(`W-${J}-0003`)).length).toBeGreaterThan(0);
    expect((await exportieren()).fotos).toHaveLength(fotoAnzahl);
  });

  it('lehnt fremde oder kaputte Dateien ab', async () => {
    expect(sicherungPruefen(null)).toMatch(/kein gültiges/);
    expect(sicherungPruefen({ format: 'anderes' })).toMatch(/keine Sicherung/);
    expect(sicherungPruefen({ format: 'werkbank-scanner', version: 2 })).toMatch(/Version/);
    expect(sicherungPruefen({ format: 'werkbank-scanner', version: 1, auftraege: [] })).toMatch(/unvollständig/);
    await expect(importieren({ format: 'x' } as never)).rejects.toThrow();
  });
});
