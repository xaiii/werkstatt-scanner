/**
 * ROUTER (Seitennavigation)
 * -------------------------
 * Die App hat nur EINE HTML-Seite. Welche Ansicht gezeigt wird, steht im
 * „Hash“ der Adresse, z. B. …/#/a/W-2026-0007. Ändert sich der Hash,
 * zeichnen wir die passende Ansicht neu. Vorteil: Funktioniert auf GitHub
 * Pages ohne Server-Konfiguration, und QR-Codes können direkt auf einen
 * Auftrag zeigen.
 */

export type Ansicht = (ziel: HTMLElement, ...parameter: string[]) => Promise<void> | void;

interface Route {
  muster: RegExp;
  ansicht: Ansicht;
  /** Welcher Knopf der unteren Navigation leuchtet. */
  nav: string;
}

const routen: Route[] = [];
let aufraeumer: (() => void)[] = [];

export function route(muster: RegExp, ansicht: Ansicht, nav = '') {
  routen.push({ muster, ansicht, nav });
}

/** Ansichten können hier Aufräumarbeiten anmelden (Timer stoppen, Kamera aus …). */
export function beimVerlassen(fn: () => void) {
  aufraeumer.push(fn);
}

export async function navigieren(ziel: HTMLElement) {
  aufraeumer.forEach((fn) => fn());
  aufraeumer = [];

  const pfad = location.hash.replace(/^#/, '') || '/';
  const treffer = routen.find((r) => r.muster.test(pfad)) ?? routen[0];
  const parameter = (pfad.match(treffer.muster) ?? []).slice(1).map(decodeURIComponent);

  document.querySelectorAll<HTMLElement>('.nav-knopf').forEach((k) => {
    const aktiv = k.dataset.nav === treffer.nav;
    k.classList.toggle('aktiv', aktiv);
    if (aktiv) k.setAttribute('aria-current', 'page');
    else k.removeAttribute('aria-current');
  });

  // Jede Navigation bekommt einen frischen Container. Falls eine alte
  // Ansicht noch etwas nachlädt (z. B. nach dem Speichern), schreibt sie in
  // ihren alten, nicht mehr sichtbaren Container – und überschreibt nicht
  // versehentlich die neue Seite.
  const seite = document.createElement('div');
  seite.className = 'seite';
  ziel.replaceChildren(seite);
  ziel.setAttribute('aria-busy', 'true');
  try {
    await treffer.ansicht(seite, ...parameter);
  } catch (e) {
    console.error(e);
    seite.replaceChildren(Object.assign(document.createElement('p'), { className: 'leer', textContent: `Fehler: ${(e as Error).message}` }));
  }
  ziel.removeAttribute('aria-busy');
}
