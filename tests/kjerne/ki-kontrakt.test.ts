import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  FELTNAVN,
  type Forespørsel,
  forespørselSkjema,
  type KiSvar,
  kiSvarSkjema,
  modellsvarSkjema,
  passerForespørsel,
  utdragSkjema,
} from "@/kjerne/ki-kontrakt";
import { type Feltnavn, ÅRSAKER } from "@/kjerne/reserve";

const utdrag = {
  oppgave: { tekst: "Les kapittel 3", frist: "2026-11-06" },
  nå: "2026-11-03T09:05",
};

const kalender = {
  periode: { fra: "2026-11-03", til: "2026-11-06" },
  hendelser: [{ dato: "2026-11-03", start: "10:15", slutt: "12:00", tittel: "Forelesning" }],
  opptatt: [{ dato: "2026-11-04", start: "14:00", slutt: "16:00" }],
};

function forslag(felt: string[], økter: boolean, u: object = utdrag) {
  return { type: "forslag", ønsker: { felt, økter }, utdrag: u };
}

function ok(svar: Partial<Extract<KiSvar, { type: "ok" }>> = {}): KiSvar {
  return { type: "ok", felt: {}, økter: [], forkastet: [], ...svar };
}

const økt = { dato: "2026-11-04", start: "09:00", slutt: "11:00" };

describe("FELTNAVN", () => {
  it("er etikett, prioritet og sammendrag", () => {
    expect(FELTNAVN).toEqual(["etikett", "prioritet", "sammendrag"]);
  });
});

describe("utdragSkjema", () => {
  it("godtar et minimalt utdrag og et med kalender og notater", () => {
    expect(utdragSkjema.safeParse(utdrag).success).toBe(true);
    expect(
      utdragSkjema.safeParse({
        ...utdrag,
        oppgave: { ...utdrag.oppgave, frist: null, notater: "Side 40–60" },
        ...kalender,
      }).success,
    ).toBe(true);
  });

  it.each([
    ["ekstra felt i oppgaven", { ...utdrag, oppgave: { ...utdrag.oppgave, prosjekt: "IBE160" } }],
    ["ekstra felt på toppen", { ...utdrag, fornavn: "Ida" }],
    ["tom tekst", { ...utdrag, oppgave: { tekst: "", frist: null } }],
    ["tomme notater", { ...utdrag, oppgave: { ...utdrag.oppgave, notater: "" } }],
    ["nå med sekunder", { ...utdrag, nå: "2026-11-03T09:05:00" }],
    ["nå i UTC", { ...utdrag, nå: "2026-11-03T09:05Z" }],
    ["nå uten tid", { ...utdrag, nå: "2026-11-03" }],
    ["ugyldig frist", { ...utdrag, oppgave: { tekst: "x", frist: "2026-02-30" } }],
    ["id i hendelse", { ...utdrag, hendelser: [{ id: "h1", dato: "2026-11-03", start: "10:00", slutt: "11:00" }] }],
    ["tittel i opptatt", { ...utdrag, opptatt: [{ ...økt, tittel: "Les" }] }],
  ])("avviser %s", (_, verdi) => {
    expect(utdragSkjema.safeParse(verdi).success).toBe(false);
  });
});

