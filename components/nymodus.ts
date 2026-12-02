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
export type Åpent = {
  ny: Nymodus | null;
  oppgave: string | null;
  hendelse: string | null;
  /** Økta der *Endre tid* starter åpent i oppgavedetaljen (6.8), eller `null`. */
  endreOkt: string | null;
  /** Økta der *Foreslå ny tid* sendes når oppgavedetaljen åpnes (6.9), eller `null`. */
  nyTid: string | null;
};

/**
 * Hva som er åpent etter søkeparametrene, på Oppgaver (`/`) og i Kalender
 * (5.6, beslutning 1B): `?ny=oppgave|hendelse` åpner skjemaet Ny,
 * `?hendelse=<id>` hendelsesdetaljen og `?oppgave=<id>` oppgavedetaljen.
 * `?ny=` vinner over `?hendelse=`, og `?hendelse=` over `?oppgave=`.
 * `&endreOkt=<øktId>` gjelder bare sammen med oppgavedetaljen (6.8,
 * beslutning 2A), på Oppgaver og i Kalender. Det samme gjelder
 * `&nyTid=<øktId>` (6.9, beslutning 1A). Om økta finnes, sjekker detaljen.
 */
export function lesÅpent(parametre: Record<string, string | string[] | undefined>): Åpent {
  const verdi = første(parametre.ny);
  const ny = verdi === "oppgave" || verdi === "hendelse" ? verdi : null;
  const hendelseParam = første(parametre.hendelse);
  const hendelse = ny === null && hendelseParam ? hendelseParam : null;
  const oppgaveParam = første(parametre.oppgave);
  const oppgave = ny === null && hendelse === null && oppgaveParam ? oppgaveParam : null;
  const endreOkt = oppgave !== null ? første(parametre.endreOkt) || null : null;
  const nyTid = oppgave !== null ? første(parametre.nyTid) || null : null;
  return { ny, hendelse, oppgave, endreOkt, nyTid };
}

/** Sidetittelen for det som er åpent, eller `side` når ingenting er åpent. */
export function åpentTittel({ ny, oppgave, hendelse }: Åpent, side: string): string {
  return ny ? nyOverskrift(ny) : hendelse ? "Hendelse" : oppgave ? "Oppgave" : side;
}
