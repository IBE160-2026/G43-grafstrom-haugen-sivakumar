import { describe, expect, it, vi } from "vitest";
import { forespørselSkjema, type KiSvar } from "@/kjerne/ki-kontrakt";
import {
  kanSpørreOmØkter,
  mottaKiSvar,
  type SendtKall,
  utenPasserteØktforslag,
  utenVentendeKall,
  utenØktforslagVedFristendring,
  ønskerVedLagring,
} from "@/kjerne/ki-trigger";
import { nøkkelordforslag, ÅRSAKER } from "@/kjerne/reserve";
import type { Dokument, Oppgave, Økt } from "@/kjerne/skjema";
import { fulltDokument } from "./fikstur";

// «Nå» er tirsdag 2026-11-03 09:05 lokal tid.
const NÅ = new Date(2026, 10, 3, 9, 5);
const ALLE = ["etikett", "prioritet", "sammendrag"];

function oppgave(endring: Partial<Oppgave> = {}): Oppgave {
  return {
    ...fulltDokument().oppgaver[0],
    id: "o1",
    tekst: "Lever rapport",
    frist: "2026-11-08",
    forslag: null,
    ventendeKall: null,
    ...endring,
  };
}

/** Uten godtatte økter: de avgjør om øktforslag hentes (6.5). */
function dokument(oppgaver: Oppgave[] = [oppgave()], endring: Partial<Dokument> = {}): Dokument {
  return { ...fulltDokument(), oppgaver, økter: [], ...endring };
}

/** Id-er i rekkefølge: «id1», «id2», … */
function teller() {
  let n = 0;
  return () => `id${++n}`;
}

/** `mottaKiSvar` med id-er fra en ny teller. */
function motta(d: Dokument, oppgaveId: string, id: string, kall: SendtKall, svar: KiSvar): Dokument {
  return mottaKiSvar(d, oppgaveId, id, kall, svar, teller());
}

/** Utdraget et kall startet med: fristen er den som sammenlignes ved mottak. */
const UTDRAG = { oppgave: { frist: "2026-11-08" } };

const KI_AV: Partial<Dokument> = {
  samtykke: { svar: "nei", tidspunkt: "2026-11-01T10:00:00.000Z", tekstversjon: 1 },
};

describe("ønskerVedLagring", () => {
  it("ny oppgave uten frist: ett kall med alle tre felt og uten økter", () => {
    const ny = oppgave({ frist: null });
    const f = ønskerVedLagring(null, ny, dokument(), NÅ);
    expect(f).toMatchObject({ type: "forslag", ønsker: { felt: ALLE, økter: false } });
    expect(f!.type === "forslag" && f!.utdrag.oppgave.tekst).toBe("Lever rapport");
    expect(forespørselSkjema.safeParse(f).success).toBe(true);
  });

  it("endret tekst uten frist gir alle tre felt og ingen økter", () => {
    const f = ønskerVedLagring(oppgave({ frist: null }), oppgave({ frist: null, tekst: "Ny" }), dokument(), NÅ);
    expect(f).toMatchObject({ ønsker: { felt: ALLE, økter: false } });
  });

  it("tekst som bare skiller seg i mellomrom regnes som uendret", () => {
    expect(ønskerVedLagring(oppgave({ tekst: " Lever rapport " }), oppgave(), dokument(), NÅ)).toBeNull();
  });

  it.each<[string, Partial<Oppgave>]>([
    ["etikett", { etikett: "Jobb" }],
    ["prioritet", { prioritet: "Lav" }],
    ["prosjekt", { prosjekt: "Annet" }],
    ["notater", { notater: "Nytt notat" }],
    ["sammendrag", { sammendrag: "Nytt" }],
  ])("annen endring (%s) gir ingen kall", (_navn, endring) => {
    expect(ønskerVedLagring(oppgave(), oppgave(endring), dokument(), NÅ)).toBeNull();
  });

  it("🔒 slått av gir ingen kall", () => {
    expect(ønskerVedLagring(oppgave({ skjultForKi: true }), oppgave(), dokument(), NÅ)).toBeNull();
  });

  it("KI av, 🔒 eller fullført gir ingen kall", () => {
    expect(ønskerVedLagring(null, oppgave(), dokument([], KI_AV), NÅ)).toBeNull();
    expect(ønskerVedLagring(null, oppgave(), dokument([], { samtykke: null }), NÅ)).toBeNull();
    expect(ønskerVedLagring(null, oppgave({ skjultForKi: true }), dokument(), NÅ)).toBeNull();
    expect(
      ønskerVedLagring(oppgave(), oppgave({ tekst: "Ny", fullført: "2026-11-02T10:00:00.000Z" }), dokument(), NÅ),
    ).toBeNull();
  });

  it("sender bare utdraget uten kalender når økter ikke ønskes", () => {
    const f = ønskerVedLagring(null, oppgave({ frist: null }), dokument(), NÅ);
    expect(f!.utdrag).not.toHaveProperty("periode");
    expect(f!.utdrag).not.toHaveProperty("hendelser");
  });
});

