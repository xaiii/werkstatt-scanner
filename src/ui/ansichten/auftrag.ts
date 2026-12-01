/**
 * AUFTRAGSKARTE – die wichtigste Ansicht nach dem Scan.
 * -----------------------------------------------------
 * Oben: Foto, Uhr, großer farbiger Statusbalken mit „Weiter zu: …“.
 * Darunter: Eckdaten, Befund, Notizen, Arbeitsschritte, Zeiterfassung,
 * Fotos, Messwerte, Ersatzteile, Endkontrolle, Kosten, Uhrdaten, Verlauf.
 *
 * Jede Änderung wird sofort gespeichert und die Karte neu gezeichnet.
 */
import { auftragLaden, auftragSpeichern, fotoLoeschen, fotosZu, alleKunden } from '../../data/db';
import type { Auftrag, Foto, Kunde, ZeitwaageMessung } from '../../data/typen';
import {
  arbeitswert, garantieEnde, istUeberfaellig, kvAbweichung, laufenderTimer, naechsterStatus, offeneSchritte,
  schrittUmschalten, statusDef, statusSetzen, teilMelden, teilWeiter, timerStarten, timerStoppen, zeitSumme,
} from '../../logik/auftrag';
import { datum, datumZeit, dauer, euro, stoppuhr, zahl, zahlLesen } from '../../logik/format';
import { prioBadge, seitenKopf } from '../bausteine';
import { chips, feld, h, meldung, schublade } from '../dom';
import { fotoAblegen, fotoWaehlen } from '../foto';
import { beimVerlassen } from '../router';
import { zustand } from '../zustand';

export async function auftragAnsicht(ziel: HTMLElement, id: string) {
  const a = await auftragLaden(id);
  if (!a) {
    ziel.replaceChildren(
      seitenKopf('Nicht gefunden', '#/'),
      h('p', { class: 'leer' }, `Auftrag „${id}“ gibt es auf diesem Gerät nicht.`),
      h('p', { class: 'klein mittig' }, 'Tipp: Daten von einem anderen Gerät lassen sich unter „Mehr → Daten“ importieren.'),
    );
    return;
  }
  const [fotos, kunden] = await Promise.all([fotosZu(id), alleKunden()]);
  const kunde = kunden.find((k) => k.id === a.kundeId);

  /** Speichern und Karte neu zeichnen (Scrollposition bleibt erhalten). */
  const speichern = async (text?: string) => {
    a.geaendert = new Date().toISOString();
    await auftragSpeichern(a);
    if (text) meldung(text);
    await auftragAnsicht(ziel, id);
  };

  ziel.replaceChildren(
    seitenKopf(a.id, zustand.letzteListe.startsWith('#/liste') ? zustand.letzteListe : '#/',
      h('a', { href: `#/etikett/${encodeURIComponent(a.id)}`, class: 'kopf-aktion', 'aria-label': 'QR-Etikett' }, 'QR-Etikett')),
    kopfbereich(a, kunde, fotos),
    statusBereich(a, speichern),
    eckdaten(a, speichern),
    befundBereich(a),
    notizBereich(a, speichern),
    schritteBereich(a, speichern),
    zeitBereich(a, speichern),
    fotoBereich(a, fotos, speichern),
    messBereich(a, speichern),
    teileBereich(a, speichern),
    endkontrolleBereich(a, speichern),
    kostenBereich(a),
    uhrBereich(a, kunde),
    verlaufBereich(a),
  );
}

type Speichern = (text?: string) => Promise<void>;

/* ---------------- Kopf: Foto + Uhr ---------------- */

