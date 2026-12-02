import { øktSkjema, type Økt } from "./skjema";

/**
 * Skjemaet for en økt studenten legger inn selv (FR-51, 6.1): validering og
 * den nye økta. *Endre tid* (6.2) bruker det samme skjemaet og den samme
 * valideringen.
 *
 * Ren TypeScript: ingen klokke og ingen `crypto`. `id` og `nå` kommer inn fra
 * butikken. Datoer er `YYYY-MM-DD` og klokkeslett `HH:mm` i lokal tid.
 *
 * Manuelle økter har ingen av grensene i FR-49 (lengde, tidsrom, fortid,
 * frist eller overlapp). Det eneste kravet utover gyldige verdier er at
 * slutt er etter start samme dag. Valideringen gir feilkoder, ikke tekster.
 */

/** Feltene i skjemaet. */
export const ØKTFELT = ["dato", "start", "slutt"] as const;

export type Øktfelt = (typeof ØKTFELT)[number];

/** Feilkodene valideringen kan gi. `før-start` gjelder bare `slutt`. */
export type Øktfeil = "påkrevd" | "ugyldig" | "før-start";

/** Et utkast fra skjemaet: alle felt som strenger. */
export type Øktutkast = Record<Øktfelt, string>;

export const TOMT_ØKTUTKAST: Øktutkast = { dato: "", start: "", slutt: "" };

export type Øktvalidering =
  | { gyldig: true }
  | { gyldig: false; feil: Partial<Record<Øktfelt, Øktfeil>> };

const datoformat = øktSkjema.shape.dato;
const klokkeslettformat = øktSkjema.shape.start;

/**
 * Validerer et øktutkast: gyldig dato, gyldige klokkeslett og slutt etter
 * start. Lik start og slutt, og slutt før start, gir `slutt: "før-start"`.
 */
export function validerØkt(utkast: Øktutkast): Øktvalidering {
  const feil: Partial<Record<Øktfelt, Øktfeil>> = {};

  if (utkast.dato === "") feil.dato = "påkrevd";
  else if (!datoformat.safeParse(utkast.dato).success) feil.dato = "ugyldig";

  for (const felt of ["start", "slutt"] as const) {
    if (utkast[felt] === "") feil[felt] = "påkrevd";
    else if (!klokkeslettformat.safeParse(utkast[felt]).success) feil[felt] = "ugyldig";
  }

  // `HH:mm` sammenlignes riktig som tekst.
  if (!feil.start && !feil.slutt && utkast.slutt <= utkast.start) feil.slutt = "før-start";

  return Object.keys(feil).length === 0 ? { gyldig: true } : { gyldig: false, feil };
}

/**
 * Den nye økta med `avhuket: null` og `kilde` (standard `"manuell"`; et godtatt
 * øktforslag får `"ki"`, 6.6). Sjekk utkastet med `validerØkt` først.
 */
export function nyØkt(oppgaveId: string, utkast: Øktutkast, id: string, nå: Date, kilde: Økt["kilde"] = "manuell"): Økt {
  return {
    id,
    oppgaveId,
    dato: utkast.dato,
    start: utkast.start,
    slutt: utkast.slutt,
    kilde,
    avhuket: null,
    createdAt: nå.toISOString(),
  };
}

/** Skjemaverdiene for *Endre tid* (6.2): øktas dato, start og slutt. */
export function utkastFraØkt(økt: Økt): Øktutkast {
  return { dato: økt.dato, start: økt.start, slutt: økt.slutt };
}

/**
 * Økta med ny tid fra *Endre tid* (6.2). Bare `dato`, `start` og `slutt`
 * endres; `id`, `oppgaveId`, `kilde`, `avhuket` og `createdAt` beholdes.
 * Sjekk utkastet med `validerØkt` først.
 */
export function endretØkt(økt: Økt, utkast: Øktutkast): Økt {
  return { ...økt, dato: utkast.dato, start: utkast.start, slutt: utkast.slutt };
}