describe("ønskerVedLagring: økter (6.5)", () => {
  const ØKTFORSLAG = [
    { id: "f1", dato: "2026-11-04", start: "09:00", slutt: "10:00" },
    { id: "f2", dato: "2026-11-05", start: "09:00", slutt: "10:00" },
  ];
  const MED_FORSLAG = { forslag: { felt: {}, økter: ØKTFORSLAG } };
  const godtatt = (oppgaveId = "o1"): Økt => ({
    id: "ø1",
    oppgaveId,
    dato: "2026-11-05",
    start: "12:00",
    slutt: "13:00",
    kilde: "ki",
    avhuket: null,
    createdAt: "2026-11-01T10:00:00.000Z",
  });
  const medGodtatt = (oppgaveId = "o1") => dokument([oppgave()], { økter: [godtatt(oppgaveId)] });

  it("ny med frist: alle felt og økter, med kalenderen i utdraget", () => {
    const f = ønskerVedLagring(null, oppgave({ frist: "2026-11-06" }), dokument(), NÅ);
    expect(f).toMatchObject({ ønsker: { felt: ALLE, økter: true } });
    expect(f!.utdrag).toMatchObject({ periode: { fra: "2026-11-03", til: "2026-11-06" }, hendelser: [], opptatt: [] });
    expect(forespørselSkjema.safeParse(f).success).toBe(true);
  });

  it("ny uten frist: økter false", () => {
    expect(ønskerVedLagring(null, oppgave({ frist: null }), dokument(), NÅ)).toMatchObject({
      ønsker: { felt: ALLE, økter: false },
    });
  });

  it("frist lagt til uten godtatte økter: bare økter", () => {
    const f = ønskerVedLagring(oppgave({ frist: null }), oppgave(), dokument(), NÅ);
    expect(f).toMatchObject({ ønsker: { felt: [], økter: true } });
    expect(forespørselSkjema.safeParse(f).success).toBe(true);
  });

  it("frist lagt til med en godtatt økt: ingen kall", () => {
    expect(ønskerVedLagring(oppgave({ frist: null }), oppgave(), medGodtatt(), NÅ)).toBeNull();
  });

  it("godtatte økter på en annen oppgave teller ikke", () => {
    expect(ønskerVedLagring(oppgave({ frist: null }), oppgave(), medGodtatt("o2"), NÅ)).toMatchObject({
      ønsker: { felt: [], økter: true },
    });
  });

  it("ny frist uten økter eller forslag: bare økter", () => {
    expect(ønskerVedLagring(oppgave(), oppgave({ frist: "2026-11-20" }), dokument(), NÅ)).toMatchObject({
      ønsker: { felt: [], økter: true },
    });
  });

  it("ny tekst med frist uten økter eller forslag: felt og økter", () => {
    expect(ønskerVedLagring(oppgave(), oppgave({ tekst: "Ny" }), dokument(), NÅ)).toMatchObject({
      ønsker: { felt: ALLE, økter: true },
    });
  });

  it("tekst og frist endret i samme lagring uten forslag: ett kall med felt og økter", () => {
    expect(ønskerVedLagring(oppgave(), oppgave({ tekst: "Ny", frist: "2026-11-20" }), dokument(), NÅ)).toMatchObject({
      ønsker: { felt: ALLE, økter: true },
    });
  });

  it("ny tekst med godtatte økter: felt, aldri økter", () => {
    expect(ønskerVedLagring(oppgave(), oppgave({ tekst: "Ny" }), medGodtatt(), NÅ)).toMatchObject({
      ønsker: { felt: ALLE, økter: false },
    });
    expect(ønskerVedLagring(oppgave(), oppgave({ frist: "2026-11-20" }), medGodtatt(), NÅ)).toBeNull();
  });

  it("ny tekst med ubesvarte øktforslag: felt, økter false", () => {
    const f = ønskerVedLagring(oppgave(MED_FORSLAG), oppgave({ ...MED_FORSLAG, tekst: "Ny" }), dokument(), NÅ);
    expect(f).toMatchObject({ ønsker: { felt: ALLE, økter: false } });
  });

  it("ny frist med ubesvarte øktforslag: ingen kall, også når forslagene er fjernet fra den nye", () => {
    const gammel = oppgave(MED_FORSLAG);
    const ny = utenØktforslagVedFristendring(gammel, oppgave({ ...MED_FORSLAG, frist: "2026-11-20" }));
    expect(ny.forslag).toBeNull();
    expect(ønskerVedLagring(gammel, ny, dokument(), NÅ)).toBeNull();
  });

  it("ny frist og ny tekst med ubesvarte øktforslag: felt, økter false", () => {
    const gammel = oppgave(MED_FORSLAG);
    const ny = utenØktforslagVedFristendring(gammel, oppgave({ ...MED_FORSLAG, tekst: "Ny", frist: "2026-11-20" }));
    expect(ønskerVedLagring(gammel, ny, dokument(), NÅ)).toMatchObject({ ønsker: { felt: ALLE, økter: false } });
  });

  it("frist fjernet: ingen kall", () => {
    expect(ønskerVedLagring(oppgave(), oppgave({ frist: null }), dokument(), NÅ)).toBeNull();
    expect(ønskerVedLagring(oppgave(MED_FORSLAG), oppgave({ ...MED_FORSLAG, frist: null }), dokument(), NÅ)).toBeNull();
  });

  it("frist passert, ny tekst: felt, økter false (4.5)", () => {
    const f = ønskerVedLagring(oppgave({ frist: "2026-11-01" }), oppgave({ frist: "2026-11-01", tekst: "Ny" }), dokument(), NÅ);
    expect(f).toMatchObject({ ønsker: { felt: ALLE, økter: false } });
    expect(f!.utdrag).not.toHaveProperty("periode");
  });

  it("bare frist endret til en passert dato: ingen kall (4.5)", () => {
    expect(ønskerVedLagring(oppgave(), oppgave({ frist: "2026-11-02" }), dokument(), NÅ)).toBeNull();
  });

  it("ny med frist i dag: økter; med frist i går: ikke", () => {
    expect(ønskerVedLagring(null, oppgave({ frist: "2026-11-03" }), dokument(), NÅ)).toMatchObject({
      ønsker: { økter: true },
    });
    expect(ønskerVedLagring(null, oppgave({ frist: "2026-11-02" }), dokument(), NÅ)).toMatchObject({
      ønsker: { økter: false },
    });
  });
});

