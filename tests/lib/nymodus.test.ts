import { describe, expect, it } from "vitest";
import { lesÅpent } from "@/components/nymodus";

describe("lesÅpent", () => {
  it("ingenting åpent uten parametre", () => {
    expect(lesÅpent({})).toEqual({ ny: null, oppgave: null, hendelse: null, endreOkt: null, nyTid: null });
  });

  it("?ny= vinner over ?hendelse=, og ?hendelse= over ?oppgave=", () => {
    expect(lesÅpent({ ny: "hendelse", hendelse: "h1", oppgave: "o1" })).toEqual({
      ny: "hendelse",
      oppgave: null,
      hendelse: null,
      endreOkt: null,
      nyTid: null,
    });
    expect(lesÅpent({ hendelse: "h1", oppgave: "o1" })).toEqual({
      ny: null,
      oppgave: null,
      hendelse: "h1",
      endreOkt: null,
      nyTid: null,
    });
  });

  it("ukjent ?ny= ignoreres", () => {
    expect(lesÅpent({ ny: "noe", oppgave: "o1" }).oppgave).toBe("o1");
  });

  describe("endreOkt (6.8)", () => {
    it("følger med oppgavedetaljen", () => {
      expect(lesÅpent({ oppgave: "o1", endreOkt: "x1" })).toEqual({
        ny: null,
        oppgave: "o1",
        hendelse: null,
        endreOkt: "x1",
        nyTid: null,
      });
    });

    it("er null uten ?oppgave=", () => {
      expect(lesÅpent({ endreOkt: "x1" }).endreOkt).toBeNull();
      expect(lesÅpent({ oppgave: "", endreOkt: "x1" }).endreOkt).toBeNull();
    });

    it("er null når ?ny= eller ?hendelse= vinner", () => {
      expect(lesÅpent({ ny: "oppgave", oppgave: "o1", endreOkt: "x1" }).endreOkt).toBeNull();
      expect(lesÅpent({ hendelse: "h1", oppgave: "o1", endreOkt: "x1" }).endreOkt).toBeNull();
    });

    it("er null når den er tom", () => {
      expect(lesÅpent({ oppgave: "o1", endreOkt: "" }).endreOkt).toBeNull();
      expect(lesÅpent({ oppgave: "o1", endreOkt: [""] }).endreOkt).toBeNull();
    });

    it("tar den første når den står flere ganger", () => {
      expect(lesÅpent({ oppgave: "o1", endreOkt: ["x1", "x2"] }).endreOkt).toBe("x1");
    });
  });

  describe("nyTid (6.9)", () => {
    it("følger med oppgavedetaljen", () => {
      expect(lesÅpent({ oppgave: "o1", nyTid: "x1" })).toEqual({
        ny: null,
        oppgave: "o1",
        hendelse: null,
        endreOkt: null,
        nyTid: "x1",
      });
    });

    it("er null uten ?oppgave=, når ?ny= eller ?hendelse= vinner, og når den er tom", () => {
      expect(lesÅpent({ nyTid: "x1" }).nyTid).toBeNull();
      expect(lesÅpent({ ny: "oppgave", oppgave: "o1", nyTid: "x1" }).nyTid).toBeNull();
      expect(lesÅpent({ hendelse: "h1", oppgave: "o1", nyTid: "x1" }).nyTid).toBeNull();
      expect(lesÅpent({ oppgave: "o1", nyTid: "" }).nyTid).toBeNull();
    });

    it("tar den første når den står flere ganger", () => {
      expect(lesÅpent({ oppgave: "o1", nyTid: ["x1", "x2"] }).nyTid).toBe("x1");
    });
  });
});
