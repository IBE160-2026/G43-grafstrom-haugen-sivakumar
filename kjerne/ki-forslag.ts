import type { z } from "zod";
import { FELTNAVN } from "./ki-kontrakt";
import type { Feltnavn } from "./reserve";
import { kanSendes } from "./samtykke";
import type { Dokument, forslagskildeSkjema, Oppgave } from "./skjema";
import { KI_BOKS, kiForslagKlare } from "./tekster";

/**
 * KI-boksen og svarene på feltforslag (FR-9–FR-13, AD-12, UX-DR14, 4.6).
 * Avgjør hva boksen, skeletonen og ✦-prikken på kortet viser, og gir det
 * nye dokumentet når et feltforslag godtas eller besvares.
 *
 * Ren TypeScript: ingen klokke, ingen KI-kall og ingen import fra React,
 * Next eller `lib/`. Synligheten avgjøres bare av `kanSendes` (AD-12), så
 * med KI av eller 🔒 vises ingenting, men `forslag` blir liggende.
 */

/**
 * Én rad i KI-boksen. `nå` er nåværende verdi når «(nå: …)» skal vises, ellers
 * `null`. `kilde` er `"regelbasert"` for reserveforslag (merket «regelbasert», 4.7).
 */
export type Forslagsrad = { felt: Feltnavn; verdi: string; nå: string | null; kilde: Kilde };

/** Hvor et feltforslag kommer fra: KI eller reserveløsningen. */
export type Kilde = z.infer<typeof forslagskildeSkjema>;

/** Det boksen viser: skeleton mens forslag hentes, og radene i fast rekkefølge. */
export type KiBoksVisning = { skeleton: boolean; rader: Forslagsrad[] };

type Visbar = Pick<Oppgave, "skjultForKi" | "etikett" | "prioritet" | "sammendrag" | "forslag" | "ventendeKall">;

/**
 * Nåværende verdi når den skal vises som «(nå: …)» (beslutning 2, spec 4.6):
 * feltet har en annen verdi enn standardverdien (etikett eller sammendrag
 * satt, prioritet ulik «Middels»), og verdien er ulik forslaget.
 */
function nåverdi(oppgave: Visbar, felt: Feltnavn, forslag: string): string | null {
  const verdi =
    felt === "prioritet" ? (oppgave.prioritet === "Middels" ? null : oppgave.prioritet) : oppgave[felt];
  return verdi === null || verdi === forslag ? null : verdi;
}

/**
 * Radene for de ubesvarte feltforslagene, i rekkefølgen etikett, prioritet,
 * sammendrag. Uavhengig av samtykke: bruk `kiBoks` for det som skal vises.
 */
export function forslagsrader(oppgave: Visbar): Forslagsrad[] {
  const felt = oppgave.forslag?.felt;
  if (!felt) return [];
  return FELTNAVN.flatMap((navn) => {
    const forslag = felt[navn];
    return forslag
      ? [{ felt: navn, verdi: forslag.verdi, nå: nåverdi(oppgave, navn, forslag.verdi), kilde: forslag.kilde }]
      : [];
  });
}

/**
 * Det KI-boksen viser for oppgaven. Med KI av eller 🔒 vises verken skeleton
 * eller rader (FR-19, FR-38). Skeletonen vises mens et forslagskall venter.
 */
export function kiBoks(oppgave: Visbar, dokument: Pick<Dokument, "samtykke">): KiBoksVisning {
  if (!kanSendes(oppgave, dokument)) return { skeleton: false, rader: [] };
  return { skeleton: oppgave.ventendeKall?.type === "forslag", rader: forslagsrader(oppgave) };
}

/** Om kortet skal ha ✦-prikken: ubesvarte feltforslag, og `kanSendes` er sann. */
export function visPrikk(oppgave: Visbar, dokument: Pick<Dokument, "samtykke">): boolean {
  return kanSendes(oppgave, dokument) && forslagsrader(oppgave).length > 0;
}

/**
 * Om reservelinjen «Forslag basert på nøkkelord – KI var ikke tilgjengelig»
 * skal vises: bare når det finnes rader og alle er regelbaserte (beslutning B,
 * spec 4.7), så teksten alltid er sann. Blandede rader har bare merket.
 */
