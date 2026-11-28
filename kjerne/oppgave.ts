import { oppgaveSkjema, type Oppgave } from "./skjema";

/**
 * Regler for nye oppgaver (FR-1–5, AD-1). Ren TypeScript: ingen klokke og
 * ingen `crypto`. `id` og `nå` kommer inn fra butikken.
 */

/** Råverdiene fra skjemaet, slik de står i feltene. Tom streng betyr tomt felt. */
export type Utkast = {
  tekst: string;
  /** `YYYY-MM-DD` fra `<input type="date">`, eller tom streng. */
  frist: string;
  prosjekt: string;
  etikett: Oppgave["etikett"];
  prioritet: Oppgave["prioritet"];
  notater: string;
};

/** Et tomt skjema: alt tomt og prioritet Middels (FR-4). */
export const TOMT_UTKAST: Utkast = {
  tekst: "",
  frist: "",
  prosjekt: "",
  etikett: null,
  prioritet: "Middels",
  notater: "",
};

/** Om utkastet er likt et tomt skjema. Tekst som bare er mellomrom teller som endring. */
export function erTomtUtkast(utkast: Utkast): boolean {
  return (
    utkast.tekst === TOMT_UTKAST.tekst &&
    utkast.frist === TOMT_UTKAST.frist &&
    utkast.prosjekt === TOMT_UTKAST.prosjekt &&
    utkast.etikett === TOMT_UTKAST.etikett &&
    utkast.prioritet === TOMT_UTKAST.prioritet &&
    utkast.notater === TOMT_UTKAST.notater
  );
}

export type UtkastSjekk = { ok: true } | { ok: false; feil: "tom-tekst" | "ugyldig-frist" };

/** Om fristen er tom eller en gyldig `YYYY-MM-DD`-dato (firesifret år), som skjemaet krever. */
function gyldigFrist(frist: string): boolean {
  return frist === "" || oppgaveSkjema.shape.frist.safeParse(frist).success;
}

/**
 * Teksten er eneste påkrevde felt (FR-3). Bare mellomrom regnes som tomt.
 * En frist som er fylt ut, må være en gyldig dato, ellers kan oppgaven ikke lagres.
 */
export function sjekkUtkast(utkast: Utkast): UtkastSjekk {
  if (utkast.tekst.trim() === "") return { ok: false, feil: "tom-tekst" };
  if (!gyldigFrist(utkast.frist)) return { ok: false, feil: "ugyldig-frist" };
  return { ok: true };
}

/** Trimmet tekst, eller `null` når det ikke er noe igjen. */
function valgfri(verdi: string): string | null {
  const trimmet = verdi.trim();
  return trimmet === "" ? null : trimmet;
}

/**
 * Gjør et utkast om til en ny oppgave. Alle tekstfelt trimmes, og tomme felt
 * blir `null`. Sjekk utkastet med `sjekkUtkast` først: tom tekst gir ikke en
 * gyldig oppgave.
 */
export function nyOppgave(utkast: Utkast, id: string, nå: Date): Oppgave {
  return {
    id,
    tekst: utkast.tekst.trim(),
    frist: valgfri(utkast.frist),
    prosjekt: valgfri(utkast.prosjekt),
    etikett: utkast.etikett,
    prioritet: utkast.prioritet,
    sammendrag: null,
    notater: valgfri(utkast.notater),
    skjultForKi: false,
    createdAt: nå.toISOString(),
    fullført: null,
    forslag: null,
    ventendeKall: null,
  };
}
