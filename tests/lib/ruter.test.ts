import { describe, expect, it } from "vitest";
import { medParameter } from "@/lib/ruter";

describe("medParameter", () => {
  it("legger til med ? når ruta ikke har parametre", () => {
    expect(medParameter("/", "ny", "oppgave")).toBe("/?ny=oppgave");
    expect(medParameter("/kalender", "dag", "2026-11-11")).toBe("/kalender?dag=2026-11-11");
  });

  it("legger til med & når ruta alt har parametre", () => {
    expect(medParameter("/kalender?dag=2026-11-11", "oppgave", "o1")).toBe("/kalender?dag=2026-11-11&oppgave=o1");
  });

  it("koder verdien", () => {
    expect(medParameter("/kalender?dag=2026-11-11", "hendelse", "a b&c=d/æ")).toBe(
      "/kalender?dag=2026-11-11&hendelse=a%20b%26c%3Dd%2F%C3%A6",
    );
  });
});
