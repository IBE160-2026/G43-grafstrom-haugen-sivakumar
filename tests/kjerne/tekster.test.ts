import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import * as tekster from "@/kjerne/tekster";
import {
  FULLFØR_MED_ØKTER,
  GJELDENDE_SAMTYKKEVERSJON,
  GJENTAKELSE,
  KALENDER_TEKSTER,
  KI_BOKS,
  NY_TID,
  SAMTYKKETEKST,
  SKJEMAFEIL,
  SLETT_HENDELSE,
  SLETT_ØKT,
  ØKTER,
  endreForslagNavn,
  endreØktforslagNavn,
  flereTil,
  fullførMedØkter,
  gjentakelseTekst,
  godtaForslagNavn,
  godtaØktforslagNavn,
  hendelseLåsHjelpetekst,
  ingenFristOverskrift,
  kiForslagKlare,
  nyTidTekst,
  oppgavePåminnelse,
  øktMenyNavn,
  øktRingNavn,
  øktTittel,
  øktmerkeTekst,
} from "@/kjerne/tekster";

const EXPERIENCE_STI = fileURLToPath(
  new URL(
    "../../docs/ux-designs/ux-G43-grafstrom-haugen-sivakumar-2026-11-09/EXPERIENCE.md",
    import.meta.url,
  ),
);
/**
 * Gjør CRLF (og enslig CR) om til LF. Git på Windows sjekker ofte ut med CRLF
 * (`core.autocrlf`), og reglene under regner med `\n`.
 */
function lf(tekst: string): string {
  return tekst.replace(/\r\n?/g, "\n");
}

const EXPERIENCE = lf(readFileSync(EXPERIENCE_STI, "utf8"));

const SEKSJON = "## Personvern og data – fastsatte tekster";

/**
 * SHA-256 av `JSON.stringify(SAMTYKKETEKST)` for hver samtykkeversjon.
 * Endres samtykketeksten, må `GJELDENDE_SAMTYKKEVERSJON` økes og hashen legges inn her.
 */
const SAMTYKKEHASHER: Record<number, string> = {
  1: "61701637ee082132783d8b78906cbc5321c816e15302b13d69a3f2983bdfbb34",
};

type Avvik = { sti: string; tekst: string };

/**
 * Konstanter med tekster fra andre deler av EXPERIENCE.md, eller tekster som er
 * besluttet i en spec (SLETT_HENDELSE, spec 5.5; GJENTAKELSE, spec 5.7, ført inn
 * i EXPERIENCE.md 2026-12-11, retro-tiltak #15).
 * FULLFØR_MED_ØKTER (spec 6.3) er setningen fra livsløp rad 4, delt i tittel og
 * tekst, med knappene og entallsformen besluttet i specen.
 * De sjekkes i egne tester.
 */
const UTENFOR_SEKSJONEN = ["FULLFØR_MED_ØKTER", "GJENTAKELSE", "KALENDER_TEKSTER", "SKJEMAFEIL", "KI_BOKS", "NY_TID", "SLETT_HENDELSE", "SLETT_ØKT", "ØKTER"];

/** Slår sammen mellomrom. Brukes bare på EXPERIENCE.md-siden. */
function mellomrom(tekst: string): string {
  return tekst.replace(/\s+/g, " ").trim();
}

// ---------------------------------------------------------------------------
// Blokker: hvert felt sammenlignes med sitt eget segment i sitatblokken.
// ---------------------------------------------------------------------------

type Segmenttype = "fet" | "tekst" | "knapp" | "lenke" | "punkt" | "✓" | "✕";
type Segment = { type: Segmenttype; tekst: string };

/** Konstanter (stiprefiks) som sammenlignes med sitatblokken i en deltekst. */
const BLOKKER: Record<string, string> = {
  DEMO_ADVARSEL: "Demo-advarsel (FR-65)",
  SAMTYKKETEKST: "Fastsatt samtykketekst (FR-35)",
  HVA_SENDES_TIL_KI: "Hva sendes til KI",
  LAGRING: "Lagring",
  EKSPORT_ADVARSEL: "Eksport (advarsel før lagring av fila)",
  IMPORT_DIALOG: "Import (dialog)",
  SLETT_ALLE_DATA_DIALOG: "Slett alle data (dialog)",
  LAGRINGSBANNER: "Lagringsbanner",
  FEILSIDE: "Feilside (data kan ikke leses)",
};

/** Hvilken segmenttype et blokkfelt skal ha i markdown. */
function forventetType(sti: string): Segmenttype {
  if (sti.startsWith("HVA_SENDES_TIL_KI.sendes[")) return "✓";
  if (sti.startsWith("HVA_SENDES_TIL_KI.sendesIkke[")) return "✕";
  if (sti.startsWith("SAMTYKKETEKST.hvaSendes.punkter[")) return "punkt";
  if (/\.knapper\./.test(sti)) return "knapp";
  if (sti.endsWith(".lenke")) return "lenke";
  if (/\.(tittel|overskrift|uthevet)$/.test(sti)) return "fet";
  return "tekst";
}

