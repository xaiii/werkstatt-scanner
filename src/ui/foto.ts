/**
 * FOTOS AUFNEHMEN
 * ---------------
 * Ein <input type="file" accept="image/*" capture="environment"> öffnet auf
 * dem Handy direkt die Kamera (auf dem Desktop einen Dateidialog).
 * Das Foto wird verkleinert (max. 1600 px) und als JPEG gespeichert, damit
 * die Datenbank nicht zu groß wird.
 */
import { fotoSpeichern } from '../data/db';
import type { Foto } from '../data/typen';
import { neueId } from '../logik/auftrag';

const MAX_KANTE = 1600;

/** Öffnet Kamera/Dateiauswahl und liefert die gewählten Dateien. */
export function fotoWaehlen(mehrere = false): Promise<File[]> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.setAttribute('capture', 'environment');
    input.multiple = mehrere;
    input.style.display = 'none';
    input.addEventListener('change', () => {
      resolve([...(input.files ?? [])]);
      input.remove();
    });
    document.body.appendChild(input);
    input.click();
  });
}

/** Bilddatei verkleinern und als Data-URL (JPEG) zurückgeben. */
export async function verkleinern(datei: Blob): Promise<string> {
  const url = URL.createObjectURL(datei);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error('Bild konnte nicht gelesen werden'));
      i.src = url;
    });
    const faktor = Math.min(1, MAX_KANTE / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * faktor);
    c.height = Math.round(img.naturalHeight * faktor);
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.82);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Datei als Foto zu einem Auftrag speichern. */
export async function fotoAblegen(datei: Blob, auftragId: string, kategorie: string, person: string): Promise<Foto> {
  const foto: Foto = {
    id: neueId('f'),
    auftragId,
    kategorie,
    daten: await verkleinern(datei),
    am: new Date().toISOString(),
    von: person,
  };
  await fotoSpeichern(foto);
  return foto;
}
