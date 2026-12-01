/**
 * Prüft, dass ein erzeugter QR-Code von jsQR (dem Scanner) wieder gelesen
 * wird – ohne Kamera: Wir malen den Code selbst als Pixelbild.
 */
import jsQR from 'jsqr';
import QRCode from 'qrcode';
import { describe, expect, it } from 'vitest';
import { nummerAusText, qrLink } from '../../src/logik/auftrag';

function alsPixel(text: string, modulGroesse = 6, rand = 4) {
  const qr = QRCode.create(text, { errorCorrectionLevel: 'M' });
  const n = qr.modules.size;
  const groesse = (n + rand * 2) * modulGroesse;
  const daten = new Uint8ClampedArray(groesse * groesse * 4).fill(255);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (!qr.modules.get(x, y)) continue;
    for (let dy = 0; dy < modulGroesse; dy++) for (let dx = 0; dx < modulGroesse; dx++) {
      const i = (((y + rand) * modulGroesse + dy) * groesse + (x + rand) * modulGroesse + dx) * 4;
      daten[i] = daten[i + 1] = daten[i + 2] = 0;
    }
  }
  return { daten, groesse };
}

describe('QR-Code: erzeugen → scannen → Auftrag finden', () => {
  it('liest den Link zurück und findet die Auftragsnummer', () => {
    const link = qrLink('https://beispiel.github.io/werkstatt-scanner/', 'W-2026-0017');
    const { daten, groesse } = alsPixel(link);
    const code = jsQR(daten, groesse, groesse);
    expect(code?.data).toBe(link);
    expect(nummerAusText(code!.data, ['W-2026-0017'])).toBe('W-2026-0017');
  });
});
