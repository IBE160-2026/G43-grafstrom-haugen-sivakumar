import { passerFilter, type Filter } from "./filter";
import { sammenlignØkter, øktelementer } from "./okt-liste";
import type { Hendelse, Oppgave, Økt } from "./skjema";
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
 *
 * Økter vises på sin `dato` for aktive oppgaver som passer filteret (uten
 * fristfilteret), med «n/N» fra `oppgavensØkter`. `øktVises` avgjør om en
 * avhuket økt står, og en økt på en passert dag som ikke er huket av, er
 * forfalt (beslutning 2A).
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
  | {
      type: "økt";
      økt: Økt;
      oppgave: Oppgave;
      /** n: plassen blant oppgavens økter sortert etter dato og start (fra 1). */
      nummer: number;
      /** N: antall økter på oppgaven. */
      av: number;
      /** Dagen er passert, og økta er ikke huket av. */
      forfalt: boolean;
    }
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

type Data = { oppgaver: readonly Oppgave[]; hendelser: readonly Hendelse[]; økter: readonly Økt[] };

type Kalenderøkt = Extract<Kalenderelement, { type: "økt" }>;
type Hendelseselement = Extract<Kalenderelement, { type: "hendelse" }>;

/** Hendelser og økter etter start; ved lik start kommer hendelsen først. */
function etterStartFlettet(a: Hendelseselement | Kalenderøkt, b: Hendelseselement | Kalenderøkt): number {
  const sa = a.type === "hendelse" ? a.hendelse.start : a.økt.start;
  const sb = b.type === "hendelse" ? b.hendelse.start : b.økt.start;
  if (sa !== sb) return sa < sb ? -1 : 1;
  if (a.type !== b.type) return a.type === "hendelse" ? -1 : 1;
  if (a.type === "hendelse" && b.type === "hendelse") return etterStart(a.hendelse, b.hendelse);
  if (a.type === "økt" && b.type === "økt") return sammenlignØkter(a.økt, b.økt);
  return 0;
}

/**
 * Elementene for hver dag i `dager`, i samme rekkefølge som `elementerPåDag`.
 * Brukes av rutenettet, så dokumentet bare gås gjennom én gang per måned.
 */
export function elementerEtterDag(
  { oppgaver, hendelser, økter }: Data,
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
  // Samme utvalg og «n/N» som listene (`øktelementer`), med oppgavene som passer filteret.
  // En avhuket økt på en passert dag er alt borte (`øktVises`), så forfalt er bare datoen.
  const iDag = lokalDato(nå);
  const økterPå = new Map<string, Kalenderøkt[]>();
  const aktuelle = oppgaver.filter((o) => passerFilter(o, f, nå));
  for (const e of øktelementer({ oppgaver: aktuelle, økter }, nå)) {
    if (!ønsket.has(e.økt.dato)) continue;
    const element: Kalenderøkt = { ...e, forfalt: e.økt.dato < iDag };
    økterPå.set(e.økt.dato, [...(økterPå.get(e.økt.dato) ?? []), element]);
  }
  const ut = new Map<string, Kalenderelement[]>();
  for (const dag of ønsket) {
    const forfalt = listeFor(dag, nå) === "Forfalt";
    const medStart: (Hendelseselement | Kalenderøkt)[] = [
      ...(hendelserPå.get(dag) ?? []).map((hendelse): Hendelseselement => ({ type: "hendelse", hendelse })),
      ...(økterPå.get(dag) ?? []),
    ];
    ut.set(dag, [
      ...medStart.sort(etterStartFlettet),
      ...(oppgaverPå.get(dag) ?? [])
        .sort(sammenlignOppgaver)
        .map((oppgave): Kalenderelement => ({ type: "oppgave", oppgave, forfalt })),
    ]);
  }
  return ut;
}

/**
 * Det som vises på `dag`: hendelsene med `dato` lik dagen (aldri filtrert) og
 * øktene på dagen, flettet etter start (ved lik start hendelsen først), så de
 * aktive oppgavene med frist lik dagen som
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
 * Elementene som får plass i en dag i rutenettet fra `md` (høyst `maks`), i
 * samme rekkefølge som `elementerEtterDag`. Er det ikke plass til alt og dagen
 * har en oppgave, holdes siste plass av til den første oppgaven, så en frist
 * aldri havner bak «+n til» (Lenas gjennomgang av del 1). Resten telles i «+n til».
 */
export function synligeIDag(elementer: readonly Kalenderelement[], maks: number): Kalenderelement[] {
  if (elementer.length <= maks) return [...elementer];
  const første = elementer.slice(0, maks);
  if (første.some((e) => e.type === "oppgave")) return første;
  const oppgave = elementer.find((e) => e.type === "oppgave");
  return oppgave ? [...første.slice(0, maks - 1), oppgave] : første;
}

/**
 * Tittelen på et element i en dag i rutenettet fra `md`. En økt står som
 * «09:00 Levere rapport 1/3», med oppgavenavnet foran n/N så det ikke kuttes
 * bort i smale celler. Hendelser har starttid, oppgaver bare teksten.
 */
export function celletittel(e: Kalenderelement): string {
  if (e.type === "hendelse") return `${e.hendelse.start} ${e.hendelse.tittel}`;
  if (e.type === "økt") return `${e.økt.start} ${e.oppgave.tekst} ${e.nummer}/${e.av}`;
  return e.oppgave.tekst;
}

/**
 * Teksten for skjermleser på en dag, for eksempel «Onsdag 11. november,
 * 2 oppgaver, 1 økt, 1 hendelse». Rekkefølgen er oppgaver, forfalte oppgaver,
 * økter, forfalte økter, hendelser, og typer med 0 utelates. Uten noe er det
 * bare datoen.
 */
export function dagTekst(dag: string, elementer: readonly Kalenderelement[]): string {
  let oppgaver = 0;
  let forfalte = 0;
  let økter = 0;
  let forfalteØkter = 0;
  let hendelser = 0;
  for (const e of elementer) {
    if (e.type === "hendelse") hendelser++;
    else if (e.type === "økt") {
      if (e.forfalt) forfalteØkter++;
      else økter++;
    } else if (e.forfalt) forfalte++;
    else oppgaver++;
  }
  const deler = [dagOverskrift(dag)];
  if (oppgaver > 0) deler.push(antall(oppgaver, "oppgave", "oppgaver"));
  if (forfalte > 0) deler.push(antall(forfalte, "forfalt oppgave", "forfalte oppgaver"));
  if (økter > 0) deler.push(antall(økter, "økt", "økter"));
  if (forfalteØkter > 0) deler.push(antall(forfalteØkter, "forfalt økt", "forfalte økter"));
  if (hendelser > 0) deler.push(antall(hendelser, "hendelse", "hendelser"));
  return deler.join(", ");
}
