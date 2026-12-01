import { describe, expect, it } from "vitest";
import { TOMT_FILTER } from "@/kjerne/filter";
import {
  celletittel,
  dagOverskrift,
  dagTekst,
  elementerEtterDag,
  elementerPåDag,
  flyttDag,
  flyttMåned,
  gyldigDag,
  ingenFrist,
  månedsoverskrift,
  månedsrutenett,
  synligeIDag,
  type Kalenderelement,
} from "@/kjerne/kalender";
import { visTid } from "@/kjerne/hendelser";
import type { Hendelse, Oppgave, Økt } from "@/kjerne/skjema";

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

function hendelse(felt: Partial<Hendelse> & { id: string }): Hendelse {
  return {
    tittel: `Hendelse ${felt.id}`,
    dato: "2026-11-12",
    start: "08:00",
    slutt: "10:00",
    skjulTittelForKi: false,
    seriesId: null,
    gjentakelse: null,
    createdAt: "2026-11-01T10:00:00.000Z",
    ...felt,
  };
}

function økt(felt: Partial<Økt> & { id: string; oppgaveId: string; dato: string }): Økt {
  return {
    start: "09:00",
    slutt: "10:00",
    kilde: "manuell",
    avhuket: null,
    createdAt: "2026-11-01T10:00:00.000Z",
    ...felt,
  };
}

/** Onsdag 11. november 2026 kl. 12 i Oslo. */
const NÅ = new Date("2026-11-11T12:00:00+01:00");

const id = (e: Kalenderelement) =>
  e.type === "hendelse" ? e.hendelse.id : e.type === "økt" ? e.økt.id : e.oppgave.id;

