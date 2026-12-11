import { hendelseSkjema, type Hendelse } from "./skjema";
import { lokalDato, lokaltKlokkeslett } from "./tid";

/**
 * Hendelsesreglene (AD-1, AD-5, FR-44, FR-45, FR-48): validering av et
 * hendelsesutkast, visning av klokkeslett med «(+1 dag)» og utvalget av
 * dagens hendelser ut fra «nå».
 *
 * Ren TypeScript: ingen import fra React, Next eller `lib/`. «Nå» kommer inn
 * som parameter, og ingen funksjon leser klokka. Datoer er `YYYY-MM-DD` og
 * klokkeslett `HH:mm` i lokal tid. Slutt før start betyr neste dag.
 *
 * Valideringen gir feilkoder, ikke tekster. Tekstene hører til skjemaet (5.3).
 */

/** Feltene valideringen sjekker. */
export const HENDELSESFELT = ["tittel", "dato", "start", "slutt"] as const;

export type Hendelsesfelt = (typeof HENDELSESFELT)[number];

/** Feilkodene valideringen kan gi. */
export const HENDELSESFEIL = ["påkrevd", "ugyldig", "lik-start"] as const;

export type Hendelsesfeil = (typeof HENDELSESFEIL)[number];

/** Et utkast fra skjemaet: alle felt som strenger, før en `Hendelse` finnes. */
export type Hendelsesutkast = Record<Hendelsesfelt, string>;

export type Valideringsresultat =
  | { gyldig: true }
  | { gyldig: false; feil: Partial<Record<Hendelsesfelt, Hendelsesfeil>> };

/** Tidsfeltene reglene under trenger. */
type Tidsrom = Pick<Hendelse, "start" | "slutt">;
type DatertTidsrom = Pick<Hendelse, "dato" | "start" | "slutt">;

const datoformat = hendelseSkjema.shape.dato;
const klokkeslettformat = hendelseSkjema.shape.start;

/**
 * Validerer et hendelsesutkast. Tittel med bare mellomrom regnes som tom.
 * Lik start og slutt er ugyldig (`slutt`: `lik-start`). Slutt før start er
 * gyldig og betyr at hendelsen slutter neste dag. Tittelen gis ikke tilbake
 * trimmet, så kalleren trimmer tittelen før lagring.
 */
export function validerHendelse(utkast: Hendelsesutkast): Valideringsresultat {
  const feil: Partial<Record<Hendelsesfelt, Hendelsesfeil>> = {};

  if (utkast.tittel.trim() === "") feil.tittel = "påkrevd";

  if (utkast.dato === "") feil.dato = "påkrevd";
  else if (!datoformat.safeParse(utkast.dato).success) feil.dato = "ugyldig";

  for (const felt of ["start", "slutt"] as const) {
    if (utkast[felt] === "") feil[felt] = "påkrevd";
    else if (!klokkeslettformat.safeParse(utkast[felt]).success) {
      feil[felt] = "ugyldig";
    }
  }

  if (!feil.start && !feil.slutt && utkast.start === utkast.slutt) {
    feil.slutt = "lik-start";
  }

  return Object.keys(feil).length === 0 ? { gyldig: true } : { gyldig: false, feil };
}

/** Om hendelsen slutter neste dag (slutt før start). */
export function slutterNesteDag(h: Tidsrom): boolean {
  return h.slutt < h.start;
}

/** `"HH:mm – HH:mm"`, med ` (+1 dag)` når hendelsen slutter neste dag. */
export function visTid(h: Tidsrom): string {
  const tid = `${h.start} – ${h.slutt}`;
  return slutterNesteDag(h) ? `${tid} (+1 dag)` : tid;
}

/**
 * Datoen `dager` dager fra `dato`. Regner med lokal midnatt, ikke med 24 t,
 * så sommertid ikke slår feil.
 */
function leggTilDager(dato: string, dager: number): string {
  const [år, måned, dag] = dato.split("-").map(Number);
  return lokalDato(new Date(år, måned - 1, dag + dager));
}

/** Slutten som `"YYYY-MM-DDTHH:mm"`. */
function sluttTidspunkt(h: DatertTidsrom): string {
  const dato = slutterNesteDag(h) ? leggTilDager(h.dato, 1) : h.dato;
  return `${dato}T${h.slutt}`;
}

/** Om hendelsen er over: «nå» er lik eller senere enn slutten (minuttnivå). */
export function erOver(h: DatertTidsrom, nå: Date): boolean {
  const nåTidspunkt = `${lokalDato(nå)}T${lokaltKlokkeslett(nå)}`;
  return nåTidspunkt >= sluttTidspunkt(h);
}

/**
 * Dagens hendelser: hendelser med dagens dato som ikke er over, pluss
 * hendelser fra i går som slutter neste dag og ikke er over ennå. Sortert
 * etter starttid, så nattevakter fra i går står først.
 */
