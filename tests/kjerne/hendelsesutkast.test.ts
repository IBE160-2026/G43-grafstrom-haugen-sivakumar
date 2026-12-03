import { describe, expect, it } from "vitest";
import { TOMT_HENDELSESUTKAST, likeHendelsesutkast } from "@/kjerne/hendelsesutkast";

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