/** Deler sitatblokken i segmenter: linje, punkt, utheving, knapp eller lenke. */
function blokksegmenter(deltekst: string): Segment[] {
  const segmenter: Segment[] = [];
  const linjer = deltekst
    .split("\n")
    .filter((linje) => linje.trimStart().startsWith(">"))
    .map((linje) => linje.replace(/^\s*>\s?/, "").trim())
    .filter(Boolean);
  for (const linje of linjer) {
    const punkt = /^([-✓✕])\s+(.*)$/.exec(linje);
    if (punkt) {
      const type = punkt[1] === "-" ? "punkt" : (punkt[1] as "✓" | "✕");
      segmenter.push({ type, tekst: mellomrom(punkt[2]) });
      continue;
    }
    linje.split(/(\*\*.+?\*\*)/).forEach((del) => {
      const fet = /^\*\*(.+)\*\*$/.exec(del);
      if (fet) {
        const knapp = /^\[\s*(.+?)\s*\]$/.exec(fet[1]);
        segmenter.push(
          knapp ? { type: "knapp", tekst: knapp[1] } : { type: "fet", tekst: mellomrom(fet[1]) },
        );
        return;
      }
      const tekst = mellomrom(del);
      if (!tekst) return;
      const lenke = /^\[(.+)\]$/.exec(tekst);
      segmenter.push(lenke ? { type: "lenke", tekst: lenke[1] } : { type: "tekst", tekst });
    });
  }
  return segmenter;
}

/** Sammenligner felt og segmenter parvis. Melder første avvik. */
function sjekkBlokk(felt: Avvik[], segmenter: Segment[]): Avvik[] {
  for (let i = 0; i < Math.max(felt.length, segmenter.length); i++) {
    const f = felt[i];
    const s = segmenter[i];
    if (!f) {
      return [{ sti: felt[felt.length - 1].sti, tekst: `(ekstra i EXPERIENCE.md: ${s.tekst})` }];
    }
    if (!s || s.type !== forventetType(f.sti) || s.tekst !== f.tekst) return [f];
  }
  return [];
}

// ---------------------------------------------------------------------------
// Enheter: hver sti er knyttet til én bestemt enhet i sin deltekst.
// ---------------------------------------------------------------------------

type Finn = (deltekst: string) => string | undefined;

function fang(mønster: RegExp, gruppe = 1): Finn {
  return (deltekst) => mønster.exec(deltekst)?.[gruppe];
}

function listepunkter(deltekst: string): string[] {
  return deltekst.split("\n").filter((linje) => linje.startsWith("- "));
}

/** Første **…** i listepunkt nummer `n`, eventuelt del `del` av en «A / B / C»-etikett. */
function fetIPunkt(n: number, del?: number): Finn {
  return (deltekst) => {
    const fet = /\*\*(.+?)\*\*/.exec(listepunkter(deltekst)[n] ?? "")?.[1];
    return del === undefined ? fet : fet?.split(" / ")[del];
  };
}

/** Første «…» i listepunkt nummer `n`. */
function sitatIPunkt(n: number): Finn {
  return (deltekst) => /«([^«»]+)»/.exec(listepunkter(deltekst)[n] ?? "")?.[1];
}

const KNAPPER = /Knapper: \*([^*]+)\* \/ \*([^*]+)\*/;

const ENHETER: Record<string, { deltekst: string; finn: Finn }> = {
  "LÅS_VALG.oppgave": {
    deltekst: "Fastsatt samtykketekst (FR-35)",
    finn: fang(/Med \*\*([^*]+)\*\* holder du/),
  },
  "LÅS_VALG.hendelse": {
    deltekst: "Fastsatt samtykketekst (FR-35)",
    finn: fang(/Med \*\*([^*]+)\*\* på en hendelse/),
  },
  "KI_PÅMINNELSER.oppgave": { deltekst: "KI-påminnelser", finn: fang(/^- Oppgave: «([^«»]+)»/m) },
  "KI_PÅMINNELSER.hendelse.tekst": {
    deltekst: "KI-påminnelser",
    finn: fang(/^- Hendelse: «([^«»]+)»/m),
  },
  "KI_PÅMINNELSER.hendelse.advarsel": {
    deltekst: "KI-påminnelser",
    finn: fang(/^- Hendelse: «[^«»]+» og «([^«»]+)»/m),
  },
  "KI_PÅMINNELSER.oppgaveLåst": { deltekst: "KI-påminnelser", finn: fang(/«([^«»]+)» \(oppgave\)/) },
  "KI_PÅMINNELSER.hendelseLåst": {
    deltekst: "KI-påminnelser",
    finn: fang(/«([^«»]+)» \(hendelse\)/),
  },
  "PERSONVERN_VALG.kiForslag": { deltekst: "Innhold i Personvern og data", finn: fetIPunkt(0) },
  "PERSONVERN_VALG.sendAldriNotater": {
    deltekst: "Innhold i Personvern og data",
    finn: fetIPunkt(1),
  },
  "PERSONVERN_VALG.sendHendelsestitler.etikett": {
    deltekst: "Innhold i Personvern og data",
    finn: fetIPunkt(2),
  },
  "PERSONVERN_VALG.sendHendelsestitler.hjelpetekst": {
    deltekst: "Innhold i Personvern og data",
    finn: sitatIPunkt(2),
  },
  "PERSONVERN_VALG.samtykkestatus": { deltekst: "Innhold i Personvern og data", finn: fetIPunkt(3) },
  "PERSONVERN_VALG.eksporter": { deltekst: "Innhold i Personvern og data", finn: fetIPunkt(4, 0) },
  "PERSONVERN_VALG.importer": { deltekst: "Innhold i Personvern og data", finn: fetIPunkt(4, 1) },
  "PERSONVERN_VALG.slettAlleData": {
    deltekst: "Innhold i Personvern og data",
    finn: fetIPunkt(4, 2),
  },
  "PERSONVERN_VALG.hvaSendesTilKi": { deltekst: "Hva sendes til KI", finn: fang(/^\*\*([^*]+)\*\*/) },
  "PERSONVERN_VALG.lagring": { deltekst: "Lagring", finn: fang(/^\*\*([^*]+)\*\*/) },
  "PERSONVERN_VALG.personvernerklæring": {
    deltekst: "Innhold i Personvern og data",
    finn: sitatIPunkt(5),
  },
  "IMPORT_DIALOG.knapper.avbryt": { deltekst: "Import (dialog)", finn: fang(KNAPPER, 1) },
  "IMPORT_DIALOG.knapper.importer": { deltekst: "Import (dialog)", finn: fang(KNAPPER, 2) },
  "IMPORT_DIALOG.suksess": { deltekst: "Import (dialog)", finn: fang(/Suksess: «([^«»]+)»/) },
  "IMPORT_DIALOG.feil": { deltekst: "Import (dialog)", finn: fang(/Feil: «([^«»]+)»/) },
  "SLETT_ALLE_DATA_DIALOG.knapper.avbryt": {
    deltekst: "Slett alle data (dialog)",
    finn: fang(KNAPPER, 1),
  },
  "SLETT_ALLE_DATA_DIALOG.knapper.slettAlt": {
    deltekst: "Slett alle data (dialog)",
    finn: fang(KNAPPER, 2),
  },
};

