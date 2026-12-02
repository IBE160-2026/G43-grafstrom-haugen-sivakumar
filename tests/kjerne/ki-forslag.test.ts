import { describe, expect, it } from "vitest";
import { TOMT_FILTER } from "@/kjerne/filter";
import { elementerEtterDag } from "@/kjerne/kalender";
import {
  annonsering,
  besvarFelt,
  forslagsrader,
  godtaAlle,
  godtaFelt,
  godtaØktforslag,
  kiBoks,
  radtekst,
  utenForslagForEndredeFelt,
  visPrikk,
  visReservelinje,
  øktforslagsrader,
  øktradtekst,
} from "@/kjerne/ki-forslag";
import { øktmerker } from "@/kjerne/okt-merker";
import { smarteLister } from "@/kjerne/smarte-lister";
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

/** «Nå» i testene: tirsdag 3. november 2026 kl. 09:00, før øktforslagene i fiksturene. */
const NÅ = new Date(2026, 10, 3, 9, 0);

let teller = 0;
/** Nye id-er til godtatte økter: «n1», «n2» … */
function nyId(): string {
  return `n${++teller}`;
}

describe("kiBoks og visPrikk", () => {
  it("venter: skeleton, ingen rader, ingen prikk", () => {
    const o = oppgave({ forslag: null, ventendeKall: { id: "k", type: "forslag" } });
    expect(kiBoks(o, dokument([o]), NÅ)).toEqual({ skeleton: true, rader: [], økter: [] });
    expect(visPrikk(o, dokument([o]), NÅ)).toBe(false);
  });

  it("et nyTid-kall gir ingen skeleton", () => {
    const o = oppgave({ forslag: null, ventendeKall: { id: "k", type: "nyTid" } });
    expect(kiBoks(o, dokument([o]), NÅ).skeleton).toBe(false);
  });

  it("forslag kommer: tre rader i fast rekkefølge, prikk og «3 KI-forslag klare»", () => {
    const o = oppgave({
      forslag: {
        felt: { sammendrag: TRE.felt.sammendrag, prioritet: TRE.felt.prioritet, etikett: TRE.felt.etikett },
        økter: [],
      },
    });
    const { skeleton, rader } = kiBoks(o, dokument([o]), NÅ);
    expect(skeleton).toBe(false);
    expect(rader).toEqual([
      { felt: "etikett", verdi: "Skole", nå: null, kilde: "ki" },
      { felt: "prioritet", verdi: "Høy", nå: null, kilde: "ki" },
      { felt: "sammendrag", verdi: "Les kapittel 3", nå: null, kilde: "ki" },
    ]);
    expect(visPrikk(o, dokument([o]), NÅ)).toBe(true);
    expect(annonsering(rader.length)).toBe("3 KI-forslag klare");
  });

  it("forslag uten felt (bare økter) gir ingen feltrader, men øktrader og prikk (6.6)", () => {
    const ø = { id: "ø", dato: "2026-11-05", start: "08:00", slutt: "10:00" };
    const o = oppgave({ forslag: { felt: {}, økter: [ø] } });
    expect(kiBoks(o, dokument([o]), NÅ)).toEqual({ skeleton: false, rader: [], økter: [ø] });
    expect(visPrikk(o, dokument([o]), NÅ)).toBe(true);
  });

  it.each([
    ["KI av", oppgave(), KI_AV],
    ["ikke svart", oppgave(), null],
    ["🔒", oppgave({ skjultForKi: true }), KI_PÅ],
    ["gammel samtykkeversjon", oppgave(), { ...KI_PÅ!, tekstversjon: 0 }],
  ] as const)("%s: ingen boks, skeleton eller prikk, og forslaget står", (_, o, samtykke) => {
    const venter = { ...o, ventendeKall: { id: "k", type: "forslag" as const } };
    const d = dokument([venter], samtykke);
    expect(kiBoks(venter, d, NÅ)).toEqual({ skeleton: false, rader: [], økter: [] });
    expect(visPrikk(venter, d, NÅ)).toBe(false);
    expect(venter.forslag).toEqual(TRE);
  });

  it("omlasting: lagrede ubesvarte forslag gir boks og prikk, og oppgaven har standardverdiene (FR-12)", () => {
    const lest: Dokument = JSON.parse(JSON.stringify(dokument()));
    const o = første(lest);
    expect(o).toMatchObject({ etikett: null, prioritet: "Middels", sammendrag: null });
    expect(kiBoks(o, lest, NÅ).rader).toHaveLength(3);
    expect(visPrikk(o, lest, NÅ)).toBe(true);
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
    expect(kiBoks(første(d), d, NÅ).rader.map((r) => r.felt)).toEqual(["prioritet", "sammendrag"]);
  });

  it("godta siste: forslag er null, ingen boks og ingen prikk", () => {
    let d = godtaFelt(dokument(), "o1", "etikett");
    d = godtaFelt(d, "o1", "prioritet");
    d = godtaFelt(d, "o1", "sammendrag");
    expect(første(d)).toMatchObject({ etikett: "Skole", prioritet: "Høy", sammendrag: "Les kapittel 3", forslag: null });
    expect(kiBoks(første(d), d, NÅ).rader).toEqual([]);
    expect(visPrikk(første(d), d, NÅ)).toBe(false);
  });

  it("godta alle: alle tre verdiene settes og forslag er null", () => {
    const d = godtaAlle(dokument(), "o1", NÅ, nyId);
    expect(første(d)).toMatchObject({ etikett: "Skole", prioritet: "Høy", sammendrag: "Les kapittel 3", forslag: null });
  });

  it("godta alle med bare noen felt setter bare dem", () => {
    const o = oppgave({ etikett: "Jobb", forslag: { felt: { prioritet: TRE.felt.prioritet }, økter: [] } });
    const d = godtaAlle(dokument([o]), "o1", NÅ, nyId);
    expect(første(d)).toMatchObject({ etikett: "Jobb", prioritet: "Høy", forslag: null });
  });

  it("øktforslag blir liggende når feltene godtas ett og ett (AD-12)", () => {
    const økter = [{ id: "ø", dato: "2026-11-05", start: "08:00", slutt: "10:00" }];
    let d = dokument([oppgave({ forslag: { ...TRE, økter } })]);
    for (const felt of ["etikett", "prioritet", "sammendrag"] as const) d = godtaFelt(d, "o1", felt);
    expect(første(d).forslag).toEqual({ felt: {}, økter });
  });

  it("godta alle godtar også øktforslagene (6.6), og forslag blir null", () => {
    const økter = [{ id: "ø", dato: "2026-11-05", start: "08:00", slutt: "10:00" }];
    const d = godtaAlle({ ...dokument([oppgave({ forslag: { ...TRE, økter } })]), økter: [] }, "o1", NÅ, nyId);
    expect(første(d).forslag).toBeNull();
    expect(d.økter).toMatchObject([{ oppgaveId: "o1", dato: "2026-11-05", start: "08:00", kilde: "ki" }]);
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
    expect(godtaAlle(d, "finnes-ikke", NÅ, nyId)).toBe(d);
    expect(besvarFelt(d, "finnes-ikke", "etikett")).toBe(d);
    const uten = dokument([oppgave({ forslag: { felt: { etikett: TRE.felt.etikett }, økter: [] } })]);
    expect(godtaFelt(uten, "o1", "prioritet")).toBe(uten);
    const ingen = dokument([oppgave({ forslag: null })]);
    expect(godtaAlle(ingen, "o1", NÅ, nyId)).toBe(ingen);
  });

  it("endrer ikke dokumentet de får", () => {
    const d = dokument();
    const kopi = structuredClone(d);
    godtaAlle(d, "o1", NÅ, nyId);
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
    const { rader } = kiBoks(o, dokument([o]), NÅ);
    expect(rader).toEqual([
      { felt: "etikett", verdi: "Skole", nå: null, kilde: "regelbasert" },
      { felt: "prioritet", verdi: "Middels", nå: null, kilde: "regelbasert" },
    ]);
    expect(visReservelinje(rader)).toBe(true);
    expect(visPrikk(o, dokument([o]), NÅ)).toBe(true);
    expect(annonsering(rader.length)).toBe("2 KI-forslag klare");
    expect(rader.map(radtekst)).toEqual(["Etikett: Skole", "Prioritet: Middels"]);
  });

  it("blandet: merket bare på etikettraden, ingen reservelinje (beslutning B)", () => {
    const o = oppgave({
      forslag: { felt: { etikett: RESERVE.felt.etikett, prioritet: { verdi: "Høy", kilde: "ki" } }, økter: [] },
    });
    const { rader } = kiBoks(o, dokument([o]), NÅ);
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
    const alle = godtaAlle(dokument([oppgave({ forslag: RESERVE })]), "o1", NÅ, nyId);
    expect(første(alle)).toMatchObject({ etikett: "Skole", prioritet: "Middels", forslag: null });
  });

  it("KI av eller 🔒: ingen rader selv om reserveforslag er lagret", () => {
    const o = oppgave({ forslag: RESERVE });
    expect(kiBoks(o, dokument([o], KI_AV), NÅ).rader).toEqual([]);
    const låst = oppgave({ forslag: RESERVE, skjultForKi: true });
    expect(kiBoks(låst, dokument([låst]), NÅ).rader).toEqual([]);
  });
});

