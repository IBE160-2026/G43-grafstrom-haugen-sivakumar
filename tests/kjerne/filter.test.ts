import { describe, expect, it } from "vitest";
import type { Oppgave } from "@/kjerne/skjema";
import {
  TOMT_FILTER,
  erTomt,
  flatListe,
  flatMerkelapp,
  passerFilter,
  sammenligning,
  type Filter,
} from "@/kjerne/filter";
import { prosjektnavn } from "@/kjerne/prosjekter";
import { sammenlignOppgaver, smarteLister } from "@/kjerne/smarte-lister";

function oppgave(felt: Partial<Oppgave> & { id: string }): Oppgave {
  return {
    tekst: `Oppgave ${felt.id}`,
    frist: null,
    prosjekt: null,
    etikett: null,
    prioritet: "Middels",
    sammendrag: null,
    notater: null,
    skjultForKi: false,
    createdAt: "2026-11-01T10:00:00.000Z",
    fullført: null,
    forslag: null,
    ventendeKall: null,
    ...felt,
  };
}

/** Lokal tid (TZ er låst til Europe/Oslo i vitest.config.mts). */
function lokal(dato: string, timer = 12, minutter = 0): Date {
  const [år, måned, dag] = dato.split("-").map(Number);
  return new Date(år, måned - 1, dag, timer, minutter);
}

// Onsdag 4. november 2026.
const ONSDAG = lokal("2026-11-04");

function filter(endring: Partial<Filter>): Filter {
  return { ...TOMT_FILTER, ...endring };
}

function ider(oppgaver: readonly Oppgave[], f: Filter, nå = ONSDAG): string[] {
  return oppgaver.filter((o) => passerFilter(o, f, nå)).map((o) => o.id);
}

const OPPGAVER: Oppgave[] = [
  oppgave({ id: "s1", etikett: "Skole", prioritet: "Høy", frist: "2026-11-04", prosjekt: "IBE160" }),
  oppgave({ id: "s2", etikett: "Skole", prioritet: "Lav", frist: "2026-11-04" }),
  oppgave({ id: "s3", etikett: "Skole", prioritet: "Høy", frist: "2026-11-05" }),
  oppgave({ id: "j1", etikett: "Jobb", prioritet: "Høy", frist: "2026-11-04", prosjekt: "IBE160" }),
  oppgave({ id: "p1", etikett: "Privat" }),
  oppgave({ id: "n1", etikett: null, prosjekt: null, frist: "2026-11-03" }),
];

describe("erTomt", () => {
  it("er sant bare for det tomme filteret", () => {
    expect(erTomt(TOMT_FILTER)).toBe(true);
    expect(erTomt(filter({ etikett: "Skole" }))).toBe(false);
    expect(erTomt(filter({ prioritet: "Lav" }))).toBe(false);
    expect(erTomt(filter({ frist: "Ingen frist" }))).toBe(false);
    expect(erTomt(filter({ prosjekt: "IBE160" }))).toBe(false);
  });
});

describe("passerFilter", () => {
  it("tomt filter slipper gjennom alle, også dem uten etikett", () => {
    expect(ider(OPPGAVER, TOMT_FILTER)).toEqual(["s1", "s2", "s3", "j1", "p1", "n1"]);
  });

  it("etikett: bare oppgaver med den etiketten", () => {
    expect(ider(OPPGAVER, filter({ etikett: "Skole" }))).toEqual(["s1", "s2", "s3"]);
    expect(ider(OPPGAVER, filter({ etikett: "Privat" }))).toEqual(["p1"]);
  });

  it("kombinert: etikett, prioritet og frist med OG", () => {
    expect(ider(OPPGAVER, filter({ etikett: "Skole", prioritet: "Høy", frist: "I dag" }))).toEqual(["s1"]);
    expect(ider(OPPGAVER, filter({ prioritet: "Høy", prosjekt: "IBE160" }))).toEqual(["s1", "j1"]);
  });

  it("uten etikett eller prosjekt: vises ikke når kategorien filtrerer", () => {
    const uten = OPPGAVER.find((o) => o.id === "n1")!;
    expect(passerFilter(uten, filter({ prosjekt: "IBE160" }), ONSDAG)).toBe(false);
    expect(passerFilter(uten, filter({ etikett: "Skole" }), ONSDAG)).toBe(false);
    expect(passerFilter(uten, filter({ frist: "Forfalt" }), ONSDAG)).toBe(true);
  });

  it("ingen treff: ingen aktive oppgaver passer", () => {
    expect(ider(OPPGAVER, filter({ etikett: "Privat", prioritet: "Høy" }))).toEqual([]);
  });

  it("prosjekt som ikke finnes lenger gir ingen treff, men valget står", () => {
    const f = filter({ prosjekt: "Borte" });
    expect(prosjektnavn(OPPGAVER)).not.toContain("Borte");
    expect(ider(OPPGAVER, f)).toEqual([]);
    expect(erTomt(f)).toBe(false);
  });

  describe("frist følger grensene til listeFor", () => {
    const grenser = [
      oppgave({ id: "i-går", frist: "2026-11-03" }),
      oppgave({ id: "i-dag", frist: "2026-11-04" }),
      oppgave({ id: "søndag", frist: "2026-11-08" }),
      oppgave({ id: "mandag", frist: "2026-11-09" }),
      oppgave({ id: "ingen", frist: null }),
    ];

    it("onsdag", () => {
      expect(ider(grenser, filter({ frist: "Forfalt" }))).toEqual(["i-går"]);
      expect(ider(grenser, filter({ frist: "I dag" }))).toEqual(["i-dag"]);
      expect(ider(grenser, filter({ frist: "Denne uken" }))).toEqual(["søndag"]);
      expect(ider(grenser, filter({ frist: "Senere" }))).toEqual(["mandag"]);
      expect(ider(grenser, filter({ frist: "Ingen frist" }))).toEqual(["ingen"]);
    });

    it("søndag: i dag er søndag, og mandag er Senere", () => {
      const søndag = lokal("2026-11-08", 23, 59);
      expect(ider(grenser, filter({ frist: "I dag" }), søndag)).toEqual(["søndag"]);
      expect(ider(grenser, filter({ frist: "Denne uken" }), søndag)).toEqual([]);
      expect(ider(grenser, filter({ frist: "Senere" }), søndag)).toEqual(["mandag"]);
      expect(ider(grenser, filter({ frist: "Forfalt" }), søndag)).toEqual(["i-går", "i-dag"]);
    });

    it("rett etter midnatt blir i dag til forfalt", () => {
      const torsdag = lokal("2026-11-05", 0, 0);
      expect(ider(grenser, filter({ frist: "Forfalt" }), torsdag)).toEqual(["i-går", "i-dag"]);
      expect(ider(grenser, filter({ frist: "I dag" }), torsdag)).toEqual([]);
    });
  });
});

