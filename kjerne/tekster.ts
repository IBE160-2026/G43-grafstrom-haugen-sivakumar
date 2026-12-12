/**
 * Fastsatte tekster fra «Personvern og data – fastsatte tekster» i EXPERIENCE.md.
 *
 * Tekstene skal brukes ordrett. Komponenter importerer dem herfra og skriver dem
 * aldri selv. `tests/kjerne/tekster.test.ts` sammenligner dem med EXPERIENCE.md.
 *
 * Uthevinger i markdown (`**…**`) er egne felt (for eksempel `tittel`), ikke
 * markdown i strengen. Ren TypeScript: ingen import fra React, Next eller `lib/`.
 */

import type { Gjentakelse } from "./hendelser";
import type { Øktmerke } from "./okt-merker";
import { fristTekst } from "./smarte-lister";

/**
 * Versjonen av samtykketeksten. Øk den når `SAMTYKKETEKST` endres, slik at
 * tidligere samtykker ikke lenger gjelder. Testen holder en hash av teksten.
 */
export const GJELDENDE_SAMTYKKEVERSJON = 1;

const AVBRYT = "Avbryt";
const IMPORTER = "Importer";

/** Etikettene for 🔒 på oppgaver og hendelser. */
export const LÅS_VALG = {
  oppgave: "🔒 Ikke send til KI",
  hendelse: "🔒 Skjul tittel for KI",
} as const;

/** Demo-advarsel (FR-65). Nøytral infoboks, ikke varselfarge. */
export const DEMO_ADVARSEL = {
  tittel: "Dette er en demo.",
  tekst:
    "Bruk bare test- eller fiktive data, og skriv ikke inn ekte personopplysninger. Når KI er på, kan teksten du skriver, sendes til Claude (Anthropic) i USA.",
} as const;

/**
 * Fastsatt samtykketekst (FR-35).
 *
 * `duBestemmer.deler` er en rekke biter som vises etter hverandre med mellomrom
 * mellom; biter med `uthevet` vises uthevet.
 */
export const SAMTYKKETEKST = {
  overskrift: "Vil du bruke KI?",
  innledning:
    "dueNext kan bruke KI-tjenesten Claude til å foreslå etikett, prioritet og sammendrag, og til å foreslå når du kan jobbe med en oppgave, også en ny tid hvis en økt kolliderer.",
  hvaSendes: {
    tittel: "Dette sendes når KI er på:",
    punkter: [
      "teksten og notatene på oppgavene dine, og fristen",
      "dato og klokkeslett på hendelsene i kalenderen din, og titlene hvis du tillater det (for eksempel «Jobbvakt tor 16–22»), slik at øktene legges utenom dem",
      "tidspunktene for økter du allerede har planlagt, bare som «opptatt»",
    ],
  },
  navnSendesAldri: "Navnet ditt sendes aldri.",
  hvemFårDet: {
    tittel: "Hvem får det:",
    tekst: "Anthropic, selskapet bak Claude. Dataene behandles i USA.",
  },
  hvorLenge: {
    tittel: "Hvor lenge:",
    tekst:
      "Anthropic bruker ikke dataene til å trene KI-modeller. De slettes normalt innen 30 dager, men kan lagres i inntil 2 år hvis en forespørsel flagges for brudd på bruksreglene. Det som er sendt, kan ikke slettes fra appen.",
  },
  duBestemmer: {
    tittel: "Du bestemmer:",
    deler: [
      "Med",
      { uthevet: LÅS_VALG.oppgave },
      "holder du en oppgave helt utenfor. Med",
      { uthevet: LÅS_VALG.hendelse },
      "på en hendelse sendes bare at du er opptatt. Titlene på hendelsene sendes som standard. Du kan slå det av i Innstillinger → Personvern og data.",
    ],
  },
  utenKi:
    "Appen virker fullt ut uten KI. Da fyller du ut feltene og legger inn økter selv. Du kan ombestemme deg når som helst i Innstillinger → Personvern og data.",
  lenke: "Les hele personvernerklæringen",
  knapper: {
    nei: "Nei, uten KI",
    ja: "Ja, bruk KI",
  },
} as const;

