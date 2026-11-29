/**
 * Maskering før sending til KI (FR-42, story 4.10). Bytter telefonnumre og
 * e-postadresser med plassholdere. Navn, adresser, personnummer og
 * helseopplysninger maskeres ikke.
 *
 * Ren TypeScript uten klokke eller nettleser (AD-1). Idempotent: plassholderne
 * inneholder verken sifre eller `@`, så maskert tekst endres ikke på nytt.
 */

export const PLASSHOLDER_TELEFON = "[telefon]";
export const PLASSHOLDER_EPOST = "[e-post]";

/**
 * `navn.etternavn+tag@domene.no`, uavhengig av store og små bokstaver. Treffet
 * kan ikke starte midt i en lokaldel (lookbehind), så hele kjeden byttes og
 * lange tekster uten `@` sjekkes i lineær tid. Lokaldelen kan inneholde `@`,
 * så `a@b.c@d.no` blir én plassholder uten rester.
 */
const LOKAL = "[\\p{L}\\p{N}._%+'-]";
const EPOST = new RegExp(
  `(?<![\\p{L}\\p{N}._%+'@-])${LOKAL}+(?:@${LOKAL}+)*@[\\p{L}\\p{N}-]+(?:\\.[\\p{L}\\p{N}-]+)*\\.\\p{L}{2,}`,
  "giu",
);

/** Skilletegn mellom gruppene i et telefonnummer, også hardt, smalt og tynt mellomrom. */
const S = "[ .\\u00A0\\u2009\\u202F-]";

/** Landskoden `+47`/`0047` foran nummeret. */
const LANDSKODE = `(?:(?:\\+|00)47${S}?)?`;

/**
 * Norske nummer med 8 sifre som starter på 2–9, eventuelt med `+47`/`0047`
 * foran. Uten skille, eller i gruppene 2-2-2-2 og 3-2-3 med samme skilletegn
 * mellom alle gruppene. Sifre inntil bokstaver eller flere sifre er ikke et
 * telefonnummer. Et gruppert nummer avvises også når det står skilletegn og
 * siffer rett før eller etter, så lengre tallrekker («91 23 45 67 89») ikke
 * maskeres delvis. Et nummer uten skille kan ikke være del av en slik rekke,
 * så det maskeres også ved siden av andre tall («91234567 92345678»).
 */
const TELEFON = new RegExp(
  `(?<![\\p{L}\\p{N}+])(?:` +
    `${LANDSKODE}[2-9]\\d{7}(?![\\p{L}\\p{N}])` +
    `|(?<!\\p{N}${S})${LANDSKODE}` +
    `(?:[2-9]\\d(${S})\\d{2}\\1\\d{2}\\1\\d{2}|[2-9]\\d{2}(${S})\\d{2}\\2\\d{3})` +
    `(?![\\p{L}\\p{N}])(?!${S}\\p{N})` +
    `)`,
  "gu",
);

/** Bytter telefonnumre og e-postadresser i teksten med plassholdere. */
export function masker(tekst: string): string {
  return tekst.replace(EPOST, PLASSHOLDER_EPOST).replace(TELEFON, PLASSHOLDER_TELEFON);
}
