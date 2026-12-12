import type { Gjenta, Hendelsesfelter, Hendelsesutkast } from "./hendelser";
import type { Hendelse } from "./skjema";

/**
 * Skjemaet «Ny hendelse» (5.3): feltene fra `Hendelsesutkast` som strenger,
 * pluss «🔒 Skjul tittel for KI». Ren TypeScript: ingen klokke og ingen
 * `crypto`. `id` og `nå` kommer inn fra butikken.
 */
export type Hendelsesskjemautkast = Hendelsesutkast & {
  /** «🔒 Skjul tittel for KI» (FR-38). Standard av. */
  skjulTittelForKi: boolean;
  /** «Gjenta» (5.7): bare i Ny. Standard Ingen. */
  gjenta: Gjenta;
  /**
   * «Til og med» (5.7): sluttdatoen i serien, `YYYY-MM-DD` eller `""`. Står
   * igjen i utkastet når Gjenta settes tilbake til Ingen, men brukes da ikke.
   */
  sluttdato: string;
};

/** Et tomt hendelsesskjema. */
export const TOMT_HENDELSESUTKAST: Hendelsesskjemautkast = {
  tittel: "",
  dato: "",
  start: "",
  slutt: "",
  skjulTittelForKi: false,
  gjenta: "ingen",
  sluttdato: "",
};

/**
 * Om to hendelsesutkast har nøyaktig like felt. Mellomrom teller. «Til og
 * med» teller bare når Gjenta ikke er Ingen, for da er feltet skjult og
 * brukes ikke (5.7, beslutning b i kodegjennomgangen).
 */
export function likeHendelsesutkast(a: Hendelsesskjemautkast, b: Hendelsesskjemautkast): boolean {
  return (
    a.tittel === b.tittel &&
    a.dato === b.dato &&
    a.start === b.start &&
    a.slutt === b.slutt &&
    a.skjulTittelForKi === b.skjulTittelForKi &&
    a.gjenta === b.gjenta &&
    (a.gjenta === "ingen" || a.sluttdato === b.sluttdato)
  );
}

/**
 * Gjør et utkast om til en ny enkelthendelse med trimmet tittel. Sjekk
 * utkastet med `validerHendelse` først. Gjenta og «Til og med» brukes ikke
 * her: en serie foldes ut fra denne hendelsen med `foldUt` (5.7).
 */
export function nyHendelse(utkast: Hendelsesskjemautkast, id: string, nå: Date): Hendelse {
  return {
    id,
    tittel: utkast.tittel.trim(),
    dato: utkast.dato,
    start: utkast.start,
    slutt: utkast.slutt,
    skjulTittelForKi: utkast.skjulTittelForKi,
    seriesId: null,
    gjentakelse: null,
    createdAt: nå.toISOString(),
  };
}

/**
 * Skjemaverdiene for Endre (5.5): hendelsens felt slik de står i skjemaet.
 * Endre viser aldri Gjenta, så `gjenta` er alltid Ingen og `sluttdato` tom
 * (5.7), og et uendret Lagre gir hverken «Forkaste endringene?» eller valget.
 */
export function utkastFraHendelse(hendelse: Hendelse): Hendelsesskjemautkast {
  return {
    tittel: hendelse.tittel,
    dato: hendelse.dato,
    start: hendelse.start,
    slutt: hendelse.slutt,
    skjulTittelForKi: hendelse.skjulTittelForKi,
    gjenta: "ingen",
    sluttdato: "",
  };
}

/** Feltene fra Endre-skjemaet med trimmet tittel, uten Gjenta og «Til og med» (5.7). */
export function hendelsesfelter(utkast: Hendelsesskjemautkast): Hendelsesfelter {
  return {
    tittel: utkast.tittel.trim(),
    dato: utkast.dato,
    start: utkast.start,
    slutt: utkast.slutt,
    skjulTittelForKi: utkast.skjulTittelForKi,
  };
}

/**
 * Hendelsen med feltene fra Endre-skjemaet (5.5) og trimmet tittel. `id`,
 * `createdAt`, `seriesId` og `gjentakelse` beholdes. Sjekk utkastet med
 * `validerHendelse` først.
 */
export function endretHendelse(hendelse: Hendelse, utkast: Hendelsesskjemautkast): Hendelse {
  return { ...hendelse, ...hendelsesfelter(utkast) };
}

/**
 * Om Endre-skjemaet (5.5) er uendret mot `hendelse` når tittelen trimmes som
 * ved lagring, på begge sider (også en lagret tittel med mellomrom, f.eks.
 * fra import). Én regel for Lagre, butikken og Esc og tilbakepila, så et
 * mellomrom foran eller bak tittelen hverken gir valget eller «Forkaste
 * endringene?». Gjelder bare Endre hendelse: i Ny teller mellomrom
 * (`likeHendelsesutkast`).
 */
export function uendretHendelse(hendelse: Hendelse, utkast: Hendelsesskjemautkast): boolean {
  return likeHendelsesutkast(
    utkastFraHendelse(endretHendelse(hendelse, utkast)),
    utkastFraHendelse(endretHendelse(hendelse, utkastFraHendelse(hendelse))),
  );
}