/** KI-påminnelser. Vises bare når KI er på. */
export const KI_PÅMINNELSER = {
  /** Bruk `oppgavePåminnelse` for varianten uten notater. */
  oppgave: "Teksten og notatene sendes til KI (Claude) for å lage forslag.",
  hendelse: {
    tekst:
      "Tittel og tid brukes av KI (Claude) når den planlegger økter. Slå på 🔒 hvis tittelen er privat – da sendes bare at du er opptatt.",
    advarsel:
      'Unngå navn på andre og helseopplysninger – bruk 🔒 eller en nøytral tittel som "Avtale".',
  },
  oppgaveLåst: "Sendes ikke til KI.",
  /** Brukes også på alle hendelser når «Send hendelsestitler til KI» er av. */
  hendelseLåst: "KI ser bare at du er opptatt.",
} as const;

/** KI-påminnelsen for en oppgave, uten « og notatene» når notater ikke skal sendes. */
export function oppgavePåminnelse(utenNotater: boolean): string {
  return utenNotater
    ? KI_PÅMINNELSER.oppgave.replace(" og notatene", "")
    : KI_PÅMINNELSER.oppgave;
}

/**
 * Feiltekstene ved feltene i skjemaet (EXPERIENCE.md, «Skjemafeil»). Står
 * utenfor seksjonen med fastsatte personverntekster og sjekkes for seg i
 * `tests/kjerne/tekster.test.ts`. `klokkeslett` (spec 5.3) og feilene ved
 * «Til og med» (spec 5.7) er ført inn i EXPERIENCE.md (retro-tiltak #15).
 */
export const SKJEMAFEIL = {
  tomTekst: "Skriv inn hva du skal gjøre",
  dato: "Skriv inn en gyldig dato",
  klokkeslett: "Skriv inn et klokkeslett",
  likStart: "Slutt må være etter start",
  /** «Til og med» før datoen (5.7, beslutning 2). */
  sluttdatoFørDato: "Sluttdatoen må være samme dag eller senere",
  /** «Til og med» mer enn ett år etter datoen (5.7, beslutning 1). */
  sluttdatoForLangt: "Velg en sluttdato innen ett år",
} as const;

/**
 * Hjelpeteksten under «🔒 Skjul tittel for KI» (EXPERIENCE.md), med
 * hendelsens egne klokkeslett, for eksempel «kl. 16:00–22:00». Ved nattevakt
 * uten «(+1 dag)» (besluttet 2026-12-11, retro-tiltak #15).
 */
export function hendelseLåsHjelpetekst(start: string, slutt: string): string {
  return `KI får bare vite at du er opptatt kl. ${start}–${slutt}, ikke hva du skal.`;
}

/** Etiketter, hjelpetekst og overskrifter i Personvern og data. */
export const PERSONVERN_VALG = {
  kiForslag: "KI-forslag",
  sendAldriNotater: "Send aldri notater til KI",
  sendHendelsestitler: {
    etikett: "Send hendelsestitler til KI",
    hjelpetekst: "Av: KI ser bare når du er opptatt, ikke hva du skal.",
  },
  samtykkestatus: "Samtykkestatus",
  eksporter: "Eksporter",
  importer: IMPORTER,
  slettAlleData: "Slett alle data",
  hvaSendesTilKi: "Hva sendes til KI",
  lagring: "Lagring",
  personvernerklæring: "Personvernerklæring",
} as const;

/** Innholdet under «Hva sendes til KI». `sendes` vises med ✓, `sendesIkke` med ✕. */
export const HVA_SENDES_TIL_KI = {
  sendes: [
    "Oppgavetekst, notater (kan slås av) og frist",
    "Dato og klokkeslett på hendelser, og tittelen hvis «Send hendelsestitler til KI» er på. Hendelser med 🔒 sendes bare som «opptatt».",
    "Tidspunkter for andre økter, som «opptatt»",
    "Bare hendelser og økter for en begrenset periode fram til fristen",
  ],
  sendesIkke: ["Oppgaver merket 🔒", "Fornavnet ditt"],
  /** Navn og helseopplysninger maskeres ikke (Å-4, V-4). */
  navnelinje: "Skriv ikke navn eller helseopplysninger – appen fjerner dem ikke automatisk.",
  /** FR-42 (4.10): telefonnumre og e-post byttes med plassholdere i utdraget. */
  navnelinjeFR42:
    "Appen prøver å bytte ut telefonnumre og e-post med plassholdere før sending, men kan ikke garantere at alt blir fanget.",
} as const;

/** Innholdet under «Lagring». */
export const LAGRING = {
  tekst:
    "Alt ligger bare i denne nettleseren. Det som sendes til Anthropic, slettes normalt innen 30 dager, men kan lagres i inntil 2 år hvis det flagges for brudd på bruksreglene.",
} as const;

