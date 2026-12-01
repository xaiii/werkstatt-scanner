// Erzeugt die PNG-Icons (für iPhone/Android) aus public/icons/icon.svg.
// Aufruf: npm run icons   (nutzt Playwright/Chromium zum Rendern)
import { chromium } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const svg = await readFile(new URL('../public/icons/icon.svg', import.meta.url), 'utf8');
const ziele = [
  ['icon-192.png', 192, false],
  ['icon-512.png', 512, false],
  ['icon-maskable-512.png', 512, true], // mit Rand, weil Android das Icon rund beschneidet
  ['apple-touch-icon.png', 180, true],
];
const browser = await chromium.launch();
const seite = await browser.newPage();
for (const [name, groesse, mitRand] of ziele) {
  await seite.setViewportSize({ width: groesse, height: groesse });
  const innen = mitRand ? Math.round(groesse * 0.8) : groesse;
  await seite.setContent(`<body style="margin:0;background:#1d1d1f;display:grid;place-items:center;height:${groesse}px">
    <img src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}" width="${innen}" height="${innen}"></body>`);
  await seite.screenshot({ path: `public/icons/${name}` });
  console.log('erzeugt', name);
}
await browser.close();
