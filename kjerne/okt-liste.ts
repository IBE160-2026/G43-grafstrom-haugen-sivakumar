import type { Oppgave, Økt } from "./skjema";
import { lokalDato } from "./tid";

/**
 * Øktene i listene (FR-21, FR-24–26, 6.1): nummereringen «Økt n/N» og hvilke
 * økter som vises. Ren TypeScript: «nå» kommer inn som parameter, og ingenting
 * her lagres. Plasseringen i de smarte listene (samme regel som frist) står i
 * `smarteLister`, og rekkefølgen ved Prioritet og Nyeste i `flatElementer`.
 */

/** En økt i en liste, med oppgaven sin og nummeret «n/N». */
export type Øktelement = {
  type: "økt";
  økt: Økt;
  oppgave: Oppgave;
  /** n: plassen når oppgavens økter er sortert etter dato og start (fra 1). */
  nummer: number;
  /** N: antall økter på oppgaven. */
  av: number;
};

/** Dato, så start, så `createdAt` og `id`, så rekkefølgen alltid er den samme. */
export function sammenlignØkter(a: Økt, b: Økt): number {
  const ka = `${a.dato}T${a.start}`;
  const kb = `${b.dato}T${b.start}`;
  if (ka !== kb) return ka < kb ? -1 : 1;
  const opprettet = Date.parse(a.createdAt) - Date.parse(b.createdAt);
  if (opprettet !== 0) return opprettet;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

/** Øktene til oppgaven `oppgaveId`, sortert etter dato og start. Endrer ikke inndata. */
export function oppgavensØkter(økter: readonly Økt[], oppgaveId: string): Økt[] {
  return økter.filter((ø) => ø.oppgaveId === oppgaveId).sort(sammenlignØkter);
}

/**
 * Om økta står i listene. En avhuket økt står bare til dagen er over (6.2);
 * en økt som ikke er huket av, står alltid (i «Forfalt» når dagen er over).
 */
export function øktVises(økt: Økt, nå: Date): boolean {
  return økt.avhuket === null || økt.dato >= lokalDato(nå);
}

/**
 * Øktene som vises for `oppgaver`, med «n/N», sortert etter dato og start.
 * Bare økter til aktive oppgaver i `oppgaver` er med, så et filter på
 * oppgavene gjelder øktene deres også. N teller alle oppgavens økter.
 */
export function øktelementer(
  { oppgaver, økter }: { oppgaver: readonly Oppgave[]; økter: readonly Økt[] },
  nå: Date,
): Øktelement[] {
  const ut: Øktelement[] = [];
  for (const oppgave of oppgaver) {
    if (oppgave.fullført !== null) continue;
    const egne = oppgavensØkter(økter, oppgave.id);
    egne.forEach((økt, i) => {
      if (øktVises(økt, nå)) ut.push({ type: "økt", økt, oppgave, nummer: i + 1, av: egne.length });
    });
  }
  return ut.sort((a, b) => sammenlignØkter(a.økt, b.økt));
}
