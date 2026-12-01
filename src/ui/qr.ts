/**
 * QR-CODES ERZEUGEN UND ETIKETTEN BAUEN
 * -------------------------------------
 * Bibliothek „qrcode“ (MIT-Lizenz) erzeugt den Code.
 * Der QR-Code enthält einen Link wie
 *   https://<name>.github.io/werkstatt-scanner/#/a/W-2026-0007
 * So öffnet sogar die normale iPhone-Kamera direkt den Auftrag.
 */
import QRCode from 'qrcode';
import type { Auftrag, Kunde } from '../data/typen';
import { qrLink } from '../logik/auftrag';
import { datum } from '../logik/format';

/** Link zur App, wie sie gerade aufgerufen wurde (lokal oder GitHub Pages). */
export function appBasisUrl(): string {
  return location.href.split('#')[0];
}

export function linkFuer(auftragId: string): string {
  return qrLink(appBasisUrl(), auftragId);
}

/** QR-Code als PNG-Data-URL. */
export function qrDataUrl(text: string, breite = 300): Promise<string> {
  return QRCode.toDataURL(text, { width: breite, margin: 1, errorCorrectionLevel: 'M', color: { dark: '#1d1d1f', light: '#ffffff' } });
}

/**
 * Etikett für die Teilekiste als Canvas zeichnen (62 × 40 mm Format,
 * passend für gängige Etikettendrucker). Links QR-Code, rechts Text.
 */
export async function etikettCanvas(a: Auftrag, kunde?: Kunde): Promise<HTMLCanvasElement> {
  const B = 744, H = 480; // 62 × 40 mm bei 300 dpi
  const c = document.createElement('canvas');
  c.width = B; c.height = H;
  const g = c.getContext('2d')!;
  g.fillStyle = '#fff';
  g.fillRect(0, 0, B, H);

  const qrBild = await bildLaden(await qrDataUrl(linkFuer(a.id), 420));
  g.drawImage(qrBild, 24, 30, 420, 420);

  const x = 464;
  g.fillStyle = '#1d1d1f';
  g.font = 'bold 50px Georgia, serif';
  // Nummer zweizeilig: oben „W-2026“, darunter groß die laufende Nummer
  g.fillText(a.id.split('-').slice(0, -1).join('-'), x, 92);
  g.font = 'bold 78px Georgia, serif';
  g.fillText(a.id.split('-').pop() ?? '', x, 172);
  g.font = '30px system-ui, sans-serif';
  zeilen(g, `${a.uhr.marke} ${a.uhr.modell}`, x, 228, B - x - 20, 36, 2);
  g.fillStyle = '#555';
  g.font = '26px system-ui, sans-serif';
  const infos = [
    kunde ? kunde.name : '',
    a.kommissionsNr ? `Komm. ${a.kommissionsNr}` : '',
    a.kistenNr ? `Kiste ${a.kistenNr}` : '',
    a.deadline ? `Termin ${datum(a.deadline)}` : '',
  ].filter(Boolean);
  infos.slice(0, 4).forEach((t, i) => g.fillText(kuerzen(g, t, B - x - 20), x, 320 + i * 34));
  return c;
}

function zeilen(g: CanvasRenderingContext2D, text: string, x: number, y: number, breite: number, abstand: number, max: number) {
  const woerter = text.split(' ');
  let zeile = '';
  let n = 0;
  for (const w of woerter) {
    const test = zeile ? `${zeile} ${w}` : w;
    if (g.measureText(test).width > breite && zeile) {
      g.fillText(zeile, x, y + n * abstand);
      zeile = w;
      if (++n >= max) return;
    } else zeile = test;
  }
  if (n < max) g.fillText(kuerzen(g, zeile, breite), x, y + n * abstand);
}

function kuerzen(g: CanvasRenderingContext2D, t: string, breite: number) {
  if (g.measureText(t).width <= breite) return t;
  while (t.length > 1 && g.measureText(t + '…').width > breite) t = t.slice(0, -1);
  return t + '…';
}

function bildLaden(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

export function canvasAlsBlob(c: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve) => c.toBlob((b) => resolve(b!), 'image/png'));
}

/**
 * Etikett(en) als PDF. jsPDF wird erst bei Bedarf nachgeladen
 * („dynamischer Import“), damit der App-Start schnell bleibt.
 */
export async function etikettenPdf(canvasListe: HTMLCanvasElement[]): Promise<Blob> {
  const { jsPDF } = await import('jspdf');
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: [62, 40] });
  canvasListe.forEach((c, i) => {
    if (i > 0) pdf.addPage([62, 40], 'landscape');
    pdf.addImage(c.toDataURL('image/png'), 'PNG', 0, 0, 62, 40);
  });
  return pdf.output('blob');
}
