import { oppgaveSkjema, type Dokument, type Oppgave } from "./skjema";

/**
 * Regler for nye og endrede oppgaver (FR-1–6, AD-1). Ren TypeScript: ingen klokke og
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
  /** Bare i Endre-skjemaet (1.7). Står tomt i Ny, der KI foreslår det etter lagring (FR-8). */
  sammendrag: string;
  notater: string;
};

/** Et tomt skjema: alt tomt og prioritet Middels (FR-4). */
export const TOMT_UTKAST: Utkast = {
  tekst: "",
  frist: "",
  prosjekt: "",
  etikett: null,
  prioritet: "Middels",
  sammendrag: "",
  notater: "",
};

/** Om to utkast har nøyaktig like felt. Mellomrom teller, så dette er «skjemaet er endret». */
export function likeUtkast(a: Utkast, b: Utkast): boolean {
  return (
    a.tekst === b.tekst &&
    a.frist === b.frist &&
    a.prosjekt === b.prosjekt &&
    a.etikett === b.etikett &&
    a.prioritet === b.prioritet &&
    a.sammendrag === b.sammendrag &&
    a.notater === b.notater
  );
}

/** Om utkastet er likt et tomt skjema. Tekst som bare er mellomrom teller som endring. */
export function erTomtUtkast(utkast: Utkast): boolean {
  return likeUtkast(utkast, TOMT_UTKAST);
}

/** Endre-skjemaet utfylt med oppgavens verdier. Tomme felt (`null`) blir tom streng. */
export function utkastFra(oppgave: Oppgave): Utkast {
  return {
    tekst: oppgave.tekst,
    frist: oppgave.frist ?? "",
    prosjekt: oppgave.prosjekt ?? "",
    etikett: oppgave.etikett,
    prioritet: oppgave.prioritet,
    sammendrag: oppgave.sammendrag ?? "",
    notater: oppgave.notater ?? "",
  };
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
    // Ny-skjemaet har ikke Sammendrag: KI foreslår det etter lagring (FR-8).
    sammendrag: null,
    notater: valgfri(utkast.notater),
    skjultForKi: false,
    createdAt: nå.toISOString(),
    fullført: null,
    forslag: null,
    ventendeKall: null,
  };
}

/**
 * Oppgaven med feltene fra Endre-skjemaet (FR-6). Tekstfeltene trimmes, og
 * tomme felt blir `null`, som i `nyOppgave`. `id`, `createdAt`, `fullført`,
 * `skjultForKi`, `forslag` og `ventendeKall` beholdes. Sjekk utkastet med
 * `sjekkUtkast` først.
 */
export function endretOppgave(oppgave: Oppgave, utkast: Utkast): Oppgave {
  return {
    ...oppgave,
    tekst: utkast.tekst.trim(),
    frist: valgfri(utkast.frist),
    prosjekt: valgfri(utkast.prosjekt),
    etikett: utkast.etikett,
    prioritet: utkast.prioritet,
    sammendrag: valgfri(utkast.sammendrag),
    notater: valgfri(utkast.notater),
  };
}

/**
 * Dokumentet uten oppgavene `ids` og uten øktene deres (AD-4: sletting tar
 * øktene med `oppgaveId` samtidig). Brukes av arkivryddingen (2.3) og
 * `slettOppgave` (2.4). Gir samme objekt når ingen av id-ene finnes.
 */
export function utenOppgaver(dokument: Dokument, ids: readonly string[]): Dokument {
  const slett = new Set(ids);
  if (!dokument.oppgaver.some((o) => slett.has(o.id))) return dokument;
  return {
    ...dokument,
    oppgaver: dokument.oppgaver.filter((o) => !slett.has(o.id)),
    økter: dokument.økter.filter((ø) => !slett.has(ø.oppgaveId)),
  };
}
