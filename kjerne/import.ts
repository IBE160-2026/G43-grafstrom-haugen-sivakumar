import { migrer } from "./migrering";
import type { Dokument } from "./skjema";

/**
 * Import av en eksportert fil (FR-43, AD-3, 3.7). Går samme vei som lesing av
 * lageret: rå JSON → `migrer(rå)` → validert dokument i gjeldende versjon.
 * Samtykket følger ikke med (`null`, så KI-valget besvares på nytt), og ingen
 * oppgave har et ventende KI-kall. Gir `null` når fila ikke kan brukes
 * (ikke JSON, feil form, tom, eller lagret av en nyere versjon). Ren
 * TypeScript: endrer ingenting selv.
 */
export function importert(rå: string, valg?: Parameters<typeof migrer>[1]): Dokument | null {
  const resultat = migrer(rå, valg);
  if (resultat.type !== "ok") return null;
  const { dokument } = resultat;
  return {
    ...dokument,
    samtykke: null,
    oppgaver: dokument.oppgaver.map((o) => (o.ventendeKall === null ? o : { ...o, ventendeKall: null })),
  };
}
