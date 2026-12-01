import { describe, expect, it } from "vitest";
import { øktmerker } from "@/kjerne/okt-merker";
import type { Hendelse, Oppgave, Økt } from "@/kjerne/skjema";

type Øktdata = Pick<Økt, "dato" | "start" | "slutt" | "avhuket">;
type Hendelsedata = Pick<Hendelse, "tittel" | "dato" | "start" | "slutt"> & { skjulTittelForKi?: boolean };

function økt(felt: Partial<Øktdata> = {}): Øktdata {
  return { dato: "2026-11-16", start: "09:00", slutt: "11:00", avhuket: null, ...felt };
}

function oppgave(felt: Partial<Pick<Oppgave, "frist" | "fullført">> = {}): Pick<Oppgave, "frist" | "fullført"> {
  return { frist: null, fullført: null, ...felt };
}

const LEGETIME: Hendelsedata = { tittel: "Legetime", dato: "2026-11-16", start: "10:00", slutt: "10:30" };

describe("øktmerker (6.8)", () => {
  it("kollisjon: økt 16.11 09:00–11:00 og «Legetime» 10:00–10:30", () => {
    expect(øktmerker(økt(), oppgave(), [LEGETIME])).toEqual([{ type: "kollisjon", tittel: "Legetime" }]);
  });

  it("kant i kant er ikke kollisjon, verken før eller etter", () => {
    const før = { tittel: "Før", dato: "2026-11-16", start: "08:00", slutt: "09:00" };
    const etter = { tittel: "Etter", dato: "2026-11-16", start: "11:00", slutt: "12:00" };
    expect(øktmerker(økt(), oppgave(), [før, etter])).toEqual([]);
    expect(
      øktmerker(økt({ start: "09:00", slutt: "10:00" }), oppgave(), [
        { tittel: "Neste", dato: "2026-11-16", start: "10:00", slutt: "11:00" },
      ]),
    ).toEqual([]);
  });

  it("etter nattevakt: vakt 15.11 21:00–07:30 kolliderer med økt 16.11 06:00–07:00", () => {
    const vakt = { tittel: "Nattevakt", dato: "2026-11-15", start: "21:00", slutt: "07:30" };
    expect(øktmerker(økt({ start: "06:00", slutt: "07:00" }), oppgave(), [vakt])).toEqual([
      { type: "kollisjon", tittel: "Nattevakt" },
    ]);
    // Fra 07:30 er vakta over.
    expect(øktmerker(økt({ start: "07:30", slutt: "08:30" }), oppgave(), [vakt])).toEqual([]);
  });

  it("flere hendelser: den første etter dato og start nevnes", () => {
    const sen = { tittel: "Sen", dato: "2026-11-16", start: "10:30", slutt: "12:00" };
    const tidlig = { tittel: "Tidlig", dato: "2026-11-16", start: "08:00", slutt: "09:30" };
    const natt = { tittel: "Natt", dato: "2026-11-15", start: "23:00", slutt: "09:15" };
    expect(øktmerker(økt(), oppgave(), [sen, LEGETIME, tidlig])).toEqual([{ type: "kollisjon", tittel: "Tidlig" }]);
    expect(øktmerker(økt(), oppgave(), [sen, tidlig, natt])).toEqual([{ type: "kollisjon", tittel: "Natt" }]);
  });

  it("tittelen brukes også når hendelsen har 🔒 (🔒 gjelder bare KI)", () => {
    const låst: Hendelsedata = { ...LEGETIME, skjulTittelForKi: true };
    expect(øktmerker(økt(), oppgave(), [låst])).toEqual([
      { type: "kollisjon", tittel: "Legetime" },
    ]);
  });

  it("etter fristen: frist 19.11, økt 20.11", () => {
    expect(øktmerker(økt({ dato: "2026-11-20" }), oppgave({ frist: "2026-11-19" }), [])).toEqual([
      { type: "etter-frist" },
    ]);
  });

  it("fristdagen gir ikke merke", () => {
    expect(øktmerker(økt({ dato: "2026-11-19" }), oppgave({ frist: "2026-11-19" }), [])).toEqual([]);
  });

  it("uten frist får ingen økt «Etter fristen»", () => {
    expect(øktmerker(økt({ dato: "2099-12-31" }), oppgave({ frist: null }), [])).toEqual([]);
  });

  it("begge: kollisjon først, så etter fristen", () => {
    expect(
      øktmerker(økt(), oppgave({ frist: "2026-11-15" }), [LEGETIME]),
    ).toEqual([{ type: "kollisjon", tittel: "Legetime" }, { type: "etter-frist" }]);
  });

  it("økt mot økt: andre økter er ikke med i inndata og gir aldri merke", () => {
    // Bare hendelser sendes inn; to samtidige økter gir derfor ingen merke.
    expect(øktmerker(økt(), oppgave(), [])).toEqual([]);
  });

  it("avhuket økt får ikke merke, selv om den kolliderer og ligger etter fristen", () => {
    expect(
      øktmerker(økt({ avhuket: "2026-11-16T12:00:00.000Z" }), oppgave({ frist: "2026-11-15" }), [LEGETIME]),
    ).toEqual([]);
  });

  it("økt på en fullført oppgave får ikke merke", () => {
    expect(
      øktmerker(økt(), oppgave({ frist: "2026-11-15", fullført: "2026-11-14T12:00:00.000Z" }), [LEGETIME]),
    ).toEqual([]);
  });

  it("løst: hendelsen slettes, økta flyttes eller fristen settes senere eller fjernes", () => {
    expect(øktmerker(økt(), oppgave(), [])).toEqual([]);
    expect(øktmerker(økt({ start: "13:00", slutt: "14:00" }), oppgave(), [LEGETIME])).toEqual([]);
    expect(øktmerker(økt({ dato: "2026-11-20" }), oppgave({ frist: "2026-11-21" }), [])).toEqual([]);
    expect(øktmerker(økt({ dato: "2026-11-20" }), oppgave({ frist: null }), [])).toEqual([]);
  });
});
