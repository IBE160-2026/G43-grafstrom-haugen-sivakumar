import { describe, expect, it } from "vitest";
import { forespørselSkjema, utdragSkjema, type Utdrag } from "@/kjerne/ki-kontrakt";
import { foldUt } from "@/kjerne/hendelser";
import type { Dokument, Hendelse, Oppgave, Økt } from "@/kjerne/skjema";
import { lagUtdrag, type Utdragskall } from "@/kjerne/utdrag";
import { T, fulltDokument } from "./fikstur";

// «Nå» er tirsdag 2026-11-03 09:05 lokal tid.
const NÅ = new Date(2026, 10, 3, 9, 5);
const IDAG = "2026-11-03";

const BARE_FELT: Utdragskall = { type: "forslag", økter: false };
const MED_ØKTER: Utdragskall = { type: "forslag", økter: true };

function dokument(endring: Partial<Dokument> = {}): Dokument {
  const d = fulltDokument();
  return {
    ...d,
    hendelser: [],
    økter: [],
    innstillinger: { ...d.innstillinger, sendAldriNotater: false, sendHendelsestitler: true },
    ...endring,
  };
}

function oppgave(endring: Partial<Oppgave> = {}): Oppgave {
  return {
    ...fulltDokument().oppgaver[0],
    tekst: "Lever rapport i bedriftsøkonomi",
    frist: "2026-11-08",
    prosjekt: "BØK100",
    etikett: "Skole",
    prioritet: "Høy",
    sammendrag: "Skriv og lever",
    notater: "Kapittel 4 og 5",
    ...endring,
  };
}

let teller = 0;
function hendelse(dato: string, start: string, slutt: string, endring: Partial<Hendelse> = {}): Hendelse {
  teller++;
  return {
    id: `h${teller}`,
    tittel: `Hendelse ${teller}`,
    dato,
    start,
    slutt,
    skjulTittelForKi: false,
    seriesId: null,
    gjentakelse: null,
    createdAt: T,
    ...endring,
  };
}

function økt(id: string, dato: string, start: string, slutt: string, oppgaveId = "annen"): Økt {
  return { id, oppgaveId, dato, start, slutt, kilde: "manuell", avhuket: null, createdAt: T };
}

/** Lager utdraget og sjekker at det passer skjemaet. */
function lag(o: Oppgave, d: Dokument, kall: Utdragskall, nå = NÅ): Utdrag | null {
  const u = lagUtdrag(o, d, nå, kall);
  if (u !== null) expect(utdragSkjema.safeParse(u).success).toBe(true);
  return u;
}

describe("lagUtdrag – innhold", () => {
  it("bare felt: tekst, frist, notater og nå, uten kalender", () => {
    const d = dokument({ hendelser: [hendelse(IDAG, "10:00", "11:00")], økter: [økt("ø1", IDAG, "12:00", "13:00")] });
    expect(lag(oppgave(), d, BARE_FELT)).toEqual({
      oppgave: { tekst: "Lever rapport i bedriftsøkonomi", frist: "2026-11-08", notater: "Kapittel 4 og 5" },
      nå: "2026-11-03T09:05",
    });
  });

  it("uten notater når sendAldriNotater er på", () => {
    const d = dokument({ innstillinger: { ...dokument().innstillinger, sendAldriNotater: true } });
    expect(lag(oppgave(), d, BARE_FELT)?.oppgave).toEqual({
      tekst: "Lever rapport i bedriftsøkonomi",
      frist: "2026-11-08",
    });
  });

  it("uten notater når oppgaven ikke har notater, og frist null følger med", () => {
    expect(lag(oppgave({ notater: null, frist: null }), dokument(), BARE_FELT)?.oppgave).toEqual({
      tekst: "Lever rapport i bedriftsøkonomi",
      frist: null,
    });
  });

  it("null for oppgave med 🔒", () => {
    expect(lag(oppgave({ skjultForKi: true }), dokument(), BARE_FELT)).toBeNull();
    expect(lag(oppgave({ skjultForKi: true }), dokument(), MED_ØKTER)).toBeNull();
    expect(lag(oppgave({ skjultForKi: true }), dokument(), { type: "nyTid", øktId: "ø1" })).toBeNull();
  });

  it.each([
    ["nei", { svar: "nei" as const, tidspunkt: T, tekstversjon: 1 }],
    ["ikke svart", null],
    ["gammel versjon", { svar: "ja" as const, tidspunkt: T, tekstversjon: 0 }],
  ])("null når KI er av (%s)", (_, samtykke) => {
    expect(lag(oppgave(), dokument({ samtykke }), BARE_FELT)).toBeNull();
  });

  it("nå sendes som YYYY-MM-DDTHH:mm i lokal tid", () => {
    expect(lag(oppgave(), dokument(), BARE_FELT)?.nå).toBe("2026-11-03T09:05");
    expect(lag(oppgave(), dokument(), BARE_FELT, new Date(2026, 2, 29, 23, 59))?.nå).toBe("2026-03-29T23:59");
  });
});