describe("forespørselSkjema", () => {
  it.each([
    ["forslag med felt", forslag(["etikett", "prioritet", "sammendrag"], false)],
    ["forslag med bare økter og kalender", forslag([], true, { ...utdrag, ...kalender })],
    ["forslag med felt og økter", forslag(["etikett"], true, { ...utdrag, ...kalender })],
    ["nyTid med kalender", { type: "nyTid", øktId: "ø1", utdrag: { ...utdrag, ...kalender } }],
    ["nyTid uten kalender", { type: "nyTid", øktId: "ø1", utdrag }],
    ["nyTid med varighet (6.9)", { type: "nyTid", øktId: "ø1", varighet: 120, utdrag: { ...utdrag, ...kalender } }],
    ["nyTid med varighet 1440", { type: "nyTid", øktId: "ø1", varighet: 1440, utdrag }],
    ["nyTid med varighet 1", { type: "nyTid", øktId: "ø1", varighet: 1, utdrag }],
  ])("godtar %s", (_, verdi) => {
    expect(forespørselSkjema.safeParse(verdi).success).toBe(true);
  });

  it.each([
    ["forslag uten økter, med hendelser", forslag(["etikett"], false, { ...utdrag, hendelser: kalender.hendelser })],
    ["forslag uten økter, med periode", forslag(["etikett"], false, { ...utdrag, periode: kalender.periode })],
    ["forslag uten økter, med opptatt", forslag(["etikett"], false, { ...utdrag, opptatt: [] })],
    ["forslag uten ønsker", forslag([], false)],
    ["ukjent felt", forslag(["frist"], false)],
    ["samme felt to ganger", forslag(["etikett", "etikett"], false)],
    ["ukjent type", { type: "annet", utdrag }],
    ["nyTid uten øktId", { type: "nyTid", utdrag }],
    ["nyTid med tom øktId", { type: "nyTid", øktId: "", utdrag }],
    ["nyTid med ønsker", { type: "nyTid", øktId: "ø1", ønsker: { felt: [], økter: true }, utdrag }],
    ["nyTid med varighet 0", { type: "nyTid", øktId: "ø1", varighet: 0, utdrag }],
    ["nyTid med negativ varighet", { type: "nyTid", øktId: "ø1", varighet: -30, utdrag }],
    ["nyTid med varighet over et døgn", { type: "nyTid", øktId: "ø1", varighet: 1441, utdrag }],
    ["nyTid med varighet som desimaltall", { type: "nyTid", øktId: "ø1", varighet: 90.5, utdrag }],
    ["nyTid med varighet som tekst", { type: "nyTid", øktId: "ø1", varighet: "120", utdrag }],
    ["forslag med varighet", { ...forslag(["etikett"], false), varighet: 120 }],
    ["forslag med ugyldig utdrag", forslag(["etikett"], false, { oppgave: { tekst: "x" }, nå: utdrag.nå })],
  ])("avviser %s", (_, verdi) => {
    expect(forespørselSkjema.safeParse(verdi).success).toBe(false);
  });
});

describe("modellsvarSkjema", () => {
  it.each(["okter-gyldig.json", "okter-bryter-fr49.json", "ny-tid.json"])(
    "godtar svar i mock/%s",
    (fil) => {
      const innhold = JSON.parse(
        readFileSync(new URL(`../ki-testsett/mock/${fil}`, import.meta.url), "utf8"),
      ) as { svar: unknown };
      expect(modellsvarSkjema.safeParse(innhold.svar).success).toBe(true);
    },
  );

  it("er løst: godtar ugyldige verdier og manglende felt, så 4.2 kan forkaste ett og ett", () => {
    expect(
      modellsvarSkjema.safeParse({
        felt: { etikett: "Fritid", prioritet: "" },
        økter: [{ dato: "i morgen", start: "9", slutt: "x" }],
      }).success,
    ).toBe(true);
  });

  it("godtar og fjerner ukjente nøkler (ikke strengt)", () => {
    const resultat = modellsvarSkjema.safeParse({
      felt: { etikett: "Skole", frist: "2026-11-06" },
      økter: [{ id: "x", dato: "2026-11-04", start: "09:00", slutt: "10:00" }],
      forklaring: "ekstra",
    });
    expect(resultat.success).toBe(true);
    expect(resultat.data).toEqual({
      felt: { etikett: "Skole" },
      økter: [{ dato: "2026-11-04", start: "09:00", slutt: "10:00" }],
    });
  });

  it("avviser feil form", () => {
    expect(modellsvarSkjema.safeParse({ felt: {} }).success).toBe(false);
    expect(modellsvarSkjema.safeParse({ felt: { etikett: 1 }, økter: [] }).success).toBe(false);
    expect(modellsvarSkjema.safeParse({ felt: {}, økter: [{ dato: "2026-11-04" }] }).success).toBe(false);
  });
});

