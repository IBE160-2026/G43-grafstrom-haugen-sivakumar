import { describe, expect, it } from "vitest";
import { z } from "zod";
import { importert } from "@/kjerne/import";
import type { Migreringstrinn } from "@/kjerne/migrering";
import { dokumentSkjema, nyttDokument, type Dokument } from "@/kjerne/skjema";
import { fulltDokument } from "./fikstur";

describe("importert", () => {
  it("gyldig fil: hele dokumentet, men samtykke og ventende kall er null", () => {
    const fil = fulltDokument();
    expect(fil.samtykke).not.toBeNull();
    expect(fil.oppgaver.some((o) => o.ventendeKall !== null)).toBe(true);
    const dokument = importert(JSON.stringify(fil))!;
    expect(dokument).toEqual({
      ...fil,
      samtykke: null,
      oppgaver: fil.oppgaver.map((o) => ({ ...o, ventendeKall: null })),
    });
    expect(dokumentSkjema.parse(dokument)).toEqual(dokument);
  });

  it("endrer ikke resten: profil, innstillinger, økter og hendelser følger med", () => {
    const fil = fulltDokument();
    const dokument = importert(JSON.stringify(fil))!;
    expect(dokument.profil).toEqual(fil.profil);
    expect(dokument.innstillinger).toEqual(fil.innstillinger);
    expect(dokument.økter).toEqual(fil.økter);
    expect(dokument.hendelser).toEqual(fil.hendelser);
  });

  it.each([
    ["ikke JSON", "{ikke json"],
    ["tom fil", ""],
    ["bare mellomrom", "   "],
    ["en liste", "[]"],
    ["null", "null"],
    ["feil form", JSON.stringify({ schemaVersion: 1, oppgaver: "nei" })],
    ["uten versjon", JSON.stringify({ ...nyttDokument(), schemaVersion: undefined })],
  ])("ugyldig fil (%s) gir null", (_navn, rå) => {
    expect(importert(rå)).toBeNull();
  });

  it("fil fra en nyere versjon gir null", () => {
    expect(importert(JSON.stringify({ ...fulltDokument(), schemaVersion: 99 }))).toBeNull();
  });

  it("fil fra en eldre versjon migreres", () => {
    const skjemaV2 = dokumentSkjema.extend({ schemaVersion: z.literal(2) }) as unknown as z.ZodType<Dokument>;
    const tilV2: Migreringstrinn = (d) => ({ ...d, schemaVersion: 2 });
    const dokument = importert(JSON.stringify(fulltDokument()), {
      migreringer: { 1: tilV2 },
      gjeldende: 2,
      skjema: skjemaV2,
    });
    expect(dokument).toMatchObject({ schemaVersion: 2, samtykke: null });
  });
});
