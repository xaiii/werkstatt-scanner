/**
 * RUNDGANG DURCH ALLE HAUPTABLÄUFE
 * Jeder Test beginnt mit frischen Demo-Daten (eigener Browser-Kontext).
 * Screenshots landen in docs/screenshots.
 */
import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const J = new Date().getFullYear();
const nr = (n: number) => `W-${J}-${String(n).padStart(4, '0')}`;
const bild = (name: string) => `docs/screenshots/${name}.png`;
const TESTFOTO = 'public/icons/icon-512.png';

async function oeffnen(page: Page, hash = '#/') {
  page.on('dialog', (d) => d.accept());
  await page.goto(`./${hash}`);
  await expect(page.locator('body.bereit')).toBeVisible();
}

test('Startbildschirm: Scannen-Knopf, Aufgaben je Person, Überfällige rot', async ({ page }) => {
  await oeffnen(page);
  await expect(page.getByTestId('scan-knopf')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Meine Aufgaben heute' })).toBeVisible();
  await expect(page.locator('.auftrag-zeile').first()).toBeVisible();
  await page.screenshot({ path: bild('01-start-knut') });

  await page.getByRole('tab', { name: 'David' }).click();
  await expect(page.getByRole('tab', { name: 'David' })).toHaveAttribute('aria-selected', 'true');
  // Der überfällige Tudor-Auftrag (David, Optik) steht oben und ist rot markiert
  const erste = page.locator('.auftrag-zeile').first();
  await expect(erste).toHaveClass(/ueberfaellig/);
  await expect(erste).toContainText('Tudor');
  await expect(page.locator('.warnung')).toContainText('überfällig');
  await page.screenshot({ path: bild('02-start-david-ueberfaellig') });
});

test('Scannen: manuelle Eingabe öffnet die Auftragskarte', async ({ page }) => {
  await oeffnen(page, '#/scan');
  // Ohne Kamera (Testbrowser) erscheint ein Hinweis, die Eingabe bleibt nutzbar
  await expect(page.locator('.scan-hinweis')).toBeVisible();
  await page.screenshot({ path: bild('03-scan') });
  await page.getByTestId('nummer-eingabe').fill('999');
  await page.getByRole('button', { name: 'Öffnen' }).click();
  await expect(page.locator('.meldung.fehler')).toBeVisible();
  await page.getByTestId('nummer-eingabe').fill('1');
  await page.getByRole('button', { name: 'Öffnen' }).click();
  await expect(page).toHaveURL(new RegExp(`#/a/${nr(1)}$`));
  await expect(page.getByRole('heading', { name: 'Submariner Date' })).toBeVisible();
});

test('Auftragskarte: Status weiter, Schritte abhaken, Timer, Messwerte, Foto', async ({ page }) => {
  await oeffnen(page, `#/a/${nr(1)}`); // Rolex Submariner, In Revision
  await expect(page.getByTestId('status-balken')).toContainText('In Revision');
  await page.screenshot({ path: bild('04-auftragskarte'), fullPage: false });

  // Nächsten offenen Schritt abhaken
  const naechster = page.locator('.check.naechster');
  const text = (await naechster.locator('.check-text').innerText()).split('\n')[0];
  await naechster.click();
  await expect(page.locator('.check.erledigt', { hasText: text }).first()).toContainText('Knut');

  // Timer starten und stoppen
  await page.getByTestId('timer-knopf').click();
  await expect(page.locator('.timer.laeuft')).toBeVisible();
  await page.waitForTimeout(1200);
  await page.getByTestId('timer-knopf').click();
  await expect(page.locator('.timer.laeuft')).toHaveCount(0);

  // Zeitwaage mit Komma-Zahlen erfassen
  await page.getByRole('button', { name: 'Zeitwaage erfassen' }).click();
  const sheet = page.getByRole('dialog', { name: 'Zeitwaage' });
  await sheet.getByRole('button', { name: 'nach' }).click();
  for (const [lage, wert] of [['ZO', '2'], ['ZU', '1,5'], ['3U', '-1'], ['6U', '-2'], ['9U', '0'], ['12U', '1']]) {
    await sheet.locator(`input[name="${lage}"]`).fill(wert);
  }
  await sheet.locator('input[name="amplitude"]').fill('285');
  await sheet.locator('input[name="abfall"]').fill('0,4');
  await page.screenshot({ path: bild('05-zeitwaage-erfassen') });
  await sheet.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.locator('.messtabelle')).toContainText('+1,5');
  await expect(page.locator('.messtabelle')).toContainText('0,4 ms');

  // Dichtigkeit
  await page.getByRole('button', { name: 'Dichtigkeit erfassen' }).click();
  await page.getByRole('dialog').locator('input[name="druck"]').fill('10');
  await page.getByRole('button', { name: '✓ Bestanden' }).click();
  await expect(page.locator('.dicht.ok')).toContainText('10 bar – bestanden');

  // Foto mit Kategorie „Werk“ aufnehmen
  await page.getByRole('button', { name: '📷 Foto aufnehmen' }).click();
  const auswahl = page.waitForEvent('filechooser');
  await page.getByRole('dialog').getByRole('button', { name: 'Werk' }).click();
  await (await auswahl).setFiles(TESTFOTO);
  await expect(page.locator('.foto-kat', { hasText: 'Werk' })).toBeVisible();

  // Status mit einem Tipp weiterschalten
  const weiter = page.getByTestId('weiter-knopf');
  await expect(weiter).toContainText('Optische Aufbereitung'); // Rolex hat Politur gebucht
  await weiter.click();
  await expect(page.getByTestId('status-balken')).toContainText('Optische Aufbereitung');

  // Jeden anderen Status wählen können
  await page.getByRole('button', { name: 'Anderer Status …' }).click();
  await page.screenshot({ path: bild('06-status-waehlen') });
  await page.getByRole('dialog').getByRole('button', { name: /Pausiert/ }).click();
  await expect(page.getByTestId('status-balken')).toContainText('Pausiert');
  await expect(page.getByTestId('weiter-knopf')).toContainText('Optische Aufbereitung'); // zurück nach der Pause

  // Verlauf protokolliert alles mit Person
  await page.locator('summary', { hasText: 'Verlauf' }).click();
  await expect(page.locator('.verlauf')).toContainText('Status: Optische Aufbereitung → Pausiert');
  await expect(page.locator('.verlauf')).toContainText('Zeitwaage (nach Revision) erfasst');
  await page.screenshot({ path: bild('07-auftragskarte-komplett'), fullPage: true });
});

