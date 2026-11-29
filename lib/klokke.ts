/**
 * Eneste kode i appen som leser klokka (AD-5). Alt annet bruker `nå` fra
 * butikken eller `tidsstempel()` herfra.
 */

/** Hvor ofte `nå` oppdateres. */
export const TAKT_MS = 60_000;

/**
 * Setter `nå` straks, så hvert minutt og hver gang fanen blir synlig igjen.
 * Returnerer en funksjon som stopper takten.
 */
export function startKlokke(settNå: (nå: Date) => void): () => void {
  const tikk = () => settNå(new Date());
  const vedSynlighet = () => {
    if (document.visibilityState === "visible") tikk();
  };

  tikk();
  const intervall = setInterval(tikk, TAKT_MS);
  document.addEventListener("visibilitychange", vedSynlighet);

  return () => {
    clearInterval(intervall);
    document.removeEventListener("visibilitychange", vedSynlighet);
  };
}

/** Hvor ofte Arkiv ryddes (AD-5). */
export const VEDLIKEHOLD_MS = 60 * 60_000;

/**
 * Kjører `kjør` med `new Date()` straks, hver time og hver gang fanen blir
 * synlig igjen (arkivryddingen, 2.3). Returnerer en funksjon som stopper takten.
 */
export function startVedlikehold(kjør: (nå: Date) => void): () => void {
  const tikk = () => kjør(new Date());
  const vedSynlighet = () => {
    if (document.visibilityState === "visible") tikk();
  };

  tikk();
  const intervall = setInterval(tikk, VEDLIKEHOLD_MS);
  document.addEventListener("visibilitychange", vedSynlighet);

  return () => {
    clearInterval(intervall);
    document.removeEventListener("visibilitychange", vedSynlighet);
  };
}

/** Tidsstempel i ISO UTC for `createdAt`, `fullført`, `avhuket` og samtykke. */
export function tidsstempel(): string {
  return new Date().toISOString();
}

/** Millisekunder siden epoken (`Date.now()`), for korte tidsmål der `nå` i butikken er for grov. */
export function millisekunder(): number {
  return Date.now();
}
