/**
 * PLATZHALTERBILDER
 * Für die Demo-Daten gibt es keine echten Fotos. Stattdessen erzeugen wir
 * kleine SVG-Grafiken (Vektorbilder als Text) mit einem Uhrensymbol.
 * Sie werden als Data-URL gespeichert – genauso wie später echte Fotos.
 */

export type Variante = 'eingang' | 'vorher' | 'nachher' | 'werk' | 'schaden' | 'grossuhr';

const escapeXml = (s: string) => s.replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Erzeugt ein SVG-Uhrensymbol als Data-URL. */
export function uhrBild(beschriftung: string, variante: Variante = 'eingang', tonung = '#b08d57'): string {
  const text = escapeXml(beschriftung);
  const hintergrund = variante === 'vorher' || variante === 'schaden' ? '#e9e6e1' : '#f4f1ec';
  const gehaeuse = variante === 'vorher' ? '#9b968e' : tonung;
  const kratzer =
    variante === 'vorher' || variante === 'schaden'
      ? `<g stroke="#6d675f" stroke-width="1.2" opacity=".55">
           <path d="M88 70 l40 22"/><path d="M190 150 l24 -30"/><path d="M110 190 l30 6"/><path d="M200 86 l-14 12"/>
         </g>`
      : '';
  const glanz =
    variante === 'nachher'
      ? `<path d="M110 72 a70 70 0 0 1 70 -6" stroke="#fff" stroke-width="6" fill="none" opacity=".8" stroke-linecap="round"/>`
      : '';
  const werk =
    variante === 'werk'
      ? `<g fill="none" stroke="${tonung}" stroke-width="3">
           <circle cx="125" cy="115" r="22"/><circle cx="175" cy="135" r="16"/><circle cx="140" cy="165" r="12"/>
           <circle cx="125" cy="115" r="4" fill="#b8423c"/><circle cx="175" cy="135" r="3" fill="#b8423c"/>
         </g>`
      : `<g stroke="#2b2b2b" stroke-linecap="round">
           <line x1="150" y1="120" x2="150" y2="78" stroke-width="5"/>
           <line x1="150" y1="120" x2="182" y2="138" stroke-width="3.5"/>
           <line x1="150" y1="120" x2="120" y2="160" stroke-width="1.5" stroke="#b8423c"/>
           <circle cx="150" cy="120" r="5" fill="#2b2b2b"/>
         </g>`;
  const indizes = Array.from({ length: 12 }, (_, i) => {
    const w = (i * Math.PI) / 6;
    const x1 = 150 + Math.sin(w) * 58, y1 = 120 - Math.cos(w) * 58;
    const x2 = 150 + Math.sin(w) * (i % 3 === 0 ? 46 : 51), y2 = 120 - Math.cos(w) * (i % 3 === 0 ? 46 : 51);
    return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#3a3a3a" stroke-width="${i % 3 === 0 ? 3 : 1.5}"/>`;
  }).join('');

  const svg =
    variante === 'grossuhr'
      ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 240">
          <rect width="300" height="240" fill="${hintergrund}"/>
          <rect x="105" y="14" width="90" height="200" rx="8" fill="#6b4a2f"/>
          <circle cx="150" cy="70" r="34" fill="#f8f3e6" stroke="${tonung}" stroke-width="4"/>
          <line x1="150" y1="70" x2="150" y2="48" stroke="#222" stroke-width="3"/><line x1="150" y1="70" x2="166" y2="78" stroke="#222" stroke-width="2"/>
          <line x1="150" y1="110" x2="150" y2="180" stroke="${tonung}" stroke-width="2"/><circle cx="150" cy="186" r="12" fill="${tonung}"/>
          <text x="12" y="230" font-family="Georgia,serif" font-size="13" text-anchor="start" fill="#555">${text}</text>
        </svg>`
      : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 240">
          <rect width="300" height="240" fill="${hintergrund}"/>
          <rect x="128" y="2" width="44" height="50" rx="6" fill="#cfc8bd"/>
          <rect x="128" y="188" width="44" height="50" rx="6" fill="#cfc8bd"/>
          <circle cx="150" cy="120" r="78" fill="${gehaeuse}"/>
          <rect x="226" y="112" width="12" height="16" rx="3" fill="${gehaeuse}"/>
          <circle cx="150" cy="120" r="66" fill="#fbfaf7"/>
          ${indizes}${werk}${kratzer}${glanz}
          <text x="12" y="230" font-family="Georgia,serif" font-size="13" text-anchor="start" fill="#555">${text}</text>
        </svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace(/\s{2,}/g, ' '));
}