function kopfbereich(a: Auftrag, kunde: Kunde | undefined, fotos: Foto[]) {
  const titelbild = fotos.find((f) => f.kategorie === 'Eingang') ?? fotos[0];
  return h('section', { class: 'karte-kopf' },
    titelbild
      ? h('img', { class: 'titelbild', src: titelbild.daten, alt: `Foto ${a.uhr.marke} ${a.uhr.modell}` })
      : h('div', { class: 'titelbild leer-bild' }, 'Noch kein Foto'),
    h('div', { class: 'karte-titel' },
      h('p', { class: 'marke' }, a.uhr.marke),
      h('h2', {}, a.uhr.modell),
      h('p', { class: 'ref' }, [a.uhr.referenz && `Ref. ${a.uhr.referenz}`, a.uhr.kaliber && `Kal. ${a.uhr.kaliber}`].filter(Boolean).join(' · ')),
      h('p', { class: 'kunde-zeile' }, kunde?.name ?? 'Kunde unbekannt',
        a.kommissionsNr ? h('span', { class: 'komm' }, ` · Komm. ${a.kommissionsNr}`) : null,
        a.charge ? h('span', { class: 'klein' }, ` · ${a.charge}`) : null)));
}

/* ---------------- Status ---------------- */

function statusBereich(a: Auftrag, speichern: Speichern) {
  const sd = zustand.sd;
  const s = statusDef(sd, a.status);
  const naechster = naechsterStatus(a, sd);
  const hauptfolge = sd.status.filter((x) => !x.sonder);
  const pos = hauptfolge.findIndex((x) => x.id === a.status);

  return h('section', { class: 'status-bereich' },
    h('div', { class: 'status-balken', style: { '--farbe': s.farbe }, 'data-testid': 'status-balken' },
      h('span', { class: 'status-label' }, 'Status'),
      h('strong', {}, s.name),
      pos >= 0 ? h('span', { class: 'status-schritt' }, `${pos + 1} / ${hauptfolge.length}`) : null),
    pos >= 0
      ? h('div', { class: 'fortschritt', 'aria-hidden': 'true' },
        hauptfolge.map((x, i) => h('span', { class: i <= pos ? 'an' : '', style: { background: i <= pos ? x.farbe : '' } })))
      : null,
    h('div', { class: 'status-aktionen' },
      naechster
        ? h('button', {
          class: 'knopf weiter',
          'data-testid': 'weiter-knopf',
          onclick: async () => {
            statusSetzen(a, naechster, zustand.person, sd);
            await speichern(`Status: ${statusDef(sd, naechster).name}`);
          },
        }, h('span', { class: 'klein-oben' }, 'Weiter zu'), h('span', {}, statusDef(sd, naechster).name))
        : h('p', { class: 'klein' }, 'Auftrag ist abgeschlossen.'),
      h('button', { class: 'knopf sekundaer', onclick: () => statusWaehlen(a, speichern) }, 'Anderer Status …')));
}

function statusWaehlen(a: Auftrag, speichern: Speichern) {
  schublade('Status wählen', (zu) =>
    h('div', { class: 'status-liste' }, zustand.sd.status.map((s) =>
      h('button', {
        class: `status-option${s.id === a.status ? ' aktuell' : ''}`,
        style: { '--farbe': s.farbe },
        onclick: async () => {
          zu();
          statusSetzen(a, s.id, zustand.person, zustand.sd);
          await speichern(`Status: ${s.name}`);
        },
      }, h('span', { class: 'punkt' }), s.name, s.sonder ? h('small', {}, ' Sonderstatus') : null))));
}

/* ---------------- Eckdaten ---------------- */

function eckdaten(a: Auftrag, speichern: Speichern) {
  const sd = zustand.sd;
  const ueber = istUeberfaellig(a, sd);
  const kachel = (titel: string, wert: Node | string, onclick?: () => void, klasse = '') =>
    h(onclick ? 'button' : 'div', { class: `kachel ${klasse}`, onclick }, h('span', { class: 'kachel-titel' }, titel), h('span', { class: 'kachel-wert' }, wert));

  const waehlen = (titel: string, optionen: string[], feldname: 'prioritaet' | 'zustaendig' | 'lagerort') => () =>
    schublade(titel, (zu) => h('div', { class: 'optionen' }, optionen.map((o) =>
      h('button', {
        class: `knopf ${a[feldname] === o ? 'primaer' : 'sekundaer'}`,
        onclick: async () => {
          zu();
          a[feldname] = o === 'Kiste' && a.kistenNr ? `Kiste ${a.kistenNr}` : o;
          a.verlauf.push({ am: new Date().toISOString(), von: zustand.person, text: `${titel}: ${a[feldname]}` });
          await speichern('Gespeichert');
        },
      }, o))));

  return h('section', { class: 'eckdaten' },
    kachel('Deadline', a.deadline ? datum(a.deadline) : '–', () => deadlineAendern(a, speichern), ueber ? 'rot' : ''),
    kachel('Priorität', prioBadge(a.prioritaet) ?? 'Normal', waehlen('Priorität', sd.prioritaeten, 'prioritaet')),
    kachel('Zuständig', a.zustaendig, waehlen('Zuständig', sd.mitarbeiter, 'zustaendig')),
    kachel('Lagerort', a.lagerort, waehlen('Lagerort', sd.lagerorte, 'lagerort')),
    a.kistenNr ? kachel('Kiste', a.kistenNr) : null,
    ueber ? h('p', { class: 'warnung breit' }, 'Überfällig!') : null);
}