describe("lagUtdrag – kalender", () => {
  it("med økter og frist om 5 dager: perioden er i dag–fristdagen", () => {
    const d = dokument({
      hendelser: [hendelse("2026-11-04", "10:15", "12:00"), hendelse("2026-11-08", "18:00", "20:00")],
      økter: [økt("ø1", "2026-11-05", "14:00", "16:00")],
    });
    const u = lag(oppgave(), d, MED_ØKTER);
    expect(u?.periode).toEqual({ fra: IDAG, til: "2026-11-08" });
    expect(u?.hendelser).toHaveLength(2);
    expect(u?.opptatt).toEqual([{ dato: "2026-11-05", start: "14:00", slutt: "16:00" }]);
  });

  it("lang frist: perioden er i dag–i dag + 13", () => {
    const u = lag(oppgave({ frist: "2026-12-03" }), dokument(), MED_ØKTER);
    expect(u?.periode).toEqual({ fra: IDAG, til: "2026-11-16" });
  });

  it("grensene: i dag og i dag + 13 med, i dag + 14 ikke", () => {
    const d = dokument({
      hendelser: [
        hendelse(IDAG, "08:00", "09:00"),
        hendelse("2026-11-16", "10:00", "11:00"),
        hendelse("2026-11-17", "10:00", "11:00"),
      ],
      økter: [økt("ø1", IDAG, "07:00", "08:00"), økt("ø2", "2026-11-16", "12:00", "13:00"), økt("ø3", "2026-11-17", "12:00", "13:00")],
    });
    const u = lag(oppgave({ frist: null }), d, MED_ØKTER);
    expect(u?.hendelser?.map((h) => h.dato)).toEqual([IDAG, "2026-11-16"]);
    expect(u?.opptatt?.map((ø) => ø.dato)).toEqual([IDAG, "2026-11-16"]);
  });

  it("fristdagen er med, dagen etter ikke", () => {
    const d = dokument({
      hendelser: [hendelse("2026-11-08", "23:00", "01:00"), hendelse("2026-11-09", "10:00", "11:00")],
      økter: [økt("ø1", "2026-11-09", "10:00", "11:00")],
    });
    const u = lag(oppgave(), d, MED_ØKTER);
    expect(u?.hendelser?.map((h) => h.dato)).toEqual(["2026-11-08"]);
    expect(u?.opptatt).toEqual([]);
  });

  it("frist i dag gir perioden i dag–i dag", () => {
    expect(lag(oppgave({ frist: IDAG }), dokument(), MED_ØKTER)?.periode).toEqual({ fra: IDAG, til: IDAG });
  });

  it("en serie (5.7) er foldet ut ved lagring: alle forekomstene i perioden er med, uten endring i utdraget", () => {
    let n = 0;
    const serie = foldUt(
      { tittel: "Vakt", dato: IDAG, start: "16:00", slutt: "22:00", skjulTittelForKi: true, createdAt: T },
      { hver: "uke", sluttdato: "2026-11-24" },
      "serie",
      () => `s${++n}`,
    );
    expect(serie).toHaveLength(4);
    const u = lag(oppgave({ frist: null }), dokument({ hendelser: serie }), MED_ØKTER);
    // Perioden er i dag–i dag + 13 (16. nov): 3. og 10. nov er med, 17. og 24. ikke. 🔒 gir bare opptatt-tid.
    expect(u?.hendelser).toEqual([
      { dato: IDAG, start: "16:00", slutt: "22:00" },
      { dato: "2026-11-10", start: "16:00", slutt: "22:00" },
    ]);
  });

  it("vanlig hendelse i går er ikke med, nattevakt i går 21:00–07:30 er med", () => {
    const d = dokument({
      hendelser: [hendelse("2026-11-02", "10:00", "12:00"), hendelse("2026-11-02", "21:00", "07:30")],
      økter: [økt("ø1", "2026-11-02", "13:00", "15:00"), økt("ø2", "2026-11-02", "23:00", "00:30")],
    });
    const u = lag(oppgave(), d, MED_ØKTER);
    expect(u?.hendelser).toEqual([{ dato: "2026-11-02", start: "21:00", slutt: "07:30", tittel: expect.any(String) }]);
    expect(u?.opptatt).toEqual([{ dato: "2026-11-02", start: "23:00", slutt: "00:30" }]);
  });

  it("nattevakt fra i forgårs er ikke med", () => {
    const d = dokument({ hendelser: [hendelse("2026-11-01", "21:00", "07:30")] });
    expect(lag(oppgave(), d, MED_ØKTER)?.hendelser).toEqual([]);
  });

  it("frist i fortiden: ingen periode, tomme hendelser og opptatt", () => {
    const d = dokument({ hendelser: [hendelse(IDAG, "10:00", "11:00")], økter: [økt("ø1", IDAG, "12:00", "13:00")] });
    const u = lag(oppgave({ frist: "2026-11-02" }), d, MED_ØKTER);
    expect(u?.periode).toBeUndefined();
    expect(u?.hendelser).toEqual([]);
    expect(u?.opptatt).toEqual([]);
  });

  it("titler med når sendHendelsestitler er på, ellers ikke", () => {
    const d = dokument({ hendelser: [hendelse(IDAG, "10:00", "11:00", { tittel: "Forelesning" })] });
    expect(lag(oppgave(), d, MED_ØKTER)?.hendelser).toEqual([
      { dato: IDAG, start: "10:00", slutt: "11:00", tittel: "Forelesning" },
    ]);
    const av = { ...d, innstillinger: { ...d.innstillinger, sendHendelsestitler: false } };
    expect(lag(oppgave(), av, MED_ØKTER)?.hendelser).toEqual([{ dato: IDAG, start: "10:00", slutt: "11:00" }]);
  });

  it("hendelse med 🔒 sendes uten tittel selv når titler er på", () => {
    const d = dokument({ hendelser: [hendelse("2026-11-04", "10:00", "10:45", { tittel: "Legetime", skjulTittelForKi: true })] });
    const u = lag(oppgave(), d, MED_ØKTER);
    expect(u?.hendelser).toEqual([{ dato: "2026-11-04", start: "10:00", slutt: "10:45" }]);
    expect(JSON.stringify(u)).not.toContain("Legetime");
  });

  it("avhuket økt i perioden er fortsatt med som opptatt", () => {
    const d = dokument({
      økter: [{ ...økt("ø1", "2026-11-04", "09:00", "10:30"), avhuket: T }, økt("ø2", "2026-11-04", "12:00", "13:00")],
    });
    expect(lag(oppgave(), d, MED_ØKTER)?.opptatt).toEqual([
      { dato: "2026-11-04", start: "09:00", slutt: "10:30" },
      { dato: "2026-11-04", start: "12:00", slutt: "13:00" },
    ]);
  });

  it("godtatt økt på en annen oppgave med 🔒 er med som opptatt", () => {
    const d = dokument({
      oppgaver: [oppgave({ id: "låst", skjultForKi: true, tekst: "Hemmelig" })],
      økter: [økt("ø1", "2026-11-04", "14:00", "16:00", "låst")],
    });
    const u = lag(oppgave(), d, MED_ØKTER);
    expect(u?.opptatt).toEqual([{ dato: "2026-11-04", start: "14:00", slutt: "16:00" }]);
    expect(JSON.stringify(u)).not.toContain("Hemmelig");
  });

  it("nyTid: periode med, økta som flyttes er ikke i opptatt", () => {
    const d = dokument({
      økter: [økt("flytt", "2026-11-04", "09:00", "11:00", "o1"), økt("annen", "2026-11-05", "09:00", "11:00", "o1")],
    });
    const u = lag(oppgave(), d, { type: "nyTid", øktId: "flytt" });
    expect(u?.periode).toEqual({ fra: IDAG, til: "2026-11-08" });
    expect(u?.opptatt).toEqual([{ dato: "2026-11-05", start: "09:00", slutt: "11:00" }]);
  });

  it("nyTid uten frist: perioden er i dag–i dag + 13", () => {
    const u = lag(oppgave({ frist: null }), dokument(), { type: "nyTid", øktId: "x" });
    expect(u?.periode).toEqual({ fra: IDAG, til: "2026-11-16" });
  });

  it("hendelser og opptatt er sortert etter tid", () => {
    const d = dokument({
      hendelser: [
        hendelse("2026-11-05", "08:00", "09:00"),
        hendelse("2026-11-02", "21:00", "07:30"),
        hendelse(IDAG, "12:00", "13:00"),
        hendelse(IDAG, "10:00", "11:00"),
      ],
      økter: [
        økt("a", "2026-11-05", "08:00", "09:00"),
        økt("b", "2026-11-02", "23:00", "00:30"),
        økt("c", IDAG, "12:00", "13:00"),
        økt("d", IDAG, "07:00", "08:00"),
      ],
    });
    const u = lag(oppgave(), d, MED_ØKTER);
    expect(u?.hendelser?.map((h) => `${h.dato}T${h.start}`)).toEqual([
      "2026-11-02T21:00",
      `${IDAG}T10:00`,
      `${IDAG}T12:00`,
      "2026-11-05T08:00",
    ]);
    expect(u?.opptatt?.map((ø) => `${ø.dato}T${ø.start}`)).toEqual([
      "2026-11-02T23:00",
      `${IDAG}T07:00`,
      `${IDAG}T12:00`,
      "2026-11-05T08:00",
    ]);
  });

  it("perioden regnes riktig over sommertidsskiftet", () => {
    const u = lag(oppgave({ frist: null }), dokument(), MED_ØKTER, new Date(2026, 2, 20, 12, 0));
    expect(u?.periode).toEqual({ fra: "2026-03-20", til: "2026-04-02" });
  });

  it("forespørselen kan valideres med utdraget (bare felt og med økter)", () => {
    const d = dokument({ hendelser: [hendelse(IDAG, "10:00", "11:00")] });
    expect(
      forespørselSkjema.safeParse({ type: "forslag", ønsker: { felt: ["etikett"], økter: false }, utdrag: lag(oppgave(), d, BARE_FELT) }).success,
    ).toBe(true);
    expect(
      forespørselSkjema.safeParse({ type: "forslag", ønsker: { felt: [], økter: true }, utdrag: lag(oppgave(), d, MED_ØKTER) }).success,
    ).toBe(true);
  });
});

