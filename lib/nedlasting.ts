/** Navnet på fila ved eksport og ved nedlasting fra feilsiden. */
export const FILNAVN = "duenext-data.json";

/**
 * Lagrer teksten ordrett som `duenext-data.json` (feilsiden 1.3, eksport 3.7).
 * Bruker en midlertidig lenke med `download`, så ingenting sendes noe sted.
 */
export function lastNed(innhold: string) {
  const url = URL.createObjectURL(new Blob([innhold], { type: "application/json" }));
  const lenke = document.createElement("a");
  lenke.href = url;
  lenke.download = FILNAVN;
  document.body.append(lenke);
  lenke.click();
  lenke.remove();
  // Utsatt, så nedlastingen rekker å starte i alle nettlesere.
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
