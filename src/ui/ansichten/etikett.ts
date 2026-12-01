/**
 * QR-ETIKETT für die Teilekiste
 * Vorschau + Herunterladen als PNG oder PDF, Teilen (iPhone: AirDrop,
 * Nachrichten …) und Drucken.
 */
import { alleKunden, auftragLaden } from '../../data/db';
import { seitenKopf } from '../bausteine';
import { h, herunterladen, meldung } from '../dom';
import { canvasAlsBlob, etikettCanvas, etikettenPdf, linkFuer } from '../qr';

export async function etikettAnsicht(ziel: HTMLElement, id: string) {
  const a = await auftragLaden(id);
  if (!a) {
    ziel.replaceChildren(seitenKopf('Etikett', '#/'), h('p', { class: 'leer' }, 'Auftrag nicht gefunden.'));
    return;
  }
  const kunde = (await alleKunden()).find((k) => k.id === a.kundeId);
  const canvas = await etikettCanvas(a, kunde);
  const bild = h('img', { class: 'etikett-bild', src: canvas.toDataURL('image/png'), alt: `QR-Etikett ${a.id}`, 'data-testid': 'etikett' });
  const istNeu = location.hash.includes('neu=1');
  const dateiname = `Etikett_${a.id}`;

  const teilen = async () => {
    const datei = new File([await canvasAlsBlob(canvas)], `${dateiname}.png`, { type: 'image/png' });
    if (navigator.canShare?.({ files: [datei] })) {
      await navigator.share({ files: [datei], title: `QR-Etikett ${a.id}` }).catch(() => {});
    } else {
      herunterladen(`${dateiname}.png`, datei);
      meldung('Teilen wird hier nicht unterstützt – PNG wurde heruntergeladen.');
    }
  };

  ziel.replaceChildren(
    seitenKopf('QR-Etikett', `#/a/${encodeURIComponent(a.id)}`),
    ...(istNeu ? [h('p', { class: 'erfolg' }, `✓ Auftrag ${a.id} angelegt. Etikett jetzt drucken und auf die Kiste kleben.`)] : []),
    h('div', { class: 'etikett-rahmen druckbereich' }, bild),
    h('p', { class: 'klein mittig' }, 'Der QR-Code enthält den Link ', h('code', {}, linkFuer(a.id)), '. Auch die normale Handykamera öffnet damit direkt den Auftrag.'),
    h('div', { class: 'knopf-raster' },
      h('button', { class: 'knopf primaer', onclick: () => window.print() }, '🖨 Drucken'),
      h('button', { class: 'knopf sekundaer', onclick: teilen }, '↗ Teilen'),
      h('button', { class: 'knopf sekundaer', onclick: async () => herunterladen(`${dateiname}.png`, await canvasAlsBlob(canvas)) }, 'PNG speichern'),
      h('button', { class: 'knopf sekundaer', onclick: async () => herunterladen(`${dateiname}.pdf`, await etikettenPdf([canvas])) }, 'PDF speichern')),
    h('a', { class: 'knopf sekundaer breit', href: `#/a/${encodeURIComponent(a.id)}` }, 'Zur Auftragskarte'),
  );
}