describe("lagUtdrag – personvern", () => {
  it("sender aldri fornavn, prosjekt, etikett, prioritet, sammendrag eller id-er", () => {
    const d = dokument({
      profil: { fornavn: "Ida" },
      hendelser: [hendelse(IDAG, "10:00", "11:00", { id: "hendelse-id", seriesId: "serie-id" })],
      økter: [økt("økt-id", "2026-11-04", "09:00", "10:00", "oppgave-id-annen")],
    });
    const o = oppgave({
      id: "oppgave-id",
      prosjekt: "Prosjektnavn",
      etikett: "Jobb",
      prioritet: "Lav",
      sammendrag: "Sammendragstekst",
    });
    for (const kall of [BARE_FELT, MED_ØKTER, { type: "nyTid", øktId: "x" } as const]) {
      const tekst = JSON.stringify(lag(o, d, kall));
      for (const forbudt of [
        "Ida",
        "Prosjektnavn",
        "Jobb",
        "Lav",
        "Sammendragstekst",
        "oppgave-id",
        "hendelse-id",
        "serie-id",
        "økt-id",
        "prosjekt",
        "etikett",
        "prioritet",
        "sammendrag",
        "\"id\"",
      ]) {
        expect(tekst).not.toContain(forbudt);
      }
    }
  });

  it("fiksturen (KI på, notater av, titler av, hendelse med 🔒) sender ingen tittel eller fornavn", () => {
    const d = fulltDokument();
    const u = lag({ ...d.oppgaver[0], notater: "Hemmelig notat" }, d, { type: "forslag", økter: true }, new Date(2026, 10, 27, 8, 0));
    const tekst = JSON.stringify(u);
    expect(tekst).not.toContain("Hemmelig notat");
    expect(tekst).not.toContain("Forelesning");
    expect(tekst).not.toContain("Kari");
    expect(u?.hendelser).toEqual([{ dato: "2026-11-28", start: "23:00", slutt: "01:00" }]);
  });
});

