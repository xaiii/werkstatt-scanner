/**
 * QR-SCANNER MIT DER HANDYKAMERA
 * ------------------------------
 * 1. Kamera über getUserMedia öffnen (funktioniert nur über HTTPS oder
 *    auf localhost – deshalb GitHub Pages).
 * 2. Jedes Videobild auf ein unsichtbares Canvas malen.
 * 3. Die Bibliothek jsQR (Apache-2.0) sucht darin nach einem QR-Code.
 *
 * Gibt eine Stopp-Funktion zurück, die die Kamera wieder ausschaltet.
 */
import jsQR from 'jsqr';

export interface ScanOptionen {
  video: HTMLVideoElement;
  /** Wird mit dem Text des QR-Codes aufgerufen. Rückgabe true = Scan beenden. */
  gefunden: (text: string) => boolean | Promise<boolean>;
  fehler: (meldung: string) => void;
}

export async function scannerStarten({ video, gefunden, fehler }: ScanOptionen): Promise<() => void> {
  if (!navigator.mediaDevices?.getUserMedia) {
    fehler('Dieser Browser erlaubt keinen Kamerazugriff. Die App muss über HTTPS geöffnet werden.');
    return () => {};
  }

  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: false,
    });
  } catch (e) {
    const name = (e as DOMException).name;
    fehler(name === 'NotAllowedError'
      ? 'Kamerazugriff wurde verweigert. Bitte in den Einstellungen erlauben oder die Nummer unten eintippen.'
      : 'Keine Kamera gefunden. Bitte die Auftragsnummer unten eintippen.');
    return () => {};
  }

  video.srcObject = stream;
  video.setAttribute('playsinline', ''); // iPhone: Video nicht im Vollbild öffnen
  video.muted = true;
  await video.play().catch(() => {});

  const canvas = document.createElement('canvas');
  const g = canvas.getContext('2d', { willReadFrequently: true })!;
  let aktiv = true;
  let beschaeftigt = false;

  const runde = async () => {
    if (!aktiv) return;
    if (!beschaeftigt && video.readyState === video.HAVE_ENOUGH_DATA) {
      // Für die Erkennung reicht ein verkleinertes Bild – spart Akku
      const faktor = Math.min(1, 640 / video.videoWidth);
      canvas.width = Math.round(video.videoWidth * faktor);
      canvas.height = Math.round(video.videoHeight * faktor);
      g.drawImage(video, 0, 0, canvas.width, canvas.height);
      const bild = g.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(bild.data, bild.width, bild.height, { inversionAttempts: 'dontInvert' });
      if (code?.data) {
        beschaeftigt = true;
        navigator.vibrate?.(60);
        const fertig = await gefunden(code.data);
        beschaeftigt = false;
        if (fertig) return stoppen();
      }
    }
    requestAnimationFrame(runde);
  };
  requestAnimationFrame(runde);

  function stoppen() {
    aktiv = false;
    stream.getTracks().forEach((t) => t.stop());
    video.srcObject = null;
  }
  return stoppen;
}