export function dagensHendelser<T extends DatertTidsrom>(
  hendelser: readonly T[],
  nå: Date,
): T[] {
  const idag = lokalDato(nå);
  const igår = leggTilDager(idag, -1);
  return hendelser
    .filter(
      (h) =>
        (h.dato === idag || (h.dato === igår && slutterNesteDag(h))) &&
        !erOver(h, nå),
    )
    .sort((a, b) => {
      const ka = `${a.dato}T${a.start}`;
      const kb = `${b.dato}T${b.start}`;
      return ka < kb ? -1 : ka > kb ? 1 : 0;
    });
}

// ---------------------------------------------------------------------------
// Gjentakende hendelser (FR-46, FR-47, 5.7)
// ---------------------------------------------------------------------------

/** Regelen for en serie, slik den lagres på hver forekomst. */
export type Gjentakelse = NonNullable<Hendelse["gjentakelse"]>;

/** Valget «Gjenta» i Ny: ingen gjentakelse, eller et av intervallene. */
export type Gjenta = "ingen" | Gjentakelse["hver"];

/** Hva en endring eller sletting i en serie gjelder: «Bare denne» eller «Denne og alle senere». */
export type Omfang = "denne" | "senere";

/** Feilkodene for «Til og med». */
export const GJENTAKELSESFEIL = ["påkrevd", "ugyldig", "før-dato", "for-langt"] as const;

export type Gjentakelsesfeil = (typeof GJENTAKELSESFEIL)[number];

/** Dager mellom to forekomster. */
const INTERVALL: Record<Gjentakelse["hver"], number> = { uke: 7, "annenhver-uke": 14 };

/**
 * Om raden hører til en serie: både `seriesId` og `gjentakelse` er satt.
 * Ellers er den en enkelthendelse, også når bare ett av feltene er satt.
 */
export function iSerie(h: Pick<Hendelse, "seriesId" | "gjentakelse">): h is Hendelse & {
  seriesId: string;
  gjentakelse: Gjentakelse;
} {
  return h.seriesId !== null && h.gjentakelse !== null;
}

/**
 * Den siste lovlige sluttdatoen: samme måned og dag året etter. Finnes ikke
 * dagen (29.2), brukes siste dag i måneden (28.2). `leggTilDager` regner
 * ikke med år, så grensen lages fra den første i måneden.
 */
export function ettÅrEtter(dato: string): string {
  const [år, måned, dag] = dato.split("-").map(Number);
  // Datofeltet går til år 9999, og strengene sammenlignes tegn for tegn.
  if (år >= 9999) return "9999-12-31";
  const sisteIMåneden = new Date(år + 1, måned, 0).getDate();
  return lokalDato(new Date(år + 1, måned - 1, Math.min(dag, sisteIMåneden)));
}

/**
 * Validerer «Gjenta» og «Til og med». Med Gjenta Ingen er alt gyldig, og
 * sluttdatoen sjekkes ikke. Tom sluttdato gir `påkrevd`, feil format
 * `ugyldig`. `før-dato` og `for-langt` sjekkes bare når `dato` er gyldig.
 * Sluttdatoen kan være samme dag som `dato`, og høyst ett år etter
 * (`ettÅrEtter`).
 */
export function validerGjentakelse(
  dato: string,
  gjenta: Gjenta,
  sluttdato: string,
): { gyldig: true } | { gyldig: false; feil: Gjentakelsesfeil } {
  if (gjenta === "ingen") return { gyldig: true };
  if (sluttdato === "") return { gyldig: false, feil: "påkrevd" };
  if (!datoformat.safeParse(sluttdato).success) return { gyldig: false, feil: "ugyldig" };
  if (datoformat.safeParse(dato).success) {
    if (sluttdato < dato) return { gyldig: false, feil: "før-dato" };
    if (sluttdato > ettÅrEtter(dato)) return { gyldig: false, feil: "for-langt" };
  }
  return { gyldig: true };
}

/**
 * Folder ut en serie til én hendelse per gang (AD-4): første forekomst er
 * `mal.dato`, så +7 dager (hver uke) eller +14 (annenhver uke) til og med
 * `regel.sluttdato`. Alle radene får feltene fra `mal`, en ny id fra `nyId`,
 * felles `seriesId` og samme `gjentakelse`. Datoene regnes med lokal
 * midnatt, så sommertid ikke slår feil. Sluttdato før datoen gir ingen rader.
 * Løkka stopper også ved første dato som ikke er gyldig `YYYY-MM-DD` (etter
 * år 9999), så den alltid ender.
 */
export function foldUt(
  mal: Omit<Hendelse, "id" | "seriesId" | "gjentakelse">,
  regel: Gjentakelse,
  seriesId: string,
  nyId: () => string,
): Hendelse[] {
  const rader: Hendelse[] = [];
  const gjentakelse = { hver: regel.hver, sluttdato: regel.sluttdato };
  for (let n = 0; ; n++) {
    const dato = leggTilDager(mal.dato, n * INTERVALL[regel.hver]);
    // Etter år 9999 er datoen ikke lenger `YYYY-MM-DD` og sorterer feil som streng.
    if (!datoformat.safeParse(dato).success || dato > regel.sluttdato) break;
    rader.push({ ...mal, id: nyId(), dato, seriesId, gjentakelse: { ...gjentakelse } });
  }
  return rader;
}

