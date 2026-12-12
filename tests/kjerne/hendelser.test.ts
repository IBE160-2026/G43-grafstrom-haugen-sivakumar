import { describe, expect, it } from "vitest";
import {
  dagensHendelser,
  endreSerie,
  erOver,
  ettÅrEtter,
  foldUt,
  type Hendelsesfelter,
  type Hendelsesutkast,
  iSerie,
  slettSerie,
  slutterNesteDag,
  validerGjentakelse,
  validerHendelse,
  visTid,
} from "@/kjerne/hendelser";
import { hendelseSkjema, type Hendelse } from "@/kjerne/skjema";

const GYLDIG: Hendelsesutkast = {
  tittel: "Vakt",
  dato: "2026-11-03",
  start: "16:00",
  slutt: "21:00",
};

// Mandag 2026-11-02, tirsdag 2026-11-03 og onsdag 2026-11-04.
const MANDAG = "2026-11-02";
const TIRSDAG = "2026-11-03";
const ONSDAG = "2026-11-04";

function h(tittel: string, dato: string, start: string, slutt: string) {
  return { tittel, dato, start, slutt };
}

function tirsdag(t: number, m = 0): Date {
  return new Date(2026, 10, 3, t, m);
}

describe("validerHendelse", () => {
  it("godtar en gyldig hendelse", () => {
    expect(validerHendelse(GYLDIG)).toEqual({ gyldig: true });
  });

  it("godtar en hendelse over midnatt", () => {
    expect(
      validerHendelse({ ...GYLDIG, start: "21:00", slutt: "07:30" }),
    ).toEqual({ gyldig: true });
  });

  it("avviser lik start og slutt", () => {
    expect(
      validerHendelse({ ...GYLDIG, start: "10:00", slutt: "10:00" }),
    ).toEqual({ gyldig: false, feil: { slutt: "lik-start" } });
  });

  it("krever tittel og dato, og tittel med bare mellomrom er tom", () => {
    expect(validerHendelse({ ...GYLDIG, tittel: "  ", dato: "" })).toEqual({
      gyldig: false,
      feil: { tittel: "påkrevd", dato: "påkrevd" },
    });
  });

  it("krever start og slutt", () => {
    expect(validerHendelse({ ...GYLDIG, start: "", slutt: "" })).toEqual({
      gyldig: false,
      feil: { start: "påkrevd", slutt: "påkrevd" },
    });
  });

  it("avviser ugyldig dato og klokkeslett", () => {
    expect(
      validerHendelse({ ...GYLDIG, dato: "2026-02-30", start: "9:00" }),
    ).toEqual({ gyldig: false, feil: { dato: "ugyldig", start: "ugyldig" } });
  });

  it("gir ikke lik-start når et klokkeslett er ugyldig", () => {
    expect(
      validerHendelse({ ...GYLDIG, start: "25:00", slutt: "25:00" }),
    ).toEqual({ gyldig: false, feil: { start: "ugyldig", slutt: "ugyldig" } });
  });
});

describe("slutterNesteDag og visTid", () => {
  it("viser en vanlig hendelse uten (+1 dag)", () => {
    expect(slutterNesteDag(GYLDIG)).toBe(false);
    expect(visTid(GYLDIG)).toBe("16:00 – 21:00");
  });

  it("viser en nattevakt med (+1 dag)", () => {
    const natt = { start: "21:00", slutt: "07:30" };
    expect(slutterNesteDag(natt)).toBe(true);
    expect(visTid(natt)).toBe("21:00 – 07:30 (+1 dag)");
  });
});

