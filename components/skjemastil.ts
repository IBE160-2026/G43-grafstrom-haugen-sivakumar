/** Det skjemarammen trenger fra feltene ved Lagre og lukking (oppgave- og hendelsesfeltene). */
export type Feltsjekk = {
  /** Validerer, viser feilene ved feltene og fokuserer første ugyldige. `true` når alt er gyldig. */
  valider(): boolean;
  /** Om et dato- eller tidsfelt er halvt utfylt (verdien er `""`, men feltet er ikke tomt). */
  ufullstendig(): boolean;
};

/** `text-field`: kortflate, `border-input`, rund `md`. Felles for oppgave- og hendelsesskjemaet. */
export const FELT =
  "mt-1 block min-h-11 w-full rounded-md border border-border-input bg-surface-raised px-3 py-2 text-body text-text-primary placeholder:text-text-muted";
export const LEDETEKST = "block text-meta text-text-primary";
/** Felt med feil: 2 px kant i varselfarge (sammen med teksten ved feltet). */
export const FELT_FEIL = "border-2 border-warn";
