/**
 * KLEINE DOM-HELFER
 * -----------------
 * Wir verwenden bewusst kein Framework (React, Vue …), damit man sieht,
 * wie eine Web-App „unter der Haube“ funktioniert.
 *
 * h('button', { class: 'gross', onclick: () => … }, 'Scannen')
 * erzeugt <button class="gross">Scannen</button> mit Klick-Funktion.
 */

type Kind = Node | string | number | null | undefined | false | Kind[];
type Attribute = Record<string, unknown>;

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Attribute = {}, ...kinder: Kind[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [name, wert] of Object.entries(attrs)) {
    if (wert === undefined || wert === null || wert === false) continue;
    if (name.startsWith('on') && typeof wert === 'function') {
      el.addEventListener(name.slice(2), wert as EventListener);
    } else if (name === 'style' && typeof wert === 'object') {
      // setProperty kann auch CSS-Variablen wie „--farbe“ setzen (Object.assign nicht)
      for (const [k, v] of Object.entries(wert as Record<string, string>)) {
        if (v === undefined || v === null || v === '') continue;
        if (k.startsWith('--')) el.style.setProperty(k, v);
        else (el.style as unknown as Record<string, string>)[k] = v;
      }
    } else if (name === 'value' && 'value' in el) {
      (el as HTMLInputElement).value = String(wert);
    } else if (name === 'checked' && 'checked' in el) {
      (el as HTMLInputElement).checked = Boolean(wert);
    } else if (wert === true) {
      el.setAttribute(name, '');
    } else {
      el.setAttribute(name, String(wert));
    }
  }
  anhaengen(el, kinder);
  return el;
}

function anhaengen(el: Node, kinder: Kind[]) {
  for (const k of kinder) {
    if (k === null || k === undefined || k === false) continue;
    if (Array.isArray(k)) anhaengen(el, k);
    else el.appendChild(typeof k === 'object' ? k : document.createTextNode(String(k)));
  }
}

/** Inhalt eines Elements komplett ersetzen. */
export function ersetzen(el: Element, ...kinder: Kind[]) {
  el.replaceChildren();
  anhaengen(el, kinder);
}

/** Kurze Rückmeldung unten am Bildschirm („Gespeichert“). */
export function meldung(text: string, art: 'ok' | 'fehler' = 'ok') {
  const box = document.getElementById('meldungen');
  if (!box) return;
  const m = h('div', { class: `meldung ${art}`, role: 'status' }, text);
  box.appendChild(m);
  setTimeout(() => m.classList.add('weg'), 2600);
  setTimeout(() => m.remove(), 3100);
}

/**
 * Untere Schublade („Bottom Sheet“) – auf dem Handy gut mit dem Daumen
 * erreichbar. Gibt eine Funktion zum Schließen zurück.
 */
export function schublade(titel: string, inhalt: (schliessen: () => void) => Kind): () => void {
  const hintergrund = h('div', { class: 'schublade-hintergrund' });
  const schliessen = () => {
    hintergrund.classList.add('zu');
    setTimeout(() => hintergrund.remove(), 180);
    document.removeEventListener('keydown', esc);
  };
  const esc = (e: KeyboardEvent) => e.key === 'Escape' && schliessen();
  const box = h('div', { class: 'schublade', role: 'dialog', 'aria-modal': 'true', 'aria-label': titel },
    h('div', { class: 'schublade-kopf' },
      h('h2', {}, titel),
      h('button', { class: 'icon-knopf', 'aria-label': 'Schließen', onclick: schliessen }, '✕')),
    h('div', { class: 'schublade-inhalt' }, inhalt(schliessen)));
  hintergrund.appendChild(box);
  hintergrund.addEventListener('click', (e) => e.target === hintergrund && schliessen());
  document.addEventListener('keydown', esc);
  document.body.appendChild(hintergrund);
  return schliessen;
}

/**
 * Auswahl-Chips (Mehrfach- oder Einfachauswahl). Gibt das Element und eine
 * Funktion zurück, die die aktuelle Auswahl liefert.
 */
export function chips(
  optionen: string[],
  gewaehlt: string[],
  /** pflicht = bei Einzelauswahl kann man nicht „nichts“ wählen */
  opts: { einzeln?: boolean; pflicht?: boolean; onchange?: (auswahl: string[]) => void; name?: string } = {},
) {
  const auswahl = new Set(gewaehlt);
  const box = h('div', { class: 'chips', role: 'group', 'aria-label': opts.name ?? '' });
  const zeichnen = () => {
    ersetzen(box, optionen.map((o) =>
      h('button', {
        type: 'button',
        class: `chip${auswahl.has(o) ? ' an' : ''}`,
        'aria-pressed': String(auswahl.has(o)),
        onclick: () => {
          if (auswahl.has(o)) {
            if (opts.pflicht && auswahl.size === 1) return;
            auswahl.delete(o);
          }
          else {
            if (opts.einzeln) auswahl.clear();
            auswahl.add(o);
          }
          zeichnen();
          opts.onchange?.([...auswahl]);
        },
      }, o)));
  };
  zeichnen();
  return { el: box, wert: () => [...auswahl] };
}

/** Formularfeld mit Beschriftung. */
export function feld(beschriftung: string, eingabe: HTMLElement, hinweis?: string) {
  return h('label', { class: 'feld' }, h('span', { class: 'feld-name' }, beschriftung), eingabe, hinweis ? h('small', {}, hinweis) : null);
}

/** <select> aus einer Liste. */
export function auswahl(optionen: (string | [string, string])[], wert = '', attrs: Attribute = {}) {
  return h('select', attrs, optionen.map((o) => {
    const [v, text] = Array.isArray(o) ? o : [o, o];
    return h('option', { value: v, selected: v === wert }, text);
  }));
}

/** Datei herunterladen (z. B. JSON-Sicherung, PNG-Etikett). */
export function herunterladen(dateiname: string, inhalt: Blob | string) {
  const url = typeof inhalt === 'string' ? inhalt : URL.createObjectURL(inhalt);
  const a = h('a', { href: url, download: dateiname });
  document.body.appendChild(a);
  a.click();
  a.remove();
  if (typeof inhalt !== 'string') setTimeout(() => URL.revokeObjectURL(url), 2000);
}
