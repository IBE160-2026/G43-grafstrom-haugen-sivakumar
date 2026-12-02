import { describe, expect, it } from "vitest";
import {
  type Forespørsel,
  forespørselSkjema,
  type KiSvar,
  kiSvarSkjema,
  passerForespørsel,
} from "@/kjerne/ki-kontrakt";
import { kontrollerModellsvar } from "@/kjerne/ki-kontroll";
import gyldig from "@/tests/ki-testsett/mock/gyldig.json";
import okterBryterFr49 from "@/tests/ki-testsett/mock/okter-bryter-fr49.json";
import nyTidMock from "@/tests/ki-testsett/mock/ny-tid.json";
import okterGyldig from "@/tests/ki-testsett/mock/okter-gyldig.json";
import planleggingscaser from "@/tests/ki-testsett/planleggingscaser.json";
import tomt from "@/tests/ki-testsett/mock/tomt.json";
import ugyldig from "@/tests/ki-testsett/mock/ugyldig.json";

const utdrag = {
  oppgave: { tekst: "Les kapittel 3", frist: "2026-11-06" },
  nå: "2026-11-03T09:05",
};

function forslag(felt: string[], økter = false): Forespørsel {
  return forespørselSkjema.parse({ type: "forslag", ønsker: { felt, økter }, utdrag });
}

const nyTid: Forespørsel = forespørselSkjema.parse({ type: "nyTid", øktId: "ø1", utdrag });

const alle = forslag(["etikett", "prioritet", "sammendrag"]);

const økt1 = { dato: "2026-11-04", start: "09:00", slutt: "11:00" };
const økt2 = { dato: "2026-11-05", start: "10:00", slutt: "12:00" };

function modellsvar(felt: Record<string, string>, økter: object[] = []) {
  return { felt, økter };
}

/** Kontrollerer og sjekker at resultatet passer kontrakten og forespørselen. */
function kontroller(forespørsel: Forespørsel, svar: unknown): KiSvar {
  const resultat = kontrollerModellsvar(forespørsel, svar);
  expect(kiSvarSkjema.safeParse(resultat).success).toBe(true);
  expect(passerForespørsel(forespørsel, resultat)).toBe(true);
  return resultat;
}

