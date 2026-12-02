import { describe, expect, it } from "vitest";
import { forespørselSkjema, type KiSvar } from "@/kjerne/ki-kontrakt";
import { nyTidKall, nyTidSvar, varighet, visForeslåNyTid, type NyTidKall } from "@/kjerne/ny-tid";
import type { Dokument, Hendelse, Oppgave, Økt } from "@/kjerne/skjema";
import { fulltDokument } from "./fikstur";

// «Nå» er mandag 2026-11-02 08:00 lokal tid, som i planleggingscase 1.
const NÅ = new Date(2026, 10, 2, 8, 0);
const T = "2026-11-01T10:00:00.000Z";

function oppgave(endring: Partial<Oppgave> = {}): Oppgave {
  return {
    ...fulltDokument().oppgaver[0],
    id: "o1",
    tekst: "Levere programmeringsoppgave",
    frist: "2026-11-06",
    fullført: null,
    skjultForKi: false,
    forslag: null,
    ventendeKall: null,
    ...endring,
  };
}

function økt(endring: Partial<Økt> = {}): Økt {
  return {
    id: "x1",
    oppgaveId: "o1",
    dato: "2026-11-02",
    start: "10:00",
    slutt: "12:00",
    kilde: "ki",
    avhuket: null,
    createdAt: T,
    ...endring,
  };
}

const LEGETIME: Hendelse = {
  id: "h1",
  tittel: "Legetime",
  dato: "2026-11-02",
  start: "10:30",
  slutt: "11:00",
  skjulTittelForKi: false,
  seriesId: null,
  gjentakelse: null,
  createdAt: T,
};

function dokument(endring: Partial<Dokument> = {}): Dokument {
  return { ...fulltDokument(), oppgaver: [oppgave()], økter: [økt()], hendelser: [LEGETIME], ...endring };
}

const KI_AV: Partial<Dokument> = { samtykke: { svar: "nei", tidspunkt: T, tekstversjon: 1 } };

const FORSLAG = { dato: "2026-11-02", start: "13:00", slutt: "15:00" };
const OK: KiSvar = { type: "ok", felt: {}, økter: [FORSLAG], forkastet: [] };

describe("visForeslåNyTid", () => {
  it("kollisjon, KI på, frist i framtiden: vises", () => {
    expect(visForeslåNyTid(økt(), dokument(), NÅ)).toBe(true);
  });

  it("«Etter fristen» uten kollisjon: vises", () => {
    const d = dokument({ hendelser: [] });
    expect(visForeslåNyTid(økt({ dato: "2026-11-07" }), d, NÅ)).toBe(true);
  });

  it("uten merke: vises ikke", () => {
    expect(visForeslåNyTid(økt(), dokument({ hendelser: [] }), NÅ)).toBe(false);
  });

  it("KI av eller 🔒: vises ikke", () => {
    expect(visForeslåNyTid(økt(), dokument(KI_AV), NÅ)).toBe(false);
    expect(visForeslåNyTid(økt(), dokument({ oppgaver: [oppgave({ skjultForKi: true })] }), NÅ)).toBe(false);
  });

  it("uten frist eller med passert frist: vises ikke (beslutning 4)", () => {
    expect(visForeslåNyTid(økt(), dokument({ oppgaver: [oppgave({ frist: null })] }), NÅ)).toBe(false);
    expect(visForeslåNyTid(økt(), dokument({ oppgaver: [oppgave({ frist: "2026-11-01" })] }), NÅ)).toBe(false);
  });

  it("frist i dag: vises", () => {
    expect(visForeslåNyTid(økt(), dokument({ oppgaver: [oppgave({ frist: "2026-11-02" })] }), NÅ)).toBe(true);
  });

  it("avhuket økt, fullført oppgave, ukjent oppgave eller uten nå: vises ikke", () => {
    expect(visForeslåNyTid(økt({ avhuket: T }), dokument(), NÅ)).toBe(false);
    expect(visForeslåNyTid(økt(), dokument({ oppgaver: [oppgave({ fullført: T })] }), NÅ)).toBe(false);
    expect(visForeslåNyTid(økt({ oppgaveId: "ukjent" }), dokument(), NÅ)).toBe(false);
    expect(visForeslåNyTid(økt(), dokument(), null)).toBe(false);
  });
});

describe("varighet", () => {
  it("er øktas lengde i minutter", () => {
    expect(varighet({ dato: "2026-11-02", start: "10:00", slutt: "12:00" })).toBe(120);
    expect(varighet({ dato: "2026-11-02", start: "09:15", slutt: "09:45" })).toBe(30);
  });

  it("er undefined når slutt ikke er etter start", () => {
    expect(varighet({ dato: "2026-11-02", start: "10:00", slutt: "10:00" })).toBeUndefined();
    expect(varighet({ dato: "2026-11-02", start: "12:00", slutt: "10:00" })).toBeUndefined();
  });
});

