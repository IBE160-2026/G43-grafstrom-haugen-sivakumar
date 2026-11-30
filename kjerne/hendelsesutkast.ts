import type { Hendelsesutkast } from "./hendelser";
import type { Hendelse } from "./skjema";

/**
 * Skjemaet «Ny hendelse» (5.3): feltene fra `Hendelsesutkast` som strenger,
 * pluss «🔒 Skjul tittel for KI». Ren TypeScript: ingen klokke og ingen
 * `crypto`. `id` og `nå` kommer inn fra butikken.
 */
export type Hendelsesskjemautkast = Hendelsesutkast & {
  /** «🔒 Skjul tittel for KI» (FR-38). Standard av. */
  skjulTittelForKi: boolean;
};

/** Et tomt hendelsesskjema. */
export const TOMT_HENDELSESUTKAST: Hendelsesskjemautkast = {
  tittel: "",
  dato: "",
  start: "",
  slutt: "",
  skjulTittelForKi: false,
};

/** Om to hendelsesutkast har nøyaktig like felt. Mellomrom teller. */
export function likeHendelsesutkast(a: Hendelsesskjemautkast, b: Hendelsesskjemautkast): boolean {
  return (
    a.tittel === b.tittel &&
    a.dato === b.dato &&
    a.start === b.start &&
    a.slutt === b.slutt &&
    a.skjulTittelForKi === b.skjulTittelForKi
  );
}

/**
 * Gjør et utkast om til en ny enkelthendelse med trimmet tittel. Sjekk
 * utkastet med `validerHendelse` først. Gjentakelse kommer med 5.7.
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

/** Skjemaverdiene for Endre (5.5): hendelsens felt slik de står i skjemaet. */
export function utkastFraHendelse(hendelse: Hendelse): Hendelsesskjemautkast {
  return {
    tittel: hendelse.tittel,
    dato: hendelse.dato,
    start: hendelse.start,
    slutt: hendelse.slutt,
    skjulTittelForKi: hendelse.skjulTittelForKi,
  };
}

/**
 * Hendelsen med feltene fra Endre-skjemaet (5.5) og trimmet tittel. `id`,
 * `createdAt`, `seriesId` og `gjentakelse` beholdes. Sjekk utkastet med
 * `validerHendelse` først.
 */
export function endretHendelse(hendelse: Hendelse, utkast: Hendelsesskjemautkast): Hendelse {
  return {
    ...hendelse,
    tittel: utkast.tittel.trim(),
    dato: utkast.dato,
    start: utkast.start,
    slutt: utkast.slutt,
    skjulTittelForKi: utkast.skjulTittelForKi,
  };
}
