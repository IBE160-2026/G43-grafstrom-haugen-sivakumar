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

/** Mindre primær- og sekundærknapp i KI-boksen (4.6). Trykkflaten er fortsatt minst 44 px. */
const LITEN = "min-h-11 min-w-11 rounded-full px-4 text-meta font-medium";
export const PRIMÆR_LITEN = `${LITEN} bg-accent text-text-on-pastel`;
export const SEKUNDÆR_LITEN = `${LITEN} border border-border-input bg-surface-raised text-text-primary`;