describe("erOver", () => {
  const formiddag = h("Møte", TIRSDAG, "10:00", "12:00");

  it("er over når «nå» er lik slutten", () => {
    expect(erOver(formiddag, tirsdag(12))).toBe(true);
  });

  it("er ikke over ett minutt før", () => {
    expect(erOver(formiddag, tirsdag(11, 59))).toBe(false);
  });

  it("regner nattevakt over årsskiftet", () => {
    const nyttår = h("Vakt", "2026-12-31", "23:30", "00:30");
    expect(erOver(nyttår, new Date(2027, 0, 1, 0, 15))).toBe(false);
    expect(erOver(nyttår, new Date(2027, 0, 1, 0, 30))).toBe(true);
  });

  it("regner nattevakt over månedsskiftet", () => {
    const natt = h("Vakt", "2026-11-30", "21:00", "07:30");
    expect(erOver(natt, new Date(2026, 11, 1, 7, 29))).toBe(false);
    expect(erOver(natt, new Date(2026, 11, 1, 7, 30))).toBe(true);
  });

  it("regner nattevakt inn på skuddårsdagen", () => {
    const natt = h("Vakt", "2028-02-28", "21:00", "07:30");
    expect(erOver(natt, new Date(2028, 1, 29, 7, 29))).toBe(false);
    expect(erOver(natt, new Date(2028, 1, 29, 7, 30))).toBe(true);
  });

  it("regner nattevakt fra 28. februar i et vanlig år", () => {
    const natt = h("Vakt", "2027-02-28", "21:00", "07:30");
    expect(erOver(natt, new Date(2027, 2, 1, 7, 29))).toBe(false);
    expect(erOver(natt, new Date(2027, 2, 1, 7, 30))).toBe(true);
  });

  it("regner nattevakt over overgangen til vintertid", () => {
    const natt = h("Vakt", "2026-10-25", "21:00", "07:30");
    expect(erOver(natt, new Date(2026, 9, 26, 7, 29))).toBe(false);
    expect(erOver(natt, new Date(2026, 9, 26, 7, 30))).toBe(true);
  });

  it("regner hendelse som slutter kl. 00:00", () => {
    const kveld = h("Kveld", TIRSDAG, "22:00", "00:00");
    expect(visTid(kveld)).toBe("22:00 – 00:00 (+1 dag)");
    expect(erOver(kveld, tirsdag(23, 59))).toBe(false);
    expect(erOver(kveld, new Date(2026, 10, 4, 0, 0))).toBe(true);
  });
});

describe("dagensHendelser", () => {
  it("tar dagens hendelser sortert etter starttid", () => {
    const tolv = h("Tolv", TIRSDAG, "12:00", "13:00");
    const ni = h("Ni", TIRSDAG, "09:00", "10:00");
    const imorgen = h("I morgen", ONSDAG, "08:00", "09:00");
    expect(dagensHendelser([tolv, imorgen, ni], tirsdag(8))).toEqual([ni, tolv]);
  });

  it("tar ikke med en hendelse som slutter akkurat nå", () => {
    const møte = h("Møte", TIRSDAG, "10:00", "12:00");
    expect(dagensHendelser([møte], tirsdag(12))).toEqual([]);
  });

  it("tar med en hendelse ett minutt før slutt", () => {
    const møte = h("Møte", TIRSDAG, "10:00", "12:00");
    expect(dagensHendelser([møte], tirsdag(11, 59))).toEqual([møte]);
  });

  it("tar med en nattevakt som starter i dag", () => {
    const natt = h("Natt", TIRSDAG, "21:00", "07:30");
    expect(dagensHendelser([natt], tirsdag(22))).toEqual([natt]);
  });

  it("tar med en nattevakt fra i går først i lista", () => {
    const natt = h("Natt", MANDAG, "21:00", "07:30");
    const tidlig = h("Tidlig", TIRSDAG, "00:30", "03:00");
    expect(dagensHendelser([tidlig, natt], tirsdag(2))).toEqual([natt, tidlig]);
  });

  it("tar ikke med en nattevakt fra i går som er over", () => {
    const natt = h("Natt", MANDAG, "21:00", "07:30");
    expect(dagensHendelser([natt], tirsdag(7, 30))).toEqual([]);
  });

  it("tar ikke med en nattevakt fra i forgårs", () => {
    const natt = h("Natt", "2026-11-01", "21:00", "07:30");
    expect(dagensHendelser([natt], tirsdag(2))).toEqual([]);
  });

  it("tar med en nattevakt fra i går over overgangen til sommertid", () => {
    const natt = h("Natt", "2026-03-29", "21:00", "07:30");
    expect(dagensHendelser([natt], new Date(2026, 2, 30, 2, 0))).toEqual([natt]);
  });

  it("tar ikke med en vanlig hendelse fra i går", () => {
    const kveld = h("Kveld", MANDAG, "16:00", "21:00");
    expect(dagensHendelser([kveld], tirsdag(2))).toEqual([]);
  });

  it("tar med en nattevakt fra i går over månedsskiftet", () => {
    const natt = h("Natt", "2026-11-30", "21:00", "07:30");
    expect(dagensHendelser([natt], new Date(2026, 11, 1, 2, 0))).toEqual([natt]);
  });

  it("tar med en nattevakt fra i går over årsskiftet", () => {
    const natt = h("Natt", "2026-12-31", "23:30", "00:30");
    expect(dagensHendelser([natt], new Date(2027, 0, 1, 0, 15))).toEqual([natt]);
  });

  it("endrer ikke lista den får", () => {
    const tolv = h("Tolv", TIRSDAG, "12:00", "13:00");
    const ni = h("Ni", TIRSDAG, "09:00", "10:00");
    const liste = [tolv, ni];
    dagensHendelser(liste, tirsdag(8));
    expect(liste).toEqual([tolv, ni]);
  });
});