describe("øktforslag i KI-boksen (6.6)", () => {
  // NÅ er tirsdag 3. november 2026 kl. 09:00.
  const ø1 = { id: "f1", dato: "2026-11-05", start: "08:00", slutt: "10:00" };
  const ø2 = { id: "f2", dato: "2026-11-04", start: "14:00", slutt: "15:30" };
  const ø3 = { id: "f3", dato: "2026-11-04", start: "10:00", slutt: "11:00" };
  const BARE_ØKTER: NonNullable<Oppgave["forslag"]> = { felt: {}, økter: [ø1, ø2, ø3] };
  const TID = { start: "08:00", slutt: "10:00" };

  /** Dokument uten egne økter, så `økter` bare har det godtakene legger til. */
  function med(forslag: Oppgave["forslag"], endring: Partial<Oppgave> = {}, samtykke: Dokument["samtykke"] = KI_PÅ) {
    return { ...dokument([oppgave({ frist: "2026-11-10", forslag, ...endring })], samtykke), økter: [] };
  }

  it("bare øktforslag: ingen feltrader, øktene sortert etter dato og start, og prikk", () => {
    const d = med(BARE_ØKTER);
    const visning = kiBoks(første(d), d, NÅ);
    expect(visning.rader).toEqual([]);
    expect(visning.økter.map((ø) => ø.id)).toEqual(["f3", "f2", "f1"]);
    expect(visPrikk(første(d), d, NÅ)).toBe(true);
  });

  it("felt og økter: begge delene står", () => {
    const d = med({ ...TRE, økter: [ø1, ø2] });
    const visning = kiBoks(første(d), d, NÅ);
    expect(visning.rader).toHaveLength(3);
    expect(visning.økter).toHaveLength(2);
  });

  it("raden: «Tor 5. nov 08:00–10:00», og året bare når det er et annet år (beslutning 3)", () => {
    expect(øktradtekst(ø1, NÅ)).toBe("Tor 5. nov 08:00–10:00");
    expect(øktradtekst({ dato: "2026-12-07", ...TID }, NÅ)).toBe("Man 7. des 08:00–10:00");
    expect(øktradtekst({ dato: "2027-01-04", ...TID }, NÅ)).toBe("Man 4. jan 2027 08:00–10:00");
  });

  it("samme ukedag to uker på rad: radene skiller seg på datoen", () => {
    const a = øktradtekst({ dato: "2026-12-07", ...TID }, NÅ);
    const b = øktradtekst({ dato: "2026-12-14", ...TID }, NÅ);
    expect(a).not.toBe(b);
    expect(b).toBe("Man 14. des 08:00–10:00");
  });

  it("godta én: økt med kilde ki i økter, forslaget borte og de to andre står", () => {
    const d = godtaØktforslag(med(BARE_ØKTER), "o1", "f2", NÅ, "ny");
    expect(d.økter).toEqual([
      {
        id: "ny",
        oppgaveId: "o1",
        dato: "2026-11-04",
        start: "14:00",
        slutt: "15:30",
        kilde: "ki",
        avhuket: null,
        createdAt: NÅ.toISOString(),
      },
    ]);
    expect(første(d).forslag).toEqual({ felt: {}, økter: [ø1, ø3] });
    expect(kiBoks(første(d), d, NÅ).økter.map((ø) => ø.id)).toEqual(["f3", "f1"]);
  });

  it("godta siste: forslag null, ingen boks og ingen prikk", () => {
    const d = godtaØktforslag(med({ felt: {}, økter: [ø1] }), "o1", "f1", NÅ, "ny");
    expect(første(d).forslag).toBeNull();
    expect(kiBoks(første(d), d, NÅ)).toEqual({ skeleton: false, rader: [], økter: [] });
    expect(visPrikk(første(d), d, NÅ)).toBe(false);
  });

  it("godta siste øktforslag med feltforslag igjen: forslag står med feltene", () => {
    const d = godtaØktforslag(med({ ...TRE, økter: [ø1] }), "o1", "f1", NÅ, "ny");
    expect(første(d).forslag).toEqual({ felt: TRE.felt, økter: [] });
  });

  it("godta alle: felt satt og alle økter lagt til i ett dokument, forslag null", () => {
    const d = godtaAlle(med({ ...TRE, økter: [ø1, ø2, ø3] }), "o1", NÅ, nyId);
    expect(første(d)).toMatchObject({ etikett: "Skole", prioritet: "Høy", sammendrag: "Les kapittel 3", forslag: null });
    expect(d.økter).toHaveLength(3);
    expect(d.økter.every((ø) => ø.kilde === "ki" && ø.oppgaveId === "o1" && ø.avhuket === null)).toBe(true);
    expect(new Set(d.økter.map((ø) => ø.id)).size).toBe(3);
    expect(d.økter.map((ø) => `${ø.dato} ${ø.start}`)).toEqual([
      "2026-11-04 10:00",
      "2026-11-04 14:00",
      "2026-11-05 08:00",
    ]);
  });

  it("kolliderer med en hendelse: godtas likevel (FR-50), og 6.8 gir merket ved visning", () => {
    const vakt = { ...fulltDokument().hendelser[0], dato: "2026-11-05", start: "07:00", slutt: "12:00" };
    const d0 = { ...med({ felt: {}, økter: [ø1] }), hendelser: [{ ...vakt, seriesId: null, gjentakelse: null }] };
    const d = godtaØktforslag(d0, "o1", "f1", NÅ, "ny");
    expect(d.økter).toHaveLength(1);
    expect(første(d).forslag).toBeNull();
    expect(øktmerker(d.økter[0], første(d), d.hendelser)).toEqual([{ type: "kollisjon", tittel: "Forelesning" }]);
  });

  it("overlapper en økt hun la til selv: godtas uten videre (beslutning 4)", () => {
    const egen = {
      id: "egen",
      oppgaveId: "o1",
      dato: "2026-11-05",
      start: "09:00",
      slutt: "11:00",
      kilde: "manuell" as const,
      avhuket: null,
      createdAt: NÅ.toISOString(),
    };
    const d = godtaØktforslag({ ...med({ felt: {}, økter: [ø1] }), økter: [egen] }, "o1", "f1", NÅ, "ny");
    expect(d.økter.map((ø) => ø.id)).toEqual(["egen", "ny"]);
  });

  it("passert: vises ikke, gir ingen prikk, kan ikke godtas, og godta alle tar det ikke med", () => {
    const passert = { id: "p", dato: "2026-11-03", start: "08:00", slutt: "10:00" };
    const akkurat = { id: "n", dato: "2026-11-03", start: "09:00", slutt: "10:00" };
    const d = med({ felt: {}, økter: [passert, akkurat] });
    expect(øktforslagsrader(første(d), NÅ).map((ø) => ø.id)).toEqual(["n"]);
    expect(godtaØktforslag(d, "o1", "p", NÅ, "ny")).toBe(d);
    const alle = godtaAlle(d, "o1", NÅ, nyId);
    expect(alle.økter.map((ø) => ø.start)).toEqual(["09:00"]);
    expect(første(alle).forslag).toBeNull();

    const bare = med({ felt: {}, økter: [passert] });
    expect(kiBoks(første(bare), bare, NÅ).økter).toEqual([]);
    expect(visPrikk(første(bare), bare, NÅ)).toBe(false);
  });

  it.each([
    ["KI av", {}, KI_AV],
    ["🔒", { skjultForKi: true }, KI_PÅ],
  ] as const)("%s: ingen øktrader og ingen prikk, og forslagene står", (_, endring, samtykke) => {
    const d = med(BARE_ØKTER, endring, samtykke);
    expect(kiBoks(første(d), d, NÅ).økter).toEqual([]);
    expect(visPrikk(første(d), d, NÅ)).toBe(false);
    expect(første(d).forslag).toEqual(BARE_ØKTER);
  });

  it("uten nå eller på en fullført oppgave: ingen øktrader", () => {
    const d = med(BARE_ØKTER);
    expect(kiBoks(første(d), d, null).økter).toEqual([]);
    const fullført = med(BARE_ØKTER, { fullført: "2026-11-02T10:00:00.000Z" });
    expect(kiBoks(første(fullført), fullført, NÅ).økter).toEqual([]);
    expect(godtaØktforslag(fullført, "o1", "f1", NÅ, "ny")).toBe(fullført);
  });

  it.each([
    ["uten nå", {}, null],
    ["på en fullført oppgave", { fullført: "2026-11-02T10:00:00.000Z" }, NÅ],
  ] as const)("godta alle %s: feltene godtas, øktforslagene står og ingen økter legges til", (_, endring, nå) => {
    const d = godtaAlle(med({ ...TRE, økter: [ø1] }, endring), "o1", nå, nyId);
    expect(første(d)).toMatchObject({ etikett: "Skole", prioritet: "Høy", sammendrag: "Les kapittel 3" });
    expect(første(d).forslag).toEqual({ felt: {}, økter: [ø1] });
    expect(d.økter).toEqual([]);
  });

  it("Endre, Lagre: økta får tiden fra skjemaet og kilde ki, og forslaget er borte", () => {
    const utkast = { dato: "2026-11-05", start: "09:00", slutt: "11:00" };
    const d = godtaØktforslag(med(BARE_ØKTER), "o1", "f1", NÅ, "ny", utkast);
    expect(d.økter).toMatchObject([{ ...utkast, kilde: "ki" }]);
    expect(første(d).forslag?.økter.map((ø) => ø.id)).toEqual(["f2", "f3"]);
  });

  it("Endre med ugyldig tid: samme dokument", () => {
    const d = med(BARE_ØKTER);
    expect(godtaØktforslag(d, "o1", "f1", NÅ, "ny", { dato: "2026-11-05", start: "11:00", slutt: "09:00" })).toBe(d);
    expect(godtaØktforslag(d, "o1", "f1", NÅ, "ny", { dato: "", start: "09:00", slutt: "10:00" })).toBe(d);
  });

  it("ukjent oppgave, ukjent forslag eller ingen forslag: samme dokument", () => {
    const d = med(BARE_ØKTER);
    expect(godtaØktforslag(d, "finnes-ikke", "f1", NÅ, "ny")).toBe(d);
    expect(godtaØktforslag(d, "o1", "finnes-ikke", NÅ, "ny")).toBe(d);
    const ingen = med(null);
    expect(godtaØktforslag(ingen, "o1", "f1", NÅ, "ny")).toBe(ingen);
  });

  it("endrer ikke dokumentet det får", () => {
    const d = med({ ...TRE, økter: [ø1, ø2] });
    const kopi = structuredClone(d);
    godtaØktforslag(d, "o1", "f1", NÅ, "ny");
    godtaAlle(d, "o1", NÅ, nyId);
    expect(d).toEqual(kopi);
  });

  it("ubesvarte forslag står ikke i listene eller i Kalender før de er godtatt (FR-50)", () => {
    const d = med({ felt: {}, økter: [ø1, ø2] });
    const dager = ["2026-11-03", "2026-11-04", "2026-11-05"];
    const harØkt = (data: Dokument) =>
      smarteLister(data, NÅ).some((l) => l.elementer.some((e) => e.type === "økt")) ||
      [...elementerEtterDag(data, dager, TOMT_FILTER, NÅ).values()].some((el) => el.some((e) => e.type === "økt"));
    expect(harØkt(d)).toBe(false);
    expect(harØkt(godtaØktforslag(d, "o1", "f1", NÅ, "ny"))).toBe(true);
  });
});
