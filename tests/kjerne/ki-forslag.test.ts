import { describe, expect, it } from "vitest";
import {
  annonsering,
  besvarFelt,
  forslagsrader,
  godtaAlle,
  godtaFelt,
  kiBoks,
  radtekst,
  utenForslagForEndredeFelt,
  visPrikk,
  visReservelinje,
} from "@/kjerne/ki-forslag";
import type { Dokument, Oppgave } from "@/kjerne/skjema";
import { fulltDokument } from "./fikstur";

const KI_PÅ: Dokument["samtykke"] = { svar: "ja", tidspunkt: "2026-11-01T10:00:00.000Z", tekstversjon: 1 };
const KI_AV: Dokument["samtykke"] = { svar: "nei", tidspunkt: "2026-11-01T10:00:00.000Z", tekstversjon: 1 };

const TRE: NonNullable<Oppgave["forslag"]> = {
  felt: {
    etikett: { verdi: "Skole", kilde: "ki" },
    prioritet: { verdi: "Høy", kilde: "ki" },
    sammendrag: { verdi: "Les kapittel 3", kilde: "ki" },
  },
  økter: [],
};

function oppgave(endring: Partial<Oppgave> = {}): Oppgave {
  return {
    ...fulltDokument().oppgaver[0],
    id: "o1",
    tekst: "Les kapittel 3",
    etikett: null,
    prioritet: "Middels",
    sammendrag: null,
    skjultForKi: false,
    fullført: null,
    forslag: TRE,
    ventendeKall: null,
    ...endring,
  };
}

function dokument(oppgaver: Oppgave[] = [oppgave()], samtykke: Dokument["samtykke"] = KI_PÅ): Dokument {
  return { ...fulltDokument(), samtykke, oppgaver };
}

const første = (d: Dokument) => d.oppgaver[0];

describe("kiBoks og visPrikk", () => {
  it("venter: skeleton, ingen rader, ingen prikk", () => {
    const o = oppgave({ forslag: null, ventendeKall: { id: "k", type: "forslag" } });
    expect(kiBoks(o, dokument([o]))).toEqual({ skeleton: true, rader: [] });
    expect(visPrikk(o, dokument([o]))).toBe(false);
  });

  it("et nyTid-kall gir ingen skeleton", () => {
    const o = oppgave({ forslag: null, ventendeKall: { id: "k", type: "nyTid" } });
    expect(kiBoks(o, dokument([o])).skeleton).toBe(false);
  });

  it("forslag kommer: tre rader i fast rekkefølge, prikk og «3 KI-forslag klare»", () => {
    const o = oppgave({
      forslag: {
        felt: { sammendrag: TRE.felt.sammendrag, prioritet: TRE.felt.prioritet, etikett: TRE.felt.etikett },
        økter: [],
      },
    });
    const { skeleton, rader } = kiBoks(o, dokument([o]));
    expect(skeleton).toBe(false);
    expect(rader).toEqual([
      { felt: "etikett", verdi: "Skole", nå: null, kilde: "ki" },
      { felt: "prioritet", verdi: "Høy", nå: null, kilde: "ki" },
      { felt: "sammendrag", verdi: "Les kapittel 3", nå: null, kilde: "ki" },
    ]);
    expect(visPrikk(o, dokument([o]))).toBe(true);
    expect(annonsering(rader.length)).toBe("3 KI-forslag klare");
  });

  it("forslag uten felt (bare økter) gir ingen rader og ingen prikk", () => {
    const o = oppgave({ forslag: { felt: {}, økter: [{ id: "ø", dato: "2026-11-05", start: "08:00", slutt: "10:00" }] } });
    expect(kiBoks(o, dokument([o])).rader).toEqual([]);
    expect(visPrikk(o, dokument([o]))).toBe(false);
  });

  it.each([
    ["KI av", oppgave(), KI_AV],
    ["ikke svart", oppgave(), null],
    ["🔒", oppgave({ skjultForKi: true }), KI_PÅ],
    ["gammel samtykkeversjon", oppgave(), { ...KI_PÅ!, tekstversjon: 0 }],
  ] as const)("%s: ingen boks, skeleton eller prikk, og forslaget står", (_, o, samtykke) => {
    const venter = { ...o, ventendeKall: { id: "k", type: "forslag" as const } };
    const d = dokument([venter], samtykke);
    expect(kiBoks(venter, d)).toEqual({ skeleton: false, rader: [] });
    expect(visPrikk(venter, d)).toBe(false);
    expect(venter.forslag).toEqual(TRE);
  });

  it("omlasting: lagrede ubesvarte forslag gir boks og prikk, og oppgaven har standardverdiene (FR-12)", () => {
    const lest: Dokument = JSON.parse(JSON.stringify(dokument()));
    const o = første(lest);
    expect(o).toMatchObject({ etikett: null, prioritet: "Middels", sammendrag: null });
    expect(kiBoks(o, lest).rader).toHaveLength(3);
    expect(visPrikk(o, lest)).toBe(true);
  });
});