describe("utenØktforslagVedFristendring", () => {
  const økter = [{ id: "f1", dato: "2026-11-04", start: "09:00", slutt: "10:00" }];
  const felt = { sammendrag: { verdi: "Les", kilde: "ki" as const } };

  it("samme frist: samme oppgave", () => {
    const ny = oppgave({ tekst: "Ny", forslag: { felt, økter } });
    expect(utenØktforslagVedFristendring(oppgave(), ny)).toBe(ny);
  });

  it("endret frist: fjerner øktforslagene og beholder feltforslagene", () => {
    const ny = oppgave({ frist: "2026-11-20", forslag: { felt, økter } });
    expect(utenØktforslagVedFristendring(oppgave(), ny).forslag).toEqual({ felt, økter: [] });
  });

  it("fjernet frist uten feltforslag: forslag null", () => {
    const ny = oppgave({ frist: null, forslag: { felt: {}, økter } });
    expect(utenØktforslagVedFristendring(oppgave(), ny).forslag).toBeNull();
  });

  it("endret frist uten øktforslag: samme oppgave", () => {
    const ny = oppgave({ frist: "2026-11-20", forslag: { felt, økter: [] } });
    expect(utenØktforslagVedFristendring(oppgave(), ny)).toBe(ny);
  });
});

