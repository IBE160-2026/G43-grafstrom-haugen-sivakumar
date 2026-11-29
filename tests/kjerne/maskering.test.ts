import { describe, expect, it } from "vitest";
import { PLASSHOLDER_EPOST, PLASSHOLDER_TELEFON, masker } from "@/kjerne/maskering";

const T = PLASSHOLDER_TELEFON;
const E = PLASSHOLDER_EPOST;

describe("masker – telefon", () => {
  it("uten mellomrom", () => {
    expect(masker("Ring 91234567 i morgen")).toBe(`Ring ${T} i morgen`);
  });

  it.each([
    ["+47 912 34 567"],
    ["0047 91 23 45 67"],
    ["+4791234567"],
    ["004791234567"],
    ["92 34 56 78"],
    ["912 34 567"],
    ["91-23-45-67"],
    ["91.23.45.67"],
    ["912-34-567"],
    ["91 23 45 67"],
    ["912 34 567"],
    ["91 23 45 67"],
  ])("hele nummeret, også landskoden, byttes: %s", (nummer) => {
    expect(masker(`Ring ${nummer}, takk`)).toBe(`Ring ${T}, takk`);
  });

  it.each([
    ["Ring 91234567 92345678", `Ring ${T} ${T}`],
    ["91234567 4. des", `${T} 4. des`],
    ["Ring 91234567 2 ganger", `Ring ${T} 2 ganger`],
    ["Ring 91234567-91234568", `Ring ${T}-${T}`],
    ["4.12 91234567", `4.12 ${T}`],
  ])("nummer uten skille maskeres også ved siden av andre tall: %s", (tekst, forventet) => {
    expect(masker(tekst)).toBe(forventet);
  });

  it.each([
    ["IBE160"],
    ["2026-12-04"],
    ["kl. 14:30"],
    ["1234 kr"],
    ["123456789"],
    ["12345678"],
    ["rom91234567"],
    ["91234567b"],
    ["991234567"],
    ["Lesing 20.00-22.00"],
    ["kl. 20.30-21.30"],
    ["24.12-31.12"],
    ["91 23 45 67 89"],
    ["side 22 23 24 25 26"],
  ])("er ikke telefon og endres ikke: %s", (tekst) => {
    expect(masker(`Se ${tekst} her`)).toBe(`Se ${tekst} her`);
  });
});

describe("masker – e-post", () => {
  it("punktumet etter adressen blir stående", () => {
    expect(masker("Send til Kari.Nordmann@uib.no.")).toBe(`Send til ${E}.`);
  });

  it("navn.etternavn+tag@domene.no, uavhengig av store og små bokstaver", () => {
    expect(masker("ola.nordmann+ibe160@Student.HIMOLDE.NO")).toBe(E);
  });

  it.each([["a@b.c@d.no"], ["o'neil@uib.no"]])("%s blir én plassholder uten rester", (adresse) => {
    expect(masker(`Til ${adresse} nå`)).toBe(`Til ${E} nå`);
  });

  it("lang tekst uten @ maskeres raskt", () => {
    const tekst = "a.".repeat(20000);
    const start = performance.now();
    expect(masker(tekst)).toBe(tekst);
    // Romslig grense: et mønster med tilbakesporing bruker sekunder, ikke millisekunder.
    expect(performance.now() - start).toBeLessThan(1000);
  });
});

describe("masker – sammensatt", () => {
  it("ett nummer og to adresser i samme tekst", () => {
    const tekst = "Ring 912 34 567 eller skriv til a@b.no og kari.n@uib.no";
    const maskert = masker(tekst);
    expect(maskert).toBe(`Ring ${T} eller skriv til ${E} og ${E}`);
    expect(maskert).not.toMatch(/\d|@/);
  });

  it("sifre i en e-postadresse gir én e-postplassholder", () => {
    expect(masker("ola91234567@uib.no")).toBe(E);
  });

  it("bare et nummer blir bare plassholderen", () => {
    expect(masker("91234567")).toBe(T);
  });

  it("er idempotent", () => {
    const tekst = "Ring +47 912 34 567 eller 91234567, mail kari.nordmann@uib.no. IBE160 kl. 14:30";
    const én = masker(tekst);
    expect(masker(én)).toBe(én);
    expect(masker(T)).toBe(T);
    expect(masker(E)).toBe(E);
  });

  it("tekst uten nummer eller adresse endres ikke", () => {
    const tekst = "Lever rapport i bedriftsøkonomi 2026-12-04";
    expect(masker(tekst)).toBe(tekst);
  });
});
