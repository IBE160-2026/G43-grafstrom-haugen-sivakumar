import type { z } from "zod";
import { UKEDAGER_KORT } from "./kalender";
import { FELTNAVN } from "./ki-kontrakt";
import { nyØkt, validerØkt, type Øktutkast } from "./okt-utkast";
import type { Feltnavn } from "./reserve";
import { kanSendes } from "./samtykke";
import { øktSkjema, type Dokument, type forslagskildeSkjema, type Oppgave, type ØktForslag } from "./skjema";
import { MÅNEDER } from "./smarte-lister";
import { KI_BOKS, kiForslagKlare } from "./tekster";
import { lokalDato, lokaltKlokkeslett, tilMinutter, ukedag } from "./tid";

/**
 * KI-boksen og svarene på felt- og øktforslag (FR-9–FR-13, FR-50, AD-12,
 * UX-DR14, UX-DR23, 4.6 og 6.6). Avgjør hva boksen, skeletonen og ✦-prikken
 * på kortet viser, og gir det nye dokumentet når et forslag godtas eller
 * besvares.
 *
 * Ren TypeScript: ingen klokke, ingen KI-kall og ingen import fra React,
 * Next eller `lib/`. «Nå» og nye id-er kommer inn som parametre. Synligheten
 * avgjøres av `kanSendes` (AD-12), så med KI av eller 🔒 vises ingenting,
 * men `forslag` blir liggende.
 */

/**
 * Én rad i KI-boksen. `nå` er nåværende verdi når «(nå: …)» skal vises, ellers
 * `null`. `kilde` er `"regelbasert"` for reserveforslag (merket «regelbasert», 4.7).
 */
export type Forslagsrad = { felt: Feltnavn; verdi: string; nå: string | null; kilde: Kilde };

/** Hvor et feltforslag kommer fra: KI eller reserveløsningen. */
export type Kilde = z.infer<typeof forslagskildeSkjema>;

/**
 * Det boksen viser: skeleton mens forslag hentes, feltradene i fast
 * rekkefølge og øktforslagene som kan godtas, sortert etter dato og start.
 */
export type KiBoksVisning = { skeleton: boolean; rader: Forslagsrad[]; økter: ØktForslag[] };

type Visbar = Pick<
  Oppgave,
  "skjultForKi" | "etikett" | "prioritet" | "sammendrag" | "forslag" | "ventendeKall" | "fullført"
>;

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
 * Om øktforslaget har startet ved `nå`. Et forslag som starter akkurat ved
 * `nå`, har ikke startet (samme grense som `utenPasserteØktforslag` i 6.5).
 */
function harStartet(forslag: ØktForslag, nå: Date): boolean {
  return tilMinutter(forslag.dato, forslag.start) < tilMinutter(lokalDato(nå), lokaltKlokkeslett(nå));
}

/** Rekkefølgen på øktforslagene: dato, så start (`YYYY-MM-DD` og `HH:mm` sammenlignes riktig som tekst). */
function etterTid(a: ØktForslag, b: ØktForslag): number {
  const x = `${a.dato} ${a.start}`;
  const y = `${b.dato} ${b.start}`;
  return x < y ? -1 : x > y ? 1 : 0;
}

/**
 * Øktforslagene på oppgaven som kan godtas ved `nå`, sortert etter dato og
 * start (6.6). Forslag som har startet, ligger til `vedlikehold` fjerner dem,
 * men vises ikke og kan ikke godtas. En fullført oppgave får ingen nye økter,
 * og uten `nå` kan ingenting sjekkes: begge gir ingen. Uavhengig av samtykke:
 * bruk `kiBoks` for det som skal vises.
 */
export function øktforslagsrader(oppgave: Pick<Oppgave, "forslag" | "fullført">, nå: Date | null): ØktForslag[] {
  const økter = oppgave.forslag?.økter;
  if (!økter || !nå || oppgave.fullført !== null) return [];
  return økter.filter((ø) => !harStartet(ø, nå)).sort(etterTid);
}

/**
 * Det KI-boksen viser for oppgaven. Med KI av eller 🔒 vises verken skeleton
 * eller rader (FR-19, FR-38, FR-54). Skeletonen vises mens et forslagskall
 * venter. Boksen vises når `rader` eller `økter` ikke er tomme.
 */
export function kiBoks(oppgave: Visbar, dokument: Pick<Dokument, "samtykke">, nå: Date | null): KiBoksVisning {
  if (!kanSendes(oppgave, dokument)) return { skeleton: false, rader: [], økter: [] };
  return {
    skeleton: oppgave.ventendeKall?.type === "forslag",
    rader: forslagsrader(oppgave),
    økter: øktforslagsrader(oppgave, nå),
  };
}

/**
 * Om kortet skal ha ✦-prikken: ubesvarte felt- eller øktforslag (uten de som
 * har startet), og `kanSendes` er sann.
 */