test('Vorher/Nachher-Vergleich', async ({ page }) => {
  await oeffnen(page, `#/a/${nr(3)}`); // Tudor mit Vorher- und Nachher-Foto
  const v = page.getByTestId('vergleich');
  await v.scrollIntoViewIfNeeded();
  await v.locator('input[type=range]').fill('30');
  await expect(v.locator('.vergleich-oben')).toHaveAttribute('style', /inset\(0px 0px 0px 30%\)|inset\(0 0 0 30%\)/);
  await page.screenshot({ path: bild('08-vorher-nachher') });
});

test('Teile-Meldung: Auftrag springt auf „Warten auf Ersatzteile“', async ({ page }) => {
  await oeffnen(page, `#/a/${nr(4)}`); // Breitling Navitimer, Regulierung
  await page.getByTestId('teil-fehlt').click();
  const d = page.getByRole('dialog', { name: 'Ersatzteil fehlt' });
  await d.locator('input[name="bezeichnung"]').fill('Unruhwelle');
  await d.locator('input[name="teilenummer"]').fill('DEMO-7750-721');
  const auswahl = page.waitForEvent('filechooser');
  await d.getByRole('button', { name: '📷 Foto' }).click();
  await (await auswahl).setFiles(TESTFOTO);
  await page.screenshot({ path: bild('09-teil-fehlt') });
  await d.getByRole('button', { name: 'Melden' }).click();
  await expect(page.getByTestId('status-balken')).toContainText('Warten auf Ersatzteile');
  await expect(page.locator('.teile-liste')).toContainText('Unruhwelle');
  await expect(page.locator('.foto-kat', { hasText: 'Befund/Schaden' })).toBeVisible();

  await page.goto('./#/teile');
  await expect(page.locator('.teil-info', { hasText: 'Unruhwelle' })).toBeVisible();
  await page.screenshot({ path: bild('10-fehlende-teile') });
  await page.locator('.auftrag-zeile', { hasText: 'Unruhwelle' }).getByRole('button', { name: 'Als bestellt markieren' }).click();
  await expect(page.locator('.auftrag-zeile', { hasText: 'Unruhwelle' }).getByRole('button')).toHaveText('Als geliefert markieren');
});