function deadlineAendern(a: Auftrag, speichern: Speichern) {
  const input = h('input', { type: 'date', value: a.deadline ?? '' });
  schublade('Deadline ändern', (zu) => h('form', {
    class: 'formular',
    onsubmit: async (e: Event) => {
      e.preventDefault();
      zu();
      a.deadline = input.value || undefined;
      a.verlauf.push({ am: new Date().toISOString(), von: zustand.person, text: `Deadline: ${datum(a.deadline)}` });
      await speichern('Deadline gespeichert');
    },
  }, feld('Fertig bis', input), h('button', { class: 'knopf primaer', type: 'submit' }, 'Speichern')));
}

/* ---------------- Befund & Notizen ---------------- */

function befundBereich(a: Auftrag) {
  return h('section', { class: 'abschnitt' },
    h('h3', {}, 'Eingangsbefund'),
    a.befundTags.length ? h('div', { class: 'tags' }, a.befundTags.map((t) => h('span', { class: 'tag' }, t))) : h('p', { class: 'klein' }, 'Noch kein Befund erfasst.'),
    a.befundNotiz ? h('p', { class: 'notiz' }, a.befundNotiz) : null,
    a.lieferumfang.length ? h('p', { class: 'klein' }, `Lieferumfang: ${a.lieferumfang.join(', ')}`) : null);
}

function notizBereich(a: Auftrag, speichern: Speichern) {
  const bearbeiten = (welche: 'kundenNotiz' | 'interneNotiz', titel: string) => () => {
    const text = h('textarea', { rows: 5 }, a[welche] ?? '');
    schublade(titel, (zu) => h('form', {
      class: 'formular',
      onsubmit: async (e: Event) => {
        e.preventDefault();
        zu();
        a[welche] = text.value.trim() || undefined;
        await speichern('Notiz gespeichert');
      },
    }, text, h('button', { class: 'knopf primaer', type: 'submit' }, 'Speichern')));
    setTimeout(() => text.focus(), 50);
  };
  return h('section', { class: 'abschnitt notizen' },
    h('button', { class: 'notiz-karte kunde', onclick: bearbeiten('kundenNotiz', 'Kundennotiz') },
      h('span', { class: 'kachel-titel' }, 'Kundennotiz (für Kunden sichtbar)'),
      h('span', {}, a.kundenNotiz ?? '— antippen zum Ergänzen —')),
    h('button', { class: 'notiz-karte intern', onclick: bearbeiten('interneNotiz', 'Interne Notiz') },
      h('span', { class: 'kachel-titel' }, 'Interne Notiz'),
      h('span', {}, a.interneNotiz ?? '— antippen zum Ergänzen —')));
}

/* ---------------- Arbeitsschritte ---------------- */

