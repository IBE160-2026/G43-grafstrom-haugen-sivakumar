import { describe, expect, it } from "vitest";
import { flatElementer, passerFilter, TOMT_FILTER } from "@/kjerne/filter";
import { oppgavensØkter, øktelementer, øktVises } from "@/kjerne/okt-liste";
import { endretØkt, nyØkt, utkastFraØkt, validerØkt } from "@/kjerne/okt-utkast";
import type { Hendelse, Oppgave, Økt } from "@/kjerne/skjema";
import { smarteLister, type SmartListe } from "@/kjerne/smarte-lister";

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

function økt(felt: Partial<Økt> & { id: string; oppgaveId: string }): Økt {
  return {
    dato: "2026-12-04",
    start: "10:00",
    slutt: "12:00",
    kilde: "manuell",
    avhuket: null,
    createdAt: "2026-11-01T10:00:00.000Z",
    ...felt,
  };
}

function hendelse(felt: Partial<Hendelse> & { id: string }): Hendelse {
  return {
    tittel: `Hendelse ${felt.id}`,
    dato: "2026-12-04",
    start: "18:00",
    slutt: "20:00",
    skjulTittelForKi: false,
    seriesId: null,
    gjentakelse: null,
    createdAt: "2026-11-01T10:00:00.000Z",
    ...felt,
  };
}

/** Lokal tid (TZ er låst til Europe/Oslo i vitest.config.mts). */
function lokal(dato: string, timer = 12, minutter = 0): Date {
  const [år, måned, dag] = dato.split("-").map(Number);
  return new Date(år, måned - 1, dag, timer, minutter);
}

function ider(elementer: readonly { type: string }[]): string[] {
  return elementer.map((e) => {
    const x = e as SmartListe["elementer"][number];
    return x.type === "oppgave" ? x.oppgave.id : x.type === "hendelse" ? x.hendelse.id : x.økt.id;
  });
}

const liste = (lister: SmartListe[], navn: SmartListe["liste"]) => lister.find((l) => l.liste === navn)!;

// Fredag 4. desember 2026.
const FREDAG = lokal("2026-12-04", 8);

describe("validerØkt", () => {
  const GYLDIG = { dato: "2026-12-04", start: "10:00", slutt: "12:00" };

  it("gyldig økt", () => {
    expect(validerØkt(GYLDIG)).toEqual({ gyldig: true });
  });

  it("slutt før start gir «før-start» ved Slutt", () => {
    expect(validerØkt({ ...GYLDIG, start: "12:00", slutt: "10:00" })).toEqual({
      gyldig: false,
      feil: { slutt: "før-start" },
    });
  });

  it("lik start og slutt gir «før-start»", () => {
    expect(validerØkt({ ...GYLDIG, slutt: "10:00" })).toEqual({ gyldig: false, feil: { slutt: "før-start" } });
  });

  it("tomme og ugyldige felt", () => {
    expect(validerØkt({ dato: "", start: "", slutt: "" })).toEqual({
      gyldig: false,
      feil: { dato: "påkrevd", start: "påkrevd", slutt: "påkrevd" },
    });
    expect(validerØkt({ dato: "2026-02-30", start: "25:00", slutt: "12:00" })).toEqual({
      gyldig: false,
      feil: { dato: "ugyldig", start: "ugyldig" },
    });
  });

  it.each([
    ["15 minutter", { start: "10:00", slutt: "10:15" }],
    ["kl. 02:00", { start: "02:00", slutt: "03:00" }],
    ["sent på kvelden", { start: "23:00", slutt: "23:59" }],
  ])("ingen grenser fra FR-49: %s er gyldig", (_, tid) => {
    expect(validerØkt({ ...GYLDIG, ...tid })).toEqual({ gyldig: true });
  });

  it("nyØkt har kilde «manuell» og avhuket null", () => {
    expect(nyØkt("o1", GYLDIG, "ø1", new Date("2026-12-03T11:00:00.000Z"))).toEqual({
      id: "ø1",
      oppgaveId: "o1",
      dato: "2026-12-04",
      start: "10:00",
      slutt: "12:00",
      kilde: "manuell",
      avhuket: null,
      createdAt: "2026-12-03T11:00:00.000Z",
    });
  });
});