// ---------------------------------------------------------------------------
// Seksjon og deltekster
// ---------------------------------------------------------------------------

/** Henter seksjonen med de fastsatte tekstene, til neste `## `-overskrift. */
function hentSeksjon(markdown: string): string {
  const linjer = markdown.split("\n");
  const start = linjer.findIndex((linje) => linje.trim() === SEKSJON);
  if (start === -1) {
    throw new Error(`Fant ikke overskriften «${SEKSJON}» i EXPERIENCE.md.`);
  }
  const slutt = linjer.findIndex((linje, i) => i > start && linje.startsWith("## "));
  return linjer.slice(start + 1, slutt === -1 ? undefined : slutt).join("\n");
}

/** Deler seksjonen i deltekster etter linjene som begynner med en utheving. */
function delSeksjon(seksjon: string): Map<string, string> {
  const deltekster = new Map<string, string>();
  let navn: string | null = null;
  let linjer: string[] = [];
  const lagre = () => {
    if (navn === null) return;
    if (deltekster.has(navn)) {
      throw new Error(`Deltteksten «${navn}» står to ganger i EXPERIENCE.md.`);
    }
    deltekster.set(navn, linjer.join("\n"));
  };
  for (const linje of seksjon.split("\n")) {
    const overskrift = /^\*\*(.+?)\*\*/.exec(linje);
    if (overskrift) {
      lagre();
      navn = overskrift[1];
      linjer = [];
    }
    linjer.push(linje);
  }
  lagre();
  return deltekster;
}

/** Samler alle strenger rekursivt med sti, i rekkefølge. */
function samleStrenger(verdi: unknown, sti: string, ut: Avvik[] = []): Avvik[] {
  if (typeof verdi === "string") {
    ut.push({ sti, tekst: verdi });
  } else if (Array.isArray(verdi)) {
    verdi.forEach((v, i) => samleStrenger(v, `${sti}[${i}]`, ut));
  } else if (verdi !== null && typeof verdi === "object") {
    for (const [nøkkel, v] of Object.entries(verdi)) {
      samleStrenger(v, sti ? `${sti}.${nøkkel}` : nøkkel, ut);
    }
  }
  return ut;
}

function blokkFor(sti: string): string | undefined {
  return Object.keys(BLOKKER).find(
    (rot) => sti === rot || sti.startsWith(`${rot}.`) || sti.startsWith(`${rot}[`),
  );
}

/** Returnerer hver fastsatt streng som avviker fra EXPERIENCE.md. */
function finnAvvik(markdown: string, konstanter: Record<string, unknown> = tekster): Avvik[] {
  const deltekster = delSeksjon(hentSeksjon(lf(markdown)));
  const avvik: Avvik[] = [];
  const blokkfelt = new Map<string, Avvik[]>();
  const sett = new Set<string>();

  for (const [navn, verdi] of Object.entries(konstanter)) {
    if (typeof verdi === "function" || typeof verdi === "number") continue;
    if (UTENFOR_SEKSJONEN.includes(navn)) continue;
    for (const streng of samleStrenger(verdi, navn)) {
      sett.add(streng.sti);
      const enhet = ENHETER[streng.sti];
      const blokk = blokkFor(streng.sti);
      if (enhet) {
        const deltekst = deltekster.get(enhet.deltekst);
        const funnet = deltekst === undefined ? undefined : enhet.finn(deltekst);
        if (funnet === undefined || mellomrom(funnet) !== streng.tekst) avvik.push(streng);
      } else if (blokk) {
        blokkfelt.set(blokk, [...(blokkfelt.get(blokk) ?? []), streng]);
      } else {
        avvik.push(streng); // ingen regel
      }
    }
  }

  for (const sti of Object.keys(ENHETER)) {
    if (!sett.has(sti)) avvik.push({ sti, tekst: "(mangler i tekster.ts)" });
  }

  for (const [rot, navn] of Object.entries(BLOKKER)) {
    const felt = blokkfelt.get(rot);
    const deltekst = deltekster.get(navn);
    if (!felt) {
      avvik.push({ sti: rot, tekst: "(mangler i tekster.ts)" });
    } else if (deltekst === undefined) {
      avvik.push(...felt);
    } else {
      avvik.push(...sjekkBlokk(felt, blokksegmenter(deltekst)));
    }
  }

  return avvik;
}