export function visReservelinje(rader: readonly Pick<Forslagsrad, "kilde">[]): boolean {
  return rader.length > 0 && rader.every((rad) => rad.kilde === "regelbasert");
}

/** Teksten i raden, for eksempel «Prioritet: Høy (nå: Lav)». */
export function radtekst(rad: Forslagsrad): string {
  const tekst = `${KI_BOKS.felt[rad.felt]}: ${rad.verdi}`;
  return rad.nå === null ? tekst : `${tekst} (nå: ${rad.nå})`;
}

/** Annonseringen når forslagene kommer, for eksempel «3 KI-forslag klare». */
export function annonsering(antall: number): string {
  return kiForslagKlare(antall);
}

/**
 * Oppgaven `id` med feltforslagene i `felt` besvart: verdiene settes når
 * `godta` er sann, og forslagene fjernes. `forslag` blir `null` når både
 * `felt` og `økter` er tomme (AD-12). Gir samme dokument når oppgaven er
 * ukjent eller ingen av feltene har forslag.
 */
function besvar(dokument: Dokument, id: string, felt: readonly Feltnavn[], godta: boolean): Dokument {
  const oppgave = dokument.oppgaver.find((o) => o.id === id);
  const forslag = oppgave?.forslag;
  if (!oppgave || !forslag) return dokument;
  const besvarte = felt.filter((navn) => forslag.felt[navn] !== undefined);
  if (besvarte.length === 0) return dokument;

  const ny: Oppgave = { ...oppgave };
  const gjenstår = { ...forslag.felt };
  for (const navn of besvarte) {
    if (godta) {
      if (navn === "etikett") ny.etikett = forslag.felt.etikett!.verdi;
      else if (navn === "prioritet") ny.prioritet = forslag.felt.prioritet!.verdi;
      else ny.sammendrag = forslag.felt.sammendrag!.verdi;
    }
    delete gjenstår[navn];
  }
  ny.forslag =
    Object.keys(gjenstår).length === 0 && forslag.økter.length === 0 ? null : { ...forslag, felt: gjenstår };
  return { ...dokument, oppgaver: dokument.oppgaver.map((o) => (o.id === id ? ny : o)) };
}

/** Godtar feltforslaget `felt`: verdien settes på oppgaven og forslaget fjernes (FR-9/FR-11). */
export function godtaFelt(dokument: Dokument, id: string, felt: Feltnavn): Dokument {
  return besvar(dokument, id, [felt], true);
}

/** Godtar alle feltforslagene på oppgaven (*Godta alle*). Øktforslag røres ikke. */
export function godtaAlle(dokument: Dokument, id: string): Dokument {
  return besvar(dokument, id, FELTNAVN, true);
}

/**
 * Oppgaven `ny` uten feltforslagene for felt studenten har endret siden
 * `gammel` (vanlig *Endre* i detaljen, bugfiks 2026-12-01). Et forslag for et
 * felt hun har satt selv, skal ikke kunne overskrive verdien med *Godta*.
 * Forslag for uendrede felt og øktforslag blir stående. `forslag` blir `null`
 * når ingenting står igjen. Gir `ny` når ingen endrede felt har forslag.
 */
export function utenForslagForEndredeFelt(gammel: Oppgave, ny: Oppgave): Oppgave {
  const forslag = ny.forslag;
  if (!forslag) return ny;
  const endrede = FELTNAVN.filter((navn) => gammel[navn] !== ny[navn] && forslag.felt[navn] !== undefined);
  if (endrede.length === 0) return ny;
  const gjenstår = { ...forslag.felt };
  for (const navn of endrede) delete gjenstår[navn];
  return {
    ...ny,
    forslag: Object.keys(gjenstår).length === 0 && forslag.økter.length === 0 ? null : { ...forslag, felt: gjenstår },
  };
}

/** Fjerner feltforslaget `felt` uten å sette verdien (*Endre* lagret, beslutning 1). */
export function besvarFelt(dokument: Dokument, id: string, felt: Feltnavn): Dokument {
  return besvar(dokument, id, [felt], false);
}