// ---------------------------------------------------------------------------
// Gjentakende hendelser (5.7). Vitest kjører i Europe/Oslo (vitest.config.mts).
// ---------------------------------------------------------------------------

/** Id-er i rekkefølge: id-1, id-2, … */
function teller(prefiks = "id") {
  let n = 0;
  return () => `${prefiks}-${++n}`;
}

const MAL = {
  tittel: "Trening",
  dato: "2026-12-03",
  start: "18:00",
  slutt: "20:00",
  skjulTittelForKi: false,
  createdAt: "2026-12-02T10:00:00.000Z",
};

/** Serie S: hver uke 3., 10., 17. og 24. des 2026, 18:00–20:00, sluttdato 24. des. */
function serieS(): Hendelse[] {
  return foldUt(MAL, { hver: "uke", sluttdato: "2026-12-24" }, "S", teller("s"));
}

const ENKEL: Hendelse = {
  ...MAL,
  id: "enkel",
  tittel: "Kamp",
  dato: "2026-12-10",
  seriesId: null,
  gjentakelse: null,
};

/** Feltene fra Endre for raden `h`, med endringene. */
function felter(h: Hendelse, endring: Partial<Hendelsesfelter> = {}): Hendelsesfelter {
  const { tittel, dato, start, slutt, skjulTittelForKi } = h;
  return { tittel, dato, start, slutt, skjulTittelForKi, ...endring };
}

function rad(hendelser: readonly Hendelse[], dato: string): Hendelse {
  return hendelser.find((h) => h.dato === dato)!;
}

describe("foldUt (5.7)", () => {
  it("hver uke: 3., 10. og 17. des med felles seriesId og samme gjentakelse", () => {
    const rader = foldUt(MAL, { hver: "uke", sluttdato: "2026-12-17" }, "serie", teller());
    expect(rader.map((r) => r.dato)).toEqual(["2026-12-03", "2026-12-10", "2026-12-17"]);
    expect(rader.map((r) => r.id)).toEqual(["id-1", "id-2", "id-3"]);
    for (const r of rader) {
      expect(r).toMatchObject({
        tittel: "Trening",
        start: "18:00",
        slutt: "20:00",
        createdAt: MAL.createdAt,
        seriesId: "serie",
        gjentakelse: { hver: "uke", sluttdato: "2026-12-17" },
      });
      expect(hendelseSkjema.safeParse(r).success).toBe(true);
      expect(iSerie(r)).toBe(true);
    }
  });

  it("tre uker fram gir 4 rader (akseptkriteriet)", () => {
    expect(foldUt(MAL, { hver: "uke", sluttdato: "2026-12-24" }, "s", teller())).toHaveLength(4);
  });

  it("annenhver uke: 3. og 17. des til og med 30. des", () => {
    const rader = foldUt(MAL, { hver: "annenhver-uke", sluttdato: "2026-12-30" }, "s", teller());
    expect(rader.map((r) => r.dato)).toEqual(["2026-12-03", "2026-12-17"]);
  });

  it("sluttdato = dato gir 1 rad med seriesId", () => {
    const rader = foldUt(MAL, { hver: "uke", sluttdato: "2026-12-03" }, "s", teller());
    expect(rader).toHaveLength(1);
    expect(rader[0].seriesId).toBe("s");
  });

  it("over sommertid: 25.3, 1.4 og 8.4 2027", () => {
    const rader = foldUt({ ...MAL, dato: "2027-03-25" }, { hver: "uke", sluttdato: "2027-04-08" }, "s", teller());
    expect(rader.map((r) => r.dato)).toEqual(["2027-03-25", "2027-04-01", "2027-04-08"]);
  });

  it("nattevakt i serie: hver rad vises med «(+1 dag)»", () => {
    const rader = foldUt(
      { ...MAL, start: "21:00", slutt: "07:30" },
      { hver: "uke", sluttdato: "2026-12-17" },
      "s",
      teller(),
    );
    expect(rader.map(visTid)).toEqual(Array(3).fill("21:00 – 07:30 (+1 dag)"));
  });

  it("radene deler ikke gjentakelse-objektet", () => {
    const [a, b] = foldUt(MAL, { hver: "uke", sluttdato: "2026-12-10" }, "s", teller());
    expect(a.gjentakelse).not.toBe(b.gjentakelse);
  });

  it("stopper ved år 9999: rader til og med 29.12, og løkka ender", () => {
    const rader = foldUt({ ...MAL, dato: "9999-12-01" }, { hver: "uke", sluttdato: "9999-12-31" }, "s", teller());
    expect(rader.map((r) => r.dato)).toEqual(["9999-12-01", "9999-12-08", "9999-12-15", "9999-12-22", "9999-12-29"]);
  });

  it("ugyldig sluttdato ender også", () => {
    expect(foldUt({ ...MAL, dato: "9999-12-20" }, { hver: "uke", sluttdato: "tull" }, "s", teller())).toHaveLength(2);
  });

  it("sluttdato før datoen gir ingen rader", () => {
    expect(foldUt(MAL, { hver: "uke", sluttdato: "2026-12-02" }, "s", teller())).toEqual([]);
  });
});