// ---------------------------------------------------------------------------
// Tester
// ---------------------------------------------------------------------------

function medEndring(markdown: string, fra: string, til: string): string {
  expect(markdown).toContain(fra);
  return markdown.replace(fra, til);
}

function stier(avvik: Avvik[]): string[] {
  return avvik.map((a) => a.sti);
}

type Objekt = { [nøkkel: string]: unknown };

/** Dyp kopi av konstantene som testene kan endre. */
function kopi(): Objekt {
  return Object.fromEntries(
    Object.entries(tekster).map(([navn, verdi]) => [
      navn,
      typeof verdi === "function" ? verdi : structuredClone(verdi),
    ]),
  );
}

function hent(k: Objekt, sti: string): Objekt {
  return sti.split(".").reduce((o, nøkkel) => o[nøkkel] as Objekt, k);
}

describe("fastsatte tekster", () => {
  it("er ordrett like EXPERIENCE.md", () => {
    expect(finnAvvik(EXPERIENCE)).toEqual([]);
  });

  it("dekker alle tekstene story 3.1 og 1.3 nevner", () => {
    expect(Object.keys(tekster).sort()).toEqual(
      [
        "DEMO_ADVARSEL",
        "EKSPORT_ADVARSEL",
        "FEILSIDE",
        "FULLFØR_MED_ØKTER",
        "GJELDENDE_SAMTYKKEVERSJON",
        "GJENTAKELSE",
        "HVA_SENDES_TIL_KI",
        "IMPORT_DIALOG",
        "KALENDER_TEKSTER",
        "KI_BOKS",
        "KI_PÅMINNELSER",
        "LAGRING",
        "LAGRINGSBANNER",
        "LÅS_VALG",
        "NY_TID",
        "PERSONVERN_VALG",
        "SAMTYKKETEKST",
        "SKJEMAFEIL",
        "SLETT_ALLE_DATA_DIALOG",
        "SLETT_HENDELSE",
        "SLETT_ØKT",
        "ØKTER",
        "endreForslagNavn",
        "endreØktforslagNavn",
        "flereTil",
        "fullførMedØkter",
        "gjentakelseTekst",
        "godtaForslagNavn",
        "godtaØktforslagNavn",
        "hendelseLåsHjelpetekst",
        "ingenFristOverskrift",
        "kiForslagKlare",
        "nyTidTekst",
        "oppgavePåminnelse",
        "øktMenyNavn",
        "øktRingNavn",
        "øktTittel",
        "øktmerkeTekst",
      ].sort(),
    );
  });

  it("feiler med tydelig melding når seksjonen mangler", () => {
    const uten = EXPERIENCE.replace(SEKSJON, "## Noe annet");
    expect(() => finnAvvik(uten)).toThrow(/Personvern og data – fastsatte tekster/);
  });

  it("feiler med tydelig melding når en deltekst står to ganger", () => {
    const md = medEndring(EXPERIENCE, "**Lagring**\n", "**Lagring**\n\n**Lagring**\n");
    expect(() => finnAvvik(md)).toThrow(/«Lagring» står to ganger/);
  });

  it("tåler CRLF-linjeskift fra Windows", () => {
    expect(EXPERIENCE).not.toContain("\r");
    const crlf = EXPERIENCE.replace(/\n/g, "\r\n");
    expect(lf(crlf)).toBe(EXPERIENCE);
    expect(finnAvvik(crlf)).toEqual([]);
    const dobbel = medEndring(crlf, "**Lagring**\r\n", "**Lagring**\r\n\r\n**Lagring**\r\n");
    expect(() => finnAvvik(dobbel)).toThrow(/«Lagring» står to ganger/);
    const endret = medEndring(crlf, "Anthropic, selskapet bak", "Anthropic, firmaet bak");
    expect(stier(finnAvvik(endret))).toEqual(["SAMTYKKETEKST.hvemFårDet.tekst"]);
  });

  describe("oppdager avvik i EXPERIENCE.md", () => {
    it("ett ord endret", () => {
      const md = medEndring(EXPERIENCE, "Anthropic, selskapet bak", "Anthropic, firmaet bak");
      expect(stier(finnAvvik(md))).toEqual(["SAMTYKKETEKST.hvemFårDet.tekst"]);
    });

    it("en setning fjernet", () => {
      const md = medEndring(
        EXPERIENCE,
        "bruksreglene. Det som er sendt, kan ikke slettes fra appen.",
        "bruksreglene.",
      );
      expect(stier(finnAvvik(md))).toEqual(["SAMTYKKETEKST.hvorLenge.tekst"]);
    });

    it("en setning lagt til", () => {
      const md = medEndring(
        EXPERIENCE,
        "hvis det flagges for brudd på bruksreglene.",
        "hvis det flagges for brudd på bruksreglene. Ingenting lagres på serveren.",
      );
      expect(stier(finnAvvik(md))).toEqual(["LAGRING.tekst"]);
    });

    it("linjene om navn og plassholdere i «Hva sendes til KI» (FR-42)", () => {
      const navn = medEndring(
        EXPERIENCE,
        "> Skriv ikke navn eller helseopplysninger",
        "> Skriv ikke navn, telefonnummer eller helseopplysninger",
      );
      expect(stier(finnAvvik(navn))).toEqual(["HVA_SENDES_TIL_KI.navnelinje"]);
      const plassholder = medEndring(
        EXPERIENCE,
        "men kan ikke garantere at alt blir fanget.",
        "og fanger alt.",
      );
      expect(stier(finnAvvik(plassholder))).toEqual(["HVA_SENDES_TIL_KI.navnelinjeFR42"]);
      const uten = medEndring(
        EXPERIENCE,
        "\n> Appen prøver å bytte ut telefonnumre og e-post med plassholdere før sending, men kan ikke garantere at alt blir fanget.",
        "",
      );
      expect(stier(finnAvvik(uten))).toEqual(["HVA_SENDES_TIL_KI.navnelinjeFR42"]);
    });

    it("en endret knapp", () => {
      const md = medEndring(
        EXPERIENCE,
        "Knapper: *Avbryt* / *Importer*",
        "Knapper: *Avbryt* / *Importér*",
      );
      expect(stier(finnAvvik(md))).toEqual(["IMPORT_DIALOG.knapper.importer"]);
    });
  });

  describe("oppdager avvik i konstantene", () => {
    it("avkortet tekst", () => {
      const k = kopi();
      hent(k, "SAMTYKKETEKST.hvorLenge").tekst = SAMTYKKETEKST.hvorLenge.tekst.replace(
        " Det som er sendt, kan ikke slettes fra appen.",
        "",
      );
      expect(stier(finnAvvik(EXPERIENCE, k))).toEqual(["SAMTYKKETEKST.hvorLenge.tekst"]);
    });

    it("manglende blokkfelt", () => {
      const k = kopi();
      delete hent(k, "SAMTYKKETEKST").navnSendesAldri;
      expect(stier(finnAvvik(EXPERIENCE, k))).toEqual(["SAMTYKKETEKST.hvemFårDet.tittel"]);
    });

    it("manglende enhetsfelt", () => {
      const k = kopi();
      delete hent(k, "IMPORT_DIALOG").feil;
      expect(stier(finnAvvik(EXPERIENCE, k))).toEqual(["IMPORT_DIALOG.feil"]);
    });

    it("ombyttede knapper i samtykket", () => {
      const k = kopi();
      hent(k, "SAMTYKKETEKST").knapper = {
        nei: SAMTYKKETEKST.knapper.ja,
        ja: SAMTYKKETEKST.knapper.nei,
      };
      expect(stier(finnAvvik(EXPERIENCE, k))).toEqual(["SAMTYKKETEKST.knapper.nei"]);
    });

    it.each([
      ["IMPORT_DIALOG", "suksess", "feil"],
      ["KI_PÅMINNELSER", "oppgaveLåst", "hendelseLåst"],
      ["SLETT_ALLE_DATA_DIALOG.knapper", "avbryt", "slettAlt"],
    ])("ombyttede enheter i %s: %s og %s", (rot, a, b) => {
      const k = kopi();
      const o = hent(k, rot);
      [o[a], o[b]] = [o[b], o[a]];
      expect(stier(finnAvvik(EXPERIENCE, k)).sort()).toEqual([`${rot}.${a}`, `${rot}.${b}`].sort());
    });

    it("felt satt til en annen enhet i samme deltekst", () => {
      const k = kopi();
      hent(k, "PERSONVERN_VALG").kiForslag = "Samtykkestatus";
      expect(stier(finnAvvik(EXPERIENCE, k))).toEqual(["PERSONVERN_VALG.kiForslag"]);
    });

    it("kort etikett som bare stemmer et annet sted i seksjonen", () => {
      const k = kopi();
      hent(k, "IMPORT_DIALOG.knapper").importer = "Slett alt";
      expect(stier(finnAvvik(EXPERIENCE, k))).toEqual(["IMPORT_DIALOG.knapper.importer"]);
    });

    it("punkt flyttet fra ✕ til ✓", () => {
      const k = kopi();
      const o = hent(k, "HVA_SENDES_TIL_KI");
      const [flyttet, ...resten] = o.sendesIkke as string[];
      o.sendes = [...(o.sendes as string[]), flyttet];
      o.sendesIkke = resten;
      expect(stier(finnAvvik(EXPERIENCE, k))).toEqual(["HVA_SENDES_TIL_KI.sendes[4]"]);
    });

    it("setning flyttet inn i punktlisten", () => {
      const k = kopi();
      const o = hent(k, "SAMTYKKETEKST");
      const hvaSendes = o.hvaSendes as Objekt;
      hvaSendes.punkter = [...(hvaSendes.punkter as string[]), o.navnSendesAldri];
      delete o.navnSendesAldri;
      expect(stier(finnAvvik(EXPERIENCE, k))).toEqual(["SAMTYKKETEKST.hvaSendes.punkter[3]"]);
    });

    it("utheving gjort om til vanlig tekst", () => {
      const k = kopi();
      const duBestemmer = hent(k, "SAMTYKKETEKST.duBestemmer");
      const deler = [...(duBestemmer.deler as unknown[])];
      deler[1] = (deler[1] as { uthevet: string }).uthevet;
      duBestemmer.deler = deler;
      expect(stier(finnAvvik(EXPERIENCE, k))).toEqual(["SAMTYKKETEKST.duBestemmer.deler[1]"]);
    });

    it("markdown eller doble mellomrom i en konstant", () => {
      const k = kopi();
      hent(k, "LAGRING").tekst = `*${(hent(k, "LAGRING").tekst as string).replace(" ", "  ")}*`;
      hent(k, "PERSONVERN_VALG").lagring = "**Lagring**";
      expect(stier(finnAvvik(EXPERIENCE, k)).sort()).toEqual(
        ["LAGRING.tekst", "PERSONVERN_VALG.lagring"].sort(),
      );
    });

    it("tekst uten regel", () => {
      const k = { ...kopi(), NY_TEKST: { tekst: "Hei" } };
      expect(stier(finnAvvik(EXPERIENCE, k))).toEqual(["NY_TEKST.tekst"]);
    });
  });
});