function schritteBereich(a: Auftrag, speichern: Speichern) {
  const offen = offeneSchritte(a);
  const erster = offen[0];
  const nachLeistung = a.leistungen.map((lid) => ({
    name: zustand.sd.leistungen.find((l) => l.id === lid)?.name ?? lid,
    schritte: a.schritte.filter((s) => s.leistungId === lid),
  }));
  return h('section', { class: 'abschnitt', id: 'schritte' },
    h('div', { class: 'abschnitt-kopf' },
      h('h3', {}, 'Arbeitsschritte'),
      h('span', { class: 'zaehler' }, `${a.schritte.length - offen.length} / ${a.schritte.length}`)),
    nachLeistung.map((g) => h('div', { class: 'schritt-gruppe' },
      h('p', { class: 'gruppe-name' }, g.name),
      h('ul', { class: 'checkliste' }, g.schritte.map((s) =>
        h('li', {},
          h('button', {
            class: `check${s.erledigt ? ' erledigt' : ''}${s === erster ? ' naechster' : ''}`,
            'aria-pressed': String(!!s.erledigt),
            onclick: async () => {
              schrittUmschalten(a, s.id, zustand.person);
              await speichern(s.erledigt ? `✓ ${s.text}` : `${s.text} wieder offen`);
            },
          },
            h('span', { class: 'kaestchen', 'aria-hidden': 'true' }, s.erledigt ? '✓' : ''),
            h('span', { class: 'check-text' }, s.text,
              s.erledigt ? h('small', {}, `${s.erledigt.von}, ${datumZeit(s.erledigt.am)}`) : s === erster ? h('small', {}, 'Als Nächstes') : null))))))),
    a.schritte.length === 0 ? h('p', { class: 'klein' }, 'Keine Leistungen gewählt – daher keine Schritte.') : null);
}

/* ---------------- Zeiterfassung ---------------- */

function zeitBereich(a: Auftrag, speichern: Speichern) {
  const laeuft = laufenderTimer(a);
  const anzeige = h('span', { class: 'stoppuhr', 'data-testid': 'stoppuhr' }, laeuft ? stoppuhr(Date.now() - new Date(laeuft.start).getTime()) : dauer(zeitSumme(a)));
  if (laeuft) {
    const takt = setInterval(() => (anzeige.textContent = stoppuhr(Date.now() - new Date(laeuft.start).getTime())), 1000);
    beimVerlassen(() => clearInterval(takt));
  }
  const gesamt = zeitSumme(a);
  return h('section', { class: 'abschnitt' },
    h('div', { class: 'abschnitt-kopf' }, h('h3', {}, 'Zeiterfassung'), h('span', { class: 'zaehler' }, `gesamt ${dauer(gesamt)}`)),
    h('div', { class: `timer${laeuft ? ' laeuft' : ''}` },
      anzeige,
      h('button', {
        class: `knopf ${laeuft ? 'stopp' : 'primaer'}`,
        'data-testid': 'timer-knopf',
        onclick: async () => {
          if (laeuft) timerStoppen(a);
          else timerStarten(a, zustand.person);
          await speichern(laeuft ? 'Zeit gestoppt' : 'Zeit läuft');
        },
      }, laeuft ? '■ Stopp' : '▶ Start')),
    h('p', { class: 'klein' }, `Arbeitswert: ${euro(arbeitswert(gesamt, zustand.sd.stundensatz))} (${euro(zustand.sd.stundensatz)}/h)`,
      ...zustand.sd.mitarbeiter.map((p) => {
        const ms = zeitSumme(a, new Date(), p);
        return ms ? ` · ${p}: ${dauer(ms)}` : '';
      })));
}

/* ---------------- Fotos ---------------- */

function fotoBereich(a: Auftrag, fotos: Foto[], speichern: Speichern) {
  const vorher = [...fotos].reverse().find((f) => f.kategorie === 'Vorher');
  const nachher = [...fotos].reverse().find((f) => f.kategorie === 'Nachher');
  return h('section', { class: 'abschnitt' },
    h('div', { class: 'abschnitt-kopf' }, h('h3', {}, 'Fotos'), h('span', { class: 'zaehler' }, String(fotos.length))),
    vorher && nachher ? vergleich(vorher, nachher) : null,
    fotos.length
      ? h('div', { class: 'foto-raster' }, fotos.map((f) =>
        h('button', { class: 'foto', onclick: () => fotoGross(f, speichern) },
          h('img', { src: f.daten, alt: f.kategorie, loading: 'lazy' }),
          h('span', { class: 'foto-kat' }, f.kategorie))))
      : null,
    h('button', { class: 'knopf sekundaer breit', onclick: () => fotoAufnehmen(a, speichern) }, '📷 Foto aufnehmen'));
}