describe("iSerie (5.7)", () => {
  it("bare når både seriesId og gjentakelse er satt", () => {
    const g = { hver: "uke" as const, sluttdato: "2026-12-24" };
    expect(iSerie({ seriesId: "s", gjentakelse: g })).toBe(true);
    expect(iSerie({ seriesId: "s", gjentakelse: null })).toBe(false);
    expect(iSerie({ seriesId: null, gjentakelse: g })).toBe(false);
    expect(iSerie({ seriesId: null, gjentakelse: null })).toBe(false);
  });
});

describe("validerGjentakelse og ettÅrEtter (5.7)", () => {
  it("Gjenta Ingen: sluttdatoen valideres ikke", () => {
    expect(validerGjentakelse("2026-12-03", "ingen", "")).toEqual({ gyldig: true });
    expect(validerGjentakelse("2026-12-03", "ingen", "2026-12-01")).toEqual({ gyldig: true });
    expect(validerGjentakelse("2026-12-03", "ingen", "tull")).toEqual({ gyldig: true });
  });

  it.each([
    ["mangler", "", "påkrevd"],
    ["ugyldig", "2026-02-30", "ugyldig"],
    ["før datoen", "2026-12-02", "før-dato"],
    ["over ett år", "2027-12-04", "for-langt"],
  ] as const)("sluttdato %s gir %s", (_, sluttdato, feil) => {
    expect(validerGjentakelse("2026-12-03", "uke", sluttdato)).toEqual({ gyldig: false, feil });
    expect(validerGjentakelse("2026-12-03", "annenhver-uke", sluttdato)).toEqual({ gyldig: false, feil });
  });

  it("samme dag og nøyaktig ett år etter er lov", () => {
    expect(validerGjentakelse("2026-12-03", "uke", "2026-12-03")).toEqual({ gyldig: true });
    expect(validerGjentakelse("2026-12-03", "uke", "2027-12-03")).toEqual({ gyldig: true });
  });

  it("fra 29.2 er grensen 28.2 året etter", () => {
    expect(ettÅrEtter("2028-02-29")).toBe("2029-02-28");
    expect(validerGjentakelse("2028-02-29", "uke", "2029-02-28")).toEqual({ gyldig: true });
    expect(validerGjentakelse("2028-02-29", "uke", "2029-03-01")).toEqual({ gyldig: false, feil: "for-langt" });
  });

  it("før-dato og for-langt sjekkes ikke når datoen er ugyldig", () => {
    expect(validerGjentakelse("", "uke", "2026-01-01")).toEqual({ gyldig: true });
    expect(validerGjentakelse("2026-02-30", "uke", "2030-01-01")).toEqual({ gyldig: true });
    expect(validerGjentakelse("", "uke", "")).toEqual({ gyldig: false, feil: "påkrevd" });
  });

  it("ettÅrEtter går ikke over år 9999", () => {
    expect(ettÅrEtter("9999-06-01")).toBe("9999-12-31");
  });
});

