import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { KALLGRENSE, lagKallgrense } from "@/lib/ki/kallgrense";

const START = new Date("2026-11-29T12:00:00.000Z");

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(START);
});

afterEach(() => {
  vi.useRealTimers();
});

function fyll(grense: ReturnType<typeof lagKallgrense>, antall: number) {
  for (let i = 0; i < antall; i++) expect(grense.prøv()).toBe(true);
}

describe("kallgrensen (4.4)", () => {
  it("er 10 kall i et vindu på 60 s", () => {
    expect(KALLGRENSE).toEqual({ kall: 10, vinduMs: 60_000 });
  });

  it("slipper gjennom 10 kall og stopper kall nr. 11", () => {
    const grense = lagKallgrense(() => Date.now());
    fyll(grense, 10);
    expect(grense.prøv()).toBe(false);
  });

  it("stopper kall nr. 11 når de 10 ble sendt for 30 s siden", () => {
    const grense = lagKallgrense(() => Date.now());
    fyll(grense, 10);
    vi.advanceTimersByTime(30_000);
    expect(grense.prøv()).toBe(false);
  });

  it("vinduet glir: stoppet ved 59 999 ms, åpent ved 60 000 ms etter det eldste", () => {
    const grense = lagKallgrense(() => Date.now());
    expect(grense.prøv()).toBe(true);
    vi.advanceTimersByTime(1_000);
    fyll(grense, 9);

    vi.setSystemTime(START.getTime() + 59_999);
    expect(grense.prøv()).toBe(false);

    vi.setSystemTime(START.getTime() + 60_000);
    expect(grense.prøv()).toBe(true);
    // Bare det eldste kallet falt ut, så neste stoppes igjen.
    expect(grense.prøv()).toBe(false);
  });

  it("stoppede kall teller ikke (beslutning 1)", () => {
    const grense = lagKallgrense(() => Date.now());
    fyll(grense, 10);
    vi.advanceTimersByTime(10_000);
    for (let i = 0; i < 5; i++) {
      expect(grense.prøv()).toBe(false);
      vi.advanceTimersByTime(5_000);
    }
    vi.setSystemTime(START.getTime() + 60_000);
    fyll(grense, 10);
    expect(grense.prøv()).toBe(false);
  });

  it("omgås ikke når klokka stilles 1 s tilbake", () => {
    const grense = lagKallgrense(() => Date.now());
    fyll(grense, 10);
    vi.setSystemTime(START.getTime() - 1_000);
    expect(grense.prøv()).toBe(false);
  });

  it("henger ikke fast når klokka stilles tilbake: åpner 60 s etter tilbakestillingen", () => {
    const grense = lagKallgrense(() => Date.now());
    fyll(grense, 10);
    const tilbake = START.getTime() - 60 * 60_000;
    vi.setSystemTime(tilbake);
    expect(grense.prøv()).toBe(false);
    vi.setSystemTime(tilbake + 59_999);
    expect(grense.prøv()).toBe(false);
    vi.setSystemTime(tilbake + 60_000);
    expect(grense.prøv()).toBe(true);
  });

  it("bruker millisekunder() fra lib/klokke.ts som standardklokke", () => {
    const grense = lagKallgrense();
    fyll(grense, 10);
    expect(grense.prøv()).toBe(false);
    vi.setSystemTime(START.getTime() + 59_999);
    expect(grense.prøv()).toBe(false);
    vi.setSystemTime(START.getTime() + 60_000);
    expect(grense.prøv()).toBe(true);
  });

  it("hver grense har sitt eget vindu", () => {
    const a = lagKallgrense(() => Date.now());
    const b = lagKallgrense(() => Date.now());
    fyll(a, 10);
    expect(a.prøv()).toBe(false);
    expect(b.prøv()).toBe(true);
  });
});