describe("kontrollerModellsvar", () => {
  it("gyldig: gir alle tre feltene", () => {
    expect(kontroller(alle, gyldig.svar)).toEqual({
      type: "ok",
      felt: {
        etikett: "Skole",
        prioritet: "Høy",
        sammendrag: gyldig.svar.felt.sammendrag,
      },
      økter: [],
      forkastet: [],
    });
  });

  it("bare noen felt: beholder bare de ønskede", () => {
    expect(kontroller(forslag(["etikett"]), gyldig.svar)).toEqual({
      type: "ok",
      felt: { etikett: "Skole" },
      økter: [],
      forkastet: [],
    });
  });

  it("ugyldig verdi: etiketten havner i forkastet, de andre beholdes", () => {
    expect(kontroller(alle, ugyldig.svar)).toEqual({
      type: "ok",
      felt: { prioritet: "Høy", sammendrag: ugyldig.svar.felt.sammendrag },
      økter: [],
      forkastet: ["etikett"],
    });
  });

  it.each([
    ["mangler", modellsvar({ etikett: "Skole", prioritet: "Lav" })],
    ["er bare mellomrom", modellsvar({ etikett: "Skole", prioritet: "Lav", sammendrag: "  " })],
    ["er tomt", modellsvar({ etikett: "Skole", prioritet: "Lav", sammendrag: "" })],
  ])("sammendrag som %s havner i forkastet", (_navn, svar) => {
    expect(kontroller(alle, svar)).toEqual({
      type: "ok",
      felt: { etikett: "Skole", prioritet: "Lav" },
      økter: [],
      forkastet: ["sammendrag"],
    });
  });

  it("trimmer sammendraget", () => {
    const resultat = kontroller(forslag(["sammendrag"]), modellsvar({ sammendrag: "  Les  " }));
    expect(resultat).toMatchObject({ felt: { sammendrag: "Les" } });
  });

  it("hvert ønsket felt får enten verdi eller plass i forkastet", () => {
    const resultat = kontroller(alle, modellsvar({ prioritet: "Høy" }));
    expect(resultat).toEqual({
      type: "ok",
      felt: { prioritet: "Høy" },
      økter: [],
      forkastet: ["etikett", "sammendrag"],
    });
  });

  it("tomt: gir reserve: tomt", () => {
    expect(kontroller(alle, tomt.svar)).toEqual({ type: "reserve", årsak: "tomt" });
  });

  it("ingen gyldige felt gir reserve: tomt", () => {
    expect(
      kontroller(alle, modellsvar({ etikett: "Fritid", prioritet: "Kjempehøy", sammendrag: " " })),
    ).toEqual({ type: "reserve", årsak: "tomt" });
  });

  it("gyldig uten økter gir tomt når bare økter er ønsket", () => {
    expect(kontroller(forslag([], true), gyldig.svar)).toEqual({ type: "reserve", årsak: "tomt" });
  });

  it.each([
    ["uten økter", { felt: {} }],
    ["uten felt", { økter: [] }],
    ["null", null],
    ["en streng", "Skole"],
    ["felt med tall", { felt: { etikett: 1 }, økter: [] }],
  ])("ødelagt modellsvar (%s) gir reserve: ugyldig", (_navn, svar) => {
    expect(kontroller(alle, svar)).toEqual({ type: "reserve", årsak: "ugyldig" });
  });

  it("økter ikke ønsket: øktene droppes", () => {
    expect(kontroller(alle, { ...gyldig.svar, økter: [økt1] })).toMatchObject({
      type: "ok",
      økter: [],
    });
  });

  it("økter ønsket: bare de gyldige beholdes", () => {
    const svar = modellsvar({}, [økt1, { ...økt2, start: "25:00" }, { dato: "i morgen", start: "09:00", slutt: "10:00" }]);
    expect(kontroller(forslag([], true), svar)).toEqual({
      type: "ok",
      felt: {},
      økter: [økt1],
      forkastet: [],
    });
  });

  it("økter ønsket sammen med felt", () => {
    expect(kontroller(forslag(["etikett"], true), { ...gyldig.svar, økter: [økt1, økt2] })).toEqual({
      type: "ok",
      felt: { etikett: "Skole" },
      økter: [økt1, økt2],
      forkastet: [],
    });
  });

  it("dropper ekstra nøkler i en økt", () => {
    const svar = modellsvar({}, [{ ...økt1, id: "x", tittel: "Les" }]);
    expect(kontroller(forslag([], true), svar)).toMatchObject({ økter: [økt1] });
  });

  it("nyTid: ingen felt, ingen forkastet og høyst én økt", () => {
    expect(kontroller(nyTid, { ...gyldig.svar, økter: [økt1, økt2] })).toEqual({
      type: "ok",
      felt: {},
      økter: [økt1],
      forkastet: [],
    });
  });

  it("nyTid: første gyldige økt beholdes", () => {
    expect(
      kontroller(nyTid, modellsvar({}, [{ ...økt1, slutt: "x" }, økt2])),
    ).toMatchObject({ økter: [økt2] });
  });

  it("nyTid uten gyldige økter gir reserve: tomt", () => {
    expect(kontroller(nyTid, gyldig.svar)).toEqual({ type: "reserve", årsak: "tomt" });
  });
});

