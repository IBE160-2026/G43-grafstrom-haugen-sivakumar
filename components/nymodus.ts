/**
 * Modusene i skjemaet Ny (5.3). Står i adressen som `?ny=oppgave` eller
 * `?ny=hendelse`. Uten "use client", så både siden (server) og skjemaet
 * (klient) kan bruke den.
 */
export type Nymodus = "oppgave" | "hendelse";

/** Knappene i velgeren, i rekkefølge. */
export const NYMODUSER: readonly { verdi: Nymodus; navn: string }[] = [
  { verdi: "oppgave", navn: "Oppgave" },
  { verdi: "hendelse", navn: "Hendelse" },
];

/** Overskriften i skjemaet Ny for modusen, også sidetittel og navn på panelet. */
export function nyOverskrift(modus: Nymodus): string {
  return modus === "hendelse" ? "Ny hendelse" : "Ny oppgave";
}