describe("lagUtdrag – maskering (FR-42)", () => {
  it("telefon i teksten: utdraget har ikke sifrene, og oppgaven er uendret", () => {
    const o = oppgave({ tekst: "Ring veileder på 912 34 567 før innlevering" });
    const før = structuredClone(o);
    const d = dokument();
    const dFør = structuredClone(d);
    const u = lag(o, d, BARE_FELT);
    expect(u?.oppgave.tekst).toBe("Ring veileder på [telefon] før innlevering");
    expect(JSON.stringify(u)).not.toMatch(/912|34 567/);
    expect(o).toEqual(før);
    expect(d).toEqual(dFør);
  });

  it("nummer i notater og i en hendelsestittel byttes begge steder", () => {
    const d = dokument({
      hendelser: [hendelse("2026-11-04", "10:00", "11:00", { tittel: "Ring 91234567 / kari@uib.no" })],
    });
    const u = lag(oppgave({ notater: "Spør Kari på +47 91 23 45 67" }), d, MED_ØKTER);
    expect(u?.oppgave.notater).toBe("Spør Kari på [telefon]");
    expect(u?.hendelser?.[0].tittel).toBe("Ring [telefon] / [e-post]");
    expect(d.hendelser[0].tittel).toBe("Ring 91234567 / kari@uib.no");
  });

  it("notater av: notatene sendes ikke, som før", () => {
    const d = dokument({ innstillinger: { ...dokument().innstillinger, sendAldriNotater: true } });
    const u = lag(oppgave({ notater: "Ring 91234567" }), d, BARE_FELT);
    expect(u?.oppgave).not.toHaveProperty("notater");
  });

  it("bare et nummer: teksten er plassholderen og er fortsatt gyldig", () => {
    const u = lag(oppgave({ tekst: "91234567" }), dokument(), BARE_FELT);
    expect(u?.oppgave.tekst).toBe("[telefon]");
    expect(utdragSkjema.safeParse(u).success).toBe(true);
  });
});
