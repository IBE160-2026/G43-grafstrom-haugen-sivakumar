/**
 * Faste ruter som flere steder må være enige om (AD-15): omdirigeringen i
 * `components/app-tilstand.tsx` og lenkene i rammen og oppsettet.
 */
export const OPPSTART = "/oppstart";
export const PERSONVERNERKLÆRING = "/personvernerklaering";
/** Personvern og data (3.4). */
export const PERSONVERN = "/personvern";
/** Kalender med månedsvisning (5.6). Valgt dag står i `?dag=YYYY-MM-DD`. */
export const KALENDER = "/kalender";

/** `rute` med `navn=verdi` lagt til i søkeparametrene, for eksempel `/kalender?dag=2026-11-11&ny=oppgave`. */
export function medParameter(rute: string, navn: string, verdi: string): string {
  return `${rute}${rute.includes("?") ? "&" : "?"}${navn}=${encodeURIComponent(verdi)}`;
}