describe("SKJEMAFEIL (5.3)", () => {
  const skjemafeil = EXPERIENCE.split("\n").find((linje) => linje.startsWith("| Skjemafeil |"));

  it.each(["tomTekst", "dato", "klokkeslett", "likStart", "sluttdatoFørDato", "sluttdatoForLangt"] as const)(
    "%s står ordrett i raden «Skjemafeil»",
    (nøkkel) => {
      expect(skjemafeil).toBeDefined();
      expect(skjemafeil).toContain(`«${SKJEMAFEIL[nøkkel]}»`);
    },
  );
});

describe("KI_BOKS (4.6)", () => {
  it.each([KI_BOKS.ingenFrist, KI_BOKS.lagerForslag])("«%s» står ordrett i EXPERIENCE.md", (tekst) => {
    expect(EXPERIENCE).toContain(`«${tekst}»`);
  });

  it("tittelen står i DESIGN.md, og knappene i EXPERIENCE.md", () => {
    const design = lf(readFileSync(EXPERIENCE_STI.replace(/EXPERIENCE\.md$/, "DESIGN.md"), "utf8"));
    expect(design).toContain(`«${KI_BOKS.tittel}» i \`accent-ink\``);
    expect(EXPERIENCE).toContain(`*${KI_BOKS.godtaAlle}*`);
    expect(EXPERIENCE).toContain(`*${KI_BOKS.godta}*`);
    expect(EXPERIENCE).toContain(`*${KI_BOKS.endre}*`);
  });

  it("knappenavn og annonsering følger eksemplene i EXPERIENCE.md", () => {
    expect(EXPERIENCE).toContain(`«${godtaForslagNavn("etikett", "Skole")}»`);
    expect(EXPERIENCE).toContain(`«${kiForslagKlare(3)}»`);
    expect(endreForslagNavn("prioritet")).toBe("Endre foreslått prioritet");
  });

  it("«✦ Foreslåtte økter» står ordrett i EXPERIENCE.md, og knappenavnene på en øktrad (6.6)", () => {
    expect(EXPERIENCE).toContain(`under «${KI_BOKS.foreslåtteØkter}»`);
    expect(godtaØktforslagNavn("Man 7. des 08:00–10:00")).toBe("Godta foreslått økt: Man 7. des 08:00–10:00");
    expect(endreØktforslagNavn("Man 7. des 08:00–10:00")).toBe("Endre foreslått økt: Man 7. des 08:00–10:00");
  });

  it("merket «regelbasert» og reservelinjen står ordrett i EXPERIENCE.md (4.7)", () => {
    expect(EXPERIENCE).toContain(`Merket «${KI_BOKS.regelbasert}»`);
    expect(EXPERIENCE).toContain(`«${KI_BOKS.reservelinje}»`);
  });
});