/** Vorher/Nachher-Vergleich mit Schieberegler. */
function vergleich(vorher: Foto, nachher: Foto) {
  const oben = h('div', { class: 'vergleich-oben' }, h('img', { src: nachher.daten, alt: 'Nachher' }));
  const regler = h('input', { type: 'range', min: 0, max: 100, value: 50, 'aria-label': 'Vorher/Nachher verschieben' });
  const setzen = () => (oben.style.clipPath = `inset(0 0 0 ${regler.value}%)`);
  regler.addEventListener('input', setzen);
  setzen();
  return h('div', { class: 'vergleich', 'data-testid': 'vergleich' },
    h('div', { class: 'vergleich-bild' }, h('img', { src: vorher.daten, alt: 'Vorher' }), oben,
      h('span', { class: 'vergleich-label links' }, 'Vorher'), h('span', { class: 'vergleich-label rechts' }, 'Nachher')),
    regler);
}

function fotoAufnehmen(a: Auftrag, speichern: Speichern) {
  schublade('Foto – Kategorie wählen', (zu) => h('div', { class: 'optionen' },
    zustand.sd.fotoKategorien.map((k) => h('button', {
      class: 'knopf sekundaer',
      onclick: async () => {
        zu();
        const dateien = await fotoWaehlen(true);
        for (const d of dateien) await fotoAblegen(d, a.id, k, zustand.person);
        if (dateien.length) {
          a.verlauf.push({ am: new Date().toISOString(), von: zustand.person, text: `${dateien.length} Foto(s): ${k}` });
          await speichern('Foto gespeichert');
        }
      },
    }, k))));
}

function fotoGross(f: Foto, speichern: Speichern) {
  schublade(`${f.kategorie} · ${datumZeit(f.am)}`, (zu) => h('div', {},
    h('img', { class: 'foto-gross', src: f.daten, alt: f.kategorie }),
    h('p', { class: 'klein' }, `Aufgenommen von ${f.von}`),
    h('button', {
      class: 'knopf gefahr',
      onclick: async () => {
        if (!confirm('Foto wirklich löschen?')) return;
        await fotoLoeschen(f.id);
        zu();
        await speichern('Foto gelöscht');
      },
    }, 'Foto löschen')));
}

/* ---------------- Messwerte ---------------- */

function messBereich(a: Auftrag, speichern: Speichern) {
  const lagen = zustand.sd.zeitwaageLagen;
  const vor = [...a.zeitwaage].reverse().find((m) => m.phase === 'vor');
  const nach = [...a.zeitwaage].reverse().find((m) => m.phase === 'nach');
  const zeile = (titel: string, m?: ZeitwaageMessung) => h('tr', {},
    h('th', {}, titel),
    lagen.map((l) => h('td', {}, zahl(m?.lagen[l], true))),
    h('td', {}, m?.amplitude != null ? `${zahl(m.amplitude)}°` : '–'),
    h('td', {}, m?.abfall != null ? `${zahl(m.abfall)} ms` : '–'));
  const dicht = a.dichtigkeit[a.dichtigkeit.length - 1];

  return h('section', { class: 'abschnitt' },
    h('h3', {}, 'Messwerte'),
    a.zeitwaage.length
      ? h('div', { class: 'tabelle-rollen' }, h('table', { class: 'messtabelle' },
        h('thead', {}, h('tr', {}, h('th', {}, 's/Tag'), lagen.map((l) => h('th', {}, l)), h('th', {}, 'Ampl.'), h('th', {}, 'Abfall'))),
        h('tbody', {}, vor ? zeile('vorher', vor) : null, nach ? zeile('nachher', nach) : null)))
      : h('p', { class: 'klein' }, 'Noch keine Zeitwaage-Messung.'),
    dicht
      ? h('p', { class: `dicht ${dicht.bestanden ? 'ok' : 'nok'}` },
        `Dichtigkeit: ${zahl(dicht.druck)} bar – ${dicht.bestanden ? 'bestanden' : 'NICHT bestanden'} (${dicht.von}, ${datum(dicht.am)})`)
      : null,
    h('div', { class: 'knopf-reihe' },
      h('button', { class: 'knopf sekundaer', onclick: () => zeitwaageErfassen(a, speichern) }, 'Zeitwaage erfassen'),
      h('button', { class: 'knopf sekundaer', onclick: () => dichtigkeitErfassen(a, speichern) }, 'Dichtigkeit erfassen')));
}