describe("nyTidKall", () => {
  it("gir nyTid-forespørselen med varighet og utdrag uten økta selv i opptatt (AD-9)", () => {
    const annen = økt({ id: "x2", oppgaveId: "o2", dato: "2026-11-03", start: "14:00", slutt: "16:00" });
    const resultat = nyTidKall(dokument({ økter: [økt(), annen] }), "x1", NÅ);
    expect(resultat).not.toBeNull();
    const { forespørsel, kall } = resultat!;
    expect(forespørselSkjema.safeParse(forespørsel).success).toBe(true);
    expect(forespørsel).toMatchObject({ type: "nyTid", øktId: "x1", varighet: 120 });
    expect(forespørsel.utdrag.opptatt).toEqual([{ dato: "2026-11-03", start: "14:00", slutt: "16:00" }]);
    expect(forespørsel.utdrag.periode).toEqual({ fra: "2026-11-02", til: "2026-11-06" });
    expect(forespørsel.utdrag.hendelser).toMatchObject([{ dato: "2026-11-02", start: "10:30", slutt: "11:00" }]);
    expect(kall).toEqual({
      øktId: "x1",
      oppgaveId: "o1",
      tid: { dato: "2026-11-02", start: "10:00", slutt: "12:00" },
      frist: "2026-11-06",
    });
  });

  it("er null når knappen ikke vises eller økta er ukjent", () => {
    expect(nyTidKall(dokument({ hendelser: [] }), "x1", NÅ)).toBeNull();
    expect(nyTidKall(dokument(KI_AV), "x1", NÅ)).toBeNull();
    expect(nyTidKall(dokument({ oppgaver: [oppgave({ skjultForKi: true })] }), "x1", NÅ)).toBeNull();
    expect(nyTidKall(dokument({ oppgaver: [oppgave({ frist: null })] }), "x1", NÅ)).toBeNull();
    expect(nyTidKall(dokument(), "ukjent", NÅ)).toBeNull();
  });
});

describe("nyTidSvar", () => {
  const kall: NyTidKall = {
    øktId: "x1",
    oppgaveId: "o1",
    tid: { dato: "2026-11-02", start: "10:00", slutt: "12:00" },
    frist: "2026-11-06",
  };

  it("ok med én økt gir forslaget", () => {
    expect(nyTidSvar(dokument(), kall, OK)).toEqual({ type: "forslag", tid: FORSLAG });
  });

  it.each([
    ["reserve: kallgrense", { type: "reserve", årsak: "kallgrense" }],
    ["reserve: tidsavbrudd", { type: "reserve", årsak: "tidsavbrudd" }],
    ["reserve: tomt", { type: "reserve", årsak: "tomt" }],
    ["ok uten økt", { type: "ok", felt: {}, økter: [], forkastet: [] }],
  ] as const)("%s gir ingen", (_, svar) => {
    expect(nyTidSvar(dokument(), kall, svar as KiSvar)).toEqual({ type: "ingen" });
  });

  it.each([
    ["økta er slettet", dokument({ økter: [] })],
    ["økta er avhuket", dokument({ økter: [økt({ avhuket: T })] })],
    ["økta har fått ny dato", dokument({ økter: [økt({ dato: "2026-11-03" })] })],
    ["økta har fått ny start", dokument({ økter: [økt({ start: "09:00" })] })],
    ["økta har fått ny slutt", dokument({ økter: [økt({ slutt: "13:00" })] })],
    ["fristen er endret", dokument({ oppgaver: [oppgave({ frist: "2026-11-05" })] })],
    ["fristen er fjernet", dokument({ oppgaver: [oppgave({ frist: null })] })],
    ["oppgaven er fullført", dokument({ oppgaver: [oppgave({ fullført: T })] })],
    ["oppgaven er slettet", dokument({ oppgaver: [] })],
    ["KI er slått av", dokument(KI_AV)],
    ["oppgaven har fått 🔒", dokument({ oppgaver: [oppgave({ skjultForKi: true })] })],
  ])("forkastes stille når %s", (_, d) => {
    expect(nyTidSvar(d, kall, OK)).toEqual({ type: "forkast" });
    expect(nyTidSvar(d, kall, { type: "reserve", årsak: "tidsavbrudd" })).toEqual({ type: "forkast" });
  });

  it("rører ikke dokumentet: ventende kall og ubesvarte forslag på oppgaven står", () => {
    const medForslag = oppgave({
      ventendeKall: { id: "k1", type: "forslag" },
      forslag: { felt: { etikett: { verdi: "Skole", kilde: "ki" } }, økter: [{ id: "f1", ...FORSLAG }] },
    });
    const d = dokument({ oppgaver: [medForslag] });
    const før = structuredClone(d);
    nyTidSvar(d, kall, OK);
    expect(d).toEqual(før);
  });
});