/** Advarsel før eksportfila lagres. */
export const EKSPORT_ADVARSEL = {
  tekst:
    "Fila inneholder alt du har skrevet, også navnet ditt og hendelsene. Lagre den et trygt sted.",
} as const;

/** Importdialogen med knapper og meldingene etterpå. */
export const IMPORT_DIALOG = {
  tittel: "Importere data?",
  tekst: "Importen erstatter alle data i appen. Fortsette?",
  knapper: {
    avbryt: AVBRYT,
    importer: IMPORTER,
  },
  suksess: "Importen er fullført.",
  feil: "Fila kunne ikke leses. Ingen data er endret.",
} as const;

/** «Slett alle data»-dialogen. *Avbryt* har standardfokus, *Slett alt* varselfarge. */
export const SLETT_ALLE_DATA_DIALOG = {
  tittel: "Slette alle data?",
  tekst:
    "Alle oppgaver, hendelser, økter, navnet ditt og innstillingene slettes fra denne nettleseren, og appen starter på nytt. Det kan ikke angres. Tekst som allerede er sendt til KI, kan ikke slettes herfra – Anthropic sletter den normalt innen 30 dager.",
  knapper: {
    avbryt: AVBRYT,
    slettAlt: "Slett alt",
  },
} as const;

/**
 * Slettedialogen for en hendelse (5.5): samme mønster som for oppgaver
 * (`SLETT_OPPGAVE` i `kjerne/oppgave.ts`). Besluttet i spec 5.5, står ikke i
 * EXPERIENCE.md. *Avbryt* har standardfokus.
 */
export const SLETT_HENDELSE = {
  tittel: "Er du sikker?",
  tekst: "Hendelsen kan ikke gjenopprettes.",
} as const;

/**
 * Gjentakende hendelser (FR-46, FR-47, 5.7): feltene i Ny, valget ved Endre
 * og Slett og feltet «Gjentas» i detaljen. Besluttet i spec 5.7 (beslutning
 * 2, 5 og 6) og ført inn i EXPERIENCE.md (retro-tiltak #15). Slettevalget
 * bruker `SLETT_HENDELSE`.
 */
export const GJENTAKELSE = {
  gjenta: "Gjenta",
  ingen: "Ingen",
  uke: "Hver uke",
  "annenhver-uke": "Annenhver uke",
  tilOgMed: "Til og med",
  gjentas: "Gjentas",
  endreTittel: "Endre gjentakende hendelse",
  endreTekst: "Gjelder endringen bare denne hendelsen, eller også alle senere?",
  nyDatoTekst: "En ny dato gjelder bare denne hendelsen.",
  bareDenne: "Bare denne",
  senere: "Denne og alle senere",
} as const;

/**
 * Feltet «Gjentas» i hendelsesdetaljen (5.7, beslutning 6): «Hver uke til og
 * med torsdag 17. des». Datoen er `fristTekst` med liten forbokstav, med år
 * bare når året ikke er det samme som i `nå`.
 */
export function gjentakelseTekst(gjentakelse: Gjentakelse, nå: Date): string {
  const dato = fristTekst(gjentakelse.sluttdato, nå);
  return `${GJENTAKELSE[gjentakelse.hver]} til og med ${dato[0].toLowerCase()}${dato.slice(1)}`;
}

/**
 * Kalender (5.6): tomtilstandene, topplinjen og knappene. Står ordrett i
 * EXPERIENCE.md («Kalender», «Tomtilstander»), utenfor seksjonen med
 * fastsatte personverntekster, og sjekkes for seg i `tests/kjerne/tekster.test.ts`.
 * Tekster med tall ligger i funksjonene under.
 */
export const KALENDER_TEKSTER = {
  /** Valgt dag uten noe. */
  friDag: "Fri dag 🙌",
  /** Måned uten oppgaver eller hendelser. */
  tomMåned: "Ingen planer denne måneden ennå",
  iDag: "I dag",
  ny: "+ Ny",
} as const;

/** Overskriften på den sammenleggbare seksjonen, for eksempel «Ingen frist (3)». */
export function ingenFristOverskrift(antall: number): string {
  return `Ingen frist (${antall})`;
}

/** Når en dag har flere elementer enn det er plass til (PC), for eksempel «+2 til». */
export function flereTil(antall: number): string {
  return `+${antall} til`;
}