test('Neuer Auftrag am Handy mit QR-Etikett (PNG/PDF)', async ({ page }) => {
  await oeffnen(page, '#/neu');
  await expect(page.locator('.nummer-vorschau')).toContainText(nr(26));
  await page.getByTestId('kunde').selectOption('__neu__');
  await page.locator('input[name="kundeName"]').fill('Bernd Testmann');
  await page.locator('input[name="kundeTelefon"]').fill('0151 555-0000');
  await page.locator('input[name="marke"]').fill('Omega');
  await page.locator('input[name="modell"]').fill('Seamaster 300');
  await page.locator('input[name="kiste"]').fill('61');
  await page.getByRole('button', { name: 'Batteriewechsel (inkl. Dichtigkeitstest)' }).click();
  await page.getByRole('button', { name: 'Glaswechsel' }).click();
  await expect(page.locator('.annahme')).toContainText('Richtpreis laut Stammdaten: 115,00 €');
  await page.getByRole('button', { name: 'Glas zerkratzt' }).click();
  await page.getByRole('button', { name: 'Originalbox' }).click();
  await page.getByRole('group', { name: 'Priorität' }).getByRole('button', { name: 'Eilig' }).click();
  const auswahl = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: '📷 Eingangsfotos' }).click();
  await (await auswahl).setFiles(TESTFOTO);
  await page.screenshot({ path: bild('11-neuer-auftrag'), fullPage: true });
  await page.getByTestId('anlegen').click();

  await expect(page).toHaveURL(new RegExp(`#/etikett/${nr(26)}`));
  await expect(page.getByTestId('etikett')).toBeVisible();
  await page.screenshot({ path: bild('12-qr-etikett') });

  const png = page.waitForEvent('download');
  await page.getByRole('button', { name: 'PNG speichern' }).click();
  expect((await png).suggestedFilename()).toBe(`Etikett_${nr(26)}.png`);
  const pdf = page.waitForEvent('download');
  await page.getByRole('button', { name: 'PDF speichern' }).click();
  const pdfDatei = await (await pdf).path();
  expect((await readFile(pdfDatei)).subarray(0, 4).toString()).toBe('%PDF');

  await page.getByRole('link', { name: 'Zur Auftragskarte' }).click();
  await expect(page.getByTestId('status-balken')).toContainText('Eingegangen');
  await expect(page.locator('.gruppe-name')).toHaveText(['Batteriewechsel (inkl. Dichtigkeitstest)', 'Glaswechsel']);
  await expect(page.locator('.prio-eilig')).toBeVisible();
});

test('Listenansicht mit Suche und Filter-Chips', async ({ page }) => {
  await oeffnen(page, '#/liste');
  const ergebnisse = page.getByTestId('ergebnisse').locator('.auftrag-zeile');
  const alle = await ergebnisse.count();
  expect(alle).toBeGreaterThan(15);
  await page.screenshot({ path: bild('13-liste') });

  await page.getByTestId('suche').fill('feinart rolex');
  await expect(ergebnisse).toHaveCount(3); // Submariner, Datejust, GMT
  await page.getByTestId('suche').fill('FM-24189');
  await expect(ergebnisse).toHaveCount(1);
  await page.getByTestId('suche').fill('');

  await page.getByRole('group', { name: 'Person' }).getByRole('button', { name: 'David' }).click();
  const david = await ergebnisse.count();
  expect(david).toBeLessThan(alle);
  await page.getByRole('group', { name: 'Person' }).getByRole('button', { name: 'David' }).click();

  await page.getByRole('combobox', { name: 'Kunde' }).selectOption({ label: 'Goldschmiede Lorenzen' });
  await expect(ergebnisse).toHaveCount(3);
  await page.getByRole('combobox', { name: 'Kunde' }).selectOption('');

  await page.locator('summary', { hasText: 'Status filtern' }).click();
  await page.getByRole('group', { name: 'Status' }).getByRole('button', { name: 'Warten auf Ersatzteile' }).click();
  await expect(ergebnisse).toHaveCount(2);
  await page.screenshot({ path: bild('14-liste-gefiltert') });
});