describe("utenPasserteØktforslag", () => {
  const ø = (id: string, dato: string, start: string) => ({ id, dato, start, slutt: "23:00" });

  it("fjerner forslag som har startet, og forslag blir null når alt er tomt", () => {
    const d = dokument([
      oppgave({ forslag: { felt: {}, økter: [ø("f1", "2026-11-02", "09:00")] } }),
      oppgave({ id: "o2", forslag: { felt: {}, økter: [ø("f2", "2026-11-03", "09:00"), ø("f3", "2026-11-03", "09:05")] } }),
    ]);
    const ny = utenPasserteØktforslag(d, NÅ);
    expect(ny.oppgaver[0].forslag).toBeNull();
    // Starter akkurat ved «nå»: står, som i FR-49-kontrollen.
    expect(ny.oppgaver[1].forslag).toEqual({ felt: {}, økter: [ø("f3", "2026-11-03", "09:05")] });
  });

  it("beholder feltforslagene", () => {
    const felt = { sammendrag: { verdi: "Les", kilde: "ki" as const } };
    const d = dokument([oppgave({ forslag: { felt, økter: [ø("f1", "2026-11-02", "09:00")] } })]);
    expect(utenPasserteØktforslag(d, NÅ).oppgaver[0].forslag).toEqual({ felt, økter: [] });
  });

  it("gir samme dokument og samme oppgaver når ingenting er passert", () => {
    const urørt = oppgave({ id: "o2", forslag: { felt: {}, økter: [ø("f2", "2026-11-04", "09:00")] } });
    const d = dokument([oppgave(), urørt]);
    expect(utenPasserteØktforslag(d, NÅ)).toBe(d);
    const medPassert = dokument([oppgave({ forslag: { felt: {}, økter: [ø("f1", "2026-11-02", "09:00")] } }), urørt]);
    expect(utenPasserteØktforslag(medPassert, NÅ).oppgaver[1]).toBe(urørt);
  });
});

describe("kanSpørreOmØkter", () => {
  it("sann for frist i dag og senere, usann for passert og ingen frist", () => {
    expect(kanSpørreOmØkter("2026-11-03", NÅ)).toBe(true);
    expect(kanSpørreOmØkter("2026-12-24", NÅ)).toBe(true);
    expect(kanSpørreOmØkter("2026-11-02", NÅ)).toBe(false);
    expect(kanSpørreOmØkter(null, NÅ)).toBe(false);
  });

  it("bruker lokal dato fra nå", () => {
    // 00:30 lokal tid: dagen før i UTC i tidssoner øst for UTC.
    expect(kanSpørreOmØkter("2026-11-03", new Date(2026, 10, 3, 0, 30))).toBe(true);
    expect(kanSpørreOmØkter("2026-11-03", new Date(2026, 10, 3, 23, 59))).toBe(true);
    expect(kanSpørreOmØkter("2026-11-03", new Date(2026, 10, 4, 0, 0))).toBe(false);
  });
});

