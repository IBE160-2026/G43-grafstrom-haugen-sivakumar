import { describe, expect, it } from "vitest";
import { GJELDENDE_SAMTYKKEVERSJON, kanSendes, kiErPå, samtykkestatus } from "@/kjerne/samtykke";
import { GJELDENDE_SAMTYKKEVERSJON as FRA_TEKSTER } from "@/kjerne/tekster";
import type { Dokument } from "@/kjerne/skjema";
import { T, fulltDokument } from "./fikstur";

const G = GJELDENDE_SAMTYKKEVERSJON;

function medSamtykke(samtykke: Dokument["samtykke"]): Dokument {
  return { ...fulltDokument(), samtykke };
}

const ulåst = { skjultForKi: false };
const låst = { skjultForKi: true };

const kiAv: [string, Dokument][] = [
  ["nei", medSamtykke({ svar: "nei", tidspunkt: T, tekstversjon: G })],
  ["ikke svart", medSamtykke(null)],
  ["gammel tekstversjon", medSamtykke({ svar: "ja", tidspunkt: T, tekstversjon: G - 1 })],
  ["ukjent nyere versjon", medSamtykke({ svar: "ja", tidspunkt: T, tekstversjon: G + 1 })],
];

describe("GJELDENDE_SAMTYKKEVERSJON", () => {
  it("er samme verdi som i kjerne/tekster", () => {
    expect(GJELDENDE_SAMTYKKEVERSJON).toBe(FRA_TEKSTER);
  });
});

describe("kiErPå", () => {
  it("sann ved ja og gjeldende versjon", () => {
    expect(kiErPå(medSamtykke({ svar: "ja", tidspunkt: T, tekstversjon: G }))).toBe(true);
  });

  it("usann ved nei", () => {
    expect(kiErPå(medSamtykke({ svar: "nei", tidspunkt: T, tekstversjon: G }))).toBe(false);
  });

  it("usann når hun ikke har svart", () => {
    expect(kiErPå(medSamtykke(null))).toBe(false);
  });

  it("usann ved gammel tekstversjon", () => {
    expect(kiErPå(medSamtykke({ svar: "ja", tidspunkt: T, tekstversjon: G - 1 }))).toBe(false);
  });

  it("usann ved ukjent nyere versjon", () => {
    expect(kiErPå(medSamtykke({ svar: "ja", tidspunkt: T, tekstversjon: G + 1 }))).toBe(false);
  });

  it("godtar bare samtykkefeltet", () => {
    expect(kiErPå({ samtykke: { svar: "ja", tidspunkt: T, tekstversjon: G } })).toBe(true);
  });
});

describe("kanSendes", () => {
  const på = medSamtykke({ svar: "ja", tidspunkt: T, tekstversjon: G });

  it("sann for ulåst oppgave når KI er på", () => {
    expect(kanSendes(ulåst, på)).toBe(true);
    expect(kanSendes(på.oppgaver[0], på)).toBe(true);
  });

  it("usann for 🔒 når KI er på", () => {
    expect(kanSendes(låst, på)).toBe(false);
  });

  it.each(kiAv)("usann når KI er av (%s), med og uten 🔒", (_navn, dokument) => {
    expect(kanSendes(ulåst, dokument)).toBe(false);
    expect(kanSendes(låst, dokument)).toBe(false);
  });
});

describe("renhet", () => {
  it("endrer ikke argumentene", () => {
    const dokument = fulltDokument();
    const kopi = structuredClone(dokument);
    Object.freeze(dokument);
    Object.freeze(dokument.samtykke);
    const oppgave = Object.freeze(dokument.oppgaver[0]);

    kiErPå(dokument);
    kanSendes(oppgave, dokument);

    expect(dokument).toEqual(kopi);
  });
});

describe("samtykkestatus", () => {
  it("ja med gjeldende versjon: «Godkjent d.m.åååå (tekst vN)»", () => {
    expect(samtykkestatus({ svar: "ja", tidspunkt: "2026-11-09T10:00:00.000Z", tekstversjon: G })).toBe(
      `Godkjent 9.11.2026 (tekst v${G})`,
    );
  });

  it("nei: «Avslått …»", () => {
    expect(samtykkestatus({ svar: "nei", tidspunkt: "2026-11-09T10:00:00.000Z", tekstversjon: G })).toBe(
      `Avslått 9.11.2026 (tekst v${G})`,
    );
  });

  it("ja til en annen tekstversjon: «– teksten er endret siden»", () => {
    expect(samtykkestatus({ svar: "ja", tidspunkt: "2026-11-09T10:00:00.000Z", tekstversjon: G + 1 })).toBe(
      `Godkjent 9.11.2026 (tekst v${G + 1}) – teksten er endret siden`,
    );
  });

  it("datoen er lokal (Europe/Oslo), ikke UTC", () => {
    // 23:30 UTC 31. desember er 00:30 1. januar i Oslo.
    expect(samtykkestatus({ svar: "ja", tidspunkt: "2026-12-31T23:30:00.000Z", tekstversjon: G })).toBe(
      `Godkjent 1.1.2027 (tekst v${G})`,
    );
  });

  it("null før svar", () => {
    expect(samtykkestatus(null)).toBeNull();
  });
});