describe("SLETT_HENDELSE (5.5)", () => {
  it("følger mønsteret for oppgaver (besluttet i spec 5.5)", () => {
    expect(SLETT_HENDELSE).toEqual({ tittel: "Er du sikker?", tekst: "Hendelsen kan ikke gjenopprettes." });
  });
});

describe("GJENTAKELSE, gjentakelseTekst og feilene ved «Til og med» (5.7)", () => {
  it("tekstene er besluttet i spec 5.7 (beslutning 2 og 5)", () => {
    expect(GJENTAKELSE).toEqual({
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
    });
    expect(SKJEMAFEIL.sluttdatoFørDato).toBe("Sluttdatoen må være samme dag eller senere");
    expect(SKJEMAFEIL.sluttdatoForLangt).toBe("Velg en sluttdato innen ett år");
  });

  it("«Gjentas» er fristTekst med liten forbokstav, og året bare når det er et annet år (beslutning 6)", () => {
    const nå = new Date(2026, 11, 2, 12);
    expect(gjentakelseTekst({ hver: "uke", sluttdato: "2026-12-17" }, nå)).toBe(
      "Hver uke til og med torsdag 17. des",
    );
    expect(gjentakelseTekst({ hver: "annenhver-uke", sluttdato: "2027-01-14" }, nå)).toBe(
      "Annenhver uke til og med torsdag 14. jan 2027",
    );
  });

  describe("står ordrett i EXPERIENCE.md (retro-tiltak #15)", () => {
    const linje = (start: string) => EXPERIENCE.split("\n").find((l) => l.startsWith(start));
    const felt = linje("| Hendelsesfelt |");
    const detalj = linje("| Hendelsesdetalj | `detail-panel`");

    it.each(["gjenta", "ingen", "uke", "annenhver-uke", "tilOgMed"] as const)("%s i raden «Hendelsesfelt»", (nøkkel) => {
      expect(felt).toBeDefined();
      expect(felt).toContain(`«${GJENTAKELSE[nøkkel]}»`);
    });

    it.each(["gjentas", "endreTittel", "endreTekst", "nyDatoTekst"] as const)("%s i raden «Hendelsesdetalj»", (nøkkel) => {
      expect(detalj).toBeDefined();
      expect(detalj).toContain(`«${GJENTAKELSE[nøkkel]}»`);
    });

    it("knappene, slettedialogen og eksemplet på «Gjentas» i raden «Hendelsesdetalj»", () => {
      expect(detalj).toContain(`*${GJENTAKELSE.bareDenne}*`);
      expect(detalj).toContain(`*${GJENTAKELSE.senere}*`);
      expect(detalj).toContain(`«${SLETT_HENDELSE.tittel} ${SLETT_HENDELSE.tekst}»`);
      expect(detalj).toContain(`«${gjentakelseTekst({ hver: "uke", sluttdato: "2026-12-17" }, new Date(2026, 11, 2, 12))}»`);
    });
  });
});

