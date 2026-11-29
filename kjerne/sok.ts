import { arkivet } from "./arkiv";
import type { Oppgave } from "./skjema";
import { sammenlignOppgaver } from "./smarte-lister";

/**
 * Søket på Oppgaver (FR-27, FR-28, AD-1, AD-4). Ren TypeScript: «nå» kommer
 * inn som parameter, og ingenting her lagres. Søketeksten ligger i butikkens
 * `visning`.
 */

export type Søkestatus = "Aktiv" | "Fullført";

export type Treff = { oppgave: Oppgave; status: Søkestatus };

function normalisert(tekst: string): string {
  return tekst.normalize("NFC").toLocaleLowerCase("nb");
}

/**
 * Ordene i søket: trimmet, små bokstaver (`nb`) og delt på mellomrom. Tomt
 * søk eller bare mellomrom gir ingen ord, og da vises den vanlige lista.
 */
export function søkeord(søk: string): string[] {
  return normalisert(søk)
    .split(/\s+/u)
    .filter((ord) => ord.length > 0);
}

/** Om søket har minst ett ord, så trefflista erstatter den vanlige lista. */
export function erAktivtSøk(søk: string): boolean {
  return søkeord(søk).length > 0;
}

/** Om hvert ord finnes som delstreng i tekst, notater, prosjekt eller sammendrag. */
function passer(oppgave: Oppgave, ord: readonly string[]): boolean {
  // Feltene skilles med linjeskift, som aldri står i et ord, så et ord ikke
  // kan treffe på tvers av to felt.
  const felt = normalisert(
    [oppgave.tekst, oppgave.notater, oppgave.prosjekt, oppgave.sammendrag].filter((f) => f !== null).join("\n"),
  );
  return ord.every((o) => felt.includes(o));
}

/**
 * Treffene for søketeksten `tekst`: aktive oppgaver i Frist-rekkefølge, så fullførte i
 * Arkiv (sist fullført først). Utløpte fullførte er ikke i Arkiv og gir ikke
 * treff. Uten ord: ingen treff.
 */
export function søk(oppgaver: readonly Oppgave[], tekst: string, nå: Date): Treff[] {
  const ord = søkeord(tekst);
  if (ord.length === 0) return [];
  const aktive = oppgaver
    .filter((o) => o.fullført === null && passer(o, ord))
    .sort(sammenlignOppgaver)
    .map((oppgave): Treff => ({ oppgave, status: "Aktiv" }));
  const fullførte = arkivet(oppgaver, nå)
    .filter((o) => passer(o, ord))
    .map((oppgave): Treff => ({ oppgave, status: "Fullført" }));
  return [...aktive, ...fullførte];
}