describe("elementerPåDag", () => {
  it("frist i måneden: vises på fristdagen, ikke forfalt", () => {
    const o = oppgave({ id: "o", frist: "2026-11-13" });
    expect(elementerPåDag({ økter: [], oppgaver: [o], hendelser: [] }, "2026-11-13", TOMT_FILTER, NÅ)).toEqual([
      { type: "oppgave", oppgave: o, forfalt: false },
    ]);
    expect(elementerPåDag({ økter: [], oppgaver: [o], hendelser: [] }, "2026-11-12", TOMT_FILTER, NÅ)).toEqual([]);
  });

  it("forfalt: vises på opprinnelig dato med forfalt-merke", () => {
    const o = oppgave({ id: "o", frist: "2026-11-09" });
    expect(elementerPåDag({ økter: [], oppgaver: [o], hendelser: [] }, "2026-11-09", TOMT_FILTER, NÅ)).toEqual([
      { type: "oppgave", oppgave: o, forfalt: true },
    ]);
    // Ikke flyttet til i dag.
    expect(elementerPåDag({ økter: [], oppgaver: [o], hendelser: [] }, "2026-11-11", TOMT_FILTER, NÅ)).toEqual([]);
  });

  it("frist i dag er ikke forfalt", () => {
    const o = oppgave({ id: "o", frist: "2026-11-11" });
    expect(elementerPåDag({ økter: [], oppgaver: [o], hendelser: [] }, "2026-11-11", TOMT_FILTER, NÅ)[0]).toMatchObject({
      forfalt: false,
    });
  });

  it("nattevakt: vises bare på startdagen, med (+1 dag)", () => {
    const natt = hendelse({ id: "natt", dato: "2026-11-12", start: "21:00", slutt: "07:30" });
    const data = { økter: [], oppgaver: [], hendelser: [natt] };
    const på12 = elementerPåDag(data, "2026-11-12", TOMT_FILTER, NÅ);
    expect(på12.map(id)).toEqual(["natt"]);
    expect(visTid(natt)).toBe("21:00 – 07:30 (+1 dag)");
    expect(elementerPåDag(data, "2026-11-13", TOMT_FILTER, NÅ)).toEqual([]);
  });

  it("fullført oppgave vises ikke", () => {
    const o = oppgave({ id: "o", frist: "2026-11-13", fullført: "2026-11-10T10:00:00.000Z" });
    expect(elementerPåDag({ økter: [], oppgaver: [o], hendelser: [] }, "2026-11-13", TOMT_FILTER, NÅ)).toEqual([]);
  });

  it("filter Skole: Jobb-oppgaven skjules, hendelsen vises", () => {
    const data = {
      økter: [],
      oppgaver: [oppgave({ id: "jobb", frist: "2026-11-12", etikett: "Jobb" })],
      hendelser: [hendelse({ id: "h" })],
    };
    const filter = { ...TOMT_FILTER, etikett: "Skole" as const };
    expect(elementerPåDag(data, "2026-11-12", filter, NÅ).map(id)).toEqual(["h"]);
  });

  it("prioritet og prosjekt gjelder, men ikke fristfilteret", () => {
    const data = {
      økter: [],
      oppgaver: [
        oppgave({ id: "høy", frist: "2026-11-20", prioritet: "Høy", prosjekt: "IBE160" }),
        oppgave({ id: "lav", frist: "2026-11-20", prioritet: "Lav", prosjekt: "IBE160" }),
      ],
      hendelser: [],
    };
    // «I dag» ville skjult 20.11 i Oppgaver, men gjelder ikke Kalender.
    expect(elementerPåDag(data, "2026-11-20", { ...TOMT_FILTER, frist: "I dag" }, NÅ).map(id)).toEqual([
      "høy",
      "lav",
    ]);
    expect(elementerPåDag(data, "2026-11-20", { ...TOMT_FILTER, prioritet: "Høy" }, NÅ).map(id)).toEqual(["høy"]);
    expect(elementerPåDag(data, "2026-11-20", { ...TOMT_FILTER, prosjekt: "Annet" }, NÅ)).toEqual([]);
  });

  it("hendelser først etter start, så oppgavene i standardrekkefølgen", () => {
    const data = {
      økter: [],
      oppgaver: [
        oppgave({ id: "lav", frist: "2026-11-12", prioritet: "Lav" }),
        oppgave({ id: "høy", frist: "2026-11-12", prioritet: "Høy" }),
      ],
      hendelser: [
        hendelse({ id: "kveld", start: "18:00", slutt: "20:00" }),
        hendelse({ id: "natt", start: "21:00", slutt: "07:30" }),
        hendelse({ id: "morgen", start: "08:00", slutt: "10:00" }),
      ],
    };
    expect(elementerPåDag(data, "2026-11-12", TOMT_FILTER, NÅ).map(id)).toEqual([
      "morgen",
      "kveld",
      "natt",
      "høy",
      "lav",
    ]);
  });

  it("tom dag gir ingen elementer", () => {
    expect(elementerPåDag({ økter: [], oppgaver: [], hendelser: [] }, "2026-11-12", TOMT_FILTER, NÅ)).toEqual([]);
  });

  it("elementerEtterDag gir alle dagene, også de tomme (tom måned)", () => {
    const dager = månedsrutenett("2026-11-11").flat();
    const kart = elementerEtterDag({ økter: [], oppgaver: [], hendelser: [] }, dager, TOMT_FILTER, NÅ);
    expect(kart.size).toBe(dager.length);
    expect([...kart.values()].every((e) => e.length === 0)).toBe(true);
  });
});