describe("mottaKiSvar", () => {
  const OK: KiSvar = {
    type: "ok",
    felt: { etikett: "Skole", prioritet: "Høy", sammendrag: "Skriv rapporten" },
    økter: [],
    forkastet: [],
  };
  const RESERVE: KiSvar = { type: "reserve", årsak: "tidsavbrudd" };
  const VENTER = { id: "k1", type: "forslag" as const };
  const KALL: SendtKall = {
    type: "forslag",
    ønsker: { felt: ["etikett", "prioritet", "sammendrag"], økter: false },
    utdrag: UTDRAG,
  };

  it("svar som stemmer: forslag.felt med kilde ki og ventendeKall null", () => {
    const d = dokument([oppgave({ ventendeKall: VENTER })]);
    const ny = motta(d, "o1", "k1", KALL, OK);
    expect(ny.oppgaver[0]).toMatchObject({
      ventendeKall: null,
      forslag: {
        felt: {
          etikett: { verdi: "Skole", kilde: "ki" },
          prioritet: { verdi: "Høy", kilde: "ki" },
          sammendrag: { verdi: "Skriv rapporten", kilde: "ki" },
        },
        økter: [],
      },
    });
  });

  it("lagrer felt med verdi og reserveforslag for forkastede, erstatter gamle feltforslag og beholder øktene", () => {
    const økter = [{ id: "f1", dato: "2026-11-04", start: "09:00", slutt: "10:00" }];
    const d = dokument([
      oppgave({
        ventendeKall: VENTER,
        forslag: { felt: { sammendrag: { verdi: "Gammelt", kilde: "ki" } }, økter },
      }),
    ]);
    const svar: KiSvar = { ...OK, felt: { etikett: "Jobb" }, forkastet: ["prioritet", "sammendrag"] };
    const ny = motta(d, "o1", "k1", KALL, svar);
    // Aldri sammendrag fra reserveløsningen (FR-17).
    expect(ny.oppgaver[0].forslag).toEqual({
      felt: { etikett: { verdi: "Jobb", kilde: "ki" }, prioritet: { verdi: "Middels", kilde: "regelbasert" } },
      økter,
    });
  });

  it("ok uten verdier, bare sammendrag forkastet og uten økter gir forslag null", () => {
    const d = dokument([oppgave({ ventendeKall: VENTER })]);
    const svar: KiSvar = { ...OK, felt: {}, forkastet: ["sammendrag"] };
    expect(motta(d, "o1", "k1", KALL, svar).oppgaver[0]).toMatchObject({ forslag: null, ventendeKall: null });
  });

  it("forkastet etikett: prioritet Høy (ki) og etikett fra nøkkelordene (regelbasert)", () => {
    const d = dokument([oppgave({ tekst: "Lever oblig i statistikk i morgen", ventendeKall: VENTER })]);
    const svar: KiSvar = { ...OK, felt: { prioritet: "Høy", sammendrag: "Lever obligen" }, forkastet: ["etikett"] };
    expect(motta(d, "o1", "k1", KALL, svar).oppgaver[0].forslag?.felt).toEqual({
      etikett: { verdi: "Skole", kilde: "regelbasert" },
      prioritet: { verdi: "Høy", kilde: "ki" },
      sammendrag: { verdi: "Lever obligen", kilde: "ki" },
    });
  });

  it("felt med både verdi og i forkastet (bryter kontrakten): KI-verdien vinner", () => {
    const d = dokument([oppgave({ tekst: "Lever oblig i statistikk i morgen", ventendeKall: VENTER })]);
    const svar: KiSvar = { ...OK, felt: { etikett: "Jobb" }, forkastet: ["etikett"] };
    expect(motta(d, "o1", "k1", KALL, svar).oppgaver[0].forslag?.felt.etikett).toEqual({
      verdi: "Jobb",
      kilde: "ki",
    });
  });

  it("forkastet etikett uten treff på nøkkelord: ingen etikett", () => {
    const d = dokument([oppgave({ tekst: "Hei", ventendeKall: VENTER })]);
    const svar: KiSvar = { ...OK, felt: { prioritet: "Høy" }, forkastet: ["etikett"] };
    expect(motta(d, "o1", "k1", KALL, svar).oppgaver[0].forslag?.felt).toEqual({
      prioritet: { verdi: "Høy", kilde: "ki" },
    });
  });

  it("reserve med treff: etikett og prioritet fra nøkkelordene, begge regelbasert, ingen sammendrag", () => {
    const tekst = "Lever oblig i statistikk i morgen";
    const d = dokument([oppgave({ tekst, ventendeKall: VENTER })]);
    const ny = motta(d, "o1", "k1", KALL, RESERVE).oppgaver[0];
    expect(ny.ventendeKall).toBeNull();
    expect(ny.forslag).toEqual({ felt: nøkkelordforslag(tekst), økter: [] });
    expect(ny.forslag?.felt.etikett).toEqual({ verdi: "Skole", kilde: "regelbasert" });
    expect(ny.forslag?.felt.prioritet?.kilde).toBe("regelbasert");
    expect(ny.forslag?.felt.sammendrag).toBeUndefined();
  });

  it("reserve uten nøkkelord: bare prioritet Middels", () => {
    const d = dokument([oppgave({ tekst: "Hei", ventendeKall: VENTER })]);
    const svar: KiSvar = { type: "reserve", årsak: "tomt" };
    expect(motta(d, "o1", "k1", KALL, svar).oppgaver[0].forslag).toEqual({
      felt: { prioritet: { verdi: "Middels", kilde: "regelbasert" } },
      økter: [],
    });
  });

  it.each(ÅRSAKER)("reserve med årsak %s gir samme reserveforslag", (årsak) => {
    const d = dokument([oppgave({ tekst: "Betale husleie", ventendeKall: VENTER })]);
    expect(motta(d, "o1", "k1", KALL, { type: "reserve", årsak }).oppgaver[0].forslag).toEqual({
      felt: { etikett: { verdi: "Privat", kilde: "regelbasert" }, prioritet: { verdi: "Høy", kilde: "regelbasert" } },
      økter: [],
    });
  });

  it("reserve erstatter gamle ubesvarte forslag og beholder øktene", () => {
    const økter = [{ id: "f1", dato: "2026-11-04", start: "09:00", slutt: "10:00" }];
    const gamle = {
      felt: {
        etikett: { verdi: "Jobb" as const, kilde: "ki" as const },
        sammendrag: { verdi: "Gammelt", kilde: "ki" as const },
      },
      økter,
    };
    const d = dokument([oppgave({ tekst: "Hei", ventendeKall: VENTER, forslag: gamle })]);
    expect(motta(d, "o1", "k1", KALL, RESERVE).oppgaver[0].forslag).toEqual({
      felt: { prioritet: { verdi: "Middels", kilde: "regelbasert" } },
      økter,
    });
  });

  it("reserve gir bare forslag for feltene kallet ba om", () => {
    const d = dokument([oppgave({ tekst: "Betale husleie", ventendeKall: VENTER })]);
    const bareSammendrag: SendtKall = { type: "forslag", ønsker: { felt: ["sammendrag"], økter: false }, utdrag: UTDRAG };
    expect(motta(d, "o1", "k1", bareSammendrag, RESERVE).oppgaver[0].forslag).toBeNull();
    const barePrioritet: SendtKall = { type: "forslag", ønsker: { felt: ["prioritet"], økter: false }, utdrag: UTDRAG };
    expect(motta(d, "o1", "k1", barePrioritet, RESERVE).oppgaver[0].forslag?.felt).toEqual({
      prioritet: { verdi: "Høy", kilde: "regelbasert" },
    });
  });

  it("nyTid gir aldri reserveforslag (FR-19, AD-8)", () => {
    const d = dokument([oppgave({ tekst: "Betale husleie", ventendeKall: { id: "k1", type: "nyTid" } })]);
    const forkastet: KiSvar = { ...OK, felt: {}, forkastet: ["etikett", "prioritet"] };
    for (const svar of [RESERVE, forkastet]) {
      expect(motta(d, "o1", "k1", { type: "nyTid", utdrag: UTDRAG }, svar).oppgaver[0]).toMatchObject({
        forslag: null,
        ventendeKall: null,
      });
    }
  });

  it("rører ikke andre oppgaver", () => {
    const annen = oppgave({ id: "o2", ventendeKall: { id: "k2", type: "forslag" } });
    const d = dokument([oppgave({ ventendeKall: VENTER }), annen]);
    expect(motta(d, "o1", "k1", KALL, OK).oppgaver[1]).toBe(annen);
    expect(motta(d, "o1", "k1", KALL, RESERVE).oppgaver[1]).toBe(annen);
  });

  it("oppgaven slettet: samme dokument", () => {
    const d = dokument([]);
    expect(motta(d, "o1", "k1", KALL, OK)).toBe(d);
    expect(motta(d, "o1", "k1", KALL, RESERVE)).toBe(d);
  });

  it("nyere kall eller ingen ventende kall: samme dokument", () => {
    const nyere = dokument([oppgave({ ventendeKall: { id: "k2", type: "forslag" } })]);
    expect(motta(nyere, "o1", "k1", KALL, OK)).toBe(nyere);
    expect(motta(nyere, "o1", "k1", KALL, RESERVE)).toBe(nyere);
    const ingen = dokument([oppgave()]);
    expect(motta(ingen, "o1", "k1", KALL, OK)).toBe(ingen);
    expect(motta(ingen, "o1", "k1", KALL, RESERVE)).toBe(ingen);
  });

  it("🔒 eller KI av etter start: ingen forslag, heller ikke reserve, men ventendeKall blir null (beslutning 3)", () => {
    const gamle = { felt: { sammendrag: { verdi: "Gammelt", kilde: "ki" as const } }, økter: [] };
    const låst = dokument([
      oppgave({ tekst: "Betale husleie", ventendeKall: VENTER, skjultForKi: true, forslag: gamle }),
    ]);
    const av = dokument([oppgave({ tekst: "Betale husleie", ventendeKall: VENTER })], KI_AV);
    const forkastet: KiSvar = { ...OK, felt: {}, forkastet: ["etikett", "prioritet"] };
    for (const svar of [OK, RESERVE, forkastet]) {
      expect(motta(låst, "o1", "k1", KALL, svar).oppgaver[0]).toEqual({ ...låst.oppgaver[0], ventendeKall: null });
      expect(motta(av, "o1", "k1", KALL, svar).oppgaver[0]).toEqual({ ...av.oppgaver[0], ventendeKall: null });
    }
    // Feil id gir fortsatt samme dokument.
    expect(motta(av, "o1", "annen", KALL, OK)).toBe(av);
  });
});