describe("«(nå: …)» (beslutning 2)", () => {
  it("prioritet Lav, forslag Høy: «Prioritet: Høy (nå: Lav)»", () => {
    const [, rad] = forslagsrader(oppgave({ prioritet: "Lav" }));
    expect(rad).toEqual({ felt: "prioritet", verdi: "Høy", nå: "Lav", kilde: "ki" });
    expect(radtekst(rad)).toBe("Prioritet: Høy (nå: Lav)");
  });

  it("prioritet Middels (standard), forslag Høy: «Prioritet: Høy»", () => {
    const [, rad] = forslagsrader(oppgave());
    expect(radtekst(rad)).toBe("Prioritet: Høy");
  });

  it("verdi lik forslaget gir ingen «(nå: …)»", () => {
    const rader = forslagsrader(oppgave({ etikett: "Skole", prioritet: "Høy", sammendrag: "Les kapittel 3" }));
    expect(rader.map((r) => r.nå)).toEqual([null, null, null]);
  });

  it("satt etikett og sammendrag som er ulike forslaget, vises", () => {
    const rader = forslagsrader(oppgave({ etikett: "Jobb", sammendrag: "Gammelt" }));
    expect(rader.map(radtekst)).toEqual([
      "Etikett: Skole (nå: Jobb)",
      "Prioritet: Høy",
      "Sammendrag: Les kapittel 3 (nå: Gammelt)",
    ]);
  });
});

describe("godtaFelt, godtaAlle og besvarFelt", () => {
  it("godta ett: verdien settes, raden er borte, to rader igjen", () => {
    const d = godtaFelt(dokument(), "o1", "etikett");
    expect(første(d).etikett).toBe("Skole");
    expect(første(d).forslag).toEqual({ felt: { prioritet: TRE.felt.prioritet, sammendrag: TRE.felt.sammendrag }, økter: [] });
    expect(kiBoks(første(d), d).rader.map((r) => r.felt)).toEqual(["prioritet", "sammendrag"]);
  });

  it("godta siste: forslag er null, ingen boks og ingen prikk", () => {
    let d = godtaFelt(dokument(), "o1", "etikett");
    d = godtaFelt(d, "o1", "prioritet");
    d = godtaFelt(d, "o1", "sammendrag");
    expect(første(d)).toMatchObject({ etikett: "Skole", prioritet: "Høy", sammendrag: "Les kapittel 3", forslag: null });
    expect(kiBoks(første(d), d).rader).toEqual([]);
    expect(visPrikk(første(d), d)).toBe(false);
  });

  it("godta alle: alle tre verdiene settes og forslag er null", () => {
    const d = godtaAlle(dokument(), "o1");
    expect(første(d)).toMatchObject({ etikett: "Skole", prioritet: "Høy", sammendrag: "Les kapittel 3", forslag: null });
  });

  it("godta alle med bare noen felt setter bare dem", () => {
    const o = oppgave({ etikett: "Jobb", forslag: { felt: { prioritet: TRE.felt.prioritet }, økter: [] } });
    const d = godtaAlle(dokument([o]), "o1");
    expect(første(d)).toMatchObject({ etikett: "Jobb", prioritet: "Høy", forslag: null });
  });

  it("øktforslag blir liggende når feltene er besvart (AD-12)", () => {
    const økter = [{ id: "ø", dato: "2026-11-05", start: "08:00", slutt: "10:00" }];
    const d = godtaAlle(dokument([oppgave({ forslag: { ...TRE, økter } })]), "o1");
    expect(første(d).forslag).toEqual({ felt: {}, økter });
  });

  it("Endre lagret (besvarFelt): verdien endres ikke, prioritetsraden er borte, de andre står", () => {
    const o = oppgave({ prioritet: "Lav" });
    const d = besvarFelt(dokument([o]), "o1", "prioritet");
    expect(første(d).prioritet).toBe("Lav");
    expect(forslagsrader(første(d)).map((r) => r.felt)).toEqual(["etikett", "sammendrag"]);
  });

  it("besvarFelt på siste felt gir forslag null", () => {
    const o = oppgave({ forslag: { felt: { sammendrag: TRE.felt.sammendrag }, økter: [] } });
    expect(første(besvarFelt(dokument([o]), "o1", "sammendrag")).forslag).toBeNull();
  });

  it("andre oppgaver og resten av oppgaven røres ikke", () => {
    const annen = oppgave({ id: "o2", tekst: "Annen" });
    const før = dokument([oppgave(), annen]);
    const d = godtaFelt(før, "o1", "prioritet");
    expect(d.oppgaver[1]).toBe(annen);
    expect(første(d)).toEqual({ ...første(før), prioritet: "Høy", forslag: første(d).forslag });
  });

  it("ukjent oppgave, felt uten forslag eller ingen forslag gir samme dokument", () => {
    const d = dokument();
    expect(godtaFelt(d, "finnes-ikke", "etikett")).toBe(d);
    expect(godtaAlle(d, "finnes-ikke")).toBe(d);
    expect(besvarFelt(d, "finnes-ikke", "etikett")).toBe(d);
    const uten = dokument([oppgave({ forslag: { felt: { etikett: TRE.felt.etikett }, økter: [] } })]);
    expect(godtaFelt(uten, "o1", "prioritet")).toBe(uten);
    const ingen = dokument([oppgave({ forslag: null })]);
    expect(godtaAlle(ingen, "o1")).toBe(ingen);
  });

  it("endrer ikke dokumentet de får", () => {
    const d = dokument();
    const kopi = structuredClone(d);
    godtaAlle(d, "o1");
    besvarFelt(d, "o1", "etikett");
    expect(d).toEqual(kopi);
  });
});

