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