describe("mottaKiSvar: økter (6.5)", () => {
  const VENTER = { id: "k1", type: "forslag" as const };
  const MED_ØKTER: SendtKall = { type: "forslag", ønsker: { felt: ["etikett", "prioritet", "sammendrag"], økter: true }, utdrag: UTDRAG };
  const ØKTER = [
    { dato: "2026-11-04", start: "09:00", slutt: "11:00" },
    { dato: "2026-11-05", start: "10:00", slutt: "12:00" },
  ];
  const SVAR: KiSvar = { type: "ok", felt: { etikett: "Skole", prioritet: "Høy", sammendrag: "Skriv" }, økter: ØKTER, forkastet: [] };

  it("lagrer øktene i forslag.økter med nye id-er fra nyId", () => {
    const d = dokument([oppgave({ ventendeKall: VENTER })]);
    const ny = mottaKiSvar(d, "o1", "k1", MED_ØKTER, SVAR, teller()).oppgaver[0];
    expect(ny.forslag?.økter).toEqual([
      { id: "id1", ...ØKTER[0] },
      { id: "id2", ...ØKTER[1] },
    ]);
    expect(ny.forslag?.felt.etikett).toEqual({ verdi: "Skole", kilde: "ki" });
    expect(ny.ventendeKall).toBeNull();
  });

  it("bare økter ønsket: forslag med bare økter", () => {
    const d = dokument([oppgave({ ventendeKall: VENTER })]);
    const kall: SendtKall = { ...MED_ØKTER, ønsker: { felt: [], økter: true } };
    const svar: KiSvar = { type: "ok", felt: {}, økter: ØKTER.slice(0, 1), forkastet: [] };
    expect(mottaKiSvar(d, "o1", "k1", kall, svar, teller()).oppgaver[0].forslag).toEqual({
      felt: {},
      økter: [{ id: "id1", ...ØKTER[0] }],
    });
  });

  it("frist endret under kallet: øktene forkastes, feltene brukes", () => {
    const d = dokument([oppgave({ frist: "2026-11-20", ventendeKall: VENTER })]);
    const ny = mottaKiSvar(d, "o1", "k1", MED_ØKTER, SVAR, teller()).oppgaver[0];
    expect(ny.forslag?.økter).toEqual([]);
    expect(ny.forslag?.felt.prioritet).toEqual({ verdi: "Høy", kilde: "ki" });
  });

  it("økt lagt til under kallet: ingen øktforslag, feltene brukes", () => {
    const økt: Økt = {
      id: "ø1",
      oppgaveId: "o1",
      dato: "2026-11-06",
      start: "12:00",
      slutt: "13:00",
      kilde: "manuell",
      avhuket: null,
      createdAt: "2026-11-03T08:00:00.000Z",
    };
    const d = dokument([oppgave({ ventendeKall: VENTER })], { økter: [økt] });
    const nyId = vi.fn(teller());
    const ny = mottaKiSvar(d, "o1", "k1", MED_ØKTER, SVAR, nyId).oppgaver[0];
    expect(ny.forslag?.økter).toEqual([]);
    expect(ny.forslag?.felt.etikett).toEqual({ verdi: "Skole", kilde: "ki" });
    expect(nyId).not.toHaveBeenCalled();
  });

  it("frist fjernet under kallet og bare økter ønsket: forslag null", () => {
    const d = dokument([oppgave({ frist: null, ventendeKall: VENTER })]);
    const kall: SendtKall = { ...MED_ØKTER, ønsker: { felt: [], økter: true } };
    const svar: KiSvar = { type: "ok", felt: {}, økter: ØKTER, forkastet: [] };
    expect(mottaKiSvar(d, "o1", "k1", kall, svar, teller()).oppgaver[0]).toMatchObject({
      forslag: null,
      ventendeKall: null,
    });
  });

  it("reserve på et kall med økter: ingen økter, felt etter RESERVETABELL", () => {
    const d = dokument([oppgave({ tekst: "Betale husleie", ventendeKall: VENTER })]);
    const nyId = vi.fn(teller());
    const ny = mottaKiSvar(d, "o1", "k1", MED_ØKTER, { type: "reserve", årsak: "tidsavbrudd" }, nyId).oppgaver[0];
    expect(ny.forslag).toEqual({
      felt: { etikett: { verdi: "Privat", kilde: "regelbasert" }, prioritet: { verdi: "Høy", kilde: "regelbasert" } },
      økter: [],
    });
    expect(nyId).not.toHaveBeenCalled();
  });

  it("reserve på et kall med bare økter: forslag null", () => {
    const d = dokument([oppgave({ tekst: "Betale husleie", ventendeKall: VENTER })]);
    const kall: SendtKall = { ...MED_ØKTER, ønsker: { felt: [], økter: true } };
    expect(mottaKiSvar(d, "o1", "k1", kall, { type: "reserve", årsak: "tomt" }, teller()).oppgaver[0].forslag).toBeNull();
  });

  it("økter i svaret uten ønsker.økter brukes ikke, og eksisterende øktforslag står", () => {
    const gamle = [{ id: "f1", dato: "2026-11-06", start: "09:00", slutt: "10:00" }];
    const d = dokument([oppgave({ ventendeKall: VENTER, forslag: { felt: {}, økter: gamle } })]);
    const kall: SendtKall = { ...MED_ØKTER, ønsker: { felt: ["etikett", "prioritet", "sammendrag"], økter: false } };
    expect(mottaKiSvar(d, "o1", "k1", kall, SVAR, teller()).oppgaver[0].forslag?.økter).toEqual(gamle);
  });

  it("🔒 etter start: ingen øktforslag", () => {
    const d = dokument([oppgave({ ventendeKall: VENTER, skjultForKi: true })]);
    expect(mottaKiSvar(d, "o1", "k1", MED_ØKTER, SVAR, teller()).oppgaver[0].forslag).toBeNull();
  });
});

describe("utenVentendeKall", () => {
  it("setter ventendeKall til null på alle oppgaver og beholder resten", () => {
    const uten = oppgave({ id: "o2" });
    const d = dokument([oppgave({ ventendeKall: { id: "k1", type: "nyTid" } }), uten]);
    const ny = utenVentendeKall(d);
    expect(ny.oppgaver[0]).toEqual({ ...d.oppgaver[0], ventendeKall: null });
    expect(ny.oppgaver[1]).toBe(uten);
  });

  it("gir samme dokument når ingenting venter", () => {
    const d = dokument([oppgave()]);
    expect(utenVentendeKall(d)).toBe(d);
  });
});