describe("økter i Kalender", () => {
  const o = oppgave({ id: "o", tekst: "Innlevering", frist: "2026-11-20" });

  it("økt i måneden: vises på sin dato som «Økt 1/1»", () => {
    const ø = økt({ id: "ø", oppgaveId: "o", dato: "2026-11-13" });
    expect(elementerPåDag({ oppgaver: [o], hendelser: [], økter: [ø] }, "2026-11-13", TOMT_FILTER, NÅ)).toEqual([
      { type: "økt", økt: ø, oppgave: o, nummer: 1, av: 1, forfalt: false },
    ]);
    expect(elementerPåDag({ oppgaver: [o], hendelser: [], økter: [ø] }, "2026-11-12", TOMT_FILTER, NÅ)).toEqual([]);
  });

  it("n/N: tre økter gir «Økt 2/3» på den midterste", () => {
    const økter = [
      økt({ id: "c", oppgaveId: "o", dato: "2026-11-14" }),
      økt({ id: "a", oppgaveId: "o", dato: "2026-11-12" }),
      økt({ id: "b", oppgaveId: "o", dato: "2026-11-13" }),
    ];
    const [e] = elementerPåDag({ oppgaver: [o], hendelser: [], økter }, "2026-11-13", TOMT_FILTER, NÅ);
    expect(e).toMatchObject({ type: "økt", nummer: 2, av: 3 });
  });

  it("fletting: hendelser og økter etter start (lik start: hendelse først), så oppgavene", () => {
    const data = {
      oppgaver: [oppgave({ id: "oppg", frist: "2026-11-12" }), oppgave({ id: "eier" })],
      hendelser: [
        hendelse({ id: "h10", dato: "2026-11-12", start: "10:00", slutt: "11:00" }),
        hendelse({ id: "h09", dato: "2026-11-12", start: "09:00", slutt: "09:30" }),
      ],
      økter: [
        økt({ id: "ø09", oppgaveId: "eier", dato: "2026-11-12", start: "09:00" }),
        økt({ id: "ø08", oppgaveId: "eier", dato: "2026-11-12", start: "08:00" }),
      ],
    };
    expect(elementerPåDag(data, "2026-11-12", TOMT_FILTER, NÅ).map(id)).toEqual(["ø08", "h09", "ø09", "h10", "oppg"]);
  });

  it("forfalt: en økt på en passert dag som ikke er huket av", () => {
    const ø = økt({ id: "ø", oppgaveId: "o", dato: "2026-11-09" });
    expect(elementerPåDag({ oppgaver: [o], hendelser: [], økter: [ø] }, "2026-11-09", TOMT_FILTER, NÅ)).toEqual([
      { type: "økt", økt: ø, oppgave: o, nummer: 1, av: 1, forfalt: true },
    ]);
  });

  it("i dag og avhuket i dag er ikke forfalt", () => {
    const økter = [
      økt({ id: "i-dag", oppgaveId: "o", dato: "2026-11-11", start: "08:00" }),
      økt({ id: "huket", oppgaveId: "o", dato: "2026-11-11", avhuket: "2026-11-11T09:00:00.000Z" }),
    ];
    const elementer = elementerPåDag({ oppgaver: [o], hendelser: [], økter }, "2026-11-11", TOMT_FILTER, NÅ);
    expect(elementer.map(id)).toEqual(["i-dag", "huket"]);
    expect(elementer.every((e) => e.type === "økt" && !e.forfalt)).toBe(true);
  });

  it("avhuket i går: vises ikke, men teller i N", () => {
    const økter = [
      økt({ id: "i-går", oppgaveId: "o", dato: "2026-11-10", avhuket: "2026-11-10T10:00:00.000Z" }),
      økt({ id: "senere", oppgaveId: "o", dato: "2026-11-13" }),
    ];
    const data = { oppgaver: [o], hendelser: [], økter };
    expect(elementerPåDag(data, "2026-11-10", TOMT_FILTER, NÅ)).toEqual([]);
    expect(elementerPåDag(data, "2026-11-13", TOMT_FILTER, NÅ)[0]).toMatchObject({ nummer: 2, av: 2 });
  });

  it("fullført oppgave: øktene vises ikke", () => {
    const ferdig = oppgave({ id: "o", fullført: "2026-11-10T10:00:00.000Z" });
    const ø = økt({ id: "ø", oppgaveId: "o", dato: "2026-11-13" });
    expect(elementerPåDag({ oppgaver: [ferdig], hendelser: [], økter: [ø] }, "2026-11-13", TOMT_FILTER, NÅ)).toEqual(
      [],
    );
  });

  it("filter Skole: økt på Jobb-oppgave vises ikke", () => {
    const jobb = oppgave({ id: "jobb", etikett: "Jobb" });
    const ø = økt({ id: "ø", oppgaveId: "jobb", dato: "2026-11-13" });
    const filter = { ...TOMT_FILTER, etikett: "Skole" as const };
    expect(elementerPåDag({ oppgaver: [jobb], hendelser: [], økter: [ø] }, "2026-11-13", filter, NÅ)).toEqual([]);
  });

  it("fristfilteret gjelder ikke: filter «I dag» og økt 20.11 vises", () => {
    const ø = økt({ id: "ø", oppgaveId: "o", dato: "2026-11-20" });
    const filter = { ...TOMT_FILTER, frist: "I dag" as const };
    expect(elementerPåDag({ oppgaver: [o], hendelser: [], økter: [ø] }, "2026-11-20", filter, NÅ).map(id)).toEqual([
      "ø",
      "o",
    ]);
  });

  it("økt uten oppgave i dokumentet vises ikke", () => {
    const ø = økt({ id: "ø", oppgaveId: "borte", dato: "2026-11-13" });
    expect(elementerPåDag({ oppgaver: [o], hendelser: [], økter: [ø] }, "2026-11-13", TOMT_FILTER, NÅ)).toEqual([]);
  });
});

