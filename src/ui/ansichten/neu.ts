/**
 * NEUER AUFTRAG AM HANDY (Kurz-Annahme)
 * Kunde, Uhr, Leistungen, Befund-Tags, Fotos – danach direkt das
 * QR-Etikett für die Teilekiste.
 */
import { alleAuftraege, alleKunden, auftragSpeichern, kundeSpeichern } from '../../data/db';
import type { Kunde } from '../../data/typen';
import { leererAuftrag, naechsteNummer, neueId, richtpreis, schritteErzeugen } from '../../logik/auftrag';
import { euro, tagePlus } from '../../logik/format';
import { seitenKopf } from '../bausteine';
import { auswahl, chips, feld, h, meldung } from '../dom';
import { fotoAblegen, fotoWaehlen } from '../foto';
import { zustand } from '../zustand';

const NEUER_KUNDE = '__neu__';

export async function neuAnsicht(ziel: HTMLElement) {
  const sd = zustand.sd;
  const [kunden, auftraege] = await Promise.all([alleKunden(), alleAuftraege()]);
  kunden.sort((a, b) => a.name.localeCompare(b.name, 'de'));
  const nummer = naechsteNummer(auftraege.map((a) => a.id), sd.nummernPraefix);
  const fotos: File[] = [];

  // ---- Kunde ----
  const kundeWahl = auswahl([['', '– Kunde wählen –'], [NEUER_KUNDE, '＋ Neuer Kunde …'], ...kunden.map((k) => [k.id, `${k.name}${k.typ !== 'Privatkunde' ? ` (${k.typ})` : ''}`] as [string, string])], '', { name: 'kunde', 'data-testid': 'kunde' });
  const neuName = h('input', { type: 'text', name: 'kundeName', placeholder: 'Vor- und Nachname / Firma' });
  const neuTelefon = h('input', { type: 'tel', name: 'kundeTelefon', placeholder: 'optional' });
  const neuTyp = chips(sd.kundentypen, [sd.kundentypen[0]], { einzeln: true, pflicht: true, name: 'Kundentyp' });
  const neuKundeBox = h('div', { class: 'unterbox', hidden: true }, feld('Name', neuName), feld('Telefon', neuTelefon), feld('Kundentyp', neuTyp.el));
  kundeWahl.addEventListener('change', () => { neuKundeBox.hidden = kundeWahl.value !== NEUER_KUNDE; if (!neuKundeBox.hidden) neuName.focus(); });

  // ---- Uhr ----
  const markenListe = h('datalist', { id: 'marken' }, sd.marken.map((m) => h('option', { value: m })));
  const marke = h('input', { type: 'text', name: 'marke', list: 'marken', required: true, placeholder: 'z. B. Rolex' });
  const modell = h('input', { type: 'text', name: 'modell', required: true, placeholder: 'z. B. Submariner' });
  const referenz = h('input', { type: 'text', name: 'referenz', placeholder: 'optional' });
  const seriennr = h('input', { type: 'text', name: 'seriennummer', placeholder: 'optional' });
  const typ = auswahl(sd.uhrentypen, sd.uhrentypen[0], { name: 'typ' });
  const komm = h('input', { type: 'text', name: 'kommission', placeholder: 'nur Geschäftskunden' });
  const kiste = h('input', { type: 'text', inputmode: 'numeric', name: 'kiste', placeholder: 'z. B. 17' });

  // ---- Leistungen, Befund, Lieferumfang ----
  const preisHinweis = h('small', { class: 'klein' }, '');
  const leistungChips = chips(sd.leistungen.map((l) => l.name), [], {
    name: 'Leistungen',
    onchange: (namen) => {
      const ids = sd.leistungen.filter((l) => namen.includes(l.name)).map((l) => l.id);
      preisHinweis.textContent = ids.length ? `Richtpreis laut Stammdaten: ${euro(richtpreis({ leistungen: ids }, sd))}` : '';
    },
  });
  const befundChips = chips(sd.befundTags, [], { name: 'Befund' });
  const lieferChips = chips(sd.lieferumfang, [], { name: 'Lieferumfang' });

  // ---- Organisation ----
  const zustaendig = chips(sd.mitarbeiter, [zustand.person], { einzeln: true, pflicht: true, name: 'Zuständig' });
  const prio = chips(sd.prioritaeten, [sd.prioritaeten[0]], { einzeln: true, pflicht: true, name: 'Priorität' });
  const deadline = h('input', { type: 'date', name: 'deadline', value: tagePlus(14) });

  // ---- Fotos ----
  const fotoVorschau = h('div', { class: 'foto-raster klein-raster' });
  const fotoKnopf = h('button', {
    type: 'button', class: 'knopf sekundaer',
    onclick: async () => {
      const neu = await fotoWaehlen(true);
      fotos.push(...neu);
      neu.forEach((f) => fotoVorschau.appendChild(h('div', { class: 'foto' }, h('img', { src: URL.createObjectURL(f), alt: 'Eingangsfoto' }))));
    },
  }, '📷 Eingangsfotos');

  const formular = h('form', {
    class: 'formular annahme',
    onsubmit: async (e: Event) => {
      e.preventDefault();
      // Kunde bestimmen (vorhanden oder neu anlegen)
      let kundeId = kundeWahl.value;
      if (kundeId === NEUER_KUNDE) {
        if (!neuName.value.trim()) return meldung('Bitte den Namen des neuen Kunden eingeben.', 'fehler');
        const k: Kunde = { id: neueId('k-'), name: neuName.value.trim(), telefon: neuTelefon.value.trim() || undefined, typ: neuTyp.wert()[0] ?? 'Privatkunde' };
        await kundeSpeichern(k);
        kundeId = k.id;
      }
      if (!kundeId) return meldung('Bitte einen Kunden wählen.', 'fehler');
      if (!marke.value.trim() || !modell.value.trim()) return meldung('Bitte Marke und Modell angeben.', 'fehler');

      const a = leererAuftrag(nummer, sd, zustand.person);
      a.kundeId = kundeId;
      a.uhr = {
        ...a.uhr, typ: typ.value, marke: marke.value.trim(), modell: modell.value.trim(),
        referenz: referenz.value.trim() || undefined, seriennummer: seriennr.value.trim() || undefined,
      };
      a.kommissionsNr = komm.value.trim() || undefined;
      a.kistenNr = kiste.value.trim() || undefined;
      a.leistungen = sd.leistungen.filter((l) => leistungChips.wert().includes(l.name)).map((l) => l.id);
      a.schritte = schritteErzeugen(a.leistungen, sd);
      a.befundTags = befundChips.wert();
      a.lieferumfang = lieferChips.wert();
      a.zustaendig = zustaendig.wert()[0] ?? zustand.person;
      a.prioritaet = prio.wert()[0] ?? 'Normal';
      a.deadline = deadline.value || undefined;
      a.lagerort = a.kistenNr ? `Kiste ${a.kistenNr}` : 'Werkbank';
      a.garantieMonate = sd.garantieMonate;
      await auftragSpeichern(a);
      for (const f of fotos) await fotoAblegen(f, a.id, 'Eingang', zustand.person);
      meldung(`Auftrag ${a.id} angelegt`);
      location.hash = `#/etikett/${encodeURIComponent(a.id)}?neu=1`;
    },
  },
    h('p', { class: 'nummer-vorschau' }, 'Neue Auftragsnummer: ', h('strong', {}, nummer)),
    h('fieldset', {}, h('legend', {}, 'Kunde'), feld('Kunde', kundeWahl), neuKundeBox, feld('Kommissionsnummer', komm)),
    h('fieldset', {}, h('legend', {}, 'Uhr'),
      markenListe,
      h('div', { class: 'zwei-spalten' }, feld('Marke', marke), feld('Modell', modell)),
      h('div', { class: 'zwei-spalten' }, feld('Referenz', referenz), feld('Seriennummer', seriennr)),
      h('div', { class: 'zwei-spalten' }, feld('Uhrentyp', typ), feld('Kisten-Nr.', kiste))),
    h('fieldset', {}, h('legend', {}, 'Leistungen'), leistungChips.el, preisHinweis),
    h('fieldset', {}, h('legend', {}, 'Eingangsbefund'), befundChips.el),
    h('fieldset', {}, h('legend', {}, 'Lieferumfang'), lieferChips.el),
    h('fieldset', {}, h('legend', {}, 'Organisation'),
      feld('Zuständig', zustaendig.el), feld('Priorität', prio.el), feld('Fertig bis', deadline)),
    h('fieldset', {}, h('legend', {}, 'Fotos'), fotoKnopf, fotoVorschau),
    h('button', { class: 'knopf primaer gross', type: 'submit', 'data-testid': 'anlegen' }, 'Auftrag anlegen & Etikett erzeugen'),
  );

  ziel.replaceChildren(seitenKopf('Neuer Auftrag', '#/'), formular);
}