describe("utenForslagForEndredeFelt (vanlig Endre, bugfiks 2026-12-01)", () => {
  it("endret etikett fjerner bare etikettforslaget", () => {
    const gammel = oppgave();
    const ny = utenForslagForEndredeFelt(gammel, { ...gammel, etikett: "Jobb" });
    expect(ny.etikett).toBe("Jobb");
    expect(ny.forslag).toEqual({ felt: { prioritet: TRE.felt.prioritet, sammendrag: TRE.felt.sammendrag }, økter: [] });
  });

  it("endret prioritet og sammendrag fjerner begge, og etikettforslaget står", () => {
    const gammel = oppgave();
    const ny = utenForslagForEndredeFelt(gammel, { ...gammel, prioritet: "Lav", sammendrag: "Eget" });
    expect(ny.forslag).toEqual({ felt: { etikett: TRE.felt.etikett }, økter: [] });
  });

  it("fjernet sammendrag (til null) teller som endret", () => {
    const gammel = oppgave({ sammendrag: "Gammelt" });
    expect(utenForslagForEndredeFelt(gammel, { ...gammel, sammendrag: null }).forslag?.felt.sammendrag).toBeUndefined();
  });

  it("verdi lik forslaget teller også som endret, og forslaget fjernes", () => {
    const gammel = oppgave();
    expect(utenForslagForEndredeFelt(gammel, { ...gammel, etikett: "Skole" }).forslag?.felt.etikett).toBeUndefined();
  });

  it("alle tre endret uten øktforslag gir forslag null", () => {
    const gammel = oppgave();
    const ny = utenForslagForEndredeFelt(gammel, { ...gammel, etikett: "Jobb", prioritet: "Lav", sammendrag: "Eget" });
    expect(ny.forslag).toBeNull();
  });

  it("øktforslag blir stående når alle feltforslagene er fjernet", () => {
    const økter = [{ id: "ø", dato: "2026-11-05", start: "08:00", slutt: "10:00" }];
    const gammel = oppgave({ forslag: { ...TRE, økter } });
    const ny = utenForslagForEndredeFelt(gammel, { ...gammel, etikett: "Jobb", prioritet: "Lav", sammendrag: "Eget" });
    expect(ny.forslag).toEqual({ felt: {}, økter });
  });

  it("endret tekst, frist eller notater rører ikke forslagene, og gir samme objekt", () => {
    const gammel = oppgave();
    const endret = { ...gammel, tekst: "Ny tekst", frist: "2026-12-18", notater: "Notat" };
    expect(utenForslagForEndredeFelt(gammel, endret)).toBe(endret);
  });

  it("endret felt uten forslag, eller ingen forslag, gir samme objekt", () => {
    const gammel = oppgave({ forslag: { felt: { etikett: TRE.felt.etikett }, økter: [] } });
    const endret = { ...gammel, prioritet: "Lav" as const };
    expect(utenForslagForEndredeFelt(gammel, endret)).toBe(endret);
    const uten = oppgave({ forslag: null });
    const endretUten = { ...uten, etikett: "Jobb" as const };
    expect(utenForslagForEndredeFelt(uten, endretUten)).toBe(endretUten);
  });

  it("endrer ikke oppgavene den får", () => {
    const gammel = oppgave();
    const ny = { ...gammel, etikett: "Jobb" as const };
    const kopi = structuredClone(ny);
    utenForslagForEndredeFelt(gammel, ny);
    expect(ny).toEqual(kopi);
  });
});