describe("sortering", () => {
  it("Frist er standardrekkefølgen", () => {
    expect(sammenligning("Frist")).toBe(sammenlignOppgaver);
  });

  it("Prioritet: Høy uten frist før Lav med frist i dag, i én flat liste", () => {
    const liste = [
      oppgave({ id: "lav", prioritet: "Lav", frist: "2026-11-04" }),
      oppgave({ id: "høy", prioritet: "Høy", frist: null }),
      oppgave({ id: "middels", prioritet: "Middels", frist: "2026-11-10" }),
    ];
    expect(flatListe(liste, "Prioritet").map((o) => o.id)).toEqual(["høy", "middels", "lav"]);
  });

  it("Prioritet: lik prioritet sorteres som Frist", () => {
    const liste = [
      oppgave({ id: "uten", prioritet: "Høy", frist: null }),
      oppgave({ id: "sen", prioritet: "Høy", frist: "2026-11-10" }),
      oppgave({ id: "tidlig", prioritet: "Høy", frist: "2026-11-05" }),
    ];
    expect(flatListe(liste, "Prioritet").map((o) => o.id)).toEqual(["tidlig", "sen", "uten"]);
  });

  it("Nyeste: sist opprettet først, så id", () => {
    const liste = [
      oppgave({ id: "a", createdAt: "2026-11-01T10:00:00.000Z" }),
      oppgave({ id: "c", createdAt: "2026-11-03T10:00:00.000Z" }),
      oppgave({ id: "b", createdAt: "2026-11-03T10:00:00.000Z" }),
    ];
    expect(flatListe(liste, "Nyeste").map((o) => o.id)).toEqual(["b", "c", "a"]);
  });

  it("flat liste utelater fullførte og endrer ikke inndata", () => {
    const liste = [
      oppgave({ id: "x", fullført: "2026-11-02T10:00:00.000Z" }),
      oppgave({ id: "y" }),
    ];
    expect(flatListe(liste, "Nyeste").map((o) => o.id)).toEqual(["y"]);
    expect(liste.map((o) => o.id)).toEqual(["x", "y"]);
  });

  it("Frist på filtrerte oppgaver gir de vanlige gruppene", () => {
    const filtrert = OPPGAVER.filter((o) => passerFilter(o, filter({ etikett: "Skole" }), ONSDAG));
    const lister = smarteLister({ oppgaver: filtrert }, ONSDAG);
    expect(lister.find((l) => l.liste === "I dag")!.elementer.map((e) => (e.type === "oppgave" ? e.oppgave.id : null))).toEqual(["s1", "s2"]);
    expect(lister.find((l) => l.liste === "Denne uken")!.antall).toBe(1);
  });
});

describe("flatMerkelapp", () => {
  it("viser «i dag» for frist i dag, ellers som fristMerkelapp", () => {
    expect(flatMerkelapp("2026-11-04", ONSDAG)).toBe("i dag");
    expect(flatMerkelapp("2026-11-03", ONSDAG)).toBe("i går");
    expect(flatMerkelapp("2026-11-05", ONSDAG)).toBe("i morgen");
    expect(flatMerkelapp(null, ONSDAG)).toBeNull();
  });
});