/** Feltene fra Endre-skjemaet, med trimmet tittel. */
export type Hendelsesfelter = Pick<Hendelse, "tittel" | "dato" | "start" | "slutt" | "skjulTittelForKi">;

/** Radene i samme serie som `valgt`, `valgt` medregnet. */
function iSammeSerie(
  h: Hendelse,
  valgt: Hendelse & { seriesId: string },
): h is Hendelse & { seriesId: string; gjentakelse: Gjentakelse } {
  return iSerie(h) && h.seriesId === valgt.seriesId;
}

/**
 * Løsner hver av seriene `serier` som har nøyaktig én rad igjen: raden får
 * `seriesId` og `gjentakelse` `null`, som en enkelthendelse (5.7, retro-tiltak
 * #16). Id, dato, tittel, tider, 🔒 og `createdAt` beholdes. Andre serier
 * røres ikke, heller ikke en som alt hadde én rad.
 */
function løsnEnslige(hendelser: Hendelse[], serier: readonly string[]): Hendelse[] {
  const enslige = serier.filter((s) => hendelser.filter((h) => iSerie(h) && h.seriesId === s).length === 1);
  if (enslige.length === 0) return hendelser;
  return hendelser.map((h) =>
    iSerie(h) && enslige.includes(h.seriesId) ? { ...h, seriesId: null, gjentakelse: null } : h,
  );
}

/** Radene i serien før `d` får sluttdatoen dagen før `d`. */
function avsluttFør(h: Hendelse & { gjentakelse: Gjentakelse }, d: string): Hendelse {
  return { ...h, gjentakelse: { ...h.gjentakelse, sluttdato: leggTilDager(d, -1) } };
}

/**
 * Endrer hendelsen `id` med `felter` (5.5, 5.7). Gir den nye lista, eller
 * `null` ved ukjent id eller når regelen ikke tillater endringen.
 *
 * - Enkelthendelse: feltene endres som før, og `seriesId` og `gjentakelse`
 *   beholdes. `omfang` betyr ingenting.
 * - «Bare denne» i en serie: bare raden får feltene, også en ny dato, og
 *   løsnes fra serien (`seriesId` og `gjentakelse` blir `null`).
 * - «Denne og alle senere»: radene i serien med dato ≥ D (datoen til den
 *   valgte raden) får tittel, start, slutt og 🔒 og en ny felles `seriesId`
 *   fra `nyId`. Dato, id, `createdAt` og `gjentakelse` beholdes. Radene før D
 *   får sluttdato D − 1. Ingen rader legges til eller slettes. En ny dato
 *   gjelder bare denne, så `felter.dato` ≠ D gir `null`.
 * - I begge serie-grenene løsnes en berørt serie (den gamle, og den nye ved
 *   deling) som står igjen med bare én rad, som ved «Bare denne».
 */
export function endreSerie(
  hendelser: readonly Hendelse[],
  id: string,
  felter: Hendelsesfelter,
  omfang: Omfang,
  nyId: () => string,
): Hendelse[] | null {
  const valgt = hendelser.find((h) => h.id === id);
  if (!valgt) return null;
  if (!iSerie(valgt)) return hendelser.map((h) => (h.id === id ? { ...h, ...felter } : h));
  if (omfang === "denne") {
    return løsnEnslige(
      hendelser.map((h) => (h.id === id ? { ...h, ...felter, seriesId: null, gjentakelse: null } : h)),
      [valgt.seriesId],
    );
  }
  const d = valgt.dato;
  if (felter.dato !== d) return null;
  const nySerie = nyId();
  const { tittel, start, slutt, skjulTittelForKi } = felter;
  return løsnEnslige(
    hendelser.map((h) => {
      if (!iSammeSerie(h, valgt)) return h;
      if (h.dato < d) return avsluttFør(h, d);
      return { ...h, tittel, start, slutt, skjulTittelForKi, seriesId: nySerie };
    }),
    [valgt.seriesId, nySerie],
  );
}

/**
 * Sletter hendelsen `id` (5.5, 5.7). Gir den nye lista, eller `null` ved
 * ukjent id. «Bare denne» og enkelthendelser: bare raden slettes. «Denne og
 * alle senere»: radene i serien med dato ≥ D slettes, og radene før D får
 * sluttdato D − 1. Er D den første forekomsten, slettes hele serien. Står
 * serien igjen med bare én rad etter sletting i en serie, løsnes den raden
 * (`seriesId` og `gjentakelse` blir `null`).
 */
export function slettSerie(hendelser: readonly Hendelse[], id: string, omfang: Omfang): Hendelse[] | null {
  const valgt = hendelser.find((h) => h.id === id);
  if (!valgt) return null;
  if (!iSerie(valgt)) return hendelser.filter((h) => h.id !== id);
  if (omfang === "denne") return løsnEnslige(hendelser.filter((h) => h.id !== id), [valgt.seriesId]);
  const d = valgt.dato;
  return løsnEnslige(
    hendelser.flatMap((h) => {
      if (!iSammeSerie(h, valgt)) return [h];
      return h.dato < d ? [avsluttFør(h, d)] : [];
    }),
    [valgt.seriesId],
  );
}
