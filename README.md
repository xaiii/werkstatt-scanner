# Werkbank-Scanner (Prototyp B)

Eine Smartphone-App für die Uhrmacherwerkstatt: **QR-Code auf der Teilekiste scannen → sofort sehen, was zu tun ist**, Status weiterschalten, Arbeitsschritte abhaken, Fotos machen, Zeit stoppen und Messwerte eintragen. Große Tasten, wenig Tippen, mit einer Hand bedienbar.

**Direkt ausprobieren (iPhone, Android oder PC):** https://xaiii.github.io/werkstatt-scanner/

> ℹ️ Das Repository ist **öffentlich**, weil GitHub Pages im kostenlosen Plan nur für öffentliche Repositories funktioniert. Es enthält ausschließlich **erfundene Demo-Daten** (Fantasie-Namen, Telefonnummern mit „555“, Seriennummern „DEMO-…“). Echte Kundendaten landen nie im Repository – sie bleiben im Browser des jeweiligen Geräts.

![Startbildschirm](docs/screenshots/01-start-knut.png) ![Auftragskarte](docs/screenshots/04-auftragskarte.png) ![QR-Etikett](docs/screenshots/12-qr-etikett.png)

---

## Inhalt

1. [Was das Programm kann](#was-das-programm-kann)
2. [So probierst du das Scannen sofort aus](#so-probierst-du-das-scannen-sofort-aus)
3. [Auf dem iPhone installieren](#auf-dem-iphone-installieren)
4. [Auf dem eigenen PC starten (Windows 11)](#auf-dem-eigenen-pc-starten-windows-11)
5. [Tests ausführen](#tests-ausführen)
6. [Projektstruktur erklärt](#projektstruktur-erklärt)
7. [Stammdaten ändern (Leistungen, Tags, Preise)](#stammdaten-ändern-leistungen-tags-preise)
8. [Wie die Veröffentlichung funktioniert](#wie-die-veröffentlichung-funktioniert)
9. [Annahmen](#annahmen)
10. [Nächste Ausbauschritte](#nächste-ausbauschritte)

---

## Was das Programm kann

| Funktion | Wo in der App |
|---|---|
| **Startbildschirm** mit großem „Scannen“-Knopf und „Meine Aufgaben heute“, umschaltbar Knut/David, überfällige Aufträge rot und oben | Start |
| **QR-Scan** mit der Handykamera (Bibliothek jsQR) + **manuelle Eingabe** der Auftragsnummer („7“, „0007“ oder „W-2026-0007“) | Scannen |
| **Auftragskarte**: Foto, Marke/Modell/Ref./Kaliber, Kunde, Kommissionsnummer, großer farbiger **Statusbalken**, Deadline, Priorität, Zuständig, Lagerort, Befund-Tags, Kunden- und interne Notiz, nächste offene Schritte | nach dem Scan |
| **Status weiterschalten mit einem Tipp** („Weiter zu: Regulierung“) – mit klugen Abkürzungen – oder jeden anderen Status wählen. Jeder Wechsel landet mit Zeit und Person im Verlauf | Auftragskarte |
| **Arbeitsschritte-Checkliste**, automatisch je Leistungsart erzeugt; Abhaken speichert Zeitstempel und Person | Auftragskarte |
| **Kamera-Fotos** mit Kategorie (Eingang, Befund/Schaden, Werk, Vorher, Nachher, Versand/Übergabe), **Vorher/Nachher-Vergleich** mit Schieberegler | Auftragskarte → Fotos |
| **Zeiterfassung** mit Start/Stopp-Timer, Summe je Person und Arbeitswert (Stundensatz) | Auftragskarte → Zeiterfassung |
| **Messwerte**: Zeitwaage (s/Tag in ZO, ZU, 3U, 6U, 9U, 12U, Amplitude, Abfallfehler – vor/nach) und Dichtigkeit (bar, bestanden/nicht) mit Zahlentastatur | Auftragskarte → Messwerte |
| **Endkontrolle** als Checkliste, **Kosten & Garantie** (KV, Endbetrag, Abweichung, Garantie-Ende) | Auftragskarte |
| **Neuer Auftrag am Handy** (Kunde, Marke, Modell, Leistungen, Befund-Tags, Lieferumfang, Fotos) | Neu |
| **QR-Etikett** erzeugen, **drucken, teilen, als PNG oder PDF** speichern (62 × 40 mm) | nach „Neu“ oder Auftragskarte → „QR-Etikett“ |
| **„Ersatzteil fehlt“** mit Foto → Auftrag springt auf „Warten auf Ersatzteile“; **Liste aller fehlenden Teile** mit „bestellt/geliefert“ | Auftragskarte, Start → „Fehlende Teile“ |
| **Listenansicht** mit Suche (Kunde, Marke, Referenz, Seriennummer, Kommissions-, Auftragsnummer) und Filter-Chips (Status, Person, Priorität, Kunde) | Aufträge |
| **Demo-QR-Codes** aller Aufträge zum Ausprobieren und Drucken | Mehr → Demo-QR-Codes |
| **Export/Import** aller Daten (inkl. Fotos) als JSON-Datei | Mehr |
| **Stammdaten bearbeiten**: Leistungen mit Preis, Zeit und Arbeitsschritten, Statusnamen und -farben, alle Auswahllisten | Mehr → Stammdaten |
| **Offline** nutzbar und auf dem **Homescreen installierbar** (PWA) | überall |

Alles ist auf Deutsch, Datumsangaben im Format TT.MM.JJJJ, Beträge wie „1.234,50 €“.

## So probierst du das Scannen sofort aus

1. Am Laptop https://xaiii.github.io/werkstatt-scanner/#/demo-qr öffnen (oder in der App: **Mehr → Demo-QR-Codes**).
2. Am Handy die App öffnen und **Scannen** tippen. Beim ersten Mal fragt der Browser nach der Kamera – erlauben.
3. Einen der QR-Codes auf dem Laptop-Bildschirm vor die Kamera halten → die Auftragskarte öffnet sich.

Die QR-Codes enthalten einen Link (z. B. `…/werkstatt-scanner/#/a/W-2026-0007`). Deshalb öffnet **auch die normale iPhone-Kamera** den Auftrag direkt.

> Wichtig: Jedes Gerät hat seine **eigene Datenbank**. Ein QR-Code findet den Auftrag nur auf einem Gerät, auf dem dieser Auftrag existiert. Die Demo-Daten sind auf jedem Gerät gleich nummeriert, deshalb funktionieren die Demo-Codes überall. Echte Daten überträgt man mit **Mehr → Export** und auf dem anderen Gerät **Import**.

## Auf dem iPhone installieren

1. Link in **Safari** öffnen.
2. Teilen-Symbol (Quadrat mit Pfeil) → **„Zum Home-Bildschirm“**.
3. Die App startet jetzt wie eine normale App, ohne Adressleiste, und funktioniert auch ohne Internet.

Android: In Chrome Menü ⋮ → **„App installieren“**.

## Auf dem eigenen PC starten (Windows 11)

Du brauchst einmalig zwei Programme:

1. **Node.js** (LTS-Version) von https://nodejs.org herunterladen und installieren. Node.js führt JavaScript außerhalb des Browsers aus und bringt `npm` mit, das Werkzeug zum Installieren von Bibliotheken.
2. **Git** von https://git-scm.com/download/win installieren (alle Voreinstellungen übernehmen).

Dann **PowerShell** öffnen (Startmenü → „PowerShell“ eintippen) und Folgendes eingeben:

```powershell
# Projekt herunterladen (einmalig)
git clone https://github.com/xaiii/werkstatt-scanner.git
cd werkstatt-scanner

# Bibliotheken installieren (einmalig, dauert 1–2 Minuten)
npm install

# Entwicklungsserver starten
npm run dev
```

Im Browser **http://localhost:5173** öffnen. Wenn du eine Datei im Ordner `src` änderst und speicherst, aktualisiert sich die Seite sofort. Beenden mit `Strg + C` in der PowerShell.

Weitere Befehle:

| Befehl | Was er tut |
|---|---|
| `npm run dev` | Entwicklungsserver mit automatischem Neuladen |
| `npm run build` | Prüft die Typen und baut die fertige App in den Ordner `dist` |
| `npm run preview` | Startet die gebaute App aus `dist` (http://localhost:4173) – so wie sie später online läuft, inkl. Offline-Modus |
| `npm test` | Unit-Tests (Vitest) |
| `npm run test:e2e` | Browser-Tests (Playwright) inkl. neuer Screenshots |
| `npm run icons` | Erzeugt die PNG-Icons neu aus `public/icons/icon.svg` |

**Kamera am PC/Handy im WLAN testen:** Die Kamera funktioniert nur über `https://` oder `localhost`. Zum Testen mit dem Handy am einfachsten die GitHub-Pages-Adresse benutzen.

## Tests ausführen

```powershell
npm test               # 33 Unit-Tests: Formatierung, Workflow, Demo-Daten, Datenbank, QR-Code
npx playwright install chromium   # einmalig: Testbrowser herunterladen
npm run test:e2e       # 12 Browser-Tests, erzeugt die Bilder in docs/screenshots
```

Die Browser-Tests spielen jeden Hauptablauf durch, wie ein Mensch es am Handy tun würde: Startbildschirm und Personenwechsel, Scannen per Eingabe, Auftragskarte (Schritt abhaken, Timer, Zeitwaage, Dichtigkeit, Foto, Status weiter, anderer Status, Pause), Vorher/Nachher-Vergleich, Teile-Meldung und Teileliste, neuer Auftrag mit QR-Etikett als PNG und PDF, Liste mit Suche und Filtern, Demo-QR-Seite, Export → Zurücksetzen → Import, Stammdaten ändern, Offline-Start und Desktop-Ansicht.

## Projektstruktur erklärt

```
werkstatt-scanner/
├─ index.html                 Die einzige HTML-Seite: Kopfzeile, Inhaltsbereich, untere Navigation
├─ public/                    Dateien, die unverändert veröffentlicht werden
│  ├─ manifest.webmanifest    Beschreibt die App für die Homescreen-Installation (Name, Icons, Farben)
│  ├─ sw.js                   Service Worker: macht die App offlinefähig
│  └─ icons/                  App-Icons (SVG + PNG)
├─ src/
│  ├─ main.ts                 Einstiegspunkt: startet die Datenbank, registriert alle Seiten (Routen)
│  ├─ styles.css              Das komplette Design; Farben stehen als Variablen ganz oben
│  ├─ data/                   Alles rund um Daten
│  │  ├─ stammdaten.ts        ★ Fachkatalog: Status, Leistungen (Preis, Zeit, Schritte), Tags, Marken …
│  │  ├─ typen.ts             Datenmodell: Wie sehen Auftrag, Kunde, Foto aus?
│  │  ├─ db.ts                Browser-Datenbank (IndexedDB): Laden, Speichern, Export, Import
│  │  ├─ demo.ts              Die 25 erfundenen Demo-Aufträge
│  │  └─ platzhalter.ts       Zeichnet die SVG-Uhrenbilder für die Demo
│  ├─ logik/                  Reine Rechenlogik ohne Bildschirm – gut testbar
│  │  ├─ auftrag.ts           Nummern, Checklisten, Status-Workflow, Timer, Ersatzteile, Suche
│  │  └─ format.ts            Deutsche Formate: Datum, €, Dauer, Zahlen mit Komma
│  └─ ui/                     Oberfläche
│     ├─ dom.ts               Kleine Helfer zum Erzeugen von HTML-Elementen, Schublade, Chips
│     ├─ router.ts            Seitenwechsel über die Adresse (#/liste, #/a/W-2026-0001 …)
│     ├─ zustand.ts           Gemeinsamer Zustand: Stammdaten, aktive Person
│     ├─ bausteine.ts         Wiederverwendbare Teile: Statusabzeichen, Listenzeile, Seitenkopf
│     ├─ scanner.ts           Kamera + QR-Erkennung (jsQR)
│     ├─ qr.ts                QR-Codes und Etiketten (PNG/PDF) erzeugen
│     ├─ foto.ts              Fotos aufnehmen und verkleinern
│     └─ ansichten/           Eine Datei pro Bildschirm (start, scan, auftrag, liste, neu, etikett, teile, demoqr, mehr, stammdaten)
├─ tests/
│  ├─ unit/                   Unit-Tests (Vitest), laufen in Node
│  └─ e2e/                    Browser-Tests (Playwright)
├─ docs/screenshots/          Screenshots aus den Browser-Tests
├─ scripts/icons.mjs          Erzeugt die PNG-Icons
└─ .github/workflows/pages.yml  Automatische Tests + Veröffentlichung auf GitHub Pages
```

**Zum Lernen empfohlene Lesereihenfolge:** `index.html` → `src/main.ts` → `src/ui/router.ts` → `src/ui/ansichten/start.ts` → `src/logik/auftrag.ts` → `src/data/db.ts`.

Bewusste Entscheidungen:

- **Kein Framework** (React, Vue …): Die Oberfläche wird mit einer kleinen Hilfsfunktion `h()` direkt erzeugt. So sieht man, wie der Browser wirklich arbeitet.
- **TypeScript** statt reinem JavaScript: Der Editor (z. B. VS Code) warnt sofort, wenn z. B. ein Feld falsch geschrieben ist.
- **Logik getrennt von der Oberfläche** (`src/logik`): Diese Funktionen kann man ohne Browser testen.

## Stammdaten ändern (Leistungen, Tags, Preise)

Es gibt zwei Wege:

**1. In der App (für den Alltag):** **Mehr → Stammdaten**. Dort lassen sich ändern:
- Leistungen: Name, Standardpreis (€), Standardzeit (Minuten) und die **Arbeitsschritte** (einer pro Zeile) – daraus entsteht die Checkliste neuer Aufträge. Neue Leistungen mit „＋ Leistung“.
- Status: Name und Farbe.
- Alle Auswahllisten (Mitarbeiter, Befund-Tags, Lieferumfang, Foto-Kategorien, Lagerorte, Marken, Komplikationen, Endkontrolle …): ein Eintrag pro Zeile.
- Stundensatz, Garantie in Monaten, MwSt.

Danach **Speichern**. Die Änderungen gelten auf diesem Gerät und werden beim Export mitgesichert (so überträgt man sie auch auf ein zweites Gerät). „Standardwerte“ stellt den Auslieferungszustand wieder her.

**2. Im Code (für neue Installationen):** Datei `src/data/stammdaten.ts` öffnen. Dort steht alles im Klartext, z. B.:

```ts
{ id: 'glas', name: 'Glaswechsel', preis: 90, minuten: 40, schritte: ['Glas ausbauen', 'Glas einpressen', 'Dichtigkeitstest'] },
```

Preis ändern, speichern, `npm run build` – fertig. Auf Geräten, die die App schon benutzt haben, gelten weiterhin die dort gespeicherten Stammdaten (bis man in der App „Standardwerte“ wählt).

Hinweise:
- Die **`id`** einer Leistung bzw. eines Status nicht ändern – die Programmlogik und gespeicherte Aufträge beziehen sich darauf. Nur `name`, `preis`, `minuten`, `schritte` und `farbe` sind frei änderbar.
- Welche Leistungen als „Werk-Arbeit“ (→ Status „In Revision“) und welche als „Optik“ (→ „Optische Aufbereitung“) gelten, steht in `src/logik/auftrag.ts` (`REVISION_LEISTUNGEN`, `OPTIK_LEISTUNGEN`).

## Wie die Veröffentlichung funktioniert

Bei jedem `git push` auf den Zweig `main` startet auf GitHub automatisch die Action `.github/workflows/pages.yml`:
1. Bibliotheken installieren (`npm ci`)
2. Unit-Tests (`npm test`) – schlägt ein Test fehl, wird nichts veröffentlicht
3. App bauen (`npm run build`)
4. Ordner `dist` auf GitHub Pages veröffentlichen

Einmalige Einstellung im Repository: **Settings → Pages → Source: „GitHub Actions“**.

Nach einer neuen Version zeigt das Handy beim nächsten Öffnen (mit Internet) automatisch die neue Fassung.

## Annahmen

Da der Auftrag ohne Rückfragen umgesetzt wurde, habe ich diese Annahmen getroffen:

1. **Daten bleiben pro Gerät.** Es gibt bewusst keinen Server und keine Synchronisation. Übertragung zwischen Geräten per JSON-Export/-Import. Die Werkstatt-Zentrale (Prototyp A) ist die spätere „Hauptdatenbank“.
2. **Erster Start lädt Demo-Daten.** Damit man sofort ausprobieren kann. Für den Echtbetrieb: „Mehr → Daten“ exportieren/leeren bzw. später eine „Leer starten“-Option ergänzen.
3. **QR-Code-Inhalt ist ein Link** zur App mit der Auftragsnummer (`…#/a/W-2026-0007`), nicht nur die nackte Nummer. Vorteil: Die normale Handykamera öffnet den Auftrag direkt. Der Scanner in der App versteht beide Varianten.
4. **Auftragsnummer** = Präfix „W“ + Jahr + laufende Nummer pro Jahr (W-2026-0001). Am Handy angelegte Aufträge zählen auf dem jeweiligen Gerät weiter – bei mehreren Geräten können Nummern doppelt vergeben werden, solange es keine zentrale Datenbank gibt.
5. **„Meine Aufgaben heute“** zeigt alle offenen Aufträge der Person, an denen aktiv gearbeitet werden kann. Ausgeblendet sind wartende Aufträge (angekündigt, Warten auf Freigabe/Ersatzteile, pausiert) und fertige. Sortierung: überfällig → Priorität → Deadline.
6. **„Weiter zu“** folgt der Workflow-Reihenfolge, überspringt aber Stufen, die nicht passen: „Warten auf Ersatzteile“ nur, wenn Teile fehlen; „In Revision“ nur bei Werk-Leistungen; „Optische Aufbereitung“ nur bei Optik-Leistungen. Pausiert → zurück zum Status davor; Abgelehnt → „Fertig – versandbereit“ (Rücksendung unrepariert); Reklamation → In Revision. Über „Anderer Status …“ ist jeder Status wählbar.
7. **Überfällig** = Deadline liegt vor heute und der Auftrag ist weder fertig noch abgeschlossen.
8. **Die aktive Person** (Knut/David) wird pro Gerät gemerkt und bei allen Häkchen, Statuswechseln, Fotos und Zeiten gespeichert. Es gibt keine Anmeldung mit Passwort.
9. **Fotos** werden auf max. 1600 px verkleinert und als JPEG in der Browser-Datenbank gespeichert. Viele Fotos machen die Export-Datei groß (ca. 200–400 KB pro Foto).
10. **Etikettenformat** 62 × 40 mm (gängige Etikettendrucker, z. B. Brother QL mit 62-mm-Rolle). Drucken über den Druckdialog des Browsers.
11. **Kostenvoranschlag, Rechnung, Kundenverwaltung im Detail** gehören in die Werkstatt-Zentrale (Prototyp A). Der Scanner zeigt die Beträge nur an.
12. **Garantie-Ende** = Abholdatum + Garantiemonate (Standard 24). Das Abholdatum wird gesetzt, sobald der Status „Abgeholt / Versendet“ gewählt wird.
13. **Lagerort „Kiste“** wird automatisch als „Kiste <Nr.>“ geschrieben, wenn eine Kistennummer bekannt ist.
14. **Öffentliches Repository** wegen GitHub Pages im kostenlosen Plan; nur Demo-Daten.
15. Die **Browser-Tests laufen lokal**, die GitHub Action führt nur die schnellen Unit-Tests aus.

## Nächste Ausbauschritte

- **Synchronisation** mit der Werkstatt-Zentrale (Prototyp A), z. B. über eine kleine Datenbank wie Supabase oder PocketBase – dann sind Nummern eindeutig und alle Geräte sehen dieselben Daten.
- **Mehrere Uhren pro Kiste/Sammellieferung** scannen: „Charge-Ansicht“ mit allen Aufträgen einer Lieferung von Feinart MERS.
- **Sammel-Etikettendruck** (alle Aufträge einer Charge auf einmal als PDF).
- **Push-Erinnerungen** bei überfälligen Aufträgen und gelieferten Ersatzteilen.
- **Sprachnotizen** an der Werkbank (Diktat statt Tippen).
- **Zeitwaage-Import** direkt aus dem Messgerät (z. B. Witschi-Export) statt Abtippen.
- **Fotos in Originalgröße** extern speichern (Cloud), in der App nur Vorschaubilder.
- **Rollen und Anmeldung**, sobald weitere Mitarbeiter dazukommen.

## Verwendete freie Bibliotheken

- [jsQR](https://github.com/cozmo/jsQR) (Apache-2.0) – QR-Codes im Kamerabild erkennen
- [qrcode](https://github.com/soldair/node-qrcode) (MIT) – QR-Codes erzeugen
- [jsPDF](https://github.com/parallax/jsPDF) (MIT) – Etiketten als PDF
- [Vite](https://vitejs.dev), [TypeScript](https://www.typescriptlang.org), [Vitest](https://vitest.dev), [Playwright](https://playwright.dev) – Entwicklung und Tests

Keine kostenpflichtigen Dienste, keine API-Schlüssel.
