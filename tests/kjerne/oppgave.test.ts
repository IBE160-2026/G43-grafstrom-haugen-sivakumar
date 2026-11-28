import { describe, expect, it } from "vitest";
import { TOMT_UTKAST, erTomtUtkast, nyOppgave, sjekkUtkast, type Utkast } from "@/kjerne/oppgave";
import { oppgaveSkjema } from "@/kjerne/skjema";
import { listeFor } from "@/kjerne/smarte-lister";

// Onsdag 4. november 2026 kl. 12 i Oslo.
const NÅ = new Date("2026-11-04T11:00:00.000Z");

function utkast(felt: Partial<Utkast>): Utkast {
  return { ...TOMT_UTKAST, ...felt };
}

describe("sjekkUtkast", () => {
  it("tekst er nok", () => {
    expect(sjekkUtkast(utkast({ tekst: "Lese kap. 4" }))).toEqual({ ok: true });
  });

  it.each([[""], ["   "], ["\n\t"]])("tom tekst (%j) gir tom-tekst, også med frist", (tekst) => {
    expect(sjekkUtkast(utkast({ tekst, frist: "2026-11-04" }))).toEqual({ ok: false, feil: "tom-tekst" });
  });

  it.each([["10000-01-15"], ["2026-02-30"], ["2026-13-01"], ["15.01.2026"]])(
    "ugyldig frist (%s) gir ugyldig-frist",
    (frist) => {
      expect(sjekkUtkast(utkast({ tekst: "Lese kap. 4", frist }))).toEqual({ ok: false, feil: "ugyldig-frist" });
    },
  );

  it("gyldig eller tom frist er greit", () => {
    expect(sjekkUtkast(utkast({ tekst: "Lese kap. 4", frist: "9999-12-31" }))).toEqual({ ok: true });
    expect(sjekkUtkast(utkast({ tekst: "Lese kap. 4", frist: "" }))).toEqual({ ok: true });
  });
});

describe("nyOppgave", () => {
  it("bare tekst: Middels, alle andre felt null, i «Ingen frist»", () => {
    const oppgave = nyOppgave(utkast({ tekst: "Lese kap. 4" }), "id-1", NÅ);
    expect(oppgave).toEqual({
      id: "id-1",
      tekst: "Lese kap. 4",
      frist: null,
      prosjekt: null,
      etikett: null,
      prioritet: "Middels",
      sammendrag: null,
      notater: null,
      skjultForKi: false,
      createdAt: "2026-11-04T11:00:00.000Z",
      fullført: null,
      forslag: null,
      ventendeKall: null,
    });
    expect(listeFor(oppgave.frist, NÅ)).toBe("Ingen frist");
    expect(oppgaveSkjema.parse(oppgave)).toEqual(oppgave);
  });

  it("alle felt: verdiene trimmet, i «I dag»", () => {
    const oppgave = nyOppgave(
      {
        tekst: "  Levere oblig  ",
        frist: "2026-11-04",
        prosjekt: " IBE160 ",
        etikett: "Skole",
        prioritet: "Høy",
        notater: "  Husk forsiden\n",
      },
      "id-2",
      NÅ,
    );
    expect(oppgave).toMatchObject({
      tekst: "Levere oblig",
      frist: "2026-11-04",
      prosjekt: "IBE160",
      etikett: "Skole",
      prioritet: "Høy",
      notater: "Husk forsiden",
    });
    expect(listeFor(oppgave.frist, NÅ)).toBe("I dag");
    expect(oppgaveSkjema.parse(oppgave)).toEqual(oppgave);
  });

  it("tomme valgfrie felt blir null", () => {
    const oppgave = nyOppgave(utkast({ tekst: "X", prosjekt: "  ", notater: "" }), "id-3", NÅ);
    expect(oppgave.prosjekt).toBeNull();
    expect(oppgave.notater).toBeNull();
    expect(oppgaveSkjema.safeParse(oppgave).success).toBe(true);
  });

  it("endrer ikke utkastet", () => {
    const før = utkast({ tekst: " A " });
    nyOppgave(før, "id-4", NÅ);
    expect(før.tekst).toBe(" A ");
  });
});

describe("erTomtUtkast", () => {
  it("tomt skjema er tomt", () => {
    expect(erTomtUtkast(TOMT_UTKAST)).toBe(true);
    expect(erTomtUtkast({ ...TOMT_UTKAST })).toBe(true);
  });

  it.each<[string, Partial<Utkast>]>([
    ["tekst", { tekst: "A" }],
    ["mellomrom i tekst", { tekst: " " }],
    ["frist", { frist: "2026-11-04" }],
    ["prosjekt", { prosjekt: "IBE160" }],
    ["etikett", { etikett: "Jobb" }],
    ["prioritet", { prioritet: "Lav" }],
    ["notater", { notater: "n" }],
  ])("%s teller som endring", (_navn, felt) => {
    expect(erTomtUtkast(utkast(felt))).toBe(false);
  });
});