/** Zahlenfeld, das auf dem Handy die Zahlentastatur öffnet. */
const zahlFeld = (name: string, wert = '') =>
  h('input', { type: 'text', inputmode: 'decimal', name, value: wert, autocomplete: 'off', placeholder: '0' });

function zeitwaageErfassen(a: Auftrag, speichern: Speichern) {
  const lagen = zustand.sd.zeitwaageLagen;
  const phase = chips(['vor', 'nach'], [a.zeitwaage.some((m) => m.phase === 'vor') ? 'nach' : 'vor'], { einzeln: true, pflicht: true, name: 'Phase' });
  const felder = lagen.map((l) => [l, zahlFeld(l)] as const);
  const amplitude = zahlFeld('amplitude');
  const abfall = zahlFeld('abfall');
  schublade('Zeitwaage', (zu) => h('form', {
    class: 'formular',
    onsubmit: async (e: Event) => {
      e.preventDefault();
      const m: ZeitwaageMessung = {
        phase: (phase.wert()[0] as 'vor' | 'nach') ?? 'vor',
        lagen: Object.fromEntries(felder.map(([l, f]) => [l, zahlLesen(f.value)])),
        amplitude: zahlLesen(amplitude.value),
        abfall: zahlLesen(abfall.value),
        am: new Date().toISOString(),
        von: zustand.person,
      };
      if (Object.values(m.lagen).every((v) => v === null) && m.amplitude === null) {
        meldung('Bitte mindestens einen Wert eintragen.', 'fehler');
        return;
      }
      zu();
      a.zeitwaage.push(m);
      a.verlauf.push({ am: m.am, von: m.von, text: `Zeitwaage (${m.phase} Revision) erfasst` });
      await speichern('Messung gespeichert');
    },
  },
    feld('Messung', phase.el),
    h('p', { class: 'klein' }, 'Gangabweichung in Sekunden pro Tag (minus = Nachgang):'),
    h('div', { class: 'mess-raster' }, felder.map(([l, f]) => feld(l, f))),
    h('div', { class: 'mess-raster' }, feld('Amplitude (°)', amplitude), feld('Abfallfehler (ms)', abfall)),
    h('button', { class: 'knopf primaer', type: 'submit' }, 'Speichern')));
}

function dichtigkeitErfassen(a: Auftrag, speichern: Speichern) {
  const druck = zahlFeld('druck', a.uhr.wasserdicht ? String(Math.min(10, parseFloat(a.uhr.wasserdicht) || 5)).replace('.', ',') : '5');
  const speichernMit = (bestanden: boolean) => async () => {
    const d = zahlLesen(druck.value);
    if (d === null) return meldung('Bitte Prüfdruck eintragen.', 'fehler');
    schliessen();
    a.dichtigkeit.push({ druck: d, bestanden, am: new Date().toISOString(), von: zustand.person });
    a.verlauf.push({ am: new Date().toISOString(), von: zustand.person, text: `Dichtigkeit ${zahl(d)} bar: ${bestanden ? 'bestanden' : 'nicht bestanden'}` });
    await speichern('Ergebnis gespeichert');
  };
  const schliessen = schublade('Dichtigkeitsprüfung', () => h('div', { class: 'formular' },
    feld('Prüfdruck (bar)', druck),
    h('div', { class: 'knopf-reihe' },
      h('button', { class: 'knopf ok', onclick: speichernMit(true) }, '✓ Bestanden'),
      h('button', { class: 'knopf gefahr', onclick: speichernMit(false) }, '✕ Nicht bestanden'))));
}

/* ---------------- Ersatzteile ---------------- */