describe("Endre tid (6.2)", () => {
  it("utkastFraØkt gir øktas dato, start og slutt", () => {
    expect(utkastFraØkt(økt({ id: "a", oppgaveId: "o" }))).toEqual({
      dato: "2026-12-04",
      start: "10:00",
      slutt: "12:00",
    });
  });

  it("endretØkt endrer bare tiden og beholder id, kilde, avhuket og createdAt", () => {
    const gammel = økt({ id: "a", oppgaveId: "o", kilde: "ki", avhuket: "2026-12-04T09:00:00.000Z" });
    expect(endretØkt(gammel, { dato: "2026-12-05", start: "14:00", slutt: "15:00" })).toEqual({
      ...gammel,
      dato: "2026-12-05",
      start: "14:00",
      slutt: "15:00",
    });
  });

  it("utkastet fra en økt er gyldig med den samme valideringen", () => {
    expect(validerØkt(utkastFraØkt(økt({ id: "a", oppgaveId: "o" })))).toEqual({ gyldig: true });
  });
});

describe("n/N og lista etter endring, sletting og avhuking (6.2)", () => {
  const tre = [
    økt({ id: "a", oppgaveId: "o", dato: "2026-12-04" }),
    økt({ id: "b", oppgaveId: "o", dato: "2026-12-05" }),
    økt({ id: "c", oppgaveId: "o", dato: "2026-12-06" }),
  ];
  const nr = (økter: Økt[]) =>
    øktelementer({ oppgaver: [oppgave({ id: "o" })], økter }, FREDAG).map((e) => `${e.økt.id} ${e.nummer}/${e.av}`);

  it("sletter 2/3: de to andre blir 1/2 og 2/2", () => {
    expect(nr(tre.filter((ø) => ø.id !== "b"))).toEqual(["a 1/2", "c 2/2"]);
  });

  it("ny dato flytter økta og nummeret", () => {
    const flyttet = tre.map((ø) => (ø.id === "a" ? endretØkt(ø, { dato: "2026-12-07", start: "14:00", slutt: "15:00" }) : ø));
    expect(nr(flyttet)).toEqual(["b 1/3", "c 2/3", "a 3/3"]);
  });

  it("avhuket økt i dag står i «I dag»; avhuket økt i går forsvinner fra «Forfalt»", () => {
    const oppgaver = [oppgave({ id: "o" })];
    const idag = økt({ id: "i", oppgaveId: "o", dato: "2026-12-04", avhuket: "2026-12-04T07:00:00.000Z" });
    const igår = økt({ id: "g", oppgaveId: "o", dato: "2026-12-03" });
    const lister = smarteLister({ oppgaver, hendelser: [], økter: [idag, igår] }, FREDAG);
    expect(ider(liste(lister, "I dag").elementer)).toContain("i");
    expect(ider(liste(lister, "Forfalt").elementer)).toEqual(["g"]);

    const avhuketIgår = { ...igår, avhuket: "2026-12-04T07:00:00.000Z" };
    const etter = smarteLister({ oppgaver, hendelser: [], økter: [idag, avhuketIgår] }, FREDAG);
    expect(ider(liste(etter, "Forfalt").elementer)).toEqual([]);
    // N teller fortsatt alle øktene.
    expect(nr([idag, avhuketIgår])).toEqual(["i 2/2"]);
  });
});

