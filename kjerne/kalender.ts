import { passerFilter, type Filter } from "./filter";
import type { Hendelse, Oppgave } from "./skjema";
import { listeFor, sammenlignOppgaver } from "./smarte-lister";
import { dagnummer, lokalDato, ukedag } from "./tid";

/**
 * Kalender med månedsvisning (FR-27, AD-1, AD-17, 5.6). Ren TypeScript:
 * «nå» kommer inn som parameter, og ingenting her lagres. Datoer er
 * `YYYY-MM-DD` i lokal tid, og uka går mandag–søndag. Datoregningen bruker
 * `Date.UTC` via `dagnummer`, så sommertid aldri flytter en dag.
 *
 * Aktive oppgaver vises på fristdagen, forfalte på opprinnelig dato med
 * forfalt-merke. Hendelser vises på sin `dato` (også nattevakter, bare
 * startdagen) og alltid uansett filter. Fullførte oppgaver vises ikke.
 * Fristfilteret fra Oppgaver gjelder ikke Kalender.
 */

/** Fulle månedsnavn, skrevet ut her uten språk-API-er (som `fristTekst`). */
export const MÅNEDSNAVN = [
  "januar", "februar", "mars", "april", "mai", "juni",
  "juli", "august", "september", "oktober", "november", "desember",
] as const;

/** Fulle ukedagsnavn med mandag først. */
export const UKEDAGSNAVN = ["mandag", "tirsdag", "onsdag", "torsdag", "fredag", "lørdag", "søndag"] as const;

/** Korte ukedagsnavn over kolonnene i rutenettet. */
export const UKEDAGER_KORT = ["man", "tir", "ons", "tor", "fre", "lør", "søn"] as const;

/** Et element på en dag i Kalender. */
export type Kalenderelement =
  | { type: "hendelse"; hendelse: Hendelse }
  | { type: "oppgave"; oppgave: Oppgave; forfalt: boolean };

function tosifret(tall: number): string {
  return String(tall).padStart(2, "0");
}

function deler(dag: string): [år: number, måned: number, dag: number] {
  const [å, m, d] = dag.split("-").map(Number);
  return [å, m, d];
}

/** Datoen for et dagnummer (dager siden 1970-01-01). */
function fraDagnummer(nummer: number): string {
  const d = new Date(nummer * 86_400_000);
  return `${String(d.getUTCFullYear()).padStart(4, "0")}-${tosifret(d.getUTCMonth() + 1)}-${tosifret(d.getUTCDate())}`;
}

/** Datoen `steg` dager fra `dag`. Piltastene bruker ±1 og ±7, også over månedsgrensen. */
export function flyttDag(dag: string, steg: number): string {
  return fraDagnummer(dagnummer(dag) + steg);
}

/** Den 1. i måneden til `dag`. */
export function førsteIMåned(dag: string): string {
  return `${dag.slice(0, 7)}-01`;
}

/** Den 1. i måneden `steg` måneder fra måneden til `dag` (‹ og ›). */
export function flyttMåned(dag: string, steg: number): string {
  const [år, måned] = deler(dag);
  const indeks = år * 12 + (måned - 1) + steg;
  const nyttÅr = Math.floor(indeks / 12);
  return `${String(nyttÅr).padStart(4, "0")}-${tosifret((indeks % 12) + 1)}-01`;
}

/** Om `a` og `b` ligger i samme måned. */
export function sammeMåned(a: string, b: string): boolean {
  return a.slice(0, 7) === b.slice(0, 7);
}

/** Antall dager i måneden til `dag`. */
function dagerIMåned(dag: string): number {
  return dagnummer(flyttMåned(dag, 1)) - dagnummer(førsteIMåned(dag));
}

/**
 * Ukene i rutenettet for måneden til `dag`: fra mandagen på eller før den 1.
 * til søndagen på eller etter siste dag, sju datoer per uke. Dager fra
 * nabomånedene er med, så hver uke er full.
 */
export function månedsrutenett(dag: string): string[][] {
  const første = førsteIMåned(dag);
  const start = dagnummer(første) - ukedag(første);
  const siste = dagnummer(første) + dagerIMåned(dag) - 1;
  const slutt = siste + (6 - ukedag(fraDagnummer(siste)));
  const uker: string[][] = [];
  for (let n = start; n <= slutt; n += 7) {
    uker.push(Array.from({ length: 7 }, (_, i) => fraDagnummer(n + i)));
  }
  return uker;
}

/** Overskriften over rutenettet, for eksempel «November 2026». */
export function månedsoverskrift(dag: string): string {
  const [år, måned] = deler(dag);
  const navn = MÅNEDSNAVN[måned - 1];
  return `${navn[0].toUpperCase()}${navn.slice(1)} ${år}`;
}

/** Full dag uten år, for eksempel «Onsdag 11. november». */
export function dagOverskrift(dag: string): string {
  const [, måned, d] = deler(dag);
  const navn = UKEDAGSNAVN[ukedag(dag)];
  return `${navn[0].toUpperCase()}${navn.slice(1)} ${d}. ${MÅNEDSNAVN[måned - 1]}`;
}