function teileBereich(a: Auftrag, speichern: Speichern) {
  return h('section', { class: 'abschnitt', id: 'teile' },
    h('h3', {}, 'Ersatzteile'),
    a.teile.length
      ? h('ul', { class: 'teile-liste' }, a.teile.map((t) => h('li', { class: `teil teil-${t.status}` },
        h('div', {},
          h('strong', {}, `${t.menge}× ${t.bezeichnung}`),
          h('small', {}, [t.teilenummer, t.lieferant, t.bestelltAm && `bestellt ${datum(t.bestelltAm)}`, t.geliefertAm && `geliefert ${datum(t.geliefertAm)}`].filter(Boolean).join(' · '))),
        h('button', {
          class: 'teil-status',
          disabled: t.status === 'verbaut',
          onclick: async () => {
            teilWeiter(t);
            a.verlauf.push({ am: new Date().toISOString(), von: zustand.person, text: `Ersatzteil „${t.bezeichnung}“: ${t.status}` });
            await speichern(`${t.bezeichnung}: ${t.status}`);
          },
        }, t.status))))
      : h('p', { class: 'klein' }, 'Keine Ersatzteile erfasst.'),
    h('button', { class: 'knopf warn breit', 'data-testid': 'teil-fehlt', onclick: () => teilFehltFormular(a, speichern) }, '⚠ Ersatzteil fehlt'));
}

export function teilFehltFormular(a: Auftrag, speichern: Speichern) {
  const bez = h('input', { type: 'text', required: true, placeholder: 'z. B. Aufzugwelle', name: 'bezeichnung' });
  const nr = h('input', { type: 'text', placeholder: 'optional', name: 'teilenummer' });
  const lieferant = h('input', { type: 'text', placeholder: 'optional', name: 'lieferant' });
  const menge = h('input', { type: 'number', inputmode: 'numeric', min: 1, value: 1, name: 'menge' });
  let foto: File | undefined;
  const fotoHinweis = h('span', { class: 'klein' }, 'kein Foto');
  schublade('Ersatzteil fehlt', (zu) => h('form', {
    class: 'formular',
    onsubmit: async (e: Event) => {
      e.preventDefault();
      if (!bez.value.trim()) return;
      zu();
      let fotoId: string | undefined;
      if (foto) fotoId = (await fotoAblegen(foto, a.id, 'Befund/Schaden', zustand.person)).id;
      teilMelden(a, {
        bezeichnung: bez.value.trim(),
        teilenummer: nr.value.trim() || undefined,
        lieferant: lieferant.value.trim() || undefined,
        menge: Math.max(1, Number(menge.value) || 1),
        fotoId,
      }, zustand.person, zustand.sd);
      await speichern('Teil gemeldet – Status: Warten auf Ersatzteile');
    },
  },
    feld('Bezeichnung', bez),
    h('div', { class: 'mess-raster' }, feld('Teilenummer', nr), feld('Menge', menge)),
    feld('Lieferant', lieferant),
    h('div', { class: 'eingabe-reihe' },
      h('button', {
        type: 'button', class: 'knopf sekundaer',
        onclick: async () => {
          [foto] = await fotoWaehlen();
          fotoHinweis.textContent = foto ? `Foto: ${foto.name}` : 'kein Foto';
        },
      }, '📷 Foto'), fotoHinweis),
    h('p', { class: 'klein' }, 'Der Auftrag springt auf „Warten auf Ersatzteile“.'),
    h('button', { class: 'knopf primaer', type: 'submit' }, 'Melden')));
  setTimeout(() => bez.focus(), 50);
}

/* ---------------- Endkontrolle ---------------- */

