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
  /** 🔒 Ikke send til KI (FR-38, 3.5). Standard av. */
  skjultForKi: boolean;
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
  skjultForKi: false,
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
    a.notater === b.notater &&
    a.skjultForKi === b.skjultForKi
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
    skjultForKi: oppgave.skjultForKi,
  };
}

export type UtkastSjekk = { ok: true } | { ok: false; feil: "tom-tekst" | "ugyldig-frist" };

/**
 * Tidligste frist oppgaveskjemaet godtar. Fast, så den fanger skrivefeil i året (0001, 0026,
 * 1026), men lar studenten føre en frist som allerede er passert. Gjelder bare det som lagres
 * fra skjemaet: lagrede dokumenter med eldre frister er fortsatt gyldige.
 */
export const TIDLIGSTE_FRIST = "2000-01-01";

/**
 * Om fristen er tom, eller en gyldig `YYYY-MM-DD`-dato (firesifret år) som skjemaet krever,
 * fra og med `TIDLIGSTE_FRIST`. ISO-datoer kan sammenlignes som strenger.
 */
function gyldigFrist(frist: string): boolean {
  return frist === "" || (oppgaveSkjema.shape.frist.safeParse(frist).success && frist >= TIDLIGSTE_FRIST);
}

/**
 * Teksten er eneste påkrevde felt (FR-3). Bare mellomrom regnes som tomt.
 * En frist som er fylt ut, må være en gyldig dato fra og med `TIDLIGSTE_FRIST`, ellers kan
 * oppgaven ikke lagres.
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
    skjultForKi: utkast.skjultForKi,
    createdAt: nå.toISOString(),
    fullført: null,
    forslag: null,
    ventendeKall: null,
  };
}

/**
 * Oppgaven med feltene fra Endre-skjemaet (FR-6). Tekstfeltene trimmes, og
 * tomme felt blir `null`, som i `nyOppgave`, og 🔒 (`skjultForKi`) følger
 * utkastet (3.5). `id`, `createdAt`, `fullført`,
 * `forslag` og `ventendeKall` beholdes; `endreOppgave` i butikken fjerner
 * forslag for endrede felt (`utenForslagForEndredeFelt`). Sjekk utkastet med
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
    skjultForKi: utkast.skjultForKi,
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

/** Antall økter som hører til oppgaven `id` (AD-4). Brukes av slettedialogen (2.4). */
export function antallØkter(dokument: Dokument, id: string): number {
  return dokument.økter.filter((ø) => ø.oppgaveId === id).length;
}

/**
 * Antall uferdige økter på oppgaven `oppgaveId` (FR-57, 6.3): øktene som ikke
 * er huket av (`avhuket === null`), uansett dato. En passert økt som ikke er
 * huket av, er også uferdig. Brukes av dialogen før oppgaven fullføres.
 */
export function antallUferdigeØkter(dokument: Dokument, oppgaveId: string): number {
  return dokument.økter.filter((ø) => ø.oppgaveId === oppgaveId && ø.avhuket === null).length;
}

/**
 * Tekstene i slettedialogen (FR-34, UX-DR17). Teksten uten økter og den med
 * n økter står ordrett i EXPERIENCE.md; entallsformen «1 økt» er besluttet i
 * spec 2.4.
 */
export const SLETT_OPPGAVE = {
  tittel: "Er du sikker?",
  utenØkter: "Oppgaven kan ikke gjenopprettes.",
} as const;

/**
 * Tittel og tekst i dialogen før en oppgave slettes (2.4). Uten økter:
 * «Oppgaven kan ikke gjenopprettes.». Med økter sier teksten hvor mange som
 * slettes, i entall for én.
 */
export function slettebekreftelse(antallØkter: number): { tittel: string; tekst: string } {
  if (antallØkter <= 0) return { tittel: SLETT_OPPGAVE.tittel, tekst: SLETT_OPPGAVE.utenØkter };
  const økter = antallØkter === 1 ? "1 økt" : `${antallØkter} økter`;
  return { tittel: SLETT_OPPGAVE.tittel, tekst: `Oppgaven og ${økter} slettes. Det kan ikke angres.` };
}