describe("regelbaserte rader (4.7)", () => {
  const RESERVE: NonNullable<Oppgave["forslag"]> = {
    felt: {
      etikett: { verdi: "Skole", kilde: "regelbasert" },
      prioritet: { verdi: "Middels", kilde: "regelbasert" },
    },
    økter: [],
  };

  it("bare reserve: hver rad er regelbasert, reservelinjen vises, prikk og annonsering som for KI", () => {
    const o = oppgave({ forslag: RESERVE });
    const { rader } = kiBoks(o, dokument([o]));
    expect(rader).toEqual([
      { felt: "etikett", verdi: "Skole", nå: null, kilde: "regelbasert" },
      { felt: "prioritet", verdi: "Middels", nå: null, kilde: "regelbasert" },
    ]);
    expect(visReservelinje(rader)).toBe(true);
    expect(visPrikk(o, dokument([o]))).toBe(true);
    expect(annonsering(rader.length)).toBe("2 KI-forslag klare");
    expect(rader.map(radtekst)).toEqual(["Etikett: Skole", "Prioritet: Middels"]);
  });

  it("blandet: merket bare på etikettraden, ingen reservelinje (beslutning B)", () => {
    const o = oppgave({
      forslag: { felt: { etikett: RESERVE.felt.etikett, prioritet: { verdi: "Høy", kilde: "ki" } }, økter: [] },
    });
    const { rader } = kiBoks(o, dokument([o]));
    expect(rader.map((r) => [r.felt, r.kilde])).toEqual([
      ["etikett", "regelbasert"],
      ["prioritet", "ki"],
    ]);
    expect(visReservelinje(rader)).toBe(false);
  });

  it("bare KI eller ingen rader: ingen reservelinje", () => {
    expect(visReservelinje(forslagsrader(oppgave()))).toBe(false);
    expect(visReservelinje([])).toBe(false);
  });

  it("«(nå: …)» virker også for regelbaserte rader", () => {
    const [rad] = forslagsrader(oppgave({ etikett: "Jobb", forslag: RESERVE }));
    expect(radtekst(rad)).toBe("Etikett: Skole (nå: Jobb)");
  });

  it("Godta på en regelbasert rad: verdien settes og raden forsvinner, som for KI", () => {
    const d = godtaFelt(dokument([oppgave({ forslag: RESERVE })]), "o1", "etikett");
    expect(første(d).etikett).toBe("Skole");
    expect(forslagsrader(første(d))).toEqual([{ felt: "prioritet", verdi: "Middels", nå: null, kilde: "regelbasert" }]);
    const alle = godtaAlle(dokument([oppgave({ forslag: RESERVE })]), "o1");
    expect(første(alle)).toMatchObject({ etikett: "Skole", prioritet: "Middels", forslag: null });
  });

  it("KI av eller 🔒: ingen rader selv om reserveforslag er lagret", () => {
    const o = oppgave({ forslag: RESERVE });
    expect(kiBoks(o, dokument([o], KI_AV)).rader).toEqual([]);
    const låst = oppgave({ forslag: RESERVE, skjultForKi: true });
    expect(kiBoks(låst, dokument([låst])).rader).toEqual([]);
  });
});