describe("ØKTER og øktTittel (6.1)", () => {
  const design = lf(readFileSync(EXPERIENCE_STI.replace(/EXPERIENCE\.md$/, "DESIGN.md"), "utf8"));

  it("«+ Legg til økt» står ordrett i EXPERIENCE.md og DESIGN.md", () => {
    expect(EXPERIENCE).toContain(`| «${ØKTER.leggTil}» | \`add-session-button\``);
    expect(design).toContain(`| «${ØKTER.leggTil}» | \`add-session-button\``);
  });

  it("øktkortet følger malen i EXPERIENCE.md og eksemplet i DESIGN.md", () => {
    expect(EXPERIENCE).toContain("«Økt n/N – <oppgave>»");
    expect(design).toContain(`«${øktTittel(1, 3, "Innlevering")}»`);
  });

  it("Avbryt er den samme teksten som i dialogene", () => {
    expect(ØKTER.avbryt).toBe("Avbryt");
    expect(EXPERIENCE).toContain(`*${ØKTER.avbryt}*`);
  });

  it("knappene og feltene er besluttet i spec 6.1", () => {
    expect(ØKTER).toEqual({
      leggTil: "+ Legg til økt",
      overskrift: "Økter",
      skjema: "Ny økt",
      dato: "Dato",
      start: "Start",
      slutt: "Slutt",
      lagre: "Lagre",
      avbryt: "Avbryt",
      endreTid: "Endre tid",
      slett: "Slett",
      endreSkjema: "Endre økt",
      avhuket: "(huket av)",
    });
  });
});

describe("SLETT_ØKT, øktMenyNavn og øktRingNavn (6.2)", () => {
  it("«…»-menyen har *Endre tid* og *Slett* som i EXPERIENCE.md", () => {
    expect(EXPERIENCE).toContain(`«…»-meny med *${ØKTER.endreTid}* og *${ØKTER.slett}*`);
  });

  it("slettedialogen står ordrett i EXPERIENCE.md", () => {
    expect(EXPERIENCE).toContain(`«${SLETT_ØKT.tittel} ${SLETT_ØKT.tekst}»`);
  });

  it("menyen heter «Mer for <økt>»", () => {
    expect(øktMenyNavn(2, 3, "Innlevering")).toBe("Mer for Økt 2/3 – Innlevering");
  });

  it("ringen følger mønsteret «Huk av: …» i EXPERIENCE.md og er en bryter", () => {
    expect(EXPERIENCE).toContain("«Huk av: Lese kapittel 4–5»");
    expect(øktRingNavn(1, 3, "Innlevering", false)).toBe("Huk av: Økt 1/3 – Innlevering");
    expect(øktRingNavn(1, 3, "Innlevering", true)).toBe("Angre avhuking: Økt 1/3 – Innlevering");
  });
});

describe("FULLFØR_MED_ØKTER og fullførMedØkter (6.3)", () => {
  it("dialogen med n økter står ordrett i EXPERIENCE.md (livsløp rad 4 og Flyt 5)", () => {
    expect(EXPERIENCE).toContain("«Du har n økter igjen. Fullføre likevel?»");
    const { tittel, tekst } = fullførMedØkter(2);
    expect(EXPERIENCE).toContain(`«${tittel} ${tekst}»`);
  });

  it("bruker entall for én økt (besluttet i spec 6.3)", () => {
    expect(fullførMedØkter(1)).toEqual({ tittel: "Du har 1 økt igjen.", tekst: "Fullføre likevel?" });
    expect(fullførMedØkter(3)).toEqual({ tittel: "Du har 3 økter igjen.", tekst: "Fullføre likevel?" });
  });

  it("knappene er *Fullfør* og *Avbryt*, som i detaljen og dialogene", () => {
    expect(FULLFØR_MED_ØKTER.bekreft).toBe("Fullfør");
    expect(FULLFØR_MED_ØKTER.avbryt).toBe("Avbryt");
    expect(EXPERIENCE).toContain(`*${FULLFØR_MED_ØKTER.avbryt}*`);
    expect(EXPERIENCE).toContain(`*${FULLFØR_MED_ØKTER.bekreft}*`);
  });
});

