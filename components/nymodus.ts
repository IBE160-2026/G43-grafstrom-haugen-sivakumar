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

/** Første verdi når parameteren står flere ganger. */
export function første(verdi: string | string[] | undefined): string | undefined {
  return Array.isArray(verdi) ? verdi[0] : verdi;
}

/** Det som er åpent over en side: skjemaet Ny, hendelsesdetaljen eller oppgavedetaljen. */
export type Åpent = { ny: Nymodus | null; oppgave: string | null; hendelse: string | null };

/**
 * Hva som er åpent etter søkeparametrene, på Oppgaver (`/`) og i Kalender
 * (5.6, beslutning 1B): `?ny=oppgave|hendelse` åpner skjemaet Ny,
 * `?hendelse=<id>` hendelsesdetaljen og `?oppgave=<id>` oppgavedetaljen.
 * `?ny=` vinner over `?hendelse=`, og `?hendelse=` over `?oppgave=`.
 */
export function lesÅpent(parametre: Record<string, string | string[] | undefined>): Åpent {
  const verdi = første(parametre.ny);
  const ny = verdi === "oppgave" || verdi === "hendelse" ? verdi : null;
  const hendelseParam = første(parametre.hendelse);
  const hendelse = ny === null && hendelseParam ? hendelseParam : null;
  const oppgave = første(parametre.oppgave);
  return { ny, hendelse, oppgave: ny === null && hendelse === null && oppgave ? oppgave : null };
}

/** Sidetittelen for det som er åpent, eller `side` når ingenting er åpent. */
export function åpentTittel({ ny, oppgave, hendelse }: Åpent, side: string): string {
  return ny ? nyOverskrift(ny) : hendelse ? "Hendelse" : oppgave ? "Oppgave" : side;
}