function endkontrolleBereich(a: Auftrag, speichern: Speichern) {
  const punkte = zustand.sd.endkontrolle;
  const fertig = punkte.filter((p) => a.endkontrolle[p]).length;
  return h('details', { class: 'abschnitt aufklapp', open: ['endkontrolle', 'fertig'].includes(a.status) },
    h('summary', {}, h('h3', {}, 'Endkontrolle'), h('span', { class: 'zaehler' }, `${fertig} / ${punkte.length}`)),
    h('ul', { class: 'checkliste' }, punkte.map((p) => {
      const st = a.endkontrolle[p];
      return h('li', {}, h('button', {
        class: `check${st ? ' erledigt' : ''}`,
        'aria-pressed': String(!!st),
        onclick: async () => {
          if (st) delete a.endkontrolle[p];
          else a.endkontrolle[p] = { am: new Date().toISOString(), von: zustand.person };
          await speichern();
        },
      }, h('span', { class: 'kaestchen' }, st ? '✓' : ''), h('span', { class: 'check-text' }, p, st ? h('small', {}, `${st.von}, ${datumZeit(st.am)}`) : null)));
    })));
}

/* ---------------- Kosten ---------------- */

function kostenBereich(a: Auftrag) {
  const abw = kvAbweichung(a);
  const garantie = garantieEnde(a, zustand.sd.garantieMonate);
  const zeile = (k: string, v: Node | string) => h('div', { class: 'dl-zeile' }, h('dt', {}, k), h('dd', {}, v));
  return h('details', { class: 'abschnitt aufklapp' },
    h('summary', {}, h('h3', {}, 'Kosten & Garantie')),
    h('dl', { class: 'dl' },
      zeile('Leistungen', a.leistungen.map((l) => zustand.sd.leistungen.find((x) => x.id === l)?.name ?? l).join(', ') || '–'),
      zeile('Kostenvoranschlag', euro(a.kvBetrag)),
      zeile('Endbetrag', euro(a.endbetrag)),
      abw !== null ? zeile('Abweichung KV', h('span', { class: abw > 0 ? 'rot' : '' }, `${abw > 0 ? '+' : ''}${euro(abw)}`)) : null,
      zeile('Zahlung', a.zahlungsstatus ?? 'offen'),
      a.rechnungsNr ? zeile('Rechnung', a.rechnungsNr) : null,
      zeile('Garantie', garantie ? `bis ${datum(garantie)} (${a.garantieMonate ?? zustand.sd.garantieMonate} Monate)` : `${a.garantieMonate ?? zustand.sd.garantieMonate} Monate ab Abholung`)),
    h('p', { class: 'klein' }, 'Kostenvoranschläge und Rechnungen werden in der Werkstatt-Zentrale (Prototyp A) erstellt.'));
}

/* ---------------- Uhrdaten & Verlauf ---------------- */

function uhrBereich(a: Auftrag, kunde?: Kunde) {
  const u = a.uhr;
  const werte: [string, string | undefined][] = [
    ['Uhrentyp', u.typ], ['Antrieb', u.antrieb], ['Referenz', u.referenz], ['Seriennummer', u.seriennummer],
    ['Kaliber', u.kaliber], ['Baujahr (ca.)', u.baujahr], ['Gehäuse', u.gehaeuse], ['Glas', u.glas], ['Band', u.band],
    ['Wasserdicht', u.wasserdicht], ['Wert', u.wert ? euro(u.wert) : undefined],
    ['Komplikationen', u.komplikationen.join(', ') || undefined],
    ['Kunde', kunde ? [kunde.name, kunde.firma, kunde.typ].filter(Boolean).join(' · ') : undefined],
    ['Kontakt', kunde ? [kunde.telefon, kunde.email].filter(Boolean).join(' · ') : undefined],
  ];
  return h('details', { class: 'abschnitt aufklapp' },
    h('summary', {}, h('h3', {}, 'Uhr & Kunde')),
    h('dl', { class: 'dl' }, werte.filter(([, v]) => v).map(([k, v]) => h('div', { class: 'dl-zeile' }, h('dt', {}, k), h('dd', {}, v!)))));
}

function verlaufBereich(a: Auftrag) {
  return h('details', { class: 'abschnitt aufklapp' },
    h('summary', {}, h('h3', {}, 'Verlauf'), h('span', { class: 'zaehler' }, String(a.verlauf.length))),
    h('ol', { class: 'verlauf' }, [...a.verlauf].reverse().map((v) =>
      h('li', {}, h('span', { class: 'v-zeit' }, `${datumZeit(v.am)} · ${v.von}`), h('span', {}, v.text)))));
}