/**
 * Øktene (6.1): knappen `add-session-button`, skjemaet for dag og tid og
 * overskriften i detaljen. «+ Legg til økt» står ordrett i EXPERIENCE.md;
 * resten er besluttet i spec 6.1. Står utenfor seksjonen med fastsatte
 * personverntekster og sjekkes for seg i `tests/kjerne/tekster.test.ts`.
 */
export const ØKTER = {
  leggTil: "+ Legg til økt",
  /** Overskriften over øktene i detaljen og navnet på lista. */
  overskrift: "Økter",
  /** Navnet på skjemaet for dag og tid. */
  skjema: "Ny økt",
  dato: "Dato",
  start: "Start",
  slutt: "Slutt",
  lagre: "Lagre",
  avbryt: AVBRYT,
  /** Valgene i «…»-menyen på en økt i detaljen (6.2), ordrett i EXPERIENCE.md. */
  endreTid: "Endre tid",
  slett: "Slett",
  /** Navnet på skjemaet når *Endre tid* er åpent (6.2). */
  endreSkjema: "Endre økt",
  /** Bare for skjermlesere etter en avhuket økt i detaljen, der streken er eneste tegn (6.2). */
  avhuket: "(huket av)",
} as const;

/**
 * *Foreslå ny tid* (6.9, FR-53). Knappen og meldingen står ordrett i
 * EXPERIENCE.md; «Ny tid: …», *Godta*, *Endre* og navnet på skjemaet er
 * besluttet i spec 6.9. Står utenfor seksjonen med fastsatte personverntekster
 * og sjekkes for seg i `tests/kjerne/tekster.test.ts`.
 */
export const NY_TID = {
  foreslå: "Foreslå ny tid",
  /** Når KI ikke svarer, gir `reserve` eller kallgrensen er nådd. */
  ingenSvar: "KI svarte ikke. Flytt økta selv med Endre tid.",
  godta: "Godta",
  endre: "Endre",
  /** Navnet på øktskjemaet når *Endre* er åpent på forslaget. */
  endreSkjema: "Endre foreslått tid",
} as const;

/** Raden med forslaget, for eksempel «Ny tid: Man 2. nov 13:00–15:00» (`tid` fra `øktradtekst`). */
export function nyTidTekst(tid: string): string {
  return `Ny tid: ${tid}`;
}

/**
 * Slettedialogen for en økt (6.2). Tittel og tekst gir til sammen
 * «Slette økta? Det kan ikke angres.» (EXPERIENCE.md, livsløp rad 6).
 */
export const SLETT_ØKT = {
  tittel: "Slette økta?",
  tekst: "Det kan ikke angres.",
} as const;

/**
 * Dialogen før en oppgave med uferdige økter fullføres (6.3, FR-57). Tittel og
 * tekst gir til sammen «Du har n økter igjen. Fullføre likevel?»
 * (EXPERIENCE.md, livsløp rad 4). Entallsformen «1 økt» og knappene
 * *Fullfør* og *Avbryt* er besluttet i spec 6.3.
 */
export const FULLFØR_MED_ØKTER = {
  spørsmål: "Fullføre likevel?",
  bekreft: "Fullfør",
  avbryt: AVBRYT,
} as const;

/** Tittel og tekst i dialogen før fullføring med `antall` uferdige økter (6.3). */
export function fullførMedØkter(antall: number): { tittel: string; tekst: string } {
  const økter = antall === 1 ? "1 økt" : `${antall} økter`;
  return { tittel: `Du har ${økter} igjen.`, tekst: FULLFØR_MED_ØKTER.spørsmål };
}

/** Navnet på «…»-menyen på en økt i detaljen (6.2), for eksempel «Mer for Økt 1/3 – Innlevering». */
export function øktMenyNavn(nummer: number, av: number, oppgave: string): string {
  return `Mer for ${øktTittel(nummer, av, oppgave)}`;
}

/**
 * Navnet på ringen på øktkortet (6.2). Ringen er en bryter: «Huk av: …»
 * når økta ikke er huket av, ellers «Angre avhuking: …».
 */
export function øktRingNavn(nummer: number, av: number, oppgave: string, avhuket: boolean): string {
  return `${avhuket ? "Angre avhuking" : "Huk av"}: ${øktTittel(nummer, av, oppgave)}`;
}

/**
 * Øktvarselet (`session-warning`, 6.8): «⚠ Kolliderer med <tittel>» eller
 * «⚠ Etter fristen», ordrett i EXPERIENCE.md.
 */
