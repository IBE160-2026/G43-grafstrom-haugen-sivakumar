import { dagensHendelser } from "./hendelser";
import { sammenlignØkter, øktelementer, type Øktelement } from "./okt-liste";
import type { Hendelse, Oppgave, Økt } from "./skjema";
import { dagnummer, lokalDato, ukedag } from "./tid";

/**
 * De fem smarte listene (FR-20–24, AD-1, AD-5). Ren TypeScript: «nå» kommer
 * alltid inn som parameter, og listene regnes ut hver gang og lagres aldri.
 * Uka går mandag–søndag, og alle dager regnes på lokal dato (`YYYY-MM-DD`).
 */

/** Listene i fast rekkefølge. */
export const LISTER = ["Forfalt", "I dag", "Denne uken", "Senere", "Ingen frist"] as const;

export type Liste = (typeof LISTER)[number];

/**
 * Et element i en liste. Dagens hendelser (5.4) står øverst i «I dag» og
 * teller ikke i `antall`. Økter (6.1) teller i `antall`.
 */
export type Listeelement =
  | { type: "oppgave"; oppgave: Oppgave }
  | { type: "hendelse"; hendelse: Hendelse }
  | Øktelement;

export type SmartListe = {
  liste: Liste;
  elementer: Listeelement[];
  /** Antallet i overskriften. Teller oppgaver og økter, aldri hendelser. */
  antall: number;
};

/** Dager fra lokal dato i `nå` til `frist`. Negativt når fristen er passert. */
function dagerTil(frist: string, nå: Date): number {
  return dagnummer(frist) - dagnummer(lokalDato(nå));
}

/** Dager fra `nå` til søndag samme uke (0 på søndag). */
function dagerTilSøndag(nå: Date): number {
  return 6 - ukedag(lokalDato(nå));
}

/** Hvilken liste en oppgave med `frist` hører til, sett fra `nå`. */
export function listeFor(frist: string | null, nå: Date): Liste {
  if (frist === null) return "Ingen frist";
  const dager = dagerTil(frist, nå);
  if (dager < 0) return "Forfalt";
  if (dager === 0) return "I dag";
  if (dager <= dagerTilSøndag(nå)) return "Denne uken";
  return "Senere";
}

export const PRIORITETSRANG: Record<Oppgave["prioritet"], number> = { Høy: 0, Middels: 1, Lav: 2 };

/**
 * Standardrekkefølgen: frist stigende (uten frist sist), så prioritet
 * Høy → Middels → Lav, så `createdAt` eldste først. ID til slutt, så
 * rekkefølgen alltid er den samme. Brukes også av sorteringen i 2.5.
 */