describe("kontrollerModellsvar: FR-49 mot utdraget (6.5)", () => {
  type Case = (typeof planleggingscaser.caser)[number];

  function kase(id: number): Case {
    const c = planleggingscaser.caser.find((x) => x.id === id);
    if (!c) throw new Error(`Fant ikke case ${id}`);
    return c;
  }

  /** Forslagskallet med økter for en planleggingscase, slik utdraget ville sett ut. */
  function fraCase(c: Case, felt: string[] = ["etikett", "prioritet", "sammendrag"]): Forespørsel {
    return forespørselSkjema.parse({
      type: "forslag",
      ønsker: { felt, økter: true },
      utdrag: {
        oppgave: c.oppgave,
        nå: c.nå,
        periode: { fra: c.nå.slice(0, 10), til: c.oppgave.frist },
        hendelser: c.hendelser.map(({ dato, start, slutt }) => ({ dato, start, slutt })),
        opptatt: c.godtatteØkter,
      },
    });
  }

  it("okter-gyldig.json mot case 1: alle tre øktene og feltene beholdes", () => {
    const resultat = kontroller(fraCase(kase(okterGyldig.planleggingscase)), okterGyldig.svar);
    expect(resultat).toEqual({
      type: "ok",
      felt: okterGyldig.svar.felt,
      økter: okterGyldig.svar.økter,
      forkastet: [],
    });
  });

  it("ny-tid.json mot case 1 med Legetime over den flyttede økta: én økt beholdes (6.9)", () => {
    const c = kase(nyTidMock.planleggingscase);
    const forespørsel = forespørselSkjema.parse({
      type: "nyTid",
      øktId: "ø1",
      varighet: 120,
      utdrag: {
        oppgave: c.oppgave,
        nå: c.nå,
        periode: { fra: c.nå.slice(0, 10), til: c.oppgave.frist },
        hendelser: [
          ...c.hendelser.map(({ dato, start, slutt }) => ({ dato, start, slutt })),
          { dato: "2026-11-02", start: "10:30", slutt: "11:00" },
        ],
        opptatt: c.godtatteØkter,
      },
    });
    expect(kontroller(forespørsel, nyTidMock.svar)).toEqual({
      type: "ok",
      felt: {},
      økter: nyTidMock.svar.økter,
      forkastet: [],
    });
  });

  it("okter-bryter-fr49.json mot case 2: bare onsdagsøkta forkastes", () => {
    const [mandag, , torsdag] = okterBryterFr49.svar.økter;
    const resultat = kontroller(fraCase(kase(okterBryterFr49.planleggingscase)), okterBryterFr49.svar);
    expect(resultat).toMatchObject({ type: "ok", økter: [mandag, torsdag], forkastet: [] });
  });

  // Eksempeløktene fra README (Planleggingscaser → Casene).
  const EKSEMPLER: Record<number, { dato: string; start: string; slutt: string }> = {
    1: { dato: "2026-11-02", start: "13:00", slutt: "15:00" },
    2: { dato: "2026-11-02", start: "14:00", slutt: "16:00" },
    3: { dato: "2026-11-03", start: "09:30", slutt: "11:30" },
    4: { dato: "2026-11-04", start: "09:00", slutt: "11:00" },
    5: { dato: "2026-11-03", start: "07:00", slutt: "08:00" },
    6: { dato: "2026-11-06", start: "10:30", slutt: "11:30" },
  };

  it.each(planleggingscaser.caser.map((c) => c.id))(
    "case %i: eksempeløkta fra README kommer gjennom kontrollen",
    (id) => {
      const svar = modellsvar({}, [EKSEMPLER[id]]);
      expect(kontroller(fraCase(kase(id), []), svar)).toEqual({
        type: "ok",
        felt: {},
        økter: [EKSEMPLER[id]],
        forkastet: [],
      });
    },
  );

  it("alle øktene bryter FR-49 og bare økter ønsket: reserve: tomt", () => {
    const c = kase(1);
    const svar = modellsvar({}, [
      { dato: "2026-11-02", start: "10:30", slutt: "11:30" }, // forelesning
      { dato: "2026-11-03", start: "14:00", slutt: "15:00" }, // godtatt økt
      { dato: "2026-11-07", start: "10:00", slutt: "11:00" }, // etter fristen
    ]);
    expect(kontroller(fraCase(c, []), svar)).toEqual({ type: "reserve", årsak: "tomt" });
  });

  it("alle øktene bryter FR-49, men feltene er gyldige: ok uten økter", () => {
    const svar = { ...gyldig.svar, økter: [{ dato: "2026-11-02", start: "06:00", slutt: "07:00" }] };
    expect(kontroller(fraCase(kase(1)), svar)).toMatchObject({ type: "ok", økter: [] });
  });

  it("overlappende forslag: det andre forkastes (beslutning 3)", () => {
    const første = { dato: "2026-11-04", start: "14:00", slutt: "16:00" };
    const andre = { dato: "2026-11-04", start: "15:00", slutt: "17:00" };
    expect(kontroller(forslag([], true), modellsvar({}, [første, andre]))).toMatchObject({ økter: [første] });
  });

  it("like forslag: bare det første beholdes", () => {
    expect(kontroller(forslag([], true), modellsvar({}, [økt1, økt1]))).toMatchObject({ økter: [økt1] });
  });

  it("nattevakt fra i går med dato før periode.fra: 8-timersregelen gjelder", () => {
    const f = forespørselSkjema.parse({
      type: "forslag",
      ønsker: { felt: [], økter: true },
      utdrag: {
        oppgave: { tekst: "Les", frist: "2026-11-06" },
        nå: "2026-11-04T08:00",
        periode: { fra: "2026-11-04", til: "2026-11-06" },
        hendelser: [{ dato: "2026-11-03", start: "21:00", slutt: "07:30" }],
        opptatt: [],
      },
    });
    const forTidlig = { dato: "2026-11-04", start: "09:00", slutt: "11:00" };
    const etterHvilen = { dato: "2026-11-04", start: "15:30", slutt: "17:00" };
    expect(kontroller(f, modellsvar({}, [forTidlig, etterHvilen]))).toMatchObject({ økter: [etterHvilen] });
  });

  it("økt etter periode.til forkastes selv om den er før fristen", () => {
    // Frist om 20 dager: kalenderen i utdraget dekker bare 14 dager.
    const f = forespørselSkjema.parse({
      type: "forslag",
      ønsker: { felt: [], økter: true },
      utdrag: {
        oppgave: { tekst: "Les", frist: "2026-11-23" },
        nå: "2026-11-03T09:05",
        periode: { fra: "2026-11-03", til: "2026-11-16" },
        hendelser: [],
        opptatt: [],
      },
    });
    const siste = { dato: "2026-11-16", start: "10:00", slutt: "12:00" };
    const etter = { dato: "2026-11-17", start: "10:00", slutt: "12:00" };
    expect(kontroller(f, modellsvar({}, [siste, etter]))).toMatchObject({ økter: [siste] });
  });

  it("bruker utdrag.nå, ikke serverklokka", () => {
    // `utdrag.nå` er 2026-11-03 09:05: en økt kl. 09:00 samme dag er i fortiden.
    const forbi = { dato: "2026-11-03", start: "09:00", slutt: "10:00" };
    const etter = { dato: "2026-11-03", start: "09:05", slutt: "10:00" };
    expect(kontroller(forslag([], true), modellsvar({}, [forbi, etter]))).toMatchObject({ økter: [etter] });
  });

  it("høyst 5 økter beholdes", () => {
    const sju = ["2026-11-03", "2026-11-04", "2026-11-05", "2026-11-06"].flatMap((dato) => [
      { dato, start: "12:00", slutt: "13:00" },
      { dato, start: "14:00", slutt: "15:00" },
    ]).slice(0, 7);
    const resultat = kontroller(forslag([], true), modellsvar({}, sju));
    expect(resultat).toMatchObject({ økter: sju.slice(0, 5) });
  });

  it("uten frist i utdraget: ingen økter", () => {
    const f = forespørselSkjema.parse({
      type: "forslag",
      ønsker: { felt: ["etikett"], økter: true },
      utdrag: { oppgave: { tekst: "Les", frist: null }, nå: "2026-11-03T09:05" },
    });
    expect(kontroller(f, { ...gyldig.svar, økter: [økt1] })).toMatchObject({ type: "ok", økter: [] });
  });

  it("nyTid: økter som bryter FR-49, hoppes over", () => {
    const forTidlig = { dato: "2026-11-04", start: "06:00", slutt: "08:00" };
    expect(kontroller(nyTid, modellsvar({}, [forTidlig, økt2]))).toMatchObject({ økter: [økt2] });
  });
});