export function visPrikk(oppgave: Visbar, dokument: Pick<Dokument, "samtykke">, nå: Date | null): boolean {
  if (!kanSendes(oppgave, dokument)) return false;
  return forslagsrader(oppgave).length > 0 || øktforslagsrader(oppgave, nå).length > 0;
}

/**
 * Teksten i en øktrad (6.6, beslutning 3), for eksempel «Man 7. des
 * 08:00–10:00»: kort ukedag med stor forbokstav, dag og forkortet måned, og
 * tiden med tankestrek uten mellomrom. Året står bare når det ikke er det
 * samme som i `nå`.
 */
export function øktradtekst(forslag: Pick<ØktForslag, "dato" | "start" | "slutt">, nå: Date): string {
  const [år, måned, dag] = forslag.dato.split("-").map(Number);
  const kort = UKEDAGER_KORT[ukedag(forslag.dato)];
  const dato = `${kort[0].toUpperCase()}${kort.slice(1)} ${dag}. ${MÅNEDER[måned - 1]}`;
  return `${år === nå.getFullYear() ? dato : `${dato} ${år}`} ${forslag.start}–${forslag.slutt}`;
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

/** `forslag` med `økter`, eller `null` når heller ingen feltforslag står igjen (AD-13). */
function medØkter(forslag: NonNullable<Oppgave["forslag"]>, økter: ØktForslag[]): Oppgave["forslag"] {
  return Object.keys(forslag.felt).length === 0 && økter.length === 0 ? null : { ...forslag, økter };
}

/**
 * *Godta alle* (4.6, 6.6): alle feltforslagene og alle øktforslagene som kan
 * godtas ved `nå` (`øktforslagsrader`), i ett nytt dokument. Hver økt får
 * `kilde: "ki"` og id fra `nyId`. Forslag som har startet, tas ikke med og
 * forkastes. Uten `nå` eller på en fullført oppgave røres ikke øktforslagene.
 * Gir samme dokument når det ikke finnes noe å godta.
 */
export function godtaAlle(dokument: Dokument, id: string, nå: Date | null, nyId: () => string): Dokument {
  const medFelt = besvar(dokument, id, FELTNAVN, true);
  const oppgave = medFelt.oppgaver.find((o) => o.id === id);
  const forslag = oppgave?.forslag;
  if (!oppgave || !forslag || !nå || oppgave.fullført !== null || forslag.økter.length === 0) return medFelt;
  const nye = øktforslagsrader(oppgave, nå)
    .map((ø) => nyØkt(id, { dato: ø.dato, start: ø.start, slutt: ø.slutt }, nyId(), nå, "ki"))
    .filter((økt) => øktSkjema.safeParse(økt).success);
  const ny: Oppgave = { ...oppgave, forslag: medØkter(forslag, []) };
  return {
    ...medFelt,
    oppgaver: medFelt.oppgaver.map((o) => (o.id === id ? ny : o)),
    økter: [...medFelt.økter, ...nye],
  };
}

/**
 * Godtar øktforslaget `forslagId` på oppgaven `oppgaveId` (6.6, FR-50): en
 * økt med forslagets dato og tid, eller tiden fra `utkast` (*Endre*,
 * beslutning 1), `kilde: "ki"`, `avhuket: null`, `createdAt` = `nå` og id
 * `nyId`, legges i `økter`, og forslaget fjernes. De andre forslagene står
 * (beslutning 2). Kollisjon hindrer ikke godtak: merket regnes ut ved
 * visning (6.8).
 *
 * Gir samme dokument ved ukjent oppgave eller forslag, fullført oppgave, et
 * forslag som har startet ved `nå`, og ugyldig utkast.
 */
export function godtaØktforslag(
  dokument: Dokument,
  oppgaveId: string,
  forslagId: string,
  nå: Date,
  nyId: string,
  utkast?: Øktutkast,
): Dokument {
  const oppgave = dokument.oppgaver.find((o) => o.id === oppgaveId);
  const forslag = oppgave?.forslag;
  if (!oppgave || !forslag || oppgave.fullført !== null) return dokument;
  const valgt = forslag.økter.find((ø) => ø.id === forslagId);
  if (!valgt || harStartet(valgt, nå)) return dokument;
  const tid = utkast ?? { dato: valgt.dato, start: valgt.start, slutt: valgt.slutt };
  if (!validerØkt(tid).gyldig) return dokument;
  const økt = nyØkt(oppgaveId, tid, nyId, nå, "ki");
  if (!øktSkjema.safeParse(økt).success) return dokument;
  const andre = forslag.økter.filter((ø) => ø.id !== forslagId);
  const ny: Oppgave = { ...oppgave, forslag: medØkter(forslag, andre) };
  return {
    ...dokument,
    oppgaver: dokument.oppgaver.map((o) => (o.id === oppgaveId ? ny : o)),
    økter: [...dokument.økter, økt],
  };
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