describe("øktmerkeTekst (6.8)", () => {
  it("«⚠ Kolliderer med <tittel>» og «⚠ Etter fristen» står ordrett i EXPERIENCE.md", () => {
    expect(EXPERIENCE).toContain("«⚠ Kolliderer med <hendelse>» eller «⚠ Etter fristen»");
    expect(EXPERIENCE).toContain(`«${øktmerkeTekst({ type: "kollisjon", tittel: "Legetime" })}»`);
    expect(EXPERIENCE).toContain(`«${øktmerkeTekst({ type: "etter-frist" })}»`);
  });

  it("setter inn hendelsens tittel", () => {
    expect(øktmerkeTekst({ type: "kollisjon", tittel: "Nattevakt" })).toBe("⚠ Kolliderer med Nattevakt");
    expect(øktmerkeTekst({ type: "etter-frist" })).toBe("⚠ Etter fristen");
  });
});

describe("NY_TID og nyTidTekst (6.9)", () => {
  it("knappen og meldingen står ordrett i EXPERIENCE.md", () => {
    expect(NY_TID.foreslå).toBe("Foreslå ny tid");
    expect(NY_TID.ingenSvar).toBe("KI svarte ikke. Flytt økta selv med Endre tid.");
    expect(EXPERIENCE).toContain(`*${NY_TID.foreslå}*`);
    expect(EXPERIENCE).toContain(`«${NY_TID.ingenSvar}»`);
  });

  it("Godta og Endre er de samme som i KI-boksen", () => {
    expect(NY_TID.godta).toBe(KI_BOKS.godta);
    expect(NY_TID.endre).toBe(KI_BOKS.endre);
  });

  it("raden med forslaget (besluttet i spec 6.9)", () => {
    expect(nyTidTekst("Man 2. nov 13:00–15:00")).toBe("Ny tid: Man 2. nov 13:00–15:00");
  });
});

describe("hendelseLåsHjelpetekst (5.3)", () => {
  it("følger malen i EXPERIENCE.md med hendelsens egne klokkeslett", () => {
    expect(EXPERIENCE).toContain(`«${hendelseLåsHjelpetekst("14", "15")}»`);
  });

  it("bruker HH:mm", () => {
    expect(hendelseLåsHjelpetekst("16:00", "22:00")).toBe(
      "KI får bare vite at du er opptatt kl. 16:00–22:00, ikke hva du skal.",
    );
  });
});

describe("oppgavePåminnelse", () => {
  it("med notater", () => {
    expect(oppgavePåminnelse(false)).toBe(
      "Teksten og notatene sendes til KI (Claude) for å lage forslag.",
    );
  });

  it("uten notater", () => {
    expect(oppgavePåminnelse(true)).toBe("Teksten sendes til KI (Claude) for å lage forslag.");
  });
});

describe("GJELDENDE_SAMTYKKEVERSJON", () => {
  it("hører til den gjeldende samtykketeksten", () => {
    const hash = createHash("sha256").update(JSON.stringify(SAMTYKKETEKST)).digest("hex");
    expect(
      hash,
      `SAMTYKKETEKST er endret. Øk GJELDENDE_SAMTYKKEVERSJON i kjerne/tekster.ts og legg inn den nye hashen for versjonen i SAMTYKKEHASHER.`,
    ).toBe(SAMTYKKEHASHER[GJELDENDE_SAMTYKKEVERSJON]);
  });
});

describe("KALENDER_TEKSTER, ingenFristOverskrift og flereTil (5.6)", () => {
  it.each([KALENDER_TEKSTER.friDag, KALENDER_TEKSTER.tomMåned, KALENDER_TEKSTER.iDag, KALENDER_TEKSTER.ny])(
    "«%s» står ordrett i EXPERIENCE.md",
    (tekst) => {
      expect(EXPERIENCE).toContain(`«${tekst}»`);
    },
  );

  it("tomtilstandene står i radene for Kalender", () => {
    expect(EXPERIENCE).toContain(
      `| Valgt dag uten noe | Kalender | «${KALENDER_TEKSTER.friDag}» og knappen «${KALENDER_TEKSTER.ny}»`,
    );
    expect(EXPERIENCE).toContain(`| Tom måned | Kalender | Rutenettet vises som vanlig, med teksten «${KALENDER_TEKSTER.tomMåned}»`);
  });

  it("«Ingen frist (n)» og «+n til» følger malene i EXPERIENCE.md", () => {
    expect(EXPERIENCE).toContain("«Ingen frist (n)»");
    expect(EXPERIENCE).toContain("«+n til»");
    expect(ingenFristOverskrift(3)).toBe("Ingen frist (3)");
    expect(flereTil(2)).toBe("+2 til");
  });
});