describe("ingenFrist", () => {
  it("aktive oppgaver uten frist som passer filteret, i standardrekkefølgen", () => {
    const oppgaver = [
      oppgave({ id: "b", prioritet: "Lav", etikett: "Skole" }),
      oppgave({ id: "a", prioritet: "Høy", etikett: "Skole" }),
      oppgave({ id: "jobb", etikett: "Jobb" }),
      oppgave({ id: "frist", frist: "2026-11-12", etikett: "Skole" }),
      oppgave({ id: "ferdig", etikett: "Skole", fullført: "2026-11-10T10:00:00.000Z" }),
    ];
    expect(ingenFrist(oppgaver, { ...TOMT_FILTER, etikett: "Skole" }, NÅ).map((o) => o.id)).toEqual(["a", "b"]);
    // Fristfilteret «Ingen frist» eller «I dag» endrer ikke seksjonen.
    expect(ingenFrist(oppgaver, { ...TOMT_FILTER, frist: "I dag" }, NÅ).map((o) => o.id)).toEqual(["a", "jobb", "b"]);
  });
});

describe("månedsrutenett", () => {
  it("november 2026: mandag 26.10 til søndag 6.12, fulle uker", () => {
    const uker = månedsrutenett("2026-11-11");
    expect(uker).toHaveLength(6);
    expect(uker.every((u) => u.length === 7)).toBe(true);
    expect(uker[0][0]).toBe("2026-10-26");
    expect(uker[0][6]).toBe("2026-11-01");
    expect(uker[5][6]).toBe("2026-12-06");
  });

  it("måned som starter på mandag og slutter på søndag: bare egne dager", () => {
    // Februar 2027 starter mandag 1. og slutter søndag 28.
    const uker = månedsrutenett("2027-02-14");
    expect(uker).toHaveLength(4);
    expect(uker[0][0]).toBe("2027-02-01");
    expect(uker[3][6]).toBe("2027-02-28");
  });

  it("februar i skuddår har 29 dager", () => {
    const dager = månedsrutenett("2028-02-10").flat();
    expect(dager).toContain("2028-02-29");
    expect(dager.filter((d) => d.startsWith("2028-02"))).toHaveLength(29);
    expect(månedsrutenett("2027-02-10").flat().filter((d) => d.startsWith("2027-02"))).toHaveLength(28);
  });

  it("overgang mellom år: desember 2026 fortsetter i januar 2027", () => {
    const uker = månedsrutenett("2026-12-24");
    expect(uker[0][0]).toBe("2026-11-30");
    expect(uker.at(-1)!.at(-1)).toBe("2027-01-03");
  });

  it("uker over sommertidsskiftet har sju ulike dager", () => {
    const dager = månedsrutenett("2026-03-15").flat();
    expect(new Set(dager).size).toBe(dager.length);
    expect(dager).toContain("2026-03-29");
    expect(dager).toContain("2026-03-30");
  });
});