describe("endreSerie (5.7)", () => {
  it("Bare denne: bare 10. des endres og løsnes, resten av S uendret", () => {
    const s = serieS();
    const valgt = rad(s, "2026-12-10");
    const ny = endreSerie([...s, ENKEL], valgt.id, felter(valgt, { start: "19:00" }), "denne", teller("ny"))!;
    expect(ny).toEqual([
      s[0],
      { ...valgt, start: "19:00", seriesId: null, gjentakelse: null },
      s[2],
      s[3],
      ENKEL,
    ]);
  });

  it("Bare denne med ny dato: 11. des løsnet, resten uendret", () => {
    const s = serieS();
    const valgt = rad(s, "2026-12-10");
    const ny = endreSerie(s, valgt.id, felter(valgt, { dato: "2026-12-11" }), "denne", teller("ny"))!;
    expect(ny[1]).toEqual({ ...valgt, dato: "2026-12-11", seriesId: null, gjentakelse: null });
    expect([ny[0], ny[2], ny[3]]).toEqual([s[0], s[2], s[3]]);
  });

  it("Senere: 3. og 10. uendret med sluttdato 16. des, 17. og 24. 19:00 med samme id-er og ny seriesId", () => {
    const s = serieS();
    const valgt = rad(s, "2026-12-17");
    const ny = endreSerie([ENKEL, ...s], valgt.id, felter(valgt, { start: "19:00", tittel: "Kamp" }), "senere", () => "S2")!;
    expect(ny).toEqual([
      ENKEL,
      { ...s[0], gjentakelse: { hver: "uke", sluttdato: "2026-12-16" } },
      { ...s[1], gjentakelse: { hver: "uke", sluttdato: "2026-12-16" } },
      { ...s[2], tittel: "Kamp", start: "19:00", seriesId: "S2" },
      { ...s[3], tittel: "Kamp", start: "19:00", seriesId: "S2" },
    ]);
    // Dato, id, createdAt og gjentakelse beholdes på de senere radene.
    expect(ny[3].gjentakelse).toEqual(s[2].gjentakelse);
  });

  it("Senere etter Bare denne-sletting: 10. og 24. endres, 17. kommer ikke tilbake", () => {
    const s = serieS();
    const utenSytten = slettSerie(s, rad(s, "2026-12-17").id, "denne")!;
    const valgt = rad(utenSytten, "2026-12-10");
    const ny = endreSerie(utenSytten, valgt.id, felter(valgt, { start: "19:00" }), "senere", () => "S2")!;
    // 3. des står alene igjen i S og løsnes (retro-tiltak #16).
    expect(ny.map((h) => [h.dato, h.start, h.seriesId])).toEqual([
      ["2026-12-03", "18:00", null],
      ["2026-12-10", "19:00", "S2"],
      ["2026-12-24", "19:00", "S2"],
    ]);
  });

  it("Senere på første: alle fire endres med ny seriesId", () => {
    const s = serieS();
    const ny = endreSerie(s, s[0].id, felter(s[0], { skjulTittelForKi: true }), "senere", () => "S2")!;
    expect(ny).toEqual(s.map((h) => ({ ...h, skjulTittelForKi: true, seriesId: "S2" })));
  });

  it("Senere med ny dato gir null: en ny dato gjelder bare denne", () => {
    const s = serieS();
    expect(endreSerie(s, s[1].id, felter(s[1], { dato: "2026-12-11" }), "senere", teller())).toBeNull();
  });

  it("enkelthendelse: endres som før, uansett omfang", () => {
    const halv: Hendelse = { ...ENKEL, id: "halv", seriesId: "x" };
    for (const omfang of ["denne", "senere"] as const) {
      expect(endreSerie([ENKEL, halv], "enkel", felter(ENKEL, { start: "19:00" }), omfang, teller())).toEqual([
        { ...ENKEL, start: "19:00" },
        halv,
      ]);
      expect(endreSerie([ENKEL, halv], "halv", felter(halv, { start: "19:00" }), omfang, teller())).toEqual([
        ENKEL,
        { ...halv, start: "19:00" },
      ]);
    }
  });

  it("ukjent id gir null", () => {
    expect(endreSerie(serieS(), "finnes-ikke", felter(ENKEL), "denne", teller())).toBeNull();
  });

  it("andre serier røres ikke", () => {
    const s = serieS();
    const t = foldUt({ ...MAL, tittel: "Vakt" }, { hver: "uke", sluttdato: "2026-12-24" }, "T", teller("t"));
    const ny = endreSerie([...s, ...t], s[2].id, felter(s[2], { start: "19:00" }), "senere", () => "S2")!;
    expect(ny.slice(4)).toEqual(t);
  });
});