describe("kiSvarSkjema", () => {
  it("godtar ok med alle felt og økter, og tomt ok", () => {
    expect(
      kiSvarSkjema.safeParse({
        type: "ok",
        felt: { etikett: "Skole", prioritet: "Høy", sammendrag: "Les kapittelet" },
        økter: [økt],
        forkastet: [],
      }).success,
    ).toBe(true);
    expect(kiSvarSkjema.safeParse(ok()).success).toBe(true);
  });

  it("godtar reserve med hver årsak", () => {
    for (const årsak of ÅRSAKER) {
      expect(kiSvarSkjema.safeParse({ type: "reserve", årsak }).success).toBe(true);
    }
  });

  it("årsakene er nøyaktig ÅRSAKER", () => {
    const reserve = kiSvarSkjema.options[1];
    expect(reserve.shape.årsak.options).toEqual([...ÅRSAKER]);
  });

  it.each([
    ["ukjent etikett", ok({ felt: { etikett: "Fritid" as never } })],
    ["ukjent prioritet", ok({ felt: { prioritet: "Kritisk" as never } })],
    ["tomt sammendrag", ok({ felt: { sammendrag: "" } })],
    ["ekstra felt", ok({ felt: { frist: "2026-11-06" } as never })],
    ["økt med id", ok({ økter: [{ ...økt, id: "x" } as never] })],
    ["økt med ugyldig dato", ok({ økter: [{ ...økt, dato: "2026-02-30" }] })],
    ["ukjent forkastet felt", ok({ forkastet: ["frist" as never] })],
    ["ok uten forkastet", { type: "ok", felt: {}, økter: [] }],
    ["ukjent årsak", { type: "reserve", årsak: "nede" }],
    ["reserve med felt", { type: "reserve", årsak: "tomt", felt: {} }],
  ])("avviser %s", (_, verdi) => {
    expect(kiSvarSkjema.safeParse(verdi).success).toBe(false);
  });
});

describe("passerForespørsel", () => {
  const f = (felt: Feltnavn[], økter: boolean): Forespørsel => ({
    type: "forslag",
    ønsker: { felt, økter },
    utdrag,
  });
  const nyTid: Forespørsel = { type: "nyTid", øktId: "ø1", utdrag };

  it("sann når svaret har ønskede felt i felt og forkastet", () => {
    expect(
      passerForespørsel(
        f(["etikett", "prioritet"], false),
        ok({ felt: { etikett: "Skole" }, forkastet: ["prioritet"] }),
      ),
    ).toBe(true);
  });

  it("sann med økter når økter er ønsket", () => {
    expect(passerForespørsel(f([], true), ok({ økter: [økt, økt] }))).toBe(true);
  });

  it("usann ved forkastet felt som ikke er ønsket", () => {
    expect(passerForespørsel(f([], true), ok({ forkastet: ["etikett"] }))).toBe(false);
  });

  it("usann ved felt i svaret som ikke er ønsket", () => {
    expect(
      passerForespørsel(f(["etikett"], false), ok({ felt: { sammendrag: "Kort" } })),
    ).toBe(false);
  });

  it("usann når et felt står både i felt og forkastet", () => {
    expect(
      passerForespørsel(
        f(["etikett"], false),
        ok({ felt: { etikett: "Skole" }, forkastet: ["etikett"] }),
      ),
    ).toBe(false);
  });

  it("usann når et felt står to ganger i forkastet", () => {
    expect(
      passerForespørsel(f(["etikett"], false), ok({ forkastet: ["etikett", "etikett"] })),
    ).toBe(false);
  });

  it("usann når et ønsket felt verken står i felt eller forkastet", () => {
    expect(
      passerForespørsel(f(["etikett", "prioritet"], false), ok({ felt: { etikett: "Skole" } })),
    ).toBe(false);
    expect(passerForespørsel(f(["sammendrag"], true), ok({ økter: [økt] }))).toBe(false);
  });

  it("sann når alle ønskede felt er forkastet", () => {
    expect(
      passerForespørsel(f(["etikett", "prioritet"], false), ok({ forkastet: ["prioritet", "etikett"] })),
    ).toBe(true);
  });

  it("usann ved økter uten ønske om økter", () => {
    expect(passerForespørsel(f(["etikett"], false), ok({ økter: [økt] }))).toBe(false);
  });

  it("nyTid: sann med ingen eller én økt", () => {
    expect(passerForespørsel(nyTid, ok())).toBe(true);
    expect(passerForespørsel(nyTid, ok({ økter: [økt] }))).toBe(true);
  });

  it("nyTid: usann med to økter, et felt eller forkastet", () => {
    expect(passerForespørsel(nyTid, ok({ økter: [økt, økt] }))).toBe(false);
    expect(passerForespørsel(nyTid, ok({ felt: { etikett: "Skole" } }))).toBe(false);
    expect(passerForespørsel(nyTid, ok({ forkastet: ["prioritet"] }))).toBe(false);
  });

  it("reserve passer alle kall", () => {
    for (const årsak of ÅRSAKER) {
      const svar: KiSvar = { type: "reserve", årsak };
      expect(passerForespørsel(f(["etikett"], false), svar)).toBe(true);
      expect(passerForespørsel(f([], true), svar)).toBe(true);
      expect(passerForespørsel(nyTid, svar)).toBe(true);
    }
  });
});