/** Dagen i måneden, for eksempel `11`. */
export function dagIMåned(dag: string): number {
  return deler(dag)[2];
}

/**
 * Valgt dag fra `?dag=`: en ekte dato som `YYYY-MM-DD`, ellers dagens dato
 * fra `nå` (stille fallback, også for `2026-13-40` og 30. februar).
 */
export function gyldigDag(verdi: string | null | undefined, nå: Date): string {
  if (typeof verdi !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(verdi)) return lokalDato(nå);
  const [år, måned, dag] = deler(verdi);
  if (år < 1 || måned < 1 || måned > 12 || dag < 1) return lokalDato(nå);
  return fraDagnummer(dagnummer(verdi)) === verdi ? verdi : lokalDato(nå);
}

/** Filteret slik det gjelder i Kalender: fristfilteret (I dag, Denne uken …) gjelder ikke. */
function kalenderfilter(filter: Filter): Filter {
  return { ...filter, frist: null };
}

function etterStart(a: Hendelse, b: Hendelse): number {
  if (a.start !== b.start) return a.start < b.start ? -1 : 1;
  if (a.slutt !== b.slutt) return a.slutt < b.slutt ? -1 : 1;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

type Data = { oppgaver: readonly Oppgave[]; hendelser: readonly Hendelse[] };

/**
 * Elementene for hver dag i `dager`, i samme rekkefølge som `elementerPåDag`.
 * Brukes av rutenettet, så dokumentet bare gås gjennom én gang per måned.
 */
export function elementerEtterDag(
  { oppgaver, hendelser }: Data,
  dager: readonly string[],
  filter: Filter,
  nå: Date,
): Map<string, Kalenderelement[]> {
  const ønsket = new Set(dager);
  const hendelserPå = new Map<string, Hendelse[]>();
  for (const h of hendelser) {
    if (!ønsket.has(h.dato)) continue;
    hendelserPå.set(h.dato, [...(hendelserPå.get(h.dato) ?? []), h]);
  }
  const oppgaverPå = new Map<string, Oppgave[]>();
  const f = kalenderfilter(filter);
  for (const o of oppgaver) {
    if (o.fullført !== null || o.frist === null || !ønsket.has(o.frist) || !passerFilter(o, f, nå)) continue;
    oppgaverPå.set(o.frist, [...(oppgaverPå.get(o.frist) ?? []), o]);
  }
  const ut = new Map<string, Kalenderelement[]>();
  for (const dag of ønsket) {
    const forfalt = listeFor(dag, nå) === "Forfalt";
    ut.set(dag, [
      ...(hendelserPå.get(dag) ?? []).sort(etterStart).map((hendelse): Kalenderelement => ({ type: "hendelse", hendelse })),
      ...(oppgaverPå.get(dag) ?? [])
        .sort(sammenlignOppgaver)
        .map((oppgave): Kalenderelement => ({ type: "oppgave", oppgave, forfalt })),
    ]);
  }
  return ut;
}

/**
 * Det som vises på `dag`: hendelsene med `dato` lik dagen sortert etter
 * start (aldri filtrert), så de aktive oppgavene med frist lik dagen som
 * passer filteret (uten fristfilteret), i standardrekkefølgen. Oppgavene er
 * merket forfalt når dagen er passert sett fra `nå`.
 */
export function elementerPåDag(data: Data, dag: string, filter: Filter, nå: Date): Kalenderelement[] {
  return elementerEtterDag(data, [dag], filter, nå).get(dag) ?? [];
}

/** Aktive oppgaver uten frist som passer filteret (uten fristfilteret), i standardrekkefølgen. */
export function ingenFrist(oppgaver: readonly Oppgave[], filter: Filter, nå: Date): Oppgave[] {
  const f = kalenderfilter(filter);
  return oppgaver
    .filter((o) => o.fullført === null && o.frist === null && passerFilter(o, f, nå))
    .sort(sammenlignOppgaver);
}

function antall(n: number, entall: string, flertall: string): string {
  return `${n} ${n === 1 ? entall : flertall}`;
}

/**
 * Teksten for skjermleser på en dag, for eksempel «Onsdag 11. november,
 * 2 oppgaver, 1 hendelse». Typer med 0 utelates. Forfalte oppgaver heter
 * «forfalt oppgave» / «forfalte oppgaver». Uten noe er det bare datoen.
 */
export function dagTekst(dag: string, elementer: readonly Kalenderelement[]): string {
  let oppgaver = 0;
  let forfalte = 0;
  let hendelser = 0;
  for (const e of elementer) {
    if (e.type === "hendelse") hendelser++;
    else if (e.forfalt) forfalte++;
    else oppgaver++;
  }
  const deler = [dagOverskrift(dag)];
  if (oppgaver > 0) deler.push(antall(oppgaver, "oppgave", "oppgaver"));
  if (forfalte > 0) deler.push(antall(forfalte, "forfalt oppgave", "forfalte oppgaver"));
  if (hendelser > 0) deler.push(antall(hendelser, "hendelse", "hendelser"));
  return deler.join(", ");
}