describe("enslig rad mister serien (retro-tiltak #16)", () => {
  const løsnet = (h: Hendelse): Hendelse => ({ ...h, seriesId: null, gjentakelse: null });
  /** S med bare 3. og 10. des. */
  function toRader(): Hendelse[] {
    return foldUt(MAL, { hver: "uke", sluttdato: "2026-12-10" }, "S", teller("s"));
  }
  /** En annen serie med én rad som ikke blir berørt. */
  const ENSLIG_T: Hendelse = {
    ...MAL,
    id: "t",
    dato: "2026-12-05",
    seriesId: "T",
    gjentakelse: { hver: "uke", sluttdato: "2026-12-05" },
  };

  it("slett Senere på 10. des: 3. des står igjen løsnet", () => {
    const s = serieS();
    expect(slettSerie([...s, ENKEL, ENSLIG_T], s[1].id, "senere")).toEqual([løsnet(s[0]), ENKEL, ENSLIG_T]);
  });

  it("slett Bare denne i serie med to rader: den andre løsnes", () => {
    const s = toRader();
    expect(slettSerie([...s, ENSLIG_T], s[1].id, "denne")).toEqual([løsnet(s[0]), ENSLIG_T]);
  });

  it("slett Bare denne i serie med flere rader: serien beholdes", () => {
    const s = serieS();
    expect(slettSerie(s, s[1].id, "denne")!.every((h) => h.seriesId === "S")).toBe(true);
  });

  it("endre Bare denne i serie med to rader: begge løsnes", () => {
    const s = toRader();
    const ny = endreSerie([...s, ENSLIG_T], s[1].id, felter(s[1], { start: "19:00" }), "denne", teller())!;
    expect(ny).toEqual([løsnet(s[0]), { ...løsnet(s[1]), start: "19:00" }, ENSLIG_T]);
  });

  it("endre Senere på 10. des: 3. løsnet, 10.–24. i ny felles serie med uendret gjentakelse", () => {
    const s = serieS();
    const ny = endreSerie([...s, ENSLIG_T], s[1].id, felter(s[1], { start: "19:00" }), "senere", () => "S2")!;
    expect(ny).toEqual([
      løsnet(s[0]),
      { ...s[1], start: "19:00", seriesId: "S2" },
      { ...s[2], start: "19:00", seriesId: "S2" },
      { ...s[3], start: "19:00", seriesId: "S2" },
      ENSLIG_T,
    ]);
  });

  it("endre Senere på siste: 3.–17. med sluttdato 23. des, 24. løsnet", () => {
    const s = serieS();
    const ny = endreSerie([...s, ENSLIG_T], s[3].id, felter(s[3], { start: "19:00" }), "senere", () => "S2")!;
    const avsluttet = (h: Hendelse): Hendelse => ({ ...h, gjentakelse: { hver: "uke", sluttdato: "2026-12-23" } });
    expect(ny).toEqual([avsluttet(s[0]), avsluttet(s[1]), avsluttet(s[2]), { ...løsnet(s[3]), start: "19:00" }, ENSLIG_T]);
  });
});

describe("slettSerie (5.7)", () => {
  it("Bare denne: bare raden slettes", () => {
    const s = serieS();
    expect(slettSerie([...s, ENKEL], s[1].id, "denne")).toEqual([s[0], s[2], s[3], ENKEL]);
  });

  it("Senere: 3. og 10. igjen med sluttdato 16. des", () => {
    const s = serieS();
    expect(slettSerie([...s, ENKEL], s[2].id, "senere")).toEqual([
      { ...s[0], gjentakelse: { hver: "uke", sluttdato: "2026-12-16" } },
      { ...s[1], gjentakelse: { hver: "uke", sluttdato: "2026-12-16" } },
      ENKEL,
    ]);
  });

  it("Senere på første: hele serien slettes", () => {
    const s = serieS();
    expect(slettSerie([ENKEL, ...s], s[0].id, "senere")).toEqual([ENKEL]);
  });

  it("enkelthendelse: bare raden slettes, også med Senere", () => {
    const s = serieS();
    expect(slettSerie([ENKEL, ...s], "enkel", "senere")).toEqual(s);
  });

  it("ukjent id gir null", () => {
    expect(slettSerie(serieS(), "finnes-ikke", "denne")).toBeNull();
  });
});
