import { øktelementer, type Øktelement } from "./okt-liste";
import type { Oppgave, Økt } from "./skjema";
import { PRIORITETSRANG, fristMerkelapp, listeFor, sammenlignOppgaver, type Liste } from "./smarte-lister";

/**
 * Filter og sortering på Oppgaver (FR-25, FR-26, AD-1, AD-17). Ren
 * TypeScript: «nå» kommer inn som parameter, og ingenting her lagres.
 * Filteret ligger i butikkens `visning`, sorteringen er lokal i lista.
 */

export type Etikett = NonNullable<Oppgave["etikett"]>;
export type Prioritet = Oppgave["prioritet"];

/** Ett valg per kategori. `null` betyr at kategorien ikke filtrerer. */
export type Filter = {
  etikett: Etikett | null;
  prioritet: Prioritet | null;
  /** Fristvalgene er de smarte listene, så de betyr det samme som overskriftene. */
  frist: Liste | null;
  prosjekt: string | null;
};

export const TOMT_FILTER: Filter = { etikett: null, prioritet: null, frist: null, prosjekt: null };

/** Om ingen kategori filtrerer. */
export function erTomt(filter: Filter): boolean {
  return (
    filter.etikett === null && filter.prioritet === null && filter.frist === null && filter.prosjekt === null
  );
}

/**
 * Om oppgaven passer filteret. Kategoriene kombineres med OG. Oppgaver uten
 * etikett eller prosjekt passer bare når den kategorien ikke filtrerer.
 */
export function passerFilter(oppgave: Oppgave, filter: Filter, nå: Date): boolean {
  if (filter.etikett !== null && oppgave.etikett !== filter.etikett) return false;
  if (filter.prioritet !== null && oppgave.prioritet !== filter.prioritet) return false;
  if (filter.frist !== null && listeFor(oppgave.frist, nå) !== filter.frist) return false;
  if (filter.prosjekt !== null && oppgave.prosjekt !== filter.prosjekt) return false;
  return true;
}

export const SORTERINGER = ["Frist", "Prioritet", "Nyeste"] as const;

export type Sortering = (typeof SORTERINGER)[number];

/** Prioritet Høy → Lav, så som Frist. */
function etterPrioritet(a: Oppgave, b: Oppgave): number {
  return PRIORITETSRANG[a.prioritet] - PRIORITETSRANG[b.prioritet] || sammenlignOppgaver(a, b);
}

/** `createdAt` nyeste først, så `id`, så rekkefølgen alltid er den samme. */
function etterNyeste(a: Oppgave, b: Oppgave): number {
  const opprettet = Date.parse(b.createdAt) - Date.parse(a.createdAt);
  if (opprettet !== 0) return opprettet;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

/** Sammenligningsfunksjonen for en sortering. Frist er standardrekkefølgen. */
export function sammenligning(sortering: Sortering): (a: Oppgave, b: Oppgave) => number {
  switch (sortering) {
    case "Frist":
      return sammenlignOppgaver;
    case "Prioritet":
      return etterPrioritet;
    case "Nyeste":
      return etterNyeste;
  }
}

/**
 * Den flate lista uten gruppeoverskrifter (Prioritet og Nyeste): aktive
 * oppgaver sortert etter `sortering`. Fullførte oppgaver er utelatt.
 */
export function flatListe(oppgaver: readonly Oppgave[], sortering: Sortering): Oppgave[] {
  return oppgaver.filter((o) => o.fullført === null).sort(sammenligning(sortering));
}

/** Et element i den flate lista: en oppgave eller en av øktene dens. */
export type FlatElement = { type: "oppgave"; oppgave: Oppgave } | Øktelement;

/**
 * Den flate lista med økter (6.1): som `flatListe`, med hver oppgaves økter
 * rett etter oppgaven, sortert etter dato og start. Økter vises bare når
 * oppgaven er med i `oppgaver`, så filteret på oppgavene gjelder øktene også.
 */
export function flatElementer(
  { oppgaver, økter }: { oppgaver: readonly Oppgave[]; økter: readonly Økt[] },
  sortering: Sortering,
  nå: Date,
): FlatElement[] {
  const etterOppgave = new Map<string, Øktelement[]>();
  for (const element of øktelementer({ oppgaver, økter }, nå)) {
    const liste = etterOppgave.get(element.oppgave.id) ?? [];
    liste.push(element);
    etterOppgave.set(element.oppgave.id, liste);
  }
  return flatListe(oppgaver, sortering).flatMap((oppgave): FlatElement[] => [
    { type: "oppgave", oppgave },
    ...(etterOppgave.get(oppgave.id) ?? []),
  ]);
}

/**
 * Fristmerkelappen i den flate lista. Som `fristMerkelapp`, men frist i dag
 * gir «i dag», for her finnes ingen overskrift som sier det.
 */
export function flatMerkelapp(frist: string | null, nå: Date): string | null {
  if (frist !== null && listeFor(frist, nå) === "I dag") return "i dag";
  return fristMerkelapp(frist, nå);
}