describe("flyttDag og flyttMåned", () => {
  it("pil ned fra 28.11 gir 5.12", () => {
    expect(flyttDag("2026-11-28", 7)).toBe("2026-12-05");
  });

  it("±1 og ±7 over måneds- og årsgrensen", () => {
    expect(flyttDag("2026-11-30", 1)).toBe("2026-12-01");
    expect(flyttDag("2026-12-01", -1)).toBe("2026-11-30");
    expect(flyttDag("2026-12-31", 1)).toBe("2027-01-01");
    expect(flyttDag("2027-01-03", -7)).toBe("2026-12-27");
    expect(flyttDag("2028-02-28", 1)).toBe("2028-02-29");
    expect(flyttDag("2027-02-28", 1)).toBe("2027-03-01");
  });

  it("‹ fra 31.03 velger 1.02", () => {
    expect(flyttMåned("2026-03-31", -1)).toBe("2026-02-01");
  });

  it("› og ‹ over årsgrensen", () => {
    expect(flyttMåned("2026-12-15", 1)).toBe("2027-01-01");
    expect(flyttMåned("2027-01-31", -1)).toBe("2026-12-01");
  });
});

describe("gyldigDag", () => {
  it("gyldig dato beholdes", () => {
    expect(gyldigDag("2026-12-24", NÅ)).toBe("2026-12-24");
    expect(gyldigDag("2028-02-29", NÅ)).toBe("2028-02-29");
  });

  it.each([undefined, null, "", "2026-13-40", "2026-02-30", "2027-02-29", "2026-1-5", "i dag", "2026-11-11x"])(
    "ugyldig %j gir i dag",
    (verdi) => {
      expect(gyldigDag(verdi, NÅ)).toBe("2026-11-11");
    },
  );
});

describe("tekster", () => {
  it("månedsoverskrift og dagOverskrift med fulle navn", () => {
    expect(månedsoverskrift("2026-11-11")).toBe("November 2026");
    expect(dagOverskrift("2026-11-11")).toBe("Onsdag 11. november");
    expect(dagOverskrift("2027-01-03")).toBe("Søndag 3. januar");
  });

  it("dagTekst teller typene og utelater 0", () => {
    const o1 = oppgave({ id: "1", frist: "2026-11-11" });
    const o2 = oppgave({ id: "2", frist: "2026-11-11" });
    const h = hendelse({ id: "h", dato: "2026-11-11" });
    const elementer = elementerPåDag({ økter: [], oppgaver: [o1, o2], hendelser: [h] }, "2026-11-11", TOMT_FILTER, NÅ);
    expect(dagTekst("2026-11-11", elementer)).toBe("Onsdag 11. november, 2 oppgaver, 1 hendelse");
    expect(dagTekst("2026-11-12", [])).toBe("Torsdag 12. november");
    expect(dagTekst("2026-11-12", [{ type: "hendelse", hendelse: h }, { type: "hendelse", hendelse: h }])).toBe(
      "Torsdag 12. november, 2 hendelser",
    );
    expect(dagTekst("2026-11-12", [{ type: "oppgave", oppgave: o1, forfalt: false }])).toBe(
      "Torsdag 12. november, 1 oppgave",
    );
  });

  it("dagTekst teller økter og forfalte økter i fast rekkefølge", () => {
    const o1 = oppgave({ id: "1", frist: "2026-11-11" });
    const o2 = oppgave({ id: "2", frist: "2026-11-11" });
    const h = hendelse({ id: "h", dato: "2026-11-11" });
    const ø = økt({ id: "ø", oppgaveId: "1", dato: "2026-11-11" });
    const elementer = elementerPåDag(
      { oppgaver: [o1, o2], hendelser: [h], økter: [ø] },
      "2026-11-11",
      TOMT_FILTER,
      NÅ,
    );
    expect(dagTekst("2026-11-11", elementer)).toBe("Onsdag 11. november, 2 oppgaver, 1 økt, 1 hendelse");

    const økt1 = { type: "økt", økt: ø, oppgave: o1, nummer: 1, av: 2, forfalt: false } as const;
    const forfalt = { ...økt1, forfalt: true } as const;
    expect(
      dagTekst("2026-11-09", [
        { type: "hendelse", hendelse: h },
        forfalt,
        økt1,
        { type: "oppgave", oppgave: o1, forfalt: true },
        { type: "oppgave", oppgave: o2, forfalt: false },
        økt1,
        forfalt,
      ]),
    ).toBe("Mandag 9. november, 1 oppgave, 1 forfalt oppgave, 2 økter, 2 forfalte økter, 1 hendelse");
    expect(dagTekst("2026-11-09", [forfalt])).toBe("Mandag 9. november, 1 forfalt økt");
  });

  it("dagTekst nevner forfalte", () => {
    const o = oppgave({ id: "o", frist: "2026-11-09" });
    const elementer = elementerPåDag({ økter: [], oppgaver: [o], hendelser: [] }, "2026-11-09", TOMT_FILTER, NÅ);
    expect(dagTekst("2026-11-09", elementer)).toBe("Mandag 9. november, 1 forfalt oppgave");
    expect(
      dagTekst("2026-11-09", [...elementer, { type: "oppgave", oppgave: o, forfalt: true }]),
    ).toBe("Mandag 9. november, 2 forfalte oppgaver");
  });
});