export function øktmerkeTekst(merke: Øktmerke): string {
  return merke.type === "kollisjon" ? `⚠ Kolliderer med ${merke.tittel}` : "⚠ Etter fristen";
}

/** Tittelen på øktkortet (`session-card`), for eksempel «Økt 1/3 – Innlevering». */
export function øktTittel(nummer: number, av: number, oppgave: string): string {
  return `Økt ${nummer}/${av} – ${oppgave}`;
}

/** Lagringsbanneret. Står øverst, kan ikke lukkes og vises så lenge feilen varer. */
export const LAGRINGSBANNER = {
  tekst: "Nettleseren lar ikke appen lagre. Det du skriver nå, forsvinner når du lukker fanen.",
} as const;

/** Feilsiden når de lagrede dataene ikke kan leses. Det lagrede endres ikke. */
export const FEILSIDE = {
  forNy: {
    tittel: "Dataene er lagret av en nyere versjon av dueNext",
    tekst:
      "Denne versjonen kan ikke lese dem, og ingenting er endret. Last ned dataene som fil, eller slett alt og start på nytt.",
  },
  ugyldig: {
    tittel: "Appen kan ikke lese dataene dine",
    tekst:
      "De lagrede dataene er skadet, og ingenting er endret. Last ned dataene som fil før du eventuelt sletter alt.",
  },
  knapper: {
    lastNed: "Last ned data",
    slettAlleData: PERSONVERN_VALG.slettAlleData,
  },
} as const;

/**
 * KI-boksen på oppgavedetaljen og ✦-prikken på kortet (EXPERIENCE.md,
 * «KI-forslagsboks», 4.6). Står utenfor seksjonen med fastsatte
 * personverntekster og sjekkes for seg i `tests/kjerne/tekster.test.ts`.
 * Tekster med verdier ligger i funksjonene under.
 */
export const KI_BOKS = {
  tittel: "✦ KI-forslag",
  godtaAlle: "Godta alle",
  godta: "Godta",
  endre: "Endre",
  ingenFrist: "Frist: ingen foreslått – legg til selv",
  lagerForslag: "✦ Lager forslag …",
  felt: { etikett: "Etikett", prioritet: "Prioritet", sammendrag: "Sammendrag" },
  /** Merket på rader fra reserveløsningen (`fallback-badge`, 4.7). */
  regelbasert: "regelbasert",
  /** Linjen under overskriften når alle radene er regelbaserte (FR-18, 4.7). */
  reservelinje: "Forslag basert på nøkkelord – KI var ikke tilgjengelig",
  /** Tilgjengelig navn for ✦-prikken på kortet. */
  ubesvarte: "Ubesvarte KI-forslag",
  /** Overskriften over øktforslagene i boksen (`suggested-session-row`, 6.6). */
  foreslåtteØkter: "✦ Foreslåtte økter",
  /** Navnet på øktskjemaet når *Endre* er åpent på et øktforslag (6.6, beslutning 1). */
  endreØktforslag: "Endre foreslått økt",
} as const;

type KiFelt = keyof typeof KI_BOKS.felt;

/** Tilgjengelig navn på *Godta* i KI-boksen, for eksempel «Godta foreslått etikett: Skole». */
export function godtaForslagNavn(felt: KiFelt, verdi: string): string {
  return `Godta foreslått ${felt}: ${verdi}`;
}

/** Tilgjengelig navn på *Endre* i KI-boksen, for eksempel «Endre foreslått etikett». */
export function endreForslagNavn(felt: KiFelt): string {
  return `Endre foreslått ${felt}`;
}

/** Tilgjengelig navn på *Godta* på et øktforslag (6.6), for eksempel «Godta foreslått økt: Man 7. des 08:00–10:00». */
export function godtaØktforslagNavn(tid: string): string {
  return `Godta foreslått økt: ${tid}`;
}

/** Tilgjengelig navn på *Endre* på et øktforslag (6.6), for eksempel «Endre foreslått økt: Man 7. des 08:00–10:00». */
export function endreØktforslagNavn(tid: string): string {
  return `${KI_BOKS.endreØktforslag}: ${tid}`;
}

/** Annonseres med `aria-live="polite"` når forslagene kommer, for eksempel «3 KI-forslag klare». */
export function kiForslagKlare(antall: number): string {
  return `${antall} KI-forslag klare`;
}