export function sammenlignOppgaver(a: Oppgave, b: Oppgave): number {
  if (a.frist !== b.frist) {
    if (a.frist === null) return 1;
    if (b.frist === null) return -1;
    return a.frist < b.frist ? -1 : 1;
  }
  const prioritet = PRIORITETSRANG[a.prioritet] - PRIORITETSRANG[b.prioritet];
  if (prioritet !== 0) return prioritet;
  const opprettet = Date.parse(a.createdAt) - Date.parse(b.createdAt);
  if (opprettet !== 0) return opprettet;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

/** Datoen et element sorteres på i lista: fristen for en oppgave, datoen for en økt. */
function datoFor(element: Øktelement | { type: "oppgave"; oppgave: Oppgave }): string | null {
  return element.type === "økt" ? element.økt.dato : element.oppgave.frist;
}

/**
 * Rekkefølgen i en liste: dato stigende (uten frist sist). På samme dato
 * står økter først, etter starttid, så oppgavene i standardrekkefølgen.
 */
function sammenlignElementer(
  a: Øktelement | { type: "oppgave"; oppgave: Oppgave },
  b: Øktelement | { type: "oppgave"; oppgave: Oppgave },
): number {
  const da = datoFor(a);
  const db = datoFor(b);
  if (da !== db) {
    if (da === null) return 1;
    if (db === null) return -1;
    return da < db ? -1 : 1;
  }
  if (a.type === "økt" && b.type === "økt") return sammenlignØkter(a.økt, b.økt);
  if (a.type === "økt") return -1;
  if (b.type === "økt") return 1;
  return sammenlignOppgaver(a.oppgave, b.oppgave);
}

/**
 * Alle fem listene i fast rekkefølge, også de tomme. Fullførte oppgaver er
 * utelatt, og hver aktiv oppgave ligger i nøyaktig én liste. Dagens hendelser
 * (`dagensHendelser`, FR-48) står først i «I dag» og teller ikke i `antall`.
 * Hendelser fra andre dager er ikke med.
 *
 * Øktene (6.1) til aktive oppgaver i `oppgaver` står i lista for sin dato
 * (samme regel som frist), så en økt som ikke er huket av når dagen er over,
 * står i «Forfalt». De teller i `antall`. Økter til oppgaver som ikke er med
 * i `oppgaver` (filtrert bort), vises ikke.
 */
export function smarteLister(
  {
    oppgaver,
    hendelser = [],
    økter = [],
  }: { oppgaver: readonly Oppgave[]; hendelser?: readonly Hendelse[]; økter?: readonly Økt[] },
  nå: Date,
): SmartListe[] {
  type Element = Øktelement | { type: "oppgave"; oppgave: Oppgave };
  const grupper = new Map<Liste, Element[]>(LISTER.map((liste) => [liste, []]));
  for (const oppgave of oppgaver) {
    if (oppgave.fullført !== null) continue;
    grupper.get(listeFor(oppgave.frist, nå))!.push({ type: "oppgave", oppgave });
  }
  for (const element of øktelementer({ oppgaver, økter }, nå)) {
    grupper.get(listeFor(element.økt.dato, nå))!.push(element);
  }
  return LISTER.map((liste) => {
    const elementer: Listeelement[] = grupper.get(liste)!.sort(sammenlignElementer);
    if (liste !== "I dag") return { liste, elementer, antall: elementer.length };
    const idag = dagensHendelser(hendelser, nå).map((hendelse): Listeelement => ({ type: "hendelse", hendelse }));
    return { liste, elementer: [...idag, ...elementer], antall: elementer.length };
  });
}

const UKEDAGER = ["mandag", "tirsdag", "onsdag", "torsdag", "fredag", "lørdag", "søndag"] as const;
/** Forkortede månedsnavn, som i fristmerkelappen («18. nov»). */
export const MÅNEDER = [
  "jan", "feb", "mars", "apr", "mai", "juni",
  "juli", "aug", "sep", "okt", "nov", "des",
] as const;

/**
 * Fristmerkelappen på kortet. Relative ord vinner over dato: «i går»,
 * ingen merkelapp i dag (overskriften sier det), «i morgen» (også i Senere på
 * søndag), ukedag resten av uka, ellers «18. nov» med år når året ikke er det
 * samme som i `nå`. Ingen frist gir ingen merkelapp. Skrives ut her, uten
 * språk-API-er, så resultatet ikke avhenger av nettleserens språk.
 */
export function fristMerkelapp(frist: string | null, nå: Date): string | null {
  if (frist === null) return null;
  const dager = dagerTil(frist, nå);
  if (dager === 0) return null;
  if (dager === -1) return "i går";
  if (dager === 1) return "i morgen";
  if (dager > 1 && dager <= dagerTilSøndag(nå)) return UKEDAGER[ukedag(frist)];
  const [år, måned, dag] = frist.split("-").map(Number);
  const dato = `${dag}. ${MÅNEDER[måned - 1]}`;
  return år === nå.getFullYear() ? dato : `${dato} ${år}`;
}

/**
 * Full frist i detaljen: «Fredag 13. nov», med år når året ikke er det samme
 * som i `nå` («Fredag 13. nov 2026»). Ingen relative ord, så datoen alltid står.
 */
export function fristTekst(frist: string, nå: Date): string {
  const [år, måned, dag] = frist.split("-").map(Number);
  const navn = UKEDAGER[ukedag(frist)];
  const dato = `${navn[0].toUpperCase()}${navn.slice(1)} ${dag}. ${MÅNEDER[måned - 1]}`;
  return år === nå.getFullYear() ? dato : `${dato} ${år}`;
}