describe("synligeIDag og celletittel (Lenas gjennomgang av del 1)", () => {
  const eier = oppgave({ id: "eier", tekst: "Levere rapport" });
  const øktEl = (id: string, start: string, nummer: number): Kalenderelement => ({
    type: "økt",
    økt: økt({ id, oppgaveId: "eier", dato: "2026-11-16", start }),
    oppgave: eier,
    nummer,
    av: 3,
    forfalt: false,
  });
  const møte: Kalenderelement = { type: "hendelse", hendelse: hendelse({ id: "m", tittel: "Møte", start: "12:00" }) };
  const frist: Kalenderelement = { type: "oppgave", oppgave: oppgave({ id: "v", tekst: "Vaktplan" }), forfalt: false };
  const frist2: Kalenderelement = { type: "oppgave", oppgave: oppgave({ id: "w", tekst: "Annen" }), forfalt: false };
  const tre = [øktEl("a", "08:00", 1), øktEl("b", "09:00", 2), øktEl("c", "10:00", 3)];

  it("alt får plass: uendret", () => {
    expect(synligeIDag([tre[0], frist], 3)).toEqual([tre[0], frist]);
  });

  it("tre økter, et møte og en frist: to økter og fristen, resten i «+n til»", () => {
    const alle = [...tre, møte, frist];
    expect(synligeIDag(alle, 3)).toEqual([tre[0], tre[1], frist]);
  });

  it("fristen er alt blant de første: ingen endring", () => {
    expect(synligeIDag([tre[0], frist, frist2, møte], 3)).toEqual([tre[0], frist, frist2]);
  });

  it("uten oppgaver: de første etter rekkefølgen", () => {
    expect(synligeIDag([...tre, møte], 3)).toEqual(tre);
  });

  it("forfalt oppgave får også plassen", () => {
    const forfalt: Kalenderelement = { type: "oppgave", oppgave: oppgave({ id: "f", tekst: "Forfalt" }), forfalt: true };
    expect(synligeIDag([...tre, forfalt], 3)).toEqual([tre[0], tre[1], forfalt]);
  });

  it("celletittel: økt med oppgavenavnet foran n/N, hendelse med start, oppgave med tekst", () => {
    expect(celletittel(tre[1])).toBe("09:00 Levere rapport 2/3");
    expect(celletittel(møte)).toBe("12:00 Møte");
    expect(celletittel(frist)).toBe("Vaktplan");
  });
});
