import { describe, expect, it } from "vitest";
import { forespørselSkjema, type KiSvar } from "@/kjerne/ki-kontrakt";
import {
  kanSpørreOmØkter,
  mottaKiSvar,
  utenVentendeKall,
  ønskerVedLagring,
} from "@/kjerne/ki-trigger";
import { type Kall, nøkkelordforslag, ÅRSAKER } from "@/kjerne/reserve";
import type { Dokument, Oppgave } from "@/kjerne/skjema";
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

function dokument(oppgaver: Oppgave[] = [oppgave()], endring: Partial<Dokument> = {}): Dokument {
  return { ...fulltDokument(), oppgaver, ...endring };
}

const KI_AV: Partial<Dokument> = {
  samtykke: { svar: "nei", tidspunkt: "2026-11-01T10:00:00.000Z", tekstversjon: 1 },
};

describe("ønskerVedLagring", () => {
  it("ny oppgave: ett kall med alle tre felt og uten økter", () => {
    const ny = oppgave();
    const f = ønskerVedLagring(null, ny, dokument(), NÅ);
    expect(f).toMatchObject({ type: "forslag", ønsker: { felt: ALLE, økter: false } });
    expect(f!.type === "forslag" && f!.utdrag.oppgave.tekst).toBe("Lever rapport");
    expect(forespørselSkjema.safeParse(f).success).toBe(true);
  });

  it("endret tekst gir alle tre felt", () => {
    const f = ønskerVedLagring(oppgave(), oppgave({ tekst: "Lever rapport nå" }), dokument(), NÅ);
    expect(f).toMatchObject({ ønsker: { felt: ALLE, økter: false } });
  });

  it("tekst som bare skiller seg i mellomrom regnes som uendret", () => {
    expect(ønskerVedLagring(oppgave({ tekst: " Lever rapport " }), oppgave(), dokument(), NÅ)).toBeNull();
  });

  it("bare endret frist gir ingen kall", () => {
    expect(ønskerVedLagring(oppgave(), oppgave({ frist: "2026-11-20" }), dokument(), NÅ)).toBeNull();
    expect(ønskerVedLagring(oppgave(), oppgave({ frist: null }), dokument(), NÅ)).toBeNull();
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

  it("tekst og frist endret gir ett kall med alle tre felt", () => {
    const f = ønskerVedLagring(oppgave(), oppgave({ tekst: "Ny", frist: "2026-11-20" }), dokument(), NÅ);
    expect(f).toMatchObject({ ønsker: { felt: ALLE, økter: false } });
  });

  it("KI av, 🔒 eller fullført gir ingen kall", () => {
    expect(ønskerVedLagring(null, oppgave(), dokument([], KI_AV), NÅ)).toBeNull();
    expect(ønskerVedLagring(null, oppgave(), dokument([], { samtykke: null }), NÅ)).toBeNull();
    expect(ønskerVedLagring(null, oppgave({ skjultForKi: true }), dokument(), NÅ)).toBeNull();
    expect(
      ønskerVedLagring(oppgave(), oppgave({ tekst: "Ny", fullført: "2026-11-02T10:00:00.000Z" }), dokument(), NÅ),
    ).toBeNull();
  });

  it("frist passert: kall med alle tre felt og ønsker.økter false", () => {
    const f = ønskerVedLagring(oppgave({ frist: "2026-11-01" }), oppgave({ frist: "2026-11-01", tekst: "Ny" }), dokument(), NÅ);
    expect(f).toMatchObject({ ønsker: { felt: ALLE, økter: false } });
    expect(kanSpørreOmØkter("2026-11-01", NÅ)).toBe(false);
  });

  it("sender bare utdraget uten kalender", () => {
    const f = ønskerVedLagring(null, oppgave(), dokument(), NÅ);
    expect(f!.utdrag).not.toHaveProperty("periode");
    expect(f!.utdrag).not.toHaveProperty("hendelser");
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
  const KALL: Kall = { type: "forslag", ønsker: { felt: ["etikett", "prioritet", "sammendrag"], økter: false } };

  it("svar som stemmer: forslag.felt med kilde ki og ventendeKall null", () => {
    const d = dokument([oppgave({ ventendeKall: VENTER })]);
    const ny = mottaKiSvar(d, "o1", "k1", KALL, OK);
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
    const ny = mottaKiSvar(d, "o1", "k1", KALL, svar);
    // Aldri sammendrag fra reserveløsningen (FR-17).
    expect(ny.oppgaver[0].forslag).toEqual({
      felt: { etikett: { verdi: "Jobb", kilde: "ki" }, prioritet: { verdi: "Middels", kilde: "regelbasert" } },
      økter,
    });
  });

  it("ok uten verdier, bare sammendrag forkastet og uten økter gir forslag null", () => {
    const d = dokument([oppgave({ ventendeKall: VENTER })]);
    const svar: KiSvar = { ...OK, felt: {}, forkastet: ["sammendrag"] };
    expect(mottaKiSvar(d, "o1", "k1", KALL, svar).oppgaver[0]).toMatchObject({ forslag: null, ventendeKall: null });
  });

  it("forkastet etikett: prioritet Høy (ki) og etikett fra nøkkelordene (regelbasert)", () => {
    const d = dokument([oppgave({ tekst: "Lever oblig i statistikk i morgen", ventendeKall: VENTER })]);
    const svar: KiSvar = { ...OK, felt: { prioritet: "Høy", sammendrag: "Lever obligen" }, forkastet: ["etikett"] };
    expect(mottaKiSvar(d, "o1", "k1", KALL, svar).oppgaver[0].forslag?.felt).toEqual({
      etikett: { verdi: "Skole", kilde: "regelbasert" },
      prioritet: { verdi: "Høy", kilde: "ki" },
      sammendrag: { verdi: "Lever obligen", kilde: "ki" },
    });
  });

  it("felt med både verdi og i forkastet (bryter kontrakten): KI-verdien vinner", () => {
    const d = dokument([oppgave({ tekst: "Lever oblig i statistikk i morgen", ventendeKall: VENTER })]);
    const svar: KiSvar = { ...OK, felt: { etikett: "Jobb" }, forkastet: ["etikett"] };
    expect(mottaKiSvar(d, "o1", "k1", KALL, svar).oppgaver[0].forslag?.felt.etikett).toEqual({
      verdi: "Jobb",
      kilde: "ki",
    });
  });

  it("forkastet etikett uten treff på nøkkelord: ingen etikett", () => {
    const d = dokument([oppgave({ tekst: "Hei", ventendeKall: VENTER })]);
    const svar: KiSvar = { ...OK, felt: { prioritet: "Høy" }, forkastet: ["etikett"] };
    expect(mottaKiSvar(d, "o1", "k1", KALL, svar).oppgaver[0].forslag?.felt).toEqual({
      prioritet: { verdi: "Høy", kilde: "ki" },
    });
  });

  it("reserve med treff: etikett og prioritet fra nøkkelordene, begge regelbasert, ingen sammendrag", () => {
    const tekst = "Lever oblig i statistikk i morgen";
    const d = dokument([oppgave({ tekst, ventendeKall: VENTER })]);
    const ny = mottaKiSvar(d, "o1", "k1", KALL, RESERVE).oppgaver[0];
    expect(ny.ventendeKall).toBeNull();
    expect(ny.forslag).toEqual({ felt: nøkkelordforslag(tekst), økter: [] });
    expect(ny.forslag?.felt.etikett).toEqual({ verdi: "Skole", kilde: "regelbasert" });
    expect(ny.forslag?.felt.prioritet?.kilde).toBe("regelbasert");
    expect(ny.forslag?.felt.sammendrag).toBeUndefined();
  });

  it("reserve uten nøkkelord: bare prioritet Middels", () => {
    const d = dokument([oppgave({ tekst: "Hei", ventendeKall: VENTER })]);
    const svar: KiSvar = { type: "reserve", årsak: "tomt" };
    expect(mottaKiSvar(d, "o1", "k1", KALL, svar).oppgaver[0].forslag).toEqual({
      felt: { prioritet: { verdi: "Middels", kilde: "regelbasert" } },
      økter: [],
    });
  });

  it.each(ÅRSAKER)("reserve med årsak %s gir samme reserveforslag", (årsak) => {
    const d = dokument([oppgave({ tekst: "Betale husleie", ventendeKall: VENTER })]);
    expect(mottaKiSvar(d, "o1", "k1", KALL, { type: "reserve", årsak }).oppgaver[0].forslag).toEqual({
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
    expect(mottaKiSvar(d, "o1", "k1", KALL, RESERVE).oppgaver[0].forslag).toEqual({
      felt: { prioritet: { verdi: "Middels", kilde: "regelbasert" } },
      økter,
    });
  });

  it("reserve gir bare forslag for feltene kallet ba om", () => {
    const d = dokument([oppgave({ tekst: "Betale husleie", ventendeKall: VENTER })]);
    const bareSammendrag: Kall = { type: "forslag", ønsker: { felt: ["sammendrag"], økter: false } };
    expect(mottaKiSvar(d, "o1", "k1", bareSammendrag, RESERVE).oppgaver[0].forslag).toBeNull();
    const barePrioritet: Kall = { type: "forslag", ønsker: { felt: ["prioritet"], økter: false } };
    expect(mottaKiSvar(d, "o1", "k1", barePrioritet, RESERVE).oppgaver[0].forslag?.felt).toEqual({
      prioritet: { verdi: "Høy", kilde: "regelbasert" },
    });
  });

  it("nyTid gir aldri reserveforslag (FR-19, AD-8)", () => {
    const d = dokument([oppgave({ tekst: "Betale husleie", ventendeKall: { id: "k1", type: "nyTid" } })]);
    const forkastet: KiSvar = { ...OK, felt: {}, forkastet: ["etikett", "prioritet"] };
    for (const svar of [RESERVE, forkastet]) {
      expect(mottaKiSvar(d, "o1", "k1", { type: "nyTid" }, svar).oppgaver[0]).toMatchObject({
        forslag: null,
        ventendeKall: null,
      });
    }
  });

  it("rører ikke andre oppgaver", () => {
    const annen = oppgave({ id: "o2", ventendeKall: { id: "k2", type: "forslag" } });
    const d = dokument([oppgave({ ventendeKall: VENTER }), annen]);
    expect(mottaKiSvar(d, "o1", "k1", KALL, OK).oppgaver[1]).toBe(annen);
    expect(mottaKiSvar(d, "o1", "k1", KALL, RESERVE).oppgaver[1]).toBe(annen);
  });

  it("oppgaven slettet: samme dokument", () => {
    const d = dokument([]);
    expect(mottaKiSvar(d, "o1", "k1", KALL, OK)).toBe(d);
    expect(mottaKiSvar(d, "o1", "k1", KALL, RESERVE)).toBe(d);
  });

  it("nyere kall eller ingen ventende kall: samme dokument", () => {
    const nyere = dokument([oppgave({ ventendeKall: { id: "k2", type: "forslag" } })]);
    expect(mottaKiSvar(nyere, "o1", "k1", KALL, OK)).toBe(nyere);
    expect(mottaKiSvar(nyere, "o1", "k1", KALL, RESERVE)).toBe(nyere);
    const ingen = dokument([oppgave()]);
    expect(mottaKiSvar(ingen, "o1", "k1", KALL, OK)).toBe(ingen);
    expect(mottaKiSvar(ingen, "o1", "k1", KALL, RESERVE)).toBe(ingen);
  });

  it("🔒 eller KI av etter start: ingen forslag, heller ikke reserve, men ventendeKall blir null (beslutning 3)", () => {
    const gamle = { felt: { sammendrag: { verdi: "Gammelt", kilde: "ki" as const } }, økter: [] };
    const låst = dokument([
      oppgave({ tekst: "Betale husleie", ventendeKall: VENTER, skjultForKi: true, forslag: gamle }),
    ]);
    const av = dokument([oppgave({ tekst: "Betale husleie", ventendeKall: VENTER })], KI_AV);
    const forkastet: KiSvar = { ...OK, felt: {}, forkastet: ["etikett", "prioritet"] };
    for (const svar of [OK, RESERVE, forkastet]) {
      expect(mottaKiSvar(låst, "o1", "k1", KALL, svar).oppgaver[0]).toEqual({ ...låst.oppgaver[0], ventendeKall: null });
      expect(mottaKiSvar(av, "o1", "k1", KALL, svar).oppgaver[0]).toEqual({ ...av.oppgaver[0], ventendeKall: null });
    }
    // Feil id gir fortsatt samme dokument.
    expect(mottaKiSvar(av, "o1", "annen", KALL, OK)).toBe(av);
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