describe("nummerering n/N", () => {
  it("tre økter 6.12, 4.12, 5.12 gir 4.12 = 1/3, 5.12 = 2/3, 6.12 = 3/3", () => {
    const økter = [
      økt({ id: "c", oppgaveId: "o", dato: "2026-12-06" }),
      økt({ id: "a", oppgaveId: "o", dato: "2026-12-04" }),
      økt({ id: "b", oppgaveId: "o", dato: "2026-12-05" }),
    ];
    const elementer = øktelementer({ oppgaver: [oppgave({ id: "o" })], økter }, FREDAG);
    expect(elementer.map((e) => [e.økt.id, e.nummer, e.av])).toEqual([
      ["a", 1, 3],
      ["b", 2, 3],
      ["c", 3, 3],
    ]);
  });

  it("samme dag sorteres etter start, og hver oppgave nummereres for seg", () => {
    const økter = [
      økt({ id: "sen", oppgaveId: "o", start: "14:00", slutt: "15:00" }),
      økt({ id: "tidlig", oppgaveId: "o", start: "08:00", slutt: "09:00" }),
      økt({ id: "annen", oppgaveId: "p", start: "09:00", slutt: "10:00" }),
    ];
    expect(oppgavensØkter(økter, "o").map((ø) => ø.id)).toEqual(["tidlig", "sen"]);
    const elementer = øktelementer({ oppgaver: [oppgave({ id: "o" }), oppgave({ id: "p" })], økter }, FREDAG);
    expect(elementer.map((e) => `${e.økt.id} ${e.nummer}/${e.av}`)).toEqual(["tidlig 1/2", "annen 1/1", "sen 2/2"]);
  });

  it("økter til fullførte oppgaver og oppgaver som ikke er med, vises ikke", () => {
    const økter = [økt({ id: "x", oppgaveId: "ferdig" }), økt({ id: "y", oppgaveId: "borte" })];
    const oppgaver = [oppgave({ id: "ferdig", fullført: "2026-12-01T10:00:00.000Z" })];
    expect(øktelementer({ oppgaver, økter }, FREDAG)).toEqual([]);
  });

  it("en avhuket økt står til dagen er over", () => {
    const avhuket = økt({ id: "a", oppgaveId: "o", avhuket: "2026-12-04T10:00:00.000Z" });
    expect(øktVises(avhuket, lokal("2026-12-04", 23, 59))).toBe(true);
    expect(øktVises(avhuket, lokal("2026-12-05", 0))).toBe(false);
    expect(øktVises({ ...avhuket, avhuket: null }, lokal("2026-12-05", 0))).toBe(true);
  });
});

describe("smarteLister med økter (6.1)", () => {
  it("økta står i lista for sin dato", () => {
    const lister = smarteLister(
      {
        oppgaver: [oppgave({ id: "o", frist: "2026-12-20" })],
        økter: [
          økt({ id: "idag", oppgaveId: "o", dato: "2026-12-04" }),
          økt({ id: "lørdag", oppgaveId: "o", dato: "2026-12-05" }),
          økt({ id: "senere", oppgaveId: "o", dato: "2026-12-10" }),
        ],
      },
      FREDAG,
    );
    expect(ider(liste(lister, "I dag").elementer)).toEqual(["idag"]);
    expect(ider(liste(lister, "Denne uken").elementer)).toEqual(["lørdag"]);
    expect(ider(liste(lister, "Senere").elementer)).toEqual(["senere", "o"]);
  });

  it("økt i går som ikke er huket av, står i «Forfalt»", () => {
    const lister = smarteLister(
      { oppgaver: [oppgave({ id: "o", frist: "2026-12-20" })], økter: [økt({ id: "igår", oppgaveId: "o", dato: "2026-12-03" })] },
      FREDAG,
    );
    expect(ider(liste(lister, "Forfalt").elementer)).toEqual(["igår"]);
    expect(liste(lister, "Forfalt").antall).toBe(1);
  });

  it("på samme dato står økta før oppgaven, og økter etter starttid", () => {
    const lister = smarteLister(
      {
        oppgaver: [oppgave({ id: "o", frist: "2026-12-04" })],
        økter: [
          økt({ id: "ti", oppgaveId: "o", start: "10:00", slutt: "11:00" }),
          økt({ id: "ni", oppgaveId: "o", start: "09:00", slutt: "10:00" }),
        ],
      },
      FREDAG,
    );
    expect(ider(liste(lister, "I dag").elementer)).toEqual(["ni", "ti", "o"]);
  });

  it("«Forfalt» sorteres etter dato med økter og oppgaver om hverandre", () => {
    const lister = smarteLister(
      {
        oppgaver: [oppgave({ id: "o", frist: "2026-12-02" })],
        økter: [økt({ id: "ø3", oppgaveId: "o", dato: "2026-12-03" }), økt({ id: "ø1", oppgaveId: "o", dato: "2026-12-01" })],
      },
      FREDAG,
    );
    expect(ider(liste(lister, "Forfalt").elementer)).toEqual(["ø1", "o", "ø3"]);
  });

  it("«I dag» med 2 oppgaver, 1 økt og 1 hendelse viser 3", () => {
    const lister = smarteLister(
      {
        oppgaver: [oppgave({ id: "o1", frist: "2026-12-04" }), oppgave({ id: "o2", frist: "2026-12-04" })],
        økter: [økt({ id: "ø", oppgaveId: "o1" })],
        hendelser: [hendelse({ id: "h" })],
      },
      FREDAG,
    );
    expect(ider(liste(lister, "I dag").elementer)).toEqual(["h", "ø", "o1", "o2"]);
    expect(liste(lister, "I dag").antall).toBe(3);
  });

  it("filter Jobb: økt på en Skole-oppgave vises ikke", () => {
    const oppgaver = [
      oppgave({ id: "skole", etikett: "Skole", frist: "2026-12-20" }),
      oppgave({ id: "jobb", etikett: "Jobb", frist: "2026-12-20" }),
    ];
    const økter = [økt({ id: "ø", oppgaveId: "skole" })];
    const filtrert = oppgaver.filter((o) => passerFilter(o, { ...TOMT_FILTER, etikett: "Jobb" }, FREDAG));
    const lister = smarteLister({ oppgaver: filtrert, økter }, FREDAG);
    expect(lister.flatMap((l) => ider(l.elementer))).toEqual(["jobb"]);
    expect(liste(lister, "I dag").antall).toBe(0);
  });

  it("uten økter er listene som før", () => {
    const oppgaver = [oppgave({ id: "o", frist: "2026-12-04" })];
    expect(smarteLister({ oppgaver, økter: [] }, FREDAG)).toEqual(smarteLister({ oppgaver }, FREDAG));
  });
});

