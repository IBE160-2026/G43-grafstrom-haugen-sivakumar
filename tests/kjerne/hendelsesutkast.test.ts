import { describe, expect, it } from "vitest";
import {
  TOMT_HENDELSESUTKAST,
  likeHendelsesutkast,
  uendretHendelse,
  utkastFraHendelse,
} from "@/kjerne/hendelsesutkast";
import type { Hendelse } from "@/kjerne/skjema";

describe("likeHendelsesutkast", () => {
  it("bare Gjenta ulik teller som endring", () => {
    expect(likeHendelsesutkast({ ...TOMT_HENDELSESUTKAST, gjenta: "uke" }, TOMT_HENDELSESUTKAST)).toBe(false);
  });

  it("bare «Til og med» ulik teller når Gjenta ikke er Ingen", () => {
    const a = { ...TOMT_HENDELSESUTKAST, gjenta: "uke" as const, sluttdato: "2026-12-31" };
    const b = { ...TOMT_HENDELSESUTKAST, gjenta: "uke" as const };
    expect(likeHendelsesutkast(a, b)).toBe(false);
    expect(likeHendelsesutkast(b, a)).toBe(false);
  });

  it("en skjult «Til og med» teller ikke når Gjenta er Ingen, på begge sider", () => {
    const skjult = { ...TOMT_HENDELSESUTKAST, sluttdato: "2026-12-31" };
    expect(likeHendelsesutkast(skjult, TOMT_HENDELSESUTKAST)).toBe(true);
    expect(likeHendelsesutkast(TOMT_HENDELSESUTKAST, skjult)).toBe(true);
  });
});

describe("uendretHendelse (retro-tiltak #16)", () => {
  const TRENING: Hendelse = {
    id: "h",
    tittel: "Trening",
    dato: "2026-12-10",
    start: "18:00",
    slutt: "20:00",
    skjulTittelForKi: false,
    seriesId: null,
    gjentakelse: null,
    createdAt: "2026-12-02T10:00:00.000Z",
  };
  const utkast = utkastFraHendelse(TRENING);

  it("uendret skjema er uendret", () => {
    expect(uendretHendelse(TRENING, utkast)).toBe(true);
  });

  it("mellomrom bakerst eller foran tittelen teller ikke", () => {
    expect(uendretHendelse(TRENING, { ...utkast, tittel: "Trening " })).toBe(true);
    expect(uendretHendelse(TRENING, { ...utkast, tittel: " Trening" })).toBe(true);
  });

  it("lagret tittel med mellomrom bakerst: uendret skjema er uendret, også med trimmet tittel", () => {
    const medMellomrom = { ...TRENING, tittel: "Trening " };
    expect(uendretHendelse(medMellomrom, utkastFraHendelse(medMellomrom))).toBe(true);
    expect(uendretHendelse(medMellomrom, { ...utkast, tittel: "Trening" })).toBe(true);
    expect(uendretHendelse(medMellomrom, { ...utkast, tittel: "Trening 2" })).toBe(false);
  });

  it("en ekte endring i tittelen teller", () => {
    expect(uendretHendelse(TRENING, { ...utkast, tittel: "Trening 2" })).toBe(false);
  });

  it("endret dato, tid eller 🔒 teller", () => {
    expect(uendretHendelse(TRENING, { ...utkast, dato: "2026-12-11" })).toBe(false);
    expect(uendretHendelse(TRENING, { ...utkast, start: "19:00" })).toBe(false);
    expect(uendretHendelse(TRENING, { ...utkast, slutt: "21:00" })).toBe(false);
    expect(uendretHendelse(TRENING, { ...utkast, skjulTittelForKi: true })).toBe(false);
  });

  it("i Ny teller mellomrom fortsatt (likeHendelsesutkast er uendret)", () => {
    expect(likeHendelsesutkast({ ...utkast, tittel: "Trening " }, utkast)).toBe(false);
  });
});
