import { FELTNAVN, type Forespørsel, type KiSvar } from "./ki-kontrakt";
import { type Feltforslag, type Feltnavn, type Kall, reserve } from "./reserve";
import { kanSendes, kiErPå } from "./samtykke";
import type { Dokument, Oppgave } from "./skjema";
import { lokalDato } from "./tid";
import { lagUtdrag } from "./utdrag";

/**
 * Når KI spørres (AD-13, FR-2, FR-8, FR-13, FR-62). Tabellen under er eneste
 * sted som avgjør `ønsker` for en lagring. Kall startes bare av kommandoene
 * `opprettOppgave` og `endreOppgave`, aldri ved oppstart, import eller visning.
 * `mottaKiSvar` avgjør om et svar som kommer tilbake, skal brukes.
 *
 * Ren TypeScript uten klokke: «nå» kommer inn som parameter. Samtykke og 🔒
 * avgjøres bare av `kiErPå`/`kanSendes` (AD-12).
 */

/** Hva som er endret ved en lagring. */
type Endring = "ny" | "tekst" | "frist";

/** Én rad i tabellen: feltene og om økter ønskes. */
type Rad = { felt: readonly Feltnavn[]; økter: boolean };

/**
 * Tabellen (AD-13). Ny oppgave og endret tekst gir feltforslag. Bare endret
 * frist gir ingen feltforslag (FR-62). Andre endringer har ingen rad og gir
 * ikke kall. `økter` er `false` i Epic 4; Epic 6 fyller den (6.5, 6.9).
 */
const TABELL: Record<Endring, Rad> = {
  ny: { felt: FELTNAVN, økter: false },
  tekst: { felt: FELTNAVN, økter: false },
  frist: { felt: [], økter: false },
};

/**
 * Om økter (og `nyTid`) kan spørres om: bare når fristen finnes og er i dag
 * eller senere, regnet i lokal dato fra `nå` (beslutning A, spec 4.5). Med
 * passert frist har modellen ingen dager å legge økter i.
 */
export function kanSpørreOmØkter(frist: string | null, nå: Date): boolean {
  return frist !== null && frist >= lokalDato(nå);
}

function endringer(gammel: Oppgave | null, ny: Oppgave): Endring[] {
  if (gammel === null) return ["ny"];
  const funnet: Endring[] = [];
  if (gammel.tekst.trim() !== ny.tekst.trim()) funnet.push("tekst");
  if (gammel.frist !== ny.frist) funnet.push("frist");
  return funnet;
}

/**
 * Forespørselen en lagring skal gi, eller `null` når den ikke skal gi kall.
 * `gammel` er `null` for en ny oppgave. Ingen kall når KI er av, oppgaven har
 * 🔒 eller er fullført, ingen rad ønsker noe, eller utdraget ikke kan lages.
 */
export function ønskerVedLagring(
  gammel: Oppgave | null,
  ny: Oppgave,
  dokument: Parameters<typeof lagUtdrag>[1],
  nå: Date,
): Forespørsel | null {
  if (!kiErPå(dokument) || !kanSendes(ny, dokument) || ny.fullført !== null) return null;

  const rader = endringer(gammel, ny).map((e) => TABELL[e]);
  const felt = FELTNAVN.filter((navn) => rader.some((r) => r.felt.includes(navn)));
  const økter = rader.some((r) => r.økter) && kanSpørreOmØkter(ny.frist, nå);
  if (felt.length === 0 && !økter) return null;

  const utdrag = lagUtdrag(ny, dokument, nå, { type: "forslag", økter });
  if (utdrag === null) return null;
  return { type: "forslag", ønsker: { felt, økter }, utdrag };
}

/**
 * Bruker svaret på kallet `id` for oppgaven `oppgaveId`, eller forkaster det
 * uten melding (gir samme dokument) når oppgaven er borte eller et nyere kall
 * har tatt over. Er `kanSendes` usann (🔒 eller KI av etter start), brukes ikke
 * svaret, men `ventendeKall` settes til `null`, så oppgaven ikke ser ut til å
 * vente på et kall som er ferdig (beslutning 3, spec 4.5). Ellers er
 * `ventendeKall` `null` etterpå.
 *
 * `kall` er kallet som ble sendt, så reserveløsningen vet hvilke felt som ble
 * bedt om (spec 4.7). Ved `ok` blir feltene i svaret som har en verdi, nye
 * feltforslag med `kilde: "ki"`, og feltene i `forkastet` får reserveforslag
 * (`kilde: "regelbasert"`). Ved `reserve` blir reserveforslagene de nye
 * feltforslagene. `RESERVETABELL` i `kjerne/reserve.ts` avgjør hvilke felt som
 * får reserveforslag (AD-8). De nye feltforslagene erstatter ubesvarte
 * feltforslag, og foreslåtte økter beholdes. `svar.økter` brukes ikke ennå
 * (Epic 6).
 */
export function mottaKiSvar(
  dokument: Dokument,
  oppgaveId: string,
  id: string,
  kall: Kall,
  svar: KiSvar,
): Dokument {
  const oppgave = dokument.oppgaver.find((o) => o.id === oppgaveId);
  if (!oppgave || oppgave.ventendeKall?.id !== id) return dokument;

  let forslag = oppgave.forslag;
  if (kanSendes(oppgave, dokument)) {
    const felt = nyeFeltforslag(kall, svar, oppgave.tekst);
    const økter = oppgave.forslag?.økter ?? [];
    // Når alt er besvart, er `forslag` `null` (AD-13).
    forslag = Object.keys(felt).length === 0 && økter.length === 0 ? null : { felt, økter };
  }

  const ny: Oppgave = { ...oppgave, forslag, ventendeKall: null };
  return { ...dokument, oppgaver: dokument.oppgaver.map((o) => (o.id === oppgaveId ? ny : o)) };
}

/** Feltforslagene et svar gir: KI-feltene ved `ok`, og reserveforslag etter `RESERVETABELL`. */
function nyeFeltforslag(kall: Kall, svar: KiSvar, tekst: string): Feltforslag {
  if (svar.type === "reserve") return reserve(kall, { type: "reserve", årsak: svar.årsak }, tekst);

  const felt: Feltforslag = reserve(kall, { type: "ok", forkastet: svar.forkastet }, tekst);
  if (svar.felt.etikett !== undefined) felt.etikett = { verdi: svar.felt.etikett, kilde: "ki" };
  if (svar.felt.prioritet !== undefined) felt.prioritet = { verdi: svar.felt.prioritet, kilde: "ki" };
  if (svar.felt.sammendrag !== undefined) felt.sammendrag = { verdi: svar.felt.sammendrag, kilde: "ki" };
  return felt;
}

/**
 * Dokumentet med `ventendeKall: null` på alle oppgaver (AD-13: ved oppstart).
 * Gir samme objekt når ingen oppgave har et ventende kall.
 */
export function utenVentendeKall(dokument: Dokument): Dokument {
  if (!dokument.oppgaver.some((o) => o.ventendeKall !== null)) return dokument;
  return {
    ...dokument,
    oppgaver: dokument.oppgaver.map((o) => (o.ventendeKall === null ? o : { ...o, ventendeKall: null })),
  };
}