describe("flatElementer (6.1)", () => {
  const oppgaver = [
    oppgave({ id: "lav", prioritet: "Lav", frist: "2026-12-04" }),
    oppgave({ id: "høy", prioritet: "Høy", frist: "2026-12-20" }),
  ];
  const økter = [
    økt({ id: "lav-2", oppgaveId: "lav", dato: "2026-12-06" }),
    økt({ id: "lav-1", oppgaveId: "lav", dato: "2026-12-05" }),
    økt({ id: "høy-1", oppgaveId: "høy" }),
  ];

  it("Prioritet: økta står rett etter oppgaven sin, sortert etter dato", () => {
    expect(ider(flatElementer({ oppgaver, økter }, "Prioritet", FREDAG))).toEqual([
      "høy",
      "høy-1",
      "lav",
      "lav-1",
      "lav-2",
    ]);
  });

  it("Nyeste: økta følger oppgaven", () => {
    const nyeste = [
      oppgave({ id: "gammel", createdAt: "2026-11-01T10:00:00.000Z" }),
      oppgave({ id: "ny", createdAt: "2026-11-03T10:00:00.000Z" }),
    ];
    const egne = [økt({ id: "g", oppgaveId: "gammel" }), økt({ id: "n", oppgaveId: "ny" })];
    expect(ider(flatElementer({ oppgaver: nyeste, økter: egne }, "Nyeste", FREDAG))).toEqual(["ny", "n", "gammel", "g"]);
  });

  it("filteret gjelder oppgaven: økter til oppgaver som ikke er med, vises ikke", () => {
    expect(ider(flatElementer({ oppgaver: [oppgaver[1]], økter }, "Prioritet", FREDAG))).toEqual(["høy", "høy-1"]);
  });

  it("n/N regnes over alle oppgavens økter", () => {
    const elementer = flatElementer({ oppgaver, økter }, "Prioritet", FREDAG);
    expect(elementer.flatMap((e) => (e.type === "økt" ? [`${e.økt.id} ${e.nummer}/${e.av}`] : []))).toEqual([
      "høy-1 1/1",
      "lav-1 1/2",
      "lav-2 2/2",
    ]);
  });
});
