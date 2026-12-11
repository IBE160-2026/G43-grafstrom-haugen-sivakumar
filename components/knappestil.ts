/**
 * Felles knappestiler for hele appen: `button-primary`, `button-secondary` og
 * `button-danger`. Alle har trykkflate på minst 44 px (`min-h-11`).
 */
/** Form og størrelse felles for knappene, uten farge (brukes alene i tekstknapper). */
export const KNAPP = "min-h-11 rounded-full px-5 text-body font-medium";
/** button-primary: pastell og `text-on-pastel`. */
export const PRIMÆR = `${KNAPP} bg-accent text-text-on-pastel`;
/** button-secondary: kortflate og `border-input`. */
export const SEKUNDÆR = `${KNAPP} border border-border-input bg-surface-raised text-text-primary`;
/** button-danger: varselfarge. */
export const FARE = `${KNAPP} bg-warn text-surface-raised`;
/**
 * Tilbakeknappen øverst til venstre: pil og synlig «Tilbake» (1c). Uten farge og
 * ramme, og venstre kant trekkes inn så pila står i linje med innholdet.
 */
export const TILBAKE =
  "-ml-2.5 flex min-h-11 shrink-0 items-center gap-1 rounded-full pr-3 pl-2.5 text-body font-medium text-text-primary";

/** Mindre primær- og sekundærknapp i KI-boksen (4.6). Trykkflaten er fortsatt minst 44 px. */
const LITEN = "min-h-11 min-w-11 rounded-full px-4 text-meta font-medium";
export const PRIMÆR_LITEN = `${LITEN} bg-accent text-text-on-pastel`;
export const SEKUNDÆR_LITEN = `${LITEN} border border-border-input bg-surface-raised text-text-primary`;
