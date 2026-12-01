import { FELTNAVN, type Forespørsel, type KiSvar, type Utdrag } from "./ki-kontrakt";
import { type Feltforslag, type Feltnavn, type Kall, reserve } from "./reserve";
import { kanSendes, kiErPå } from "./samtykke";
import type { Dokument, Oppgave, ØktForslag } from "./skjema";
import { lokalDato, lokaltKlokkeslett, tilMinutter } from "./tid";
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
 * ikke kall. `økter` sier at endringen kan gi øktforslag; om den gjør det,
 * avgjøres av tilstanden i `ønskerØkter` (6.5).
 */
const TABELL: Record<Endring, Rad> = {
  ny: { felt: FELTNAVN, økter: true },
  tekst: { felt: FELTNAVN, økter: true },
  frist: { felt: [], økter: true },
};

/**
 * Om økter (og `nyTid`) kan spørres om: bare når fristen finnes og er i dag
 * eller senere, regnet i lokal dato fra `nå` (beslutning A, spec 4.5). Med
 * passert frist har modellen ingen dager å legge økter i.
 */
export function kanSpørreOmØkter(frist: string | null, nå: Date): boolean {
  return frist !== null && frist >= lokalDato(nå);
}

/**
 * Om en lagring som kan gi øktforslag, skal be om dem (spec 6.5, epics.md):
 * - fristen finnes og er i dag eller senere (`kanSpørreOmØkter`)
 * - oppgaven har ingen godtatte økter (da får den aldri øktforslag)
 * - oppgaven hadde ingen ubesvarte øktforslag før lagringen. Hadde den det og
 *   fristen er endret eller fjernet, forkastes de (`utenØktforslagVedFristendring`),
 *   og nye hentes ikke
 *
 * Det dekker første lagring med frist, frist lagt til på en oppgave uten frist
 * og ny tekst eller ny frist på en oppgave med frist.
 */
function ønskerØkter(
  gammel: Oppgave | null,
  ny: Oppgave,
  dokument: Pick<Dokument, "økter">,
  nå: Date,
): boolean {
  if (!kanSpørreOmØkter(ny.frist, nå)) return false;
  if (dokument.økter.some((ø) => ø.oppgaveId === ny.id)) return false;
  return (gammel?.forslag?.økter.length ?? 0) === 0;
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
  const økter = rader.some((r) => r.økter) && ønskerØkter(gammel, ny, dokument, nå);
  if (felt.length === 0 && !økter) return null;

  const utdrag = lagUtdrag(ny, dokument, nå, { type: "forslag", økter });
  if (utdrag === null) return null;
  return { type: "forslag", ønsker: { felt, økter }, utdrag };
}

/**
 * Kallet som ble sendt: typen, hva det ba om, og fristen oppgaven hadde da
 * kallet startet (`utdrag.oppgave.frist`). En `Forespørsel` passer.
 */
export type SendtKall = Kall & { utdrag: { oppgave: Pick<Utdrag["oppgave"], "frist"> } };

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
 * feltforslag.
 *
 * Øktene i et `ok`-svar på et forslagskall med `ønsker.økter` får hver sin id
 * fra `nyId` og blir oppgavens øktforslag (spec 6.5). Har fristen på oppgaven
 * endret seg siden kallet startet, eller har oppgaven fått en økt i `økter`
 * mens kallet pågikk, forkastes de, men feltene brukes (beslutning 1). Ellers beholdes øktforslagene oppgaven har. Reserveløsningen
 * gir aldri økter (FR-17).
 */
export function mottaKiSvar(
  dokument: Dokument,
  oppgaveId: string,
  id: string,
  kall: SendtKall,
  svar: KiSvar,
  nyId: () => string,
): Dokument {
  const oppgave = dokument.oppgaver.find((o) => o.id === oppgaveId);
  if (!oppgave || oppgave.ventendeKall?.id !== id) return dokument;

  let forslag = oppgave.forslag;
  if (kanSendes(oppgave, dokument)) {
    const felt = nyeFeltforslag(kall, svar, oppgave.tekst);
    // Fikk oppgaven en økt mens kallet pågikk, får den aldri øktforslag (6.5).
    const harØkter = dokument.økter.some((ø) => ø.oppgaveId === oppgave.id);
    const nye = harØkter ? [] : nyeØktforslag(oppgave, kall, svar, nyId);
    const økter = nye.length > 0 ? nye : (oppgave.forslag?.økter ?? []);
    forslag = medForslag(felt, økter);
  }

  const ny: Oppgave = { ...oppgave, forslag, ventendeKall: null };
  return { ...dokument, oppgaver: dokument.oppgaver.map((o) => (o.id === oppgaveId ? ny : o)) };
}

/** `forslag` med feltene og øktene, eller `null` når alt er besvart (AD-13). */
function medForslag(felt: Feltforslag, økter: ØktForslag[]): Oppgave["forslag"] {
  return Object.keys(felt).length === 0 && økter.length === 0 ? null : { felt, økter };
}

/** Øktforslagene et svar gir, med nye id-er. Tom når svaret ikke gir økter, eller fristen er endret. */
function nyeØktforslag(oppgave: Oppgave, kall: SendtKall, svar: KiSvar, nyId: () => string): ØktForslag[] {
  if (kall.type !== "forslag" || !kall.ønsker.økter || svar.type !== "ok") return [];
  if (oppgave.frist !== kall.utdrag.oppgave.frist) return [];
  return svar.økter.map((økt) => ({ id: nyId(), dato: økt.dato, start: økt.start, slutt: økt.slutt }));
}

/**
 * Oppgaven `ny` uten ubesvarte øktforslag når fristen er endret eller fjernet
 * siden `gammel` (spec 6.5), uten melding. `forslag` blir `null` når heller
 * ingen feltforslag står igjen. Gir `ny` når fristen er den samme, eller
 * oppgaven ikke har øktforslag.
 */
export function utenØktforslagVedFristendring(gammel: Oppgave, ny: Oppgave): Oppgave {
  if (gammel.frist === ny.frist || !ny.forslag || ny.forslag.økter.length === 0) return ny;
  return { ...ny, forslag: medForslag(ny.forslag.felt, []) };
}

/**
 * Dokumentet uten øktforslag som har startet ved `nå` (beslutning 4, spec
 * 6.5): de holder ikke lenger FR-49. Et forslag som starter akkurat ved `nå`,
 * står (samme grense som `fortid` i `kjerne/okter.ts`). `forslag` blir `null`
 * når heller ingen feltforslag står igjen. Gir samme dokument når ingenting er
 * passert. Kalles av `vedlikehold(nå)`.
 */
export function utenPasserteØktforslag(dokument: Dokument, nå: Date): Dokument {
  const nåMinutter = tilMinutter(lokalDato(nå), lokaltKlokkeslett(nå));
  const passert = (ø: ØktForslag) => tilMinutter(ø.dato, ø.start) < nåMinutter;
  if (!dokument.oppgaver.some((o) => o.forslag?.økter.some(passert))) return dokument;
  return {
    ...dokument,
    oppgaver: dokument.oppgaver.map((o) => {
      if (!o.forslag || !o.forslag.økter.some(passert)) return o;
      return { ...o, forslag: medForslag(o.forslag.felt, o.forslag.økter.filter((ø) => !passert(ø))) };
    }),
  };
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
