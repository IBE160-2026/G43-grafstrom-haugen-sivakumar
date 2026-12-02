import { describe, expect, it } from "vitest";
import { testdata } from "@/docs/brukertest/lag-testdata-6-7.mjs";
import { importert } from "@/kjerne/import";
import { kiBoks, visPrikk } from "@/kjerne/ki-forslag";
import { intervall, overlapper } from "@/kjerne/okter";

/**
 * Importfila til del 3 i brukertesten (6.7, `docs/brukertest/testmanus-4-9.md`).
 * Fila lages på testdagen, så testen sjekker at den fortsatt kan importeres
 * med dagens skjema, og at testbrukeren ser tre øktforslag å godta.
 */
describe.each([
  ["2026-12-10", 10, ["2026-12-11", "2026-12-12", "2026-12-14"], "2026-12-11"],
  ["2026-12-11", 11, ["2026-12-12", "2026-12-13", "2026-12-15"], "2026-12-14"],
  ["2026-12-12", 12, ["2026-12-13", "2026-12-14", "2026-12-16"], "2026-12-14"],
] as const)("testdata for brukertest 6.7, testdag %s", (testdag, dag, datoer, forelesning) => {
  // Testen starter tidligst kl. 08:00 og senest kl. 22:00 på testdagen.
  const MORGEN = new Date(2026, 11, dag, 8, 0);
  const KVELD = new Date(2026, 11, dag, 22, 0);
  const JA = { svar: "ja" as const, tidspunkt: MORGEN.toISOString(), tekstversjon: 1 };

  it("kan importeres, og samtykket må besvares på nytt", () => {
    const dokument = importert(JSON.stringify(testdata(testdag, MORGEN)));
    expect(dokument).not.toBeNull();
    expect(dokument!.samtykke).toBeNull();
  });

  it.each([
    ["morgen", MORGEN],
    ["kveld", KVELD],
  ])("med KI på (%s): tre øktforslag i boksen og ✦-prikk på eksamensoppgaven", (_, nå) => {
    const dokument = { ...importert(JSON.stringify(testdata(testdag, MORGEN)))!, samtykke: JA };
    const eksamen = dokument.oppgaver.find((o) => o.id === "test-eksamen")!;
    expect(kiBoks(eksamen, dokument, nå).økter.map((ø) => ø.dato)).toEqual(datoer);
    expect(visPrikk(eksamen, dokument, nå)).toBe(true);
    expect(dokument.oppgaver.filter((o) => visPrikk(o, dokument, nå))).toHaveLength(1);
  });

  it("forelesningen er første hverdag etter testdagen", () => {
    const dokument = importert(JSON.stringify(testdata(testdag, MORGEN)))!;
    expect(dokument.hendelser.map((h) => h.dato)).toEqual([forelesning]);
  });

  it("forslagene kolliderer ikke med forelesningen eller vakten fra oppgaven (mandag 14. des 10:00–16:00)", () => {
    const dokument = importert(JSON.stringify(testdata(testdag, MORGEN)))!;
    const vakt = { dato: "2026-12-14", start: "10:00", slutt: "16:00" };
    const opptatt = [...dokument.hendelser, vakt];
    for (const forslag of dokument.oppgaver[0].forslag!.økter) {
      expect(opptatt.some((h) => overlapper(intervall(forslag), intervall(h)))).toBe(false);
    }
  });
});
