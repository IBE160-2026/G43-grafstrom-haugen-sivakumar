import { describe, expect, it } from "vitest";
import type { Oppgave } from "@/kjerne/skjema";
import { erAktivtSøk, søk, søkeord } from "@/kjerne/sok";

function oppgave(felt: Partial<Oppgave> & { id: string }): Oppgave {
  return {
    tekst: `Oppgave ${felt.id}`,
    frist: null,
    prosjekt: null,
    etikett: null,
    prioritet: "Middels",
    sammendrag: null,
    notater: null,
    skjultForKi: false,
    createdAt: "2026-11-01T10:00:00.000Z",
    fullført: null,
    forslag: null,
    ventendeKall: null,
    ...felt,
  };
}

// Fredag 6. november 2026 kl. 12 i Oslo.
const NÅ = new Date("2026-11-06T12:00:00+01:00");
const DØGN = 24 * 60 * 60 * 1000;
const før = (døgn: number) => new Date(NÅ.getTime() - døgn * DØGN).toISOString();

const ider = (oppgaver: readonly Oppgave[], tekst: string) => søk(oppgaver, tekst, NÅ).map((t) => t.oppgave.id);

describe("søkeord", () => {
  it("trimmer, gjør om til små bokstaver og deler på mellomrom", () => {
    expect(søkeord("  Lese   KAP ")).toEqual(["lese", "kap"]);
    expect(søkeord("ÆØÅ")).toEqual(["æøå"]);
  });

  it("tomt eller bare mellomrom gir ingen ord", () => {
    expect(søkeord("")).toEqual([]);
    expect(søkeord("   ")).toEqual([]);
    expect(erAktivtSøk(" \t ")).toBe(false);
    expect(erAktivtSøk("a")).toBe(true);
  });
});

describe("søk", () => {
  it("Flyt 6: finner både aktiv og fullført, med status", () => {
    const oppgaver = [
      oppgave({ id: "a", tekst: "Statistikk innlevering", frist: "2026-11-10" }),
      oppgave({ id: "f", tekst: "Statistikkprøve", frist: "2026-11-04", fullført: før(1) }),
      oppgave({ id: "x", tekst: "Kjøpe melk" }),
    ];
    expect(søk(oppgaver, "statistikk", NÅ)).toEqual([
      { oppgave: oppgaver[0], status: "Aktiv" },
      { oppgave: oppgaver[1], status: "Fullført" },
    ]);
  });

  it("treffer på tekst, notater, prosjekt og sammendrag", () => {
    const oppgaver = [
      oppgave({ id: "tekst", tekst: "Lese kapittel 4" }),
      oppgave({ id: "notater", notater: "Husk kap. 5" }),
      oppgave({ id: "prosjekt", prosjekt: "IBE160" }),
      oppgave({ id: "sammendrag", sammendrag: "Øve til eksamen" }),
      oppgave({ id: "ingen", etikett: "Skole" }),
    ];
    expect(ider(oppgaver, "kap").sort()).toEqual(["notater", "tekst"]);
    expect(ider(oppgaver, "IBE160")).toEqual(["prosjekt"]);
    expect(ider(oppgaver, "eksamen")).toEqual(["sammendrag"]);
    // Etiketten er ikke et søkefelt.
    expect(ider(oppgaver, "skole")).toEqual([]);
  });

  it("ser bort fra store og små bokstaver og mellomrom rundt", () => {
    const oppgaver = [oppgave({ id: "a", tekst: "Statistikk innlevering" })];
    expect(ider(oppgaver, "STATISTIKK")).toEqual(["a"]);
    expect(ider(oppgaver, "  statistikk  ")).toEqual(["a"]);
  });

  it("normaliserer til NFC: oppløst og sammensatt «å» treffer hverandre", () => {
    const sammensatt = "å";
    const oppløst = "å";
    expect(ider([oppgave({ id: "a", tekst: `Gå tur ${sammensatt}t` })], `${oppløst}t`)).toEqual(["a"]);
    expect(ider([oppgave({ id: "b", tekst: `Gå tur ${oppløst}t` })], `${sammensatt}t`)).toEqual(["b"]);
  });

  it("flere ord: alle må finnes, gjerne i hvert sitt felt", () => {
    const oppgaver = [
      oppgave({ id: "begge", tekst: "Lese kapittel 4" }),
      oppgave({ id: "spredt", tekst: "Lese", notater: "kap 2" }),
      oppgave({ id: "ett", tekst: "Lese avisa" }),
    ];
    expect(ider(oppgaver, "lese kap")).toEqual(["begge", "spredt"]);
  });

  it("et ord treffer ikke på tvers av to felt", () => {
    const oppgaver = [oppgave({ id: "a", tekst: "lese", notater: "kap" })];
    expect(ider(oppgaver, "lesekap")).toEqual([]);
  });

  it("tomt søk gir ingen treff", () => {
    const oppgaver = [oppgave({ id: "a" })];
    expect(søk(oppgaver, "", NÅ)).toEqual([]);
    expect(søk(oppgaver, "   ", NÅ)).toEqual([]);
  });

  it("ingen treff", () => {
    expect(ider([oppgave({ id: "a", tekst: "Statistikk" })], "xyz")).toEqual([]);
  });

  it("utløpt fullført (minst 7 døgn) gir ikke treff, selv om den ikke er ryddet", () => {
    const oppgaver = [
      oppgave({ id: "utløpt", tekst: "Statistikk gammel", fullført: før(7) }),
      oppgave({ id: "ny", tekst: "Statistikk ny", fullført: før(6.9) }),
    ];
    expect(ider(oppgaver, "statistikk")).toEqual(["ny"]);
  });

  it("aktive først i Frist-rekkefølge, så fullførte med sist fullført først", () => {
    const oppgaver = [
      oppgave({ id: "f-eldst", tekst: "test", fullført: før(3) }),
      oppgave({ id: "a-uten-frist", tekst: "test" }),
      oppgave({ id: "f-nyest", tekst: "test", fullført: før(1) }),
      oppgave({ id: "a-snart", tekst: "test", frist: "2026-11-07" }),
    ];
    expect(ider(oppgaver, "test")).toEqual(["a-snart", "a-uten-frist", "f-nyest", "f-eldst"]);
  });

  it("endrer ikke lista den får", () => {
    const oppgaver = Object.freeze([
      oppgave({ id: "b", tekst: "test", frist: "2026-11-09" }),
      oppgave({ id: "a", tekst: "test", frist: "2026-11-07" }),
    ]);
    expect(ider(oppgaver, "test")).toEqual(["a", "b"]);
  });
});