test('Demo-QR-Codes werden angezeigt', async ({ page }) => {
  await oeffnen(page, '#/demo-qr');
  await expect(page.locator('.qr-karte')).toHaveCount(25);
  await expect(page.locator('.qr-karte img').first()).toHaveJSProperty('complete', true);
  await page.screenshot({ path: bild('15-demo-qr') });
});

test('Export und Import der Daten als JSON', async ({ page }) => {
  await oeffnen(page, `#/a/${nr(2)}`);
  // Eine Änderung machen, die nach dem Import wieder da sein muss
  await page.getByRole('button', { name: /Interne Notiz/ }).click();
  await page.getByRole('dialog').locator('textarea').fill('Export-Test');
  await page.getByRole('dialog').getByRole('button', { name: 'Speichern' }).click();
  await expect(page.locator('.notiz-karte.intern')).toContainText('Export-Test');

  await page.goto('./#/mehr');
  await page.screenshot({ path: bild('16-mehr-daten') });
  const download = page.waitForEvent('download');
  await page.getByTestId('export').click();
  const datei = await (await download).path();
  const sicherung = JSON.parse(await readFile(datei, 'utf8'));
  expect(sicherung.format).toBe('werkbank-scanner');
  expect(sicherung.auftraege).toHaveLength(25);

  // Demo-Daten zurücksetzen → Notiz weg
  await page.getByRole('button', { name: 'Demo-Daten neu laden' }).click();
  await expect(page.locator('.meldung', { hasText: 'Demo-Daten neu geladen' })).toBeVisible();
  await page.goto(`./#/a/${nr(2)}`);
  await expect(page.locator('.notiz-karte.intern')).not.toContainText('Export-Test');

  // Import → Notiz wieder da
  await page.goto('./#/mehr');
  await page.getByTestId('import-datei').setInputFiles(datei);
  await expect(page).toHaveURL(/#\/$/);
  await page.goto(`./#/a/${nr(2)}`);
  await expect(page.locator('.notiz-karte.intern')).toContainText('Export-Test');
});

test('Stammdaten bearbeiten wirkt sofort', async ({ page }) => {
  await oeffnen(page, '#/stammdaten');
  await page.locator('details.leistung', { hasText: 'Glaswechsel' }).locator('summary').click();
  const leistung = page.locator('details.leistung[open]');
  await leistung.getByLabel('Preis').fill('95,50');
  await leistung.getByLabel('Preis').blur();
  await page.screenshot({ path: bild('17-stammdaten') });
  await page.getByTestId('stammdaten-speichern').click();
  await expect(page.locator('details.leistung', { hasText: 'Glaswechsel' })).toContainText('95,5 €');

  await page.goto('./#/neu');
  await page.getByRole('button', { name: 'Glaswechsel' }).click();
  await expect(page.locator('.annahme')).toContainText('Richtpreis laut Stammdaten: 95,50 €');
});

test('Offline: App startet nach dem ersten Besuch ohne Netz', async ({ page, context }) => {
  await oeffnen(page);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload(); // jetzt kontrolliert der Service Worker die Seite
  await expect(page.locator('body.bereit')).toBeVisible();
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByTestId('scan-knopf')).toBeVisible();
  await page.goto(`./#/a/${nr(5)}`);
  await expect(page.getByRole('heading', { name: 'Datejust 36' })).toBeVisible();
  await context.setOffline(false);
});

test('Desktop-Ansicht', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false });
  const page = await ctx.newPage();
  await oeffnen(page, '#/liste');
  await expect(page.locator('.desktop-nav')).toBeVisible();
  await page.screenshot({ path: bild('18-desktop-liste') });
  await page.goto(`./#/a/${nr(9)}`);
  await expect(page.getByTestId('status-balken')).toBeVisible();
  await page.screenshot({ path: bild('19-desktop-auftrag') });
  await ctx.close();
});
