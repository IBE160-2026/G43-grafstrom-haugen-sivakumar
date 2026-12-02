// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { TOMT_FILTER } from "@/kjerne/filter";
import { TOMT_HENDELSESUTKAST, type Hendelsesskjemautkast } from "@/kjerne/hendelsesutkast";
import type { Forespørsel, KiSvar } from "@/kjerne/ki-kontrakt";
import { TOMT_UTKAST, utkastFra, type Utkast } from "@/kjerne/oppgave";
import { GJELDENDE_SAMTYKKEVERSJON } from "@/kjerne/samtykke";
import { nyttDokument, type Dokument, type Hendelse, type Oppgave, type Økt } from "@/kjerne/skjema";
import { LAGRINGSNØKKEL, lagLagring } from "@/lib/storage";
import { lagKallgrense } from "@/lib/ki/kallgrense";
import { lagSpørKi } from "@/lib/ki/klient";
import { lagButikk } from "@/lib/store";
import { fulltDokument } from "../kjerne/fikstur";
import { falskStorage } from "./falsk-storage";

function oppsett(start: Record<string, string> = {}) {
  const s = falskStorage(start);
  const butikk = lagButikk({ lagring: lagLagring(() => s) });
  return { s, butikk };
}

/** En endring av dokumentet, slik en kommando ville gjort den. */
function endre(dokument: Dokument | null): Dokument {
  return { ...(dokument ?? nyttDokument()), profil: { fornavn: "Ida" } };
}

const FOR_NY = JSON.stringify({ ...fulltDokument(), schemaVersion: 2 });
const ØDELAGT = "{ikke json";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("før innlasting", () => {
  it("starter i laster uten dokument og uten nå", () => {
    const { butikk } = oppsett();
    expect(butikk.getState()).toMatchObject({
      status: "laster",
      dokument: null,
      nå: null,
      lagringFeilet: false,
      skrivingSperret: false,
    });
  });

  it("skriver ingenting før lastInn er ferdig", () => {
    const { s, butikk } = oppsett({ [LAGRINGSNØKKEL]: JSON.stringify(fulltDokument()) });
    butikk.setState({ dokument: nyttDokument() });
    expect(s.skrivinger).toEqual([]);
    expect(s.data.get(LAGRINGSNØKKEL)).toBe(JSON.stringify(fulltDokument()));
  });
});

describe("lastInn", () => {
  it("første start: nytt dokument lagres én gang", () => {
    const { s, butikk } = oppsett();
    butikk.getState().lastInn();
    expect(butikk.getState()).toMatchObject({ status: "klar", dokument: nyttDokument() });
    expect(s.skrivinger).toEqual([[LAGRINGSNØKKEL, JSON.stringify(nyttDokument())]]);
  });

  it("gyldige data: ingen skriving ved oppstart, og ventendeKall er null (AD-13)", () => {
    const { s, butikk } = oppsett({ [LAGRINGSNØKKEL]: JSON.stringify(fulltDokument()) });
    butikk.getState().lastInn();
    const lagret = fulltDokument();
    expect(butikk.getState()).toMatchObject({
      status: "klar",
      dokument: { ...lagret, oppgaver: lagret.oppgaver.map((o) => ({ ...o, ventendeKall: null })) },
      lagringFeilet: false,
    });
    expect(s.skrivinger).toEqual([]);
  });

  it("tåler å kjøres to ganger (StrictMode)", () => {
    const { s, butikk } = oppsett();
    butikk.getState().lastInn();
    const dokument = butikk.getState().dokument;
    butikk.getState().lastInn();
    expect(butikk.getState().dokument).toBe(dokument);
    expect(s.skrivinger).toHaveLength(1);
  });

  it.each([
    ["for-ny", FOR_NY],
    ["ugyldig", ØDELAGT],
  ])("%s gir feilsiden og lar det lagrede stå", (status, rå) => {
    const { s, butikk } = oppsett({ [LAGRINGSNØKKEL]: rå });
    butikk.getState().lastInn();
    expect(butikk.getState()).toMatchObject({ status, dokument: null, rå });

    // Heller ikke en endring etter at feilsiden vises, skriver noe.
    butikk.setState({ dokument: nyttDokument() });
    expect(s.skrivinger).toEqual([]);
    expect(s.data.get(LAGRINGSNØKKEL)).toBe(rå);
  });

  it("lesing feiler: nytt dokument i minnet, banner og sperret skriving", () => {
    const { s, butikk } = oppsett();
    s.kastVedLes = true;
    butikk.getState().lastInn();
    expect(butikk.getState()).toMatchObject({
      status: "klar",
      dokument: nyttDokument(),
      lagringFeilet: true,
      skrivingSperret: true,
    });

    // Også senere endringer lar lageret være.
    s.kastVedLes = false;
    butikk.setState({ dokument: endre(butikk.getState().dokument) });
    butikk.setState({ dokument: endre(butikk.getState().dokument) });
    expect(s.skrivinger).toEqual([]);
    expect(butikk.getState().lagringFeilet).toBe(true);

    butikk.getState().lastPåNytt();
    butikk.getState().slettAlleData();
    expect(s.skrivinger).toEqual([]);
  });

  it("tilbakeskriving som feiler gir banner", () => {
    const { s, butikk } = oppsett();
    s.kastVedSkriv = true;
    butikk.getState().lastInn();
    expect(butikk.getState()).toMatchObject({ status: "klar", lagringFeilet: true });
  });
});

describe("lagring via abonnementet", () => {
  it("skriver når dokumentet endres", () => {
    const { s, butikk } = oppsett({ [LAGRINGSNØKKEL]: JSON.stringify(fulltDokument()) });
    butikk.getState().lastInn();
    const endret = endre(butikk.getState().dokument);
    butikk.setState({ dokument: endret });
    expect(s.skrivinger).toEqual([[LAGRINGSNØKKEL, JSON.stringify(endret)]]);
  });

  it("skriver ikke når annet enn dokumentet endres", () => {
    const { s, butikk } = oppsett({ [LAGRINGSNØKKEL]: JSON.stringify(fulltDokument()) });
    butikk.getState().lastInn();
    butikk.getState().settNå(new Date(0));
    expect(s.skrivinger).toEqual([]);
  });

  it("skriving feiler: banner, og borte etter neste vellykkede skriving", () => {
    const { s, butikk } = oppsett({ [LAGRINGSNØKKEL]: JSON.stringify(fulltDokument()) });
    butikk.getState().lastInn();

    s.kastVedSkriv = true;
    const iMinnet = endre(butikk.getState().dokument);
    butikk.setState({ dokument: iMinnet });
    expect(butikk.getState().lagringFeilet).toBe(true);
    expect(butikk.getState().dokument).toBe(iMinnet);

    s.kastVedSkriv = false;
    butikk.setState({ dokument: { ...iMinnet, profil: null } });
    expect(butikk.getState().lagringFeilet).toBe(false);
    expect(s.skrivinger).toHaveLength(1);
  });

  it("ugyldig dokument skrives ikke, logges og gir banner", () => {
    const feil = vi.spyOn(console, "error").mockImplementation(() => {});
    const { s, butikk } = oppsett({ [LAGRINGSNØKKEL]: JSON.stringify(fulltDokument()) });
    butikk.getState().lastInn();
    const ugyldig = { ...nyttDokument(), profil: { fornavn: 42 } } as unknown as Dokument;
    butikk.setState({ dokument: ugyldig });
    expect(s.skrivinger).toEqual([]);
    expect(feil).toHaveBeenCalledTimes(1);
    expect(butikk.getState().lagringFeilet).toBe(true);
  });
});

describe("settNå", () => {
  it("setter nå", () => {
    const { butikk } = oppsett();
    const nå = new Date("2026-11-26T10:00:00.000Z");
    butikk.getState().settNå(nå);
    expect(butikk.getState().nå).toBe(nå);
  });
});

describe("lastPåNytt (annen fane)", () => {
  it("annen fane skriver: dokumentet lastes på nytt og skrives ikke tilbake", () => {
    const { s, butikk } = oppsett();
    butikk.getState().lastInn();
    s.skrivinger.length = 0;

    s.data.set(LAGRINGSNØKKEL, JSON.stringify(fulltDokument()));
    butikk.getState().lastPåNytt();
    expect(butikk.getState().dokument).toEqual(fulltDokument());
    expect(s.skrivinger).toEqual([]);
  });

  it("annen fane sletter alt: nytt dokument skrives én gang, ingen løkke", () => {
    const { s, butikk } = oppsett({ [LAGRINGSNØKKEL]: JSON.stringify(fulltDokument()) });
    butikk.getState().lastInn();

    s.data.clear();
    butikk.getState().lastPåNytt();
    expect(butikk.getState()).toMatchObject({ status: "klar", dokument: nyttDokument() });
    expect(s.skrivinger).toEqual([[LAGRINGSNØKKEL, JSON.stringify(nyttDokument())]]);

    // Den andre fanen får en hendelse for skrivingen og laster uten å skrive.
    butikk.getState().lastPåNytt();
    expect(s.skrivinger).toHaveLength(1);
  });

  it.each([
    ["for-ny", FOR_NY],
    ["ugyldig", ØDELAGT],
  ])("annen fane skriver %s: feilsiden uten skriving", (status, rå) => {
    const { s, butikk } = oppsett({ [LAGRINGSNØKKEL]: JSON.stringify(fulltDokument()) });
    butikk.getState().lastInn();
    s.data.set(LAGRINGSNØKKEL, rå);
    butikk.getState().lastPåNytt();
    expect(butikk.getState()).toMatchObject({ status, rå, dokument: null });
    expect(s.skrivinger).toEqual([]);
  });

  it("annen fane skriver etter feilet skriving: banneret blir stående", () => {
    const { s, butikk } = oppsett({ [LAGRINGSNØKKEL]: JSON.stringify(fulltDokument()) });
    butikk.getState().lastInn();
    s.kastVedSkriv = true;
    butikk.setState({ dokument: endre(butikk.getState().dokument) });
    expect(butikk.getState().lagringFeilet).toBe(true);

    s.kastVedSkriv = false;
    s.data.set(LAGRINGSNØKKEL, JSON.stringify(nyttDokument()));
    butikk.getState().lastPåNytt();
    expect(butikk.getState()).toMatchObject({ dokument: nyttDokument(), lagringFeilet: true });

    // Borte etter neste vellykkede skriving.
    butikk.setState({ dokument: endre(butikk.getState().dokument) });
    expect(butikk.getState().lagringFeilet).toBe(false);
  });

  it("lesefeil når appen er klar: beholder dokumentet, sperrer skriving", () => {
    const { s, butikk } = oppsett({ [LAGRINGSNØKKEL]: JSON.stringify(fulltDokument()) });
    butikk.getState().lastInn();
    const endret = endre(butikk.getState().dokument);
    butikk.setState({ dokument: endret });
    s.skrivinger.length = 0;

    s.kastVedLes = true;
    butikk.getState().lastPåNytt();
    expect(butikk.getState()).toMatchObject({
      status: "klar",
      dokument: endret,
      lagringFeilet: true,
      skrivingSperret: true,
    });
    expect(s.skrivinger).toEqual([]);
  });

  it.each([
    ["for-ny", FOR_NY],
    ["ugyldig", ØDELAGT],
  ])("fra %s til klar når en annen fane skriver gyldige data", (_status, rå) => {
    const { s, butikk } = oppsett({ [LAGRINGSNØKKEL]: rå });
    butikk.getState().lastInn();
    s.data.set(LAGRINGSNØKKEL, JSON.stringify(fulltDokument()));
    butikk.getState().lastPåNytt();
    expect(butikk.getState()).toMatchObject({
      status: "klar",
      rå: null,
      dokument: fulltDokument(),
    });
    expect(s.skrivinger).toEqual([]);
  });

  it.each([
    ["for-ny", FOR_NY],
    ["ugyldig", ØDELAGT],
  ])("fra %s til klar når en annen fane tømmer lageret: én skriving", (_status, rå) => {
    const { s, butikk } = oppsett({ [LAGRINGSNØKKEL]: rå });
    butikk.getState().lastInn();
    s.data.clear();
    butikk.getState().lastPåNytt();
    expect(butikk.getState()).toMatchObject({ status: "klar", rå: null, dokument: nyttDokument() });
    expect(s.skrivinger).toEqual([[LAGRINGSNØKKEL, JSON.stringify(nyttDokument())]]);
  });

  it("gjør ingenting før innlasting", () => {
    const { s, butikk } = oppsett();
    butikk.getState().lastPåNytt();
    expect(butikk.getState().status).toBe("laster");
    expect(s.skrivinger).toEqual([]);
  });
});

describe("slettAlleData", () => {
  it("fra feilsiden: tømmer lageret og starter med nytt dokument som lagres", () => {
    const { s, butikk } = oppsett({ [LAGRINGSNØKKEL]: ØDELAGT });
    butikk.getState().lastInn();
    butikk.getState().slettAlleData();
    expect(butikk.getState()).toMatchObject({
      status: "klar",
      dokument: nyttDokument(),
      rå: null,
      lagringFeilet: false,
    });
    expect(s.skrivinger).toEqual([[LAGRINGSNØKKEL, JSON.stringify(nyttDokument())]]);
  });

  it("setter visningen tilbake til start: utkast, snackbar, filter og avhukes forsvinner", () => {
    const { butikk } = oppsett({ [LAGRINGSNØKKEL]: JSON.stringify(nyttDokument()) });
    butikk.getState().lastInn();
    butikk.getState().settUtkast({ ...TOMT_UTKAST, tekst: "Hemmelig" });
    butikk.getState().settFilter({ etikett: "Skole" });
    butikk.setState({
      visning: { ...butikk.getState().visning, snackbar: { id: "s", oppgaveId: "x" }, avhukes: ["x"] },
    });
    butikk.getState().slettAlleData();
    expect(butikk.getState().visning).toEqual({
      filter: TOMT_FILTER,
      søk: "",
      utkast: null,
      hendelsesutkast: null,
      åpnetFraListe: false,
      snackbar: null,
      avhukes: [],
      importert: false,
      nyTid: {},
    });
  });

  it("sletting som feiler: visningen står (utkast og filter)", () => {
    const { s, butikk } = oppsett({ [LAGRINGSNØKKEL]: JSON.stringify(nyttDokument()) });
    butikk.getState().lastInn();
    butikk.getState().settUtkast({ ...TOMT_UTKAST, tekst: "Står" });
    butikk.getState().settFilter({ etikett: "Skole" });
    s.kastVedSlett = true;
    butikk.getState().slettAlleData();
    expect(butikk.getState().lagringFeilet).toBe(true);
    expect(butikk.getState().visning.utkast?.tekst).toBe("Står");
    expect(butikk.getState().visning.filter.etikett).toBe("Skole");
  });

  it("med sperret skriving: ingenting endres, heller ikke visningen", () => {
    const { s, butikk } = oppsett();
    s.kastVedLes = true;
    butikk.getState().lastInn();
    butikk.getState().settUtkast({ ...TOMT_UTKAST, tekst: "Står" });
    const før = butikk.getState().dokument;
    butikk.getState().slettAlleData();
    expect(butikk.getState().dokument).toBe(før);
    expect(butikk.getState().visning.utkast?.tekst).toBe("Står");
  });

  it("sletting som feiler: står på feilsiden med banner", () => {
    const { s, butikk } = oppsett({ [LAGRINGSNØKKEL]: FOR_NY });
    butikk.getState().lastInn();
    s.kastVedSlett = true;
    butikk.getState().slettAlleData();
    expect(butikk.getState()).toMatchObject({ status: "for-ny", lagringFeilet: true });
    expect(s.data.get(LAGRINGSNØKKEL)).toBe(FOR_NY);
    expect(s.skrivinger).toEqual([]);
  });
});

describe("settSendAldriNotater", () => {
  it("snur valget med nye objekter og lagrer", () => {
    const { s, butikk } = oppsett({ [LAGRINGSNØKKEL]: JSON.stringify(nyttDokument()) });
    butikk.getState().lastInn();
    const før = butikk.getState().dokument!;
    butikk.getState().settSendAldriNotater(true);
    const etter = butikk.getState().dokument!;
    expect(etter.innstillinger.sendAldriNotater).toBe(true);
    expect(etter.innstillinger).not.toBe(før.innstillinger);
    expect(før.innstillinger.sendAldriNotater).toBe(false);
    expect(JSON.parse(s.data.get(LAGRINGSNØKKEL)!).innstillinger.sendAldriNotater).toBe(true);
    butikk.getState().settSendAldriNotater(false);
    expect(butikk.getState().dokument!.innstillinger.sendAldriNotater).toBe(false);
  });

  it("uendret verdi skriver ingenting", () => {
    const { s, butikk } = oppsett({ [LAGRINGSNØKKEL]: JSON.stringify(nyttDokument()) });
    butikk.getState().lastInn();
    butikk.getState().settSendAldriNotater(false);
    expect(s.skrivinger).toEqual([]);
  });

  it("gjør ingenting før innlasting eller med sperret skriving", () => {
    const { s, butikk } = oppsett();
    butikk.getState().settSendAldriNotater(true);
    expect(butikk.getState().dokument).toBeNull();
    s.kastVedLes = true;
    butikk.getState().lastInn();
    butikk.getState().settSendAldriNotater(true);
    expect(butikk.getState().dokument!.innstillinger.sendAldriNotater).toBe(false);
    expect(s.skrivinger).toEqual([]);
  });
});

describe("settSendHendelsestitler (5.3)", () => {
  it("er på som standard, kan slås av og på, og lagres", () => {
    const { s, butikk } = oppsett({ [LAGRINGSNØKKEL]: JSON.stringify(nyttDokument()) });
    butikk.getState().lastInn();
    const før = butikk.getState().dokument!;
    expect(før.innstillinger.sendHendelsestitler).toBe(true);
    butikk.getState().settSendHendelsestitler(false);
    const etter = butikk.getState().dokument!;
    expect(etter.innstillinger.sendHendelsestitler).toBe(false);
    expect(etter.innstillinger).not.toBe(før.innstillinger);
    expect(JSON.parse(s.data.get(LAGRINGSNØKKEL)!).innstillinger.sendHendelsestitler).toBe(false);
    butikk.getState().settSendHendelsestitler(true);
    expect(butikk.getState().dokument!.innstillinger.sendHendelsestitler).toBe(true);
  });

  it("uendret verdi skriver ingenting", () => {
    const { s, butikk } = oppsett({ [LAGRINGSNØKKEL]: JSON.stringify(nyttDokument()) });
    butikk.getState().lastInn();
    butikk.getState().settSendHendelsestitler(true);
    expect(s.skrivinger).toEqual([]);
  });

  it("gjør ingenting før innlasting eller med sperret skriving", () => {
    const { s, butikk } = oppsett();
    butikk.getState().settSendHendelsestitler(false);
    expect(butikk.getState().dokument).toBeNull();
    s.kastVedLes = true;
    butikk.getState().lastInn();
    butikk.getState().settSendHendelsestitler(false);
    expect(butikk.getState().dokument!.innstillinger.sendHendelsestitler).toBe(true);
    expect(s.skrivinger).toEqual([]);
  });
});

describe("settTema", () => {
  it("bytter tema med nye objekter og lagrer", () => {
    const { s, butikk } = oppsett({ [LAGRINGSNØKKEL]: JSON.stringify(nyttDokument()) });
    butikk.getState().lastInn();
    const før = butikk.getState().dokument!;
    butikk.getState().settTema("rosa");
    const etter = butikk.getState().dokument!;
    expect(etter.innstillinger.tema).toBe("rosa");
    expect(etter).not.toBe(før);
    expect(etter.innstillinger).not.toBe(før.innstillinger);
    expect(før.innstillinger.tema).toBe("blå");
    expect(JSON.parse(s.data.get(LAGRINGSNØKKEL)!).innstillinger.tema).toBe("rosa");
  });

  it("samme tema skriver ingenting", () => {
    const { s, butikk } = oppsett({ [LAGRINGSNØKKEL]: JSON.stringify(nyttDokument()) });
    butikk.getState().lastInn();
    butikk.getState().settTema("blå");
    expect(s.skrivinger).toEqual([]);
  });

  it("gjør ingenting før innlasting eller med sperret skriving", () => {
    const { s, butikk } = oppsett();
    butikk.getState().settTema("gul");
    expect(butikk.getState().dokument).toBeNull();
    s.kastVedLes = true;
    butikk.getState().lastInn();
    butikk.getState().settTema("gul");
    expect(butikk.getState().dokument!.innstillinger.tema).toBe("blå");
    expect(s.skrivinger).toEqual([]);
  });
});

describe("slettProsjekt", () => {
  function medProsjekter(): Dokument {
    const [mal] = fulltDokument().oppgaver;
    return {
      ...nyttDokument(),
      oppgaver: [
        { ...mal, id: "a", prosjekt: "IBE160", ventendeKall: null },
        { ...mal, id: "b", prosjekt: "IBE160", ventendeKall: null, fullført: mal.createdAt },
        { ...mal, id: "c", prosjekt: "Jobbsøknad", ventendeKall: null },
      ],
    };
  }

  it("setter prosjekt til null på alle oppgaver med navnet, med nye objekter", () => {
    const { s, butikk } = oppsett({ [LAGRINGSNØKKEL]: JSON.stringify(medProsjekter()) });
    butikk.getState().lastInn();
    const før = butikk.getState().dokument!;
    butikk.getState().slettProsjekt("IBE160");
    const etter = butikk.getState().dokument!;
    expect(etter.oppgaver.map((o) => o.prosjekt)).toEqual([null, null, "Jobbsøknad"]);
    expect(etter).not.toBe(før);
    expect(etter.oppgaver[0]).not.toBe(før.oppgaver[0]);
    expect(etter.oppgaver[2]).toBe(før.oppgaver[2]);
    expect(før.oppgaver[0].prosjekt).toBe("IBE160");
    expect(JSON.parse(s.data.get(LAGRINGSNØKKEL)!).oppgaver[0].prosjekt).toBeNull();
  });

  it("ukjent navn skriver ingenting", () => {
    const { s, butikk } = oppsett({ [LAGRINGSNØKKEL]: JSON.stringify(medProsjekter()) });
    butikk.getState().lastInn();
    butikk.getState().slettProsjekt("Finnes ikke");
    expect(s.skrivinger).toEqual([]);
  });
});

describe("slettProsjekt med faste etiketter og sperret skriving", () => {
  it("Skole, Jobb og Privat kan ikke slettes", () => {
    const [mal] = fulltDokument().oppgaver;
    const dokument = {
      ...nyttDokument(),
      oppgaver: [{ ...mal, id: "a", prosjekt: "Skole", ventendeKall: null }],
    };
    const { s, butikk } = oppsett({ [LAGRINGSNØKKEL]: JSON.stringify(dokument) });
    butikk.getState().lastInn();
    for (const navn of ["Skole", "Jobb", "Privat"]) butikk.getState().slettProsjekt(navn);
    expect(butikk.getState().dokument!.oppgaver[0].prosjekt).toBe("Skole");
    expect(s.skrivinger).toEqual([]);
  });

  it("gjør ingenting før innlasting eller med sperret skriving", () => {
    const { s, butikk } = oppsett();
    butikk.getState().slettProsjekt("IBE160");
    expect(butikk.getState().dokument).toBeNull();
    s.kastVedLes = true;
    butikk.getState().lastInn();
    expect(butikk.getState().skrivingSperret).toBe(true);
    // Et dokument med prosjektet, så bare `redigerbart()` kan stoppe kommandoen.
    const [mal] = fulltDokument().oppgaver;
    butikk.setState({
      dokument: { ...nyttDokument(), oppgaver: [{ ...mal, id: "a", prosjekt: "IBE160", ventendeKall: null }] },
    });
    const før = butikk.getState().dokument;
    butikk.getState().slettProsjekt("IBE160");
    expect(butikk.getState().dokument).toBe(før);
    expect(s.skrivinger).toEqual([]);
  });
});

describe("settSamtykke", () => {
  const NÅ = new Date("2026-11-28T12:34:56.000Z");

  it("lagrer svar, tidspunkt fra nå og gjeldende tekstversjon, med nye objekter", () => {
    const { s, butikk } = oppsett({ [LAGRINGSNØKKEL]: JSON.stringify(nyttDokument()) });
    butikk.getState().lastInn();
    butikk.getState().settNå(NÅ);
    const før = butikk.getState().dokument!;
    butikk.getState().settSamtykke("ja");
    const etter = butikk.getState().dokument!;
    expect(etter.samtykke).toEqual({
      svar: "ja",
      tidspunkt: "2026-11-28T12:34:56.000Z",
      tekstversjon: GJELDENDE_SAMTYKKEVERSJON,
    });
    expect(etter).not.toBe(før);
    expect(før.samtykke).toBeNull();
    expect(JSON.parse(s.data.get(LAGRINGSNØKKEL)!).samtykke.svar).toBe("ja");
  });

  it("«nei» lagres på samme måte", () => {
    const { butikk } = oppsett({ [LAGRINGSNØKKEL]: JSON.stringify(nyttDokument()) });
    butikk.getState().lastInn();
    butikk.getState().settNå(NÅ);
    butikk.getState().settSamtykke("nei");
    expect(butikk.getState().dokument!.samtykke?.svar).toBe("nei");
  });

  it("gjør ingenting før innlasting eller uten nå", () => {
    const { s, butikk } = oppsett({ [LAGRINGSNØKKEL]: JSON.stringify(nyttDokument()) });
    butikk.getState().settSamtykke("ja");
    expect(butikk.getState().dokument).toBeNull();
    butikk.getState().lastInn();
    butikk.getState().settSamtykke("ja");
    expect(butikk.getState().dokument!.samtykke).toBeNull();
    expect(s.skrivinger).toEqual([]);
  });

  it("med sperret skriving gjelder svaret i økta, men skrives ikke", () => {
    const { s, butikk } = oppsett();
    s.kastVedLes = true;
    butikk.getState().lastInn();
    butikk.getState().settNå(NÅ);
    butikk.getState().settSamtykke("nei");
    expect(butikk.getState().dokument!.samtykke?.svar).toBe("nei");
    expect(butikk.getState().skrivingSperret).toBe(true);
    expect(s.skrivinger).toEqual([]);
  });
});

describe("visning.filter (2.5)", () => {
  function oppsettMedSpion() {
    const s = falskStorage({ [LAGRINGSNØKKEL]: JSON.stringify(fulltDokument()) });
    const lagring = lagLagring(() => s);
    const skriv = vi.spyOn(lagring, "skriv");
    const butikk = lagButikk({ lagring });
    return { s, butikk, skriv };
  }

  it("starter tomt", () => {
    const { butikk } = oppsett();
    expect(butikk.getState().visning.filter).toEqual(TOMT_FILTER);
  });

  it("settFilter endrer bare valgene som er med, og nullstillFilter tømmer alt", () => {
    const { butikk } = oppsettMedSpion();
    butikk.getState().lastInn();
    butikk.getState().settFilter({ etikett: "Skole" });
    butikk.getState().settFilter({ prioritet: "Høy", frist: "I dag" });
    expect(butikk.getState().visning.filter).toEqual({
      etikett: "Skole",
      prioritet: "Høy",
      frist: "I dag",
      prosjekt: null,
    });
    butikk.getState().settFilter({ prioritet: null });
    expect(butikk.getState().visning.filter.prioritet).toBeNull();
    butikk.getState().nullstillFilter();
    expect(butikk.getState().visning.filter).toEqual(TOMT_FILTER);
  });

  it("en endring i filteret kaller ikke lagring.skriv", () => {
    const { s, butikk, skriv } = oppsettMedSpion();
    butikk.getState().lastInn();
    const dokument = butikk.getState().dokument;
    butikk.getState().settFilter({ etikett: "Jobb", prosjekt: "IBE160" });
    butikk.getState().nullstillFilter();
    expect(skriv).not.toHaveBeenCalled();
    expect(s.skrivinger).toEqual([]);
    expect(butikk.getState().dokument).toBe(dokument);
  });

  it("virker også med sperret skriving", () => {
    const { s, butikk } = oppsett();
    s.kastVedLes = true;
    butikk.getState().lastInn();
    expect(butikk.getState().skrivingSperret).toBe(true);
    butikk.getState().settFilter({ etikett: "Privat" });
    expect(butikk.getState().visning.filter.etikett).toBe("Privat");
    expect(s.skrivinger).toEqual([]);
  });
});

describe("visning.søk (2.6)", () => {
  function oppsettMedSpion() {
    const s = falskStorage({ [LAGRINGSNØKKEL]: JSON.stringify(fulltDokument()) });
    const lagring = lagLagring(() => s);
    const skriv = vi.spyOn(lagring, "skriv");
    const butikk = lagButikk({ lagring });
    return { s, butikk, skriv };
  }

  it("starter tomt", () => {
    const { butikk } = oppsett();
    expect(butikk.getState().visning.søk).toBe("");
  });

  it("settSøk setter teksten som den er, og rører ikke filteret", () => {
    const { butikk } = oppsettMedSpion();
    butikk.getState().lastInn();
    butikk.getState().settFilter({ prioritet: "Høy" });
    butikk.getState().settSøk("  Statistikk ");
    expect(butikk.getState().visning.søk).toBe("  Statistikk ");
    expect(butikk.getState().visning.filter.prioritet).toBe("Høy");
    butikk.getState().settSøk("");
    expect(butikk.getState().visning.søk).toBe("");
    expect(butikk.getState().visning.filter.prioritet).toBe("Høy");
  });

  it("en endring i søket kaller ikke lagring.skriv", () => {
    const { s, butikk, skriv } = oppsettMedSpion();
    butikk.getState().lastInn();
    const dokument = butikk.getState().dokument;
    butikk.getState().settSøk("kap");
    butikk.getState().settSøk("");
    expect(skriv).not.toHaveBeenCalled();
    expect(s.skrivinger).toEqual([]);
    expect(butikk.getState().dokument).toBe(dokument);
  });

  it("virker også med sperret skriving", () => {
    const { s, butikk } = oppsett();
    s.kastVedLes = true;
    butikk.getState().lastInn();
    expect(butikk.getState().skrivingSperret).toBe(true);
    butikk.getState().settSøk("kap");
    expect(butikk.getState().visning.søk).toBe("kap");
    expect(s.skrivinger).toEqual([]);
  });

  it("nullstilles av «Slett alle data» (startvisning)", () => {
    const { butikk } = oppsett({ [LAGRINGSNØKKEL]: JSON.stringify(nyttDokument()) });
    butikk.getState().lastInn();
    butikk.getState().settSøk("kap");
    butikk.getState().slettAlleData();
    expect(butikk.getState().visning.søk).toBe("");
  });
});

describe("opprettOppgave og visning.utkast (1.6)", () => {
  const NÅ = new Date("2026-11-04T11:00:00.000Z");
  const UTKAST: Utkast = { ...TOMT_UTKAST, tekst: "  Lese kap. 4 ", prosjekt: "  " };

  function klar() {
    const s = falskStorage({ [LAGRINGSNØKKEL]: JSON.stringify(nyttDokument()) });
    const lagring = lagLagring(() => s);
    const skriv = vi.spyOn(lagring, "skriv");
    const butikk = lagButikk({ lagring });
    butikk.getState().lastInn();
    butikk.getState().settNå(NÅ);
    return { s, butikk, skriv };
  }

  it("lagrer oppgaven med id, trimmede felt og createdAt fra nå", () => {
    const { s, butikk } = klar();
    const før = butikk.getState().dokument!;
    const id = butikk.getState().opprettOppgave(UTKAST);
    expect(id).toEqual(expect.any(String));
    const etter = butikk.getState().dokument!;
    expect(etter).not.toBe(før);
    expect(før.oppgaver).toEqual([]);
    expect(etter.oppgaver).toEqual([
      expect.objectContaining({
        id,
        tekst: "Lese kap. 4",
        prosjekt: null,
        prioritet: "Middels",
        createdAt: "2026-11-04T11:00:00.000Z",
        sammendrag: null,
        fullført: null,
        forslag: null,
        ventendeKall: null,
        skjultForKi: false,
      }),
    ]);
    const lagret = JSON.parse(s.data.get(LAGRINGSNØKKEL)!);
    expect(lagret.oppgaver).toHaveLength(1);
    expect(lagret.oppgaver[0].id).toBe(id);
  });

  it("gir ulike id-er for to oppgaver", () => {
    const { butikk } = klar();
    const a = butikk.getState().opprettOppgave(UTKAST);
    const b = butikk.getState().opprettOppgave(UTKAST);
    expect(a).not.toBe(b);
    expect(butikk.getState().dokument!.oppgaver).toHaveLength(2);
  });

  it("tom tekst gir null og skriver ingenting", () => {
    const { s, butikk } = klar();
    expect(butikk.getState().opprettOppgave({ ...TOMT_UTKAST, tekst: "   ", frist: "2026-11-04" })).toBeNull();
    expect(butikk.getState().dokument!.oppgaver).toEqual([]);
    expect(s.skrivinger).toEqual([]);
  });

  it("ugyldig oppgave (frist med femsifret år) gir null og endrer ingenting", () => {
    const { s, butikk } = klar();
    const ugyldig: Utkast = { ...UTKAST, frist: "10000-01-01" };
    butikk.getState().settUtkast(ugyldig);
    const før = butikk.getState().dokument;
    expect(butikk.getState().opprettOppgave(ugyldig)).toBeNull();
    expect(butikk.getState().dokument).toBe(før);
    expect(butikk.getState().visning.utkast).toBe(ugyldig);
    expect(s.skrivinger).toEqual([]);
  });

  it("sperret skriving gir null og endrer ingenting", () => {
    const { s, butikk } = oppsett();
    s.kastVedLes = true;
    butikk.getState().lastInn();
    butikk.getState().settNå(NÅ);
    butikk.getState().settUtkast(UTKAST);
    const før = butikk.getState().dokument;
    expect(butikk.getState().opprettOppgave(UTKAST)).toBeNull();
    expect(butikk.getState().dokument).toBe(før);
    expect(butikk.getState().visning.utkast).toBe(UTKAST);
    expect(s.skrivinger).toEqual([]);
  });

  it("gir null før innlasting og uten nå", () => {
    const { s, butikk } = oppsett({ [LAGRINGSNØKKEL]: JSON.stringify(nyttDokument()) });
    expect(butikk.getState().opprettOppgave(UTKAST)).toBeNull();
    butikk.getState().lastInn();
    expect(butikk.getState().opprettOppgave(UTKAST)).toBeNull();
    expect(butikk.getState().dokument!.oppgaver).toEqual([]);
    expect(s.skrivinger).toEqual([]);
  });

  it("utkastet starter tomt, kan settes og tømmes, og tømmes ved vellykket oppretting", () => {
    const { butikk } = klar();
    expect(butikk.getState().visning.utkast).toBeNull();
    butikk.getState().settUtkast(UTKAST);
    expect(butikk.getState().visning.utkast).toBe(UTKAST);
    butikk.getState().settUtkast(null);
    expect(butikk.getState().visning.utkast).toBeNull();
    butikk.getState().settUtkast(UTKAST);
    butikk.getState().opprettOppgave(UTKAST);
    expect(butikk.getState().visning.utkast).toBeNull();
  });

  it("utkastet rører ikke filteret, og filteret rører ikke utkastet", () => {
    const { butikk } = klar();
    butikk.getState().settFilter({ etikett: "Skole" });
    butikk.getState().settUtkast(UTKAST);
    butikk.getState().nullstillFilter();
    expect(butikk.getState().visning).toEqual({
      filter: TOMT_FILTER,
      søk: "",
      utkast: UTKAST,
      hendelsesutkast: null,
      åpnetFraListe: false,
      snackbar: null,
      avhukes: [],
      importert: false,
      nyTid: {},
    });
  });

  it("en endring i utkastet kaller ikke lagring.skriv", () => {
    const { s, butikk, skriv } = klar();
    const dokument = butikk.getState().dokument;
    butikk.getState().settUtkast(UTKAST);
    butikk.getState().settUtkast({ ...UTKAST, notater: "x" });
    butikk.getState().settUtkast(null);
    expect(skriv).not.toHaveBeenCalled();
    expect(s.skrivinger).toEqual([]);
    expect(butikk.getState().dokument).toBe(dokument);
  });
});

describe("opprettHendelse og visning.hendelsesutkast (5.3)", () => {
  const NÅ = new Date("2026-11-04T11:00:00.000Z");
  const KAMP: Hendelsesskjemautkast = {
    tittel: "  Håndballkamp ",
    dato: "2026-11-04",
    start: "18:00",
    slutt: "20:00",
    skjulTittelForKi: false,
    gjenta: "ingen",
    sluttdato: "",
  };

  function klar() {
    const s = falskStorage({ [LAGRINGSNØKKEL]: JSON.stringify(nyttDokument()) });
    const butikk = lagButikk({ lagring: lagLagring(() => s) });
    butikk.getState().lastInn();
    butikk.getState().settNå(NÅ);
    return { s, butikk };
  }

  it("gyldig: lagret med trimmet tittel, id, createdAt fra nå og uten serie", () => {
    const { s, butikk } = klar();
    const id = butikk.getState().opprettHendelse(KAMP);
    expect(id).toEqual(expect.any(String));
    expect(butikk.getState().dokument!.hendelser).toEqual([
      {
        id,
        tittel: "Håndballkamp",
        dato: "2026-11-04",
        start: "18:00",
        slutt: "20:00",
        skjulTittelForKi: false,
        seriesId: null,
        gjentakelse: null,
        createdAt: "2026-11-04T11:00:00.000Z",
      },
    ]);
    expect(JSON.parse(s.data.get(LAGRINGSNØKKEL)!).hendelser[0].id).toBe(id);
  });

  it("nattevakt 21:00–07:30 er gyldig", () => {
    const { butikk } = klar();
    expect(butikk.getState().opprettHendelse({ ...KAMP, start: "21:00", slutt: "07:30" })).not.toBeNull();
    expect(butikk.getState().dokument!.hendelser[0]).toMatchObject({ start: "21:00", slutt: "07:30" });
  });

  it("🔒 på gir skjulTittelForKi: true", () => {
    const { butikk } = klar();
    butikk.getState().opprettHendelse({ ...KAMP, start: "16:00", slutt: "22:00", skjulTittelForKi: true });
    expect(butikk.getState().dokument!.hendelser[0].skjulTittelForKi).toBe(true);
  });

  it.each<[string, Partial<Hendelsesskjemautkast>]>([
    ["lik start og slutt", { start: "14:00", slutt: "14:00" }],
    ["tom tittel og ingen start", { tittel: "   ", start: "" }],
    ["ugyldig dato", { dato: "2026-02-30" }],
    ["ugyldig klokkeslett", { slutt: "25:00" }],
  ])("%s gir null og endrer ingenting", (_, endring) => {
    const { s, butikk } = klar();
    const utkast = { ...KAMP, ...endring };
    butikk.getState().settHendelsesutkast(utkast);
    const før = butikk.getState().dokument;
    expect(butikk.getState().opprettHendelse(utkast)).toBeNull();
    expect(butikk.getState().dokument).toBe(før);
    expect(butikk.getState().visning.hendelsesutkast).toBe(utkast);
    expect(s.skrivinger).toEqual([]);
  });

  it("sperret skriving gir null og endrer ingenting", () => {
    const { s, butikk } = oppsett();
    s.kastVedLes = true;
    butikk.getState().lastInn();
    butikk.getState().settNå(NÅ);
    butikk.getState().settHendelsesutkast(KAMP);
    const før = butikk.getState().dokument;
    expect(butikk.getState().opprettHendelse(KAMP)).toBeNull();
    expect(butikk.getState().dokument).toBe(før);
    expect(butikk.getState().visning.hendelsesutkast).toBe(KAMP);
    expect(s.skrivinger).toEqual([]);
  });

  it("gir null før innlasting og uten nå", () => {
    const { s, butikk } = oppsett({ [LAGRINGSNØKKEL]: JSON.stringify(nyttDokument()) });
    expect(butikk.getState().opprettHendelse(KAMP)).toBeNull();
    butikk.getState().lastInn();
    expect(butikk.getState().opprettHendelse(KAMP)).toBeNull();
    expect(butikk.getState().dokument!.hendelser).toEqual([]);
    expect(s.skrivinger).toEqual([]);
  });

  it("utkastene for begge modusene står hver for seg, og Lagre tømmer begge", () => {
    const { s, butikk } = klar();
    expect(butikk.getState().visning.hendelsesutkast).toBeNull();
    const oppgave: Utkast = { ...TOMT_UTKAST, tekst: "Vakt", notater: "x" };
    butikk.getState().settUtkast(oppgave);
    butikk.getState().settHendelsesutkast({ ...TOMT_HENDELSESUTKAST, tittel: "Vakt" });
    expect(butikk.getState().visning.utkast).toBe(oppgave);
    expect(butikk.getState().visning.hendelsesutkast).toEqual({ ...TOMT_HENDELSESUTKAST, tittel: "Vakt" });
    // Utkastet er visning og lagres aldri.
    expect(s.skrivinger).toEqual([]);
    butikk.getState().opprettHendelse(KAMP);
    expect(butikk.getState().visning.utkast).toBeNull();
    expect(butikk.getState().visning.hendelsesutkast).toBeNull();
  });

  it("opprettOppgave tømmer også hendelsesutkastet", () => {
    const { butikk } = klar();
    const oppgave: Utkast = { ...TOMT_UTKAST, tekst: "Lese kap. 4" };
    butikk.getState().settUtkast(oppgave);
    butikk.getState().settHendelsesutkast({ ...TOMT_HENDELSESUTKAST, tittel: "Vakt", dato: "2026-11-05" });
    expect(butikk.getState().opprettOppgave(oppgave)).not.toBeNull();
    expect(butikk.getState().visning.utkast).toBeNull();
    expect(butikk.getState().visning.hendelsesutkast).toBeNull();
  });
});

describe("endreHendelse og slettHendelse (5.5)", () => {
  const FORELESNING: Hendelse = {
    id: "h1",
    tittel: "Forelesning",
    dato: "2026-11-04",
    start: "13:00",
    slutt: "15:00",
    skjulTittelForKi: false,
    seriesId: "serie-1",
    gjentakelse: { hver: "uke", sluttdato: "2026-12-16" },
    createdAt: "2026-11-01T10:00:00.000Z",
  };
  const ANNEN: Hendelse = { ...FORELESNING, id: "h2", tittel: "Vakt", seriesId: null, gjentakelse: null };
  const UTKAST: Hendelsesskjemautkast = {
    tittel: "Forelesning",
    dato: "2026-11-04",
    start: "13:00",
    slutt: "15:00",
    skjulTittelForKi: false,
    gjenta: "ingen",
    sluttdato: "",
  };

  function klar() {
    const dokument = { ...nyttDokument(), hendelser: [FORELESNING, ANNEN] };
    const s = falskStorage({ [LAGRINGSNØKKEL]: JSON.stringify(dokument) });
    const butikk = lagButikk({ lagring: lagLagring(() => s) });
    butikk.getState().lastInn();
    return { s, butikk };
  }

  it("endrer tiden, trimmer tittelen og beholder id og createdAt; i en serie løsner «Bare denne» raden (5.7)", () => {
    const { s, butikk } = klar();
    expect(
      butikk.getState().endreHendelse("h1", { ...UTKAST, tittel: "  Forelesning STAT100 ", start: "14:00", slutt: "16:00" }),
    ).toBe(true);
    expect(butikk.getState().dokument!.hendelser).toEqual([
      { ...FORELESNING, tittel: "Forelesning STAT100", start: "14:00", slutt: "16:00", seriesId: null, gjentakelse: null },
      ANNEN,
    ]);
    expect(JSON.parse(s.data.get(LAGRINGSNØKKEL)!).hendelser[0]).toMatchObject({ start: "14:00", slutt: "16:00" });
  });

  it("🔒 og nattevakt kan endres", () => {
    const { butikk } = klar();
    expect(
      butikk.getState().endreHendelse("h1", { ...UTKAST, start: "21:00", slutt: "07:30", skjulTittelForKi: true }),
    ).toBe(true);
    expect(butikk.getState().dokument!.hendelser[0]).toMatchObject({
      start: "21:00",
      slutt: "07:30",
      skjulTittelForKi: true,
    });
  });

  it("ingenting endret gir true uten skriving", () => {
    const { s, butikk } = klar();
    const før = butikk.getState().dokument;
    // Bare mellomrom rundt tittelen regnes ikke som endring.
    expect(butikk.getState().endreHendelse("h1", { ...UTKAST, tittel: " Forelesning " })).toBe(true);
    expect(butikk.getState().dokument).toBe(før);
    expect(s.skrivinger).toEqual([]);
  });

  it.each<[string, Partial<Hendelsesskjemautkast>]>([
    ["slutt lik start", { start: "14:00", slutt: "14:00" }],
    ["tom tittel", { tittel: "   " }],
    ["ugyldig dato", { dato: "2026-02-30" }],
    ["ugyldig klokkeslett", { slutt: "25:00" }],
  ])("%s gir false og endrer ingenting", (_, endring) => {
    const { s, butikk } = klar();
    const før = butikk.getState().dokument;
    expect(butikk.getState().endreHendelse("h1", { ...UTKAST, ...endring })).toBe(false);
    expect(butikk.getState().dokument).toBe(før);
    expect(s.skrivinger).toEqual([]);
  });

  it("ukjent id gir false for begge og endrer ingenting", () => {
    const { s, butikk } = klar();
    const før = butikk.getState().dokument;
    expect(butikk.getState().endreHendelse("finnes-ikke", { ...UTKAST, start: "14:00" })).toBe(false);
    expect(butikk.getState().slettHendelse("finnes-ikke")).toBe(false);
    expect(butikk.getState().dokument).toBe(før);
    expect(s.skrivinger).toEqual([]);
  });

  it("slettHendelse fjerner bare den ene hendelsen", () => {
    const { s, butikk } = klar();
    expect(butikk.getState().slettHendelse("h1")).toBe(true);
    expect(butikk.getState().dokument!.hendelser).toEqual([ANNEN]);
    expect(JSON.parse(s.data.get(LAGRINGSNØKKEL)!).hendelser).toEqual([ANNEN]);
  });

  it("sperret skriving: begge gir false og endrer ingenting", () => {
    const { s, butikk } = klar();
    butikk.setState({ skrivingSperret: true });
    const før = butikk.getState().dokument;
    expect(butikk.getState().endreHendelse("h1", { ...UTKAST, start: "14:00", slutt: "16:00" })).toBe(false);
    expect(butikk.getState().slettHendelse("h1")).toBe(false);
    expect(butikk.getState().dokument).toBe(før);
    expect(s.skrivinger).toEqual([]);
  });

  it("gir false før innlasting", () => {
    const { butikk } = oppsett({ [LAGRINGSNØKKEL]: JSON.stringify({ ...nyttDokument(), hendelser: [FORELESNING] }) });
    expect(butikk.getState().endreHendelse("h1", { ...UTKAST, start: "14:00" })).toBe(false);
    expect(butikk.getState().slettHendelse("h1")).toBe(false);
  });

  it("rører ikke visning.hendelsesutkast", () => {
    const { butikk } = klar();
    const påbegynt = { ...TOMT_HENDELSESUTKAST, tittel: "Påbegynt" };
    butikk.getState().settHendelsesutkast(påbegynt);
    butikk.getState().endreHendelse("h1", { ...UTKAST, start: "14:00", slutt: "16:00" });
    butikk.getState().slettHendelse("h2");
    expect(butikk.getState().visning.hendelsesutkast).toBe(påbegynt);
  });
});

describe("gjentakende hendelser i butikken (5.7)", () => {
  const NÅ = new Date("2026-12-02T11:00:00.000Z");
  const SERIE: Hendelsesskjemautkast = {
    tittel: " Trening ",
    dato: "2026-12-03",
    start: "18:00",
    slutt: "20:00",
    skjulTittelForKi: false,
    gjenta: "uke",
    sluttdato: "2026-12-24",
  };

  afterEach(() => vi.restoreAllMocks());

  function klar(hendelser: Hendelse[] = []) {
    const s = falskStorage({ [LAGRINGSNØKKEL]: JSON.stringify({ ...nyttDokument(), hendelser }) });
    const butikk = lagButikk({ lagring: lagLagring(() => s) });
    butikk.getState().lastInn();
    butikk.getState().settNå(NÅ);
    return { s, butikk };
  }

  /** Serie S lagret gjennom butikken: 3., 10., 17. og 24. des. */
  function medSerie() {
    const k = klar();
    const første = k.butikk.getState().opprettHendelse(SERIE)!;
    const rader = k.butikk.getState().dokument!.hendelser;
    const id = (dato: string) => rader.find((h) => h.dato === dato)!.id;
    return { ...k, første, rader, id };
  }

  function utkast(h: Hendelse, endring: Partial<Hendelsesskjemautkast> = {}): Hendelsesskjemautkast {
    const { tittel, dato, start, slutt, skjulTittelForKi } = h;
    return { tittel, dato, start, slutt, skjulTittelForKi, gjenta: "ingen", sluttdato: "", ...endring };
  }

  it("opprettHendelse folder ut: 4 rader, felles seriesId, samme gjentakelse, createdAt = nå, id-en til første", () => {
    const { s, første, rader } = medSerie();
    expect(rader.map((h) => h.dato)).toEqual(["2026-12-03", "2026-12-10", "2026-12-17", "2026-12-24"]);
    expect(første).toBe(rader[0].id);
    expect(new Set(rader.map((h) => h.id)).size).toBe(4);
    const seriesId = rader[0].seriesId;
    expect(seriesId).toEqual(expect.any(String));
    for (const h of rader) {
      expect(h).toMatchObject({
        tittel: "Trening",
        seriesId,
        gjentakelse: { hver: "uke", sluttdato: "2026-12-24" },
        createdAt: NÅ.toISOString(),
      });
    }
    expect(JSON.parse(s.data.get(LAGRINGSNØKKEL)!).hendelser).toHaveLength(4);
  });

  it("Gjenta Ingen: én rad uten serie, og sluttdatoen valideres ikke", () => {
    const { butikk } = klar();
    expect(butikk.getState().opprettHendelse({ ...SERIE, gjenta: "ingen", sluttdato: "2026-01-01" })).not.toBeNull();
    expect(butikk.getState().dokument!.hendelser).toEqual([
      expect.objectContaining({ dato: "2026-12-03", seriesId: null, gjentakelse: null }),
    ]);
  });

  it.each([
    ["mangler", ""],
    ["før datoen", "2026-12-02"],
    ["over ett år", "2027-12-04"],
    ["ugyldig", "2026-02-30"],
  ])("sluttdato %s: null, og ingenting lagres", (_, sluttdato) => {
    const { s, butikk } = klar();
    const før = butikk.getState().dokument;
    expect(butikk.getState().opprettHendelse({ ...SERIE, sluttdato })).toBeNull();
    expect(butikk.getState().dokument).toBe(før);
    expect(s.skrivinger).toEqual([]);
  });

  it("alt eller ingenting: én ugyldig rad i serien stopper hele serien", () => {
    const { s, butikk } = klar();
    const ider = ["serie", "a", "b", "", "d", "e"];
    vi.spyOn(crypto, "randomUUID").mockImplementation(() => ider.shift() as ReturnType<typeof crypto.randomUUID>);
    const før = butikk.getState().dokument;
    expect(butikk.getState().opprettHendelse(SERIE)).toBeNull();
    expect(butikk.getState().dokument).toBe(før);
    expect(s.skrivinger).toEqual([]);
  });

  it("endreHendelse «denne»: bare raden endres og løsnes, også med ny dato", () => {
    const { butikk, rader, id } = medSerie();
    const ti = rader[1];
    expect(butikk.getState().endreHendelse(id("2026-12-10"), utkast(ti, { dato: "2026-12-11" }), "denne")).toBe(true);
    const etter = butikk.getState().dokument!.hendelser;
    expect(etter[1]).toEqual({ ...ti, dato: "2026-12-11", seriesId: null, gjentakelse: null });
    expect([etter[0], etter[2], etter[3]]).toEqual([rader[0], rader[2], rader[3]]);
  });

  it("endreHendelse «senere»: deler serien ved datoen, samme id-er, ny seriesId", () => {
    const { s, butikk, rader } = medSerie();
    expect(butikk.getState().endreHendelse(rader[2].id, utkast(rader[2], { start: "19:00" }), "senere")).toBe(true);
    const etter = butikk.getState().dokument!.hendelser;
    expect(etter.map((h) => h.id)).toEqual(rader.map((h) => h.id));
    expect(etter.slice(0, 2)).toEqual(
      rader.slice(0, 2).map((h) => ({ ...h, gjentakelse: { hver: "uke", sluttdato: "2026-12-16" } })),
    );
    const nySerie = etter[2].seriesId;
    expect(nySerie).not.toBe(rader[0].seriesId);
    expect(etter.slice(2)).toEqual(rader.slice(2).map((h) => ({ ...h, start: "19:00", seriesId: nySerie })));
    expect(JSON.parse(s.data.get(LAGRINGSNØKKEL)!).hendelser).toEqual(etter);
  });

  it("endreHendelse «senere» med ny dato: false, og ingenting endres", () => {
    const { butikk, rader } = medSerie();
    const før = butikk.getState().dokument;
    expect(butikk.getState().endreHendelse(rader[1].id, utkast(rader[1], { dato: "2026-12-11" }), "senere")).toBe(false);
    expect(butikk.getState().dokument).toBe(før);
  });

  it("endreHendelse uendret: true uten skriving, og raden blir i serien", () => {
    const { butikk, rader } = medSerie();
    const før = butikk.getState().dokument;
    expect(butikk.getState().endreHendelse(rader[1].id, utkast(rader[1]), "denne")).toBe(true);
    expect(butikk.getState().dokument).toBe(før);
  });

  it("slettHendelse «senere»: radene fra og med datoen slettes, de før får sluttdato dagen før", () => {
    const { butikk, rader } = medSerie();
    expect(butikk.getState().slettHendelse(rader[2].id, "senere")).toBe(true);
    expect(butikk.getState().dokument!.hendelser).toEqual(
      rader.slice(0, 2).map((h) => ({ ...h, gjentakelse: { hver: "uke", sluttdato: "2026-12-16" } })),
    );
  });

  it("slettHendelse «senere» på første: hele serien slettes", () => {
    const { butikk, første } = medSerie();
    expect(butikk.getState().slettHendelse(første, "senere")).toBe(true);
    expect(butikk.getState().dokument!.hendelser).toEqual([]);
  });

  it("slettHendelse «denne»: bare raden slettes", () => {
    const { butikk, rader } = medSerie();
    expect(butikk.getState().slettHendelse(rader[1].id)).toBe(true);
    expect(butikk.getState().dokument!.hendelser).toEqual([rader[0], rader[2], rader[3]]);
  });

  it("sperret skriving: ingen av kommandoene endrer noe", () => {
    const { s, butikk, rader } = medSerie();
    const skrivinger = s.skrivinger.length;
    butikk.setState({ skrivingSperret: true });
    const før = butikk.getState().dokument;
    expect(butikk.getState().opprettHendelse(SERIE)).toBeNull();
    expect(butikk.getState().endreHendelse(rader[1].id, utkast(rader[1], { start: "19:00" }), "senere")).toBe(false);
    expect(butikk.getState().slettHendelse(rader[1].id, "senere")).toBe(false);
    expect(butikk.getState().dokument).toBe(før);
    expect(s.skrivinger).toHaveLength(skrivinger);
  });
});

describe("endreOppgave og visning.åpnetFraListe (1.7)", () => {
  const NÅ = new Date("2026-11-04T11:00:00.000Z");
  const OPPGAVE: Oppgave = {
    id: "a",
    tekst: "Levere oblig",
    frist: "2026-11-06",
    prosjekt: "IBE160",
    etikett: "Skole",
    prioritet: "Høy",
    sammendrag: null,
    notater: null,
    skjultForKi: true,
    createdAt: "2026-11-01T10:00:00.000Z",
    fullført: null,
    forslag: { felt: { etikett: { verdi: "Jobb", kilde: "ki" } }, økter: [] },
    ventendeKall: { id: "k", type: "forslag" },
  };
  const ANNEN: Oppgave = { ...OPPGAVE, id: "b", tekst: "Annen", forslag: null, ventendeKall: null };

  function klar() {
    const s = falskStorage({ [LAGRINGSNØKKEL]: JSON.stringify({ ...nyttDokument(), oppgaver: [OPPGAVE, ANNEN] }) });
    const butikk = lagButikk({ lagring: lagLagring(() => s) });
    butikk.getState().lastInn();
    // `lastInn` setter `ventendeKall` til `null` (AD-13). `lastPåNytt` lar det
    // stå, så testene ser at kommandoene beholder det.
    butikk.getState().lastPåNytt();
    butikk.getState().settNå(NÅ);
    return { s, butikk };
  }

  it("lagrer feltene og beholder id, createdAt, fullført, skjultForKi, forslag og ventendeKall", () => {
    const { s, butikk } = klar();
    const utkast: Utkast = { ...utkastFra(OPPGAVE), prosjekt: " Statistikk ", frist: "", sammendrag: " Kort " };
    const førB = butikk.getState().dokument!.oppgaver[1];
    expect(butikk.getState().endreOppgave("a", utkast)).toBe(true);
    const [a, b] = butikk.getState().dokument!.oppgaver;
    expect(b).toBe(førB);
    expect(a).toEqual({ ...OPPGAVE, prosjekt: "Statistikk", frist: null, sammendrag: "Kort" });
    const lagret = JSON.parse(s.data.get(LAGRINGSNØKKEL)!);
    expect(lagret.oppgaver[0]).toEqual(a);
  });

  it("endret etikett fjerner etikettforslaget, og ventendeKall står (bugfiks 2026-12-01)", () => {
    const { s, butikk } = klar();
    expect(butikk.getState().endreOppgave("a", { ...utkastFra(OPPGAVE), etikett: "Privat" })).toBe(true);
    const a = butikk.getState().dokument!.oppgaver[0];
    expect(a).toEqual({ ...OPPGAVE, etikett: "Privat", forslag: null });
    expect(JSON.parse(s.data.get(LAGRINGSNØKKEL)!).oppgaver[0].forslag).toBeNull();
  });

  it("uendret utkast gir true uten å skrive", () => {
    const { s, butikk } = klar();
    const før = butikk.getState().dokument;
    expect(butikk.getState().endreOppgave("a", utkastFra(OPPGAVE))).toBe(true);
    expect(butikk.getState().dokument).toBe(før);
    expect(s.skrivinger).toEqual([]);
  });

  it("ukjent id, tom tekst og ugyldig frist gir false og endrer ingenting", () => {
    const { s, butikk } = klar();
    const før = butikk.getState().dokument;
    expect(butikk.getState().endreOppgave("finnes-ikke", utkastFra(OPPGAVE))).toBe(false);
    expect(butikk.getState().endreOppgave("a", { ...utkastFra(OPPGAVE), tekst: "  " })).toBe(false);
    expect(butikk.getState().endreOppgave("a", { ...utkastFra(OPPGAVE), frist: "10000-01-01" })).toBe(false);
    expect(butikk.getState().dokument).toBe(før);
    expect(s.skrivinger).toEqual([]);
  });

  it("før innlasting gir false", () => {
    const { s, butikk } = oppsett();
    expect(butikk.getState().endreOppgave("a", utkastFra(OPPGAVE))).toBe(false);
    expect(s.skrivinger).toEqual([]);
  });

  it("sperret skriving gir false og endrer ingenting", () => {
    const { s, butikk } = klar();
    // En annen fane skriver, og lesingen feiler: skrivingen sperres, dokumentet står.
    s.kastVedLes = true;
    butikk.getState().lastPåNytt();
    expect(butikk.getState().skrivingSperret).toBe(true);
    const før = butikk.getState().dokument;
    expect(før!.oppgaver).toHaveLength(2);
    expect(butikk.getState().endreOppgave("a", { ...utkastFra(OPPGAVE), tekst: "Ny" })).toBe(false);
    expect(butikk.getState().dokument).toBe(før);
    expect(s.skrivinger).toEqual([]);
  });

  it("rører ikke visning.utkast", () => {
    const { butikk } = klar();
    const nyUtkast: Utkast = { ...TOMT_UTKAST, tekst: "Halvferdig" };
    butikk.getState().settUtkast(nyUtkast);
    butikk.getState().endreOppgave("a", { ...utkastFra(OPPGAVE), tekst: "Endret" });
    expect(butikk.getState().visning.utkast).toBe(nyUtkast);
  });

  it("åpnetFraListe starter usann, kan settes og lagres aldri", () => {
    const { s, butikk } = klar();
    expect(butikk.getState().visning.åpnetFraListe).toBe(false);
    butikk.getState().settÅpnetFraListe(true);
    expect(butikk.getState().visning.åpnetFraListe).toBe(true);
    butikk.getState().settÅpnetFraListe(false);
    expect(butikk.getState().visning.åpnetFraListe).toBe(false);
    expect(s.skrivinger).toEqual([]);
  });
});

describe("fullfør, gjenopprett og snackbaren (2.2)", () => {
  const NÅ = new Date("2026-11-04T11:00:00.000Z");
  const STEMPEL = "2026-11-04T11:30:00.000Z";
  const A: Oppgave = {
    id: "a",
    tekst: "Levere oblig",
    frist: "2026-11-06",
    prosjekt: "IBE160",
    etikett: "Skole",
    prioritet: "Høy",
    sammendrag: "Oblig 2",
    notater: "Husk forsiden",
    skjultForKi: true,
    createdAt: "2026-11-01T10:00:00.000Z",
    fullført: null,
    forslag: { felt: { etikett: { verdi: "Jobb", kilde: "ki" } }, økter: [] },
    ventendeKall: { id: "k", type: "forslag" },
  };
  const B: Oppgave = { ...A, id: "b", tekst: "Handle mat", forslag: null, ventendeKall: null };
  const FERDIG: Oppgave = { ...A, id: "c", tekst: "Ferdig", fullført: "2026-11-02T10:00:00.000Z" };

  function klar() {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(STEMPEL));
    const start = { ...nyttDokument(), oppgaver: [A, B, FERDIG] };
    const s = falskStorage({ [LAGRINGSNØKKEL]: JSON.stringify(start) });
    const butikk = lagButikk({ lagring: lagLagring(() => s) });
    butikk.getState().lastInn();
    // Som i 1.7: `lastPåNytt` henter `ventendeKall` tilbake, som `lastInn` nullstiller.
    butikk.getState().lastPåNytt();
    butikk.getState().settNå(NÅ);
    return { s, butikk, start };
  }

  function sperr(s: ReturnType<typeof falskStorage>, butikk: ReturnType<typeof lagButikk>) {
    s.kastVedLes = true;
    butikk.getState().lastPåNytt();
    expect(butikk.getState().skrivingSperret).toBe(true);
  }

  afterEach(() => {
    vi.useRealTimers();
  });

  it("setter bare fullført til tidsstempel(), lagrer og viser snackbaren", () => {
    const { s, butikk, start } = klar();
    expect(butikk.getState().fullfør("a")).toBe(true);
    const dokument = butikk.getState().dokument!;
    expect(dokument).toEqual({ ...start, oppgaver: [{ ...A, fullført: STEMPEL }, B, FERDIG] });
    expect(JSON.parse(s.data.get(LAGRINGSNØKKEL)!)).toEqual(dokument);
    expect(butikk.getState().visning.snackbar).toEqual({ id: expect.any(String), oppgaveId: "a" });
  });

  it("endrer aldri øktene", () => {
    const { butikk } = klar();
    const økter = butikk.getState().dokument!.økter;
    butikk.getState().fullfør("a");
    butikk.getState().gjenopprett("a");
    expect(butikk.getState().dokument!.økter).toBe(økter);
  });

  it("er idempotent: allerede fullført og ukjent id gir false uten skriving", () => {
    const { s, butikk } = klar();
    butikk.getState().fullfør("a");
    const etter = butikk.getState().dokument;
    const snackbar = butikk.getState().visning.snackbar;
    const skrivinger = s.skrivinger.length;
    expect(butikk.getState().fullfør("a")).toBe(false);
    expect(butikk.getState().fullfør("c")).toBe(false);
    expect(butikk.getState().fullfør("finnes-ikke")).toBe(false);
    expect(butikk.getState().dokument).toBe(etter);
    expect(butikk.getState().visning.snackbar).toBe(snackbar);
    expect(s.skrivinger).toHaveLength(skrivinger);
  });

  it("ny avhuking gir ny snackbar som erstatter den forrige", () => {
    const { butikk } = klar();
    butikk.getState().fullfør("a");
    const første = butikk.getState().visning.snackbar!;
    butikk.getState().fullfør("b");
    const andre = butikk.getState().visning.snackbar!;
    expect(andre.oppgaveId).toBe("b");
    expect(andre.id).not.toBe(første.id);
  });

  it("før innlasting og med sperret skriving gir false og endrer ingenting", () => {
    const { butikk: tom } = oppsett();
    expect(tom.getState().fullfør("a")).toBe(false);
    expect(tom.getState().startAvhuking("a")).toBe(false);
    expect(tom.getState().gjenopprett("c")).toBe(false);

    const { s, butikk } = klar();
    sperr(s, butikk);
    const før = butikk.getState().dokument;
    expect(butikk.getState().startAvhuking("a")).toBe(false);
    expect(butikk.getState().fullfør("a")).toBe(false);
    expect(butikk.getState().gjenopprett("c")).toBe(false);
    expect(butikk.getState().dokument).toBe(før);
    expect(butikk.getState().visning.snackbar).toBeNull();
    expect(butikk.getState().visning.avhukes).toEqual([]);
    expect(s.skrivinger).toEqual([]);
  });

  it("startAvhuking legger id i avhukes én gang og skriver ikke; fullfør fjerner den", () => {
    const { s, butikk } = klar();
    expect(butikk.getState().startAvhuking("a")).toBe(true);
    expect(butikk.getState().startAvhuking("a")).toBe(false);
    expect(butikk.getState().startAvhuking("c")).toBe(false);
    expect(butikk.getState().startAvhuking("finnes-ikke")).toBe(false);
    expect(butikk.getState().visning.avhukes).toEqual(["a"]);
    expect(s.skrivinger).toEqual([]);
    expect(butikk.getState().fullfør("a")).toBe(true);
    expect(butikk.getState().visning.avhukes).toEqual([]);
  });

  it("fullfør som feiler fjerner likevel id fra avhukes", () => {
    const { s, butikk } = klar();
    butikk.getState().startAvhuking("a");
    sperr(s, butikk);
    expect(butikk.getState().fullfør("a")).toBe(false);
    expect(butikk.getState().visning.avhukes).toEqual([]);
  });

  it("gjenopprett setter fullført: null, beholder resten og lukker snackbaren for samme oppgave", () => {
    const { s, butikk } = klar();
    butikk.getState().fullfør("a");
    expect(butikk.getState().gjenopprett("a")).toBe(true);
    expect(butikk.getState().dokument!.oppgaver[0]).toEqual(A);
    expect(JSON.parse(s.data.get(LAGRINGSNØKKEL)!).oppgaver[0]).toEqual(A);
    expect(butikk.getState().visning.snackbar).toBeNull();
  });

  it("gjenopprett av en annen oppgave lar snackbaren stå", () => {
    const { butikk } = klar();
    butikk.getState().fullfør("a");
    const snackbar = butikk.getState().visning.snackbar;
    expect(butikk.getState().gjenopprett("c")).toBe(true);
    expect(butikk.getState().dokument!.oppgaver[2]).toEqual({ ...FERDIG, fullført: null });
    expect(butikk.getState().visning.snackbar).toBe(snackbar);
  });

  it("gjenopprett av en aktiv eller ukjent oppgave gir false uten skriving", () => {
    const { s, butikk } = klar();
    const før = butikk.getState().dokument;
    expect(butikk.getState().gjenopprett("b")).toBe(false);
    expect(butikk.getState().gjenopprett("finnes-ikke")).toBe(false);
    expect(butikk.getState().dokument).toBe(før);
    expect(s.skrivinger).toEqual([]);
  });

  it("lukkSnackbar fjerner snackbaren og skriver ikke", () => {
    const { s, butikk } = klar();
    butikk.getState().fullfør("a");
    const skrivinger = s.skrivinger.length;
    butikk.getState().lukkSnackbar();
    expect(butikk.getState().visning.snackbar).toBeNull();
    butikk.getState().lukkSnackbar();
    expect(s.skrivinger).toHaveLength(skrivinger);
  });
});

describe("vedlikehold (2.3)", () => {
  const FULLFØRT = "2026-11-20T10:00:00.000Z";
  const GRENSE = new Date(Date.parse(FULLFØRT) + 7 * 24 * 60 * 60 * 1000);
  const AKTIV: Oppgave = {
    id: "a",
    tekst: "Aktiv",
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
  };
  const FERDIG: Oppgave = { ...AKTIV, id: "b", tekst: "Ferdig", fullført: FULLFØRT };
  const økt = (id: string, oppgaveId: string) => ({
    id,
    oppgaveId,
    dato: "2026-11-19",
    start: "09:00",
    slutt: "10:00",
    kilde: "manuell" as const,
    avhuket: null,
    createdAt: "2026-11-01T10:00:00.000Z",
  });

  function klar() {
    const start: Dokument = {
      ...nyttDokument(),
      oppgaver: [AKTIV, FERDIG],
      økter: [økt("ø1", "a"), økt("ø2", "b")],
    };
    const s = falskStorage({ [LAGRINGSNØKKEL]: JSON.stringify(start) });
    const butikk = lagButikk({ lagring: lagLagring(() => s) });
    butikk.getState().lastInn();
    return { s, butikk, start };
  }

  it("sletter utløpte oppgaver og øktene deres, og lagrer", () => {
    const { s, butikk } = klar();
    butikk.getState().vedlikehold(GRENSE);
    const dokument = butikk.getState().dokument!;
    expect(dokument.oppgaver).toEqual([AKTIV]);
    expect(dokument.økter.map((ø) => ø.id)).toEqual(["ø1"]);
    expect(JSON.parse(s.data.get(LAGRINGSNØKKEL)!)).toEqual(dokument);
  });

  it("skriver ikke når ingenting er utløpt", () => {
    const { s, butikk } = klar();
    const før = butikk.getState().dokument;
    butikk.getState().vedlikehold(new Date(GRENSE.getTime() - 1));
    expect(butikk.getState().dokument).toBe(før);
    expect(s.skrivinger).toEqual([]);
  });

  it("gjør ingenting før innlasting og med sperret skriving", () => {
    const { butikk: tom } = oppsett();
    tom.getState().vedlikehold(GRENSE);
    expect(tom.getState().dokument).toBeNull();

    const { s, butikk } = klar();
    s.kastVedLes = true;
    butikk.getState().lastPåNytt();
    expect(butikk.getState().skrivingSperret).toBe(true);
    const før = butikk.getState().dokument;
    butikk.getState().vedlikehold(GRENSE);
    expect(butikk.getState().dokument).toBe(før);
    expect(s.skrivinger).toEqual([]);
  });
});

describe("slettOppgave (2.4)", () => {
  const A: Oppgave = {
    id: "a",
    tekst: "Aktiv",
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
  };
  const B: Oppgave = { ...A, id: "b", tekst: "Annen" };
  const økt = (id: string, oppgaveId: string) => ({
    id,
    oppgaveId,
    dato: "2026-11-19",
    start: "09:00",
    slutt: "10:00",
    kilde: "manuell" as const,
    avhuket: null,
    createdAt: "2026-11-01T10:00:00.000Z",
  });

  function klar() {
    const start: Dokument = {
      ...nyttDokument(),
      oppgaver: [A, B],
      økter: [økt("ø1", "a"), økt("ø2", "b"), økt("ø3", "a")],
    };
    const s = falskStorage({ [LAGRINGSNØKKEL]: JSON.stringify(start) });
    const butikk = lagButikk({ lagring: lagLagring(() => s) });
    butikk.getState().lastInn();
    butikk.getState().settNå(new Date("2026-11-04T11:00:00.000Z"));
    return { s, butikk };
  }

  it("sletter oppgaven og øktene dens i samme kommando, andre økter står, og lagrer", () => {
    const { s, butikk } = klar();
    expect(butikk.getState().slettOppgave("a")).toBe(true);
    const dokument = butikk.getState().dokument!;
    expect(dokument.oppgaver).toEqual([B]);
    expect(dokument.økter.map((ø) => ø.id)).toEqual(["ø2"]);
    expect(JSON.parse(s.data.get(LAGRINGSNØKKEL)!)).toEqual(dokument);
    expect(s.skrivinger).toHaveLength(1);
  });

  it("ukjent id gir false, og dokumentet er uendret", () => {
    const { s, butikk } = klar();
    const før = butikk.getState().dokument;
    expect(butikk.getState().slettOppgave("finnes-ikke")).toBe(false);
    expect(butikk.getState().dokument).toBe(før);
    expect(s.skrivinger).toEqual([]);
  });

  it("før innlasting og med sperret skriving gir false og sletter ingenting", () => {
    const { butikk: tom } = oppsett();
    expect(tom.getState().slettOppgave("a")).toBe(false);

    const { s, butikk } = klar();
    s.kastVedLes = true;
    butikk.getState().lastPåNytt();
    expect(butikk.getState().skrivingSperret).toBe(true);
    const før = butikk.getState().dokument;
    expect(butikk.getState().slettOppgave("a")).toBe(false);
    expect(butikk.getState().dokument).toBe(før);
    expect(s.skrivinger).toEqual([]);
  });

  it("lukker snackbaren for samme oppgave og lar den stå for en annen", () => {
    const { butikk } = klar();
    butikk.getState().fullfør("a");
    expect(butikk.getState().visning.snackbar?.oppgaveId).toBe("a");
    butikk.getState().slettOppgave("b");
    expect(butikk.getState().visning.snackbar?.oppgaveId).toBe("a");
    butikk.getState().slettOppgave("a");
    expect(butikk.getState().visning.snackbar).toBeNull();
  });

  it("fjerner id-en fra visning.avhukes", () => {
    const { butikk } = klar();
    butikk.getState().startAvhuking("a");
    butikk.getState().startAvhuking("b");
    butikk.getState().slettOppgave("a");
    expect(butikk.getState().visning.avhukes).toEqual(["b"]);
  });
});

describe("importer", () => {
  it("gyldig fil: erstatter dokumentet, nullstiller samtykke og ventende kall, lagrer og setter visningen tilbake", () => {
    const { s, butikk } = oppsett({ [LAGRINGSNØKKEL]: JSON.stringify(nyttDokument()) });
    butikk.getState().lastInn();
    butikk.getState().settUtkast({ ...TOMT_UTKAST, tekst: "Gammelt utkast" });
    butikk.getState().settFilter({ etikett: "Skole" });
    butikk.setState({
      visning: { ...butikk.getState().visning, snackbar: { id: "s", oppgaveId: "x" }, avhukes: ["x"] },
    });
    const fil = fulltDokument();
    expect(butikk.getState().importer(JSON.stringify(fil))).toBe("ok");
    const dokument = butikk.getState().dokument!;
    expect(dokument.samtykke).toBeNull();
    expect(dokument.oppgaver.every((o) => o.ventendeKall === null)).toBe(true);
    expect(dokument.profil).toEqual(fil.profil);
    expect(JSON.parse(s.data.get(LAGRINGSNØKKEL)!)).toEqual(dokument);
    expect(butikk.getState().visning).toEqual({
      filter: TOMT_FILTER,
      søk: "",
      utkast: null,
      hendelsesutkast: null,
      åpnetFraListe: false,
      snackbar: null,
      avhukes: [],
      importert: true,
      nyTid: {},
    });
  });

  it("ugyldig fil: ingenting endres og ingenting skrives", () => {
    const rå = JSON.stringify(fulltDokument());
    const { s, butikk } = oppsett({ [LAGRINGSNØKKEL]: rå });
    butikk.getState().lastInn();
    butikk.getState().settUtkast({ ...TOMT_UTKAST, tekst: "Står" });
    const før = butikk.getState().dokument;
    expect(butikk.getState().importer("{ikke json")).toBe("feil");
    expect(butikk.getState().importer(JSON.stringify({ ...fulltDokument(), schemaVersion: 99 }))).toBe("feil");
    expect(butikk.getState().dokument).toBe(før);
    expect(butikk.getState().visning.utkast?.tekst).toBe("Står");
    expect(s.data.get(LAGRINGSNØKKEL)).toBe(rå);
    expect(s.skrivinger).toEqual([]);
  });

  it("sperret skriving eller før innlasting: ingenting endres", () => {
    const { s, butikk } = oppsett();
    expect(butikk.getState().importer(JSON.stringify(fulltDokument()))).toBe("feil");
    s.kastVedLes = true;
    butikk.getState().lastInn();
    const før = butikk.getState().dokument;
    expect(butikk.getState().importer(JSON.stringify(fulltDokument()))).toBe("sperret");
    expect(butikk.getState().dokument).toBe(før);
    expect(s.skrivinger).toEqual([]);
  });

  it("lagringen feiler etter import: ingen «Importen er fullført.»", () => {
    const { s, butikk } = oppsett({ [LAGRINGSNØKKEL]: JSON.stringify(nyttDokument()) });
    butikk.getState().lastInn();
    s.kastVedSkriv = true;
    expect(butikk.getState().importer(JSON.stringify(fulltDokument()))).toBe("ok");
    expect(butikk.getState().lagringFeilet).toBe(true);
    expect(butikk.getState().visning.importert).toBe(false);
  });

  it("lukkImportmelding fjerner meldingen", () => {
    const { butikk } = oppsett({ [LAGRINGSNØKKEL]: JSON.stringify(nyttDokument()) });
    butikk.getState().lastInn();
    butikk.getState().importer(JSON.stringify(fulltDokument()));
    butikk.getState().lukkImportmelding();
    expect(butikk.getState().visning.importert).toBe(false);
  });
});

describe("når KI spørres (4.5)", () => {
  const NÅ = new Date(2026, 10, 3, 9, 5);
  const SAMTYKKE = { svar: "ja" as const, tidspunkt: "2026-11-01T10:00:00.000Z", tekstversjon: GJELDENDE_SAMTYKKEVERSJON };
  const OK: KiSvar = {
    type: "ok",
    felt: { etikett: "Skole", prioritet: "Høy", sammendrag: "Skriv rapporten" },
    økter: [],
    forkastet: [],
  };
  const LAGRET: Oppgave = {
    id: "a",
    tekst: "Lever rapport",
    frist: "2026-11-08",
    prosjekt: null,
    etikett: null,
    prioritet: "Middels",
    sammendrag: null,
    notater: null,
    skjultForKi: false,
    createdAt: "2026-11-01T10:00:00.000Z",
    fullført: null,
    forslag: null,
    ventendeKall: { id: "gammel", type: "forslag" },
  };

  /** En falsk `spørKi` der hvert kall venter til testen svarer. */
  function falskKi() {
    const kall: { forespørsel: Forespørsel; svar: (s: KiSvar) => Promise<void> }[] = [];
    const spørKi = vi.fn((forespørsel: Forespørsel) => {
      let løs!: (s: KiSvar) => void;
      const løfte = new Promise<KiSvar>((r) => (løs = r));
      kall.push({
        forespørsel,
        svar: async (s) => {
          løs(s);
          await løfte;
          await Promise.resolve();
        },
      });
      return løfte;
    });
    return { spørKi, kall };
  }

  function klar(endring: Partial<Dokument> = {}) {
    const start: Dokument = { ...nyttDokument(), samtykke: SAMTYKKE, oppgaver: [LAGRET], ...endring };
    const s = falskStorage({ [LAGRINGSNØKKEL]: JSON.stringify(start) });
    const ki = falskKi();
    const butikk = lagButikk({ lagring: lagLagring(() => s), spørKi: ki.spørKi });
    butikk.getState().lastInn();
    butikk.getState().settNå(NÅ);
    return { s, butikk, ...ki };
  }

  const oppgaveMed = (butikk: ReturnType<typeof lagButikk>, id: string) =>
    butikk.getState().dokument!.oppgaver.find((o) => o.id === id)!;

  it("ingen kall ved oppstart, og lagret ventendeKall er null etter lastInn", () => {
    const { butikk, spørKi } = klar();
    expect(oppgaveMed(butikk, "a").ventendeKall).toBeNull();
    expect(spørKi).not.toHaveBeenCalled();
  });

  it("ingen kall ved lastPåNytt, import, settNå eller visning, og lastPåNytt beholder ventendeKall", () => {
    const { s, butikk, spørKi } = klar();
    butikk.getState().settFilter({ etikett: "Skole" });
    butikk.getState().settSøk("rapport");
    butikk.getState().settNå(new Date(2026, 10, 4));
    butikk.getState().lastPåNytt();
    expect(oppgaveMed(butikk, "a").ventendeKall).toEqual({ id: "gammel", type: "forslag" });
    s.data.set(LAGRINGSNØKKEL, JSON.stringify({ ...fulltDokument(), samtykke: SAMTYKKE }));
    butikk.getState().lastPåNytt();
    butikk.getState().importer(JSON.stringify({ ...fulltDokument(), samtykke: SAMTYKKE }));
    expect(spørKi).not.toHaveBeenCalled();
  });

  it("ny oppgave: lagres straks med ventendeKall, ett kall, og svaret lagres", async () => {
    const { s, butikk, spørKi, kall } = klar();
    const id = butikk.getState().opprettOppgave({ ...TOMT_UTKAST, tekst: "Les kapittel 4" })!;
    expect(spørKi).toHaveBeenCalledTimes(1);
    expect(kall[0].forespørsel).toMatchObject({
      type: "forslag",
      ønsker: { felt: ["etikett", "prioritet", "sammendrag"], økter: false },
      utdrag: { oppgave: { tekst: "Les kapittel 4" } },
    });
    // Lagringen venter ikke på svaret, og ventendeKall er skrevet i samme lagring.
    const ventende = oppgaveMed(butikk, id).ventendeKall;
    expect(ventende).toEqual({ id: expect.any(String), type: "forslag" });
    const lagret = JSON.parse(s.data.get(LAGRINGSNØKKEL)!);
    expect(lagret.oppgaver.find((o: Oppgave) => o.id === id).ventendeKall).toEqual(ventende);
    expect(s.skrivinger).toHaveLength(1);

    await kall[0].svar(OK);
    expect(oppgaveMed(butikk, id)).toMatchObject({
      ventendeKall: null,
      forslag: { felt: { etikett: { verdi: "Skole", kilde: "ki" } } },
    });
    expect(JSON.parse(s.data.get(LAGRINGSNØKKEL)!).oppgaver.find((o: Oppgave) => o.id === id).ventendeKall).toBeNull();
  });

  it("endret tekst gir ett kall; bare prioritet, notater eller 🔒 gir ingen", () => {
    const { butikk, spørKi } = klar();
    butikk.getState().endreOppgave("a", { ...utkastFra(oppgaveMed(butikk, "a")), prioritet: "Høy" });
    butikk.getState().endreOppgave("a", { ...utkastFra(oppgaveMed(butikk, "a")), notater: "Husk kilder" });
    expect(spørKi).not.toHaveBeenCalled();
    expect(oppgaveMed(butikk, "a").ventendeKall).toBeNull();

    butikk.getState().endreOppgave("a", { ...utkastFra(oppgaveMed(butikk, "a")), tekst: "Lever rapport i dag" });
    expect(spørKi).toHaveBeenCalledTimes(1);
    expect(oppgaveMed(butikk, "a").ventendeKall).not.toBeNull();

    // 🔒 slått på: ingen kall, og ventendeKall står til svaret forkastes.
    butikk.getState().endreOppgave("a", { ...utkastFra(oppgaveMed(butikk, "a")), skjultForKi: true });
    expect(spørKi).toHaveBeenCalledTimes(1);
    expect(oppgaveMed(butikk, "a").ventendeKall).not.toBeNull();
  });

  it("uendret lagring gir ingen kall", () => {
    const { butikk, spørKi } = klar();
    butikk.getState().endreOppgave("a", utkastFra(oppgaveMed(butikk, "a")));
    butikk.getState().endreOppgave("a", { ...utkastFra(oppgaveMed(butikk, "a")), tekst: " Lever rapport " });
    expect(spørKi).not.toHaveBeenCalled();
  });

  it("KI av eller 🔒 ved ny oppgave: ingen kall og ventendeKall null", () => {
    const av = klar({ samtykke: { ...SAMTYKKE, svar: "nei" } });
    const id = av.butikk.getState().opprettOppgave({ ...TOMT_UTKAST, tekst: "x" })!;
    expect(oppgaveMed(av.butikk, id).ventendeKall).toBeNull();
    const låst = klar();
    const id2 = låst.butikk.getState().opprettOppgave({ ...TOMT_UTKAST, tekst: "x", skjultForKi: true })!;
    expect(oppgaveMed(låst.butikk, id2).ventendeKall).toBeNull();
    expect(av.spørKi).not.toHaveBeenCalled();
    expect(låst.spørKi).not.toHaveBeenCalled();
  });

  it("svar etter ny lagring forkastes; svaret på det nyeste brukes", async () => {
    const { butikk, kall } = klar();
    butikk.getState().endreOppgave("a", { ...utkastFra(oppgaveMed(butikk, "a")), tekst: "Første" });
    butikk.getState().endreOppgave("a", { ...utkastFra(oppgaveMed(butikk, "a")), tekst: "Andre" });
    expect(kall).toHaveLength(2);
    const før = butikk.getState().dokument;
    await kall[0].svar(OK);
    expect(butikk.getState().dokument).toBe(før);
    await kall[1].svar({ type: "reserve", årsak: "tidsavbrudd" });
    // Reserveforslag fra nøkkelordene i «Andre» (ingen treff): bare prioritet Middels (4.7).
    expect(oppgaveMed(butikk, "a")).toMatchObject({
      ventendeKall: null,
      forslag: { felt: { prioritet: { verdi: "Middels", kilde: "regelbasert" } }, økter: [] },
    });
  });

  it("svar etter sletting forkastes uten skriving", async () => {
    const { s, butikk, kall } = klar();
    const id = butikk.getState().opprettOppgave({ ...TOMT_UTKAST, tekst: "Slettes" })!;
    butikk.getState().slettOppgave(id);
    const før = butikk.getState().dokument;
    const skrivinger = s.skrivinger.length;
    await kall[0].svar(OK);
    expect(butikk.getState().dokument).toBe(før);
    expect(s.skrivinger).toHaveLength(skrivinger);
  });

  it("svar etter at 🔒 er slått på brukes ikke, men ventendeKall blir null (beslutning 3)", async () => {
    const { butikk, kall } = klar();
    butikk.getState().endreOppgave("a", { ...utkastFra(oppgaveMed(butikk, "a")), tekst: "Ny tekst" });
    butikk.getState().endreOppgave("a", { ...utkastFra(oppgaveMed(butikk, "a")), skjultForKi: true });
    const før = oppgaveMed(butikk, "a");
    expect(før.ventendeKall).not.toBeNull();
    await kall[0].svar(OK);
    expect(oppgaveMed(butikk, "a")).toEqual({ ...før, ventendeKall: null });
  });
});

describe("øktforslag fra KI (6.5)", () => {
  const NÅ = new Date(2026, 10, 3, 9, 5);
  const SAMTYKKE = { svar: "ja" as const, tidspunkt: "2026-11-01T10:00:00.000Z", tekstversjon: GJELDENDE_SAMTYKKEVERSJON };
  const ØKTER = [
    { dato: "2026-11-04", start: "09:00", slutt: "11:00" },
    { dato: "2026-11-05", start: "10:00", slutt: "12:00" },
  ];
  const OK: KiSvar = {
    type: "ok",
    felt: { etikett: "Skole", prioritet: "Høy", sammendrag: "Skriv rapporten" },
    økter: ØKTER,
    forkastet: [],
  };
  const FORSLAG = [{ id: "f1", dato: "2026-11-04", start: "09:00", slutt: "10:00" }];
  const A: Oppgave = {
    id: "a",
    tekst: "Lever rapport",
    frist: "2026-11-08",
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
  };

  function falskKi() {
    const kall: { forespørsel: Forespørsel; svar: (s: KiSvar) => Promise<void> }[] = [];
    const spørKi = vi.fn((forespørsel: Forespørsel) => {
      let løs!: (s: KiSvar) => void;
      const løfte = new Promise<KiSvar>((r) => (løs = r));
      kall.push({
        forespørsel,
        svar: async (s) => {
          løs(s);
          await løfte;
          await Promise.resolve();
        },
      });
      return løfte;
    });
    return { spørKi, kall };
  }

  function klar(oppgaver: Oppgave[] = [A]) {
    const start: Dokument = { ...nyttDokument(), samtykke: SAMTYKKE, oppgaver };
    const s = falskStorage({ [LAGRINGSNØKKEL]: JSON.stringify(start) });
    const ki = falskKi();
    const butikk = lagButikk({ lagring: lagLagring(() => s), spørKi: ki.spørKi });
    butikk.getState().lastInn();
    butikk.getState().settNå(NÅ);
    return { s, butikk, ...ki };
  }

  const a = (butikk: ReturnType<typeof lagButikk>) => butikk.getState().dokument!.oppgaver.find((o) => o.id === "a")!;

  it("ny oppgave med frist: ett kall med økter, og øktene lagres med nye id-er", async () => {
    const { s, butikk, spørKi, kall } = klar([]);
    const id = butikk.getState().opprettOppgave({ ...TOMT_UTKAST, tekst: "Les kapittel 4", frist: "2026-11-06" })!;
    expect(spørKi).toHaveBeenCalledTimes(1);
    expect(kall[0].forespørsel).toMatchObject({
      ønsker: { felt: ["etikett", "prioritet", "sammendrag"], økter: true },
      utdrag: { oppgave: { frist: "2026-11-06" }, periode: { fra: "2026-11-03", til: "2026-11-06" } },
    });
    await kall[0].svar(OK);
    const oppgave = butikk.getState().dokument!.oppgaver.find((o) => o.id === id)!;
    expect(oppgave.forslag?.økter).toEqual(ØKTER.map((ø) => ({ id: expect.any(String), ...ø })));
    const [id1, id2] = oppgave.forslag!.økter.map((ø) => ø.id);
    expect(id1).not.toBe(id2);
    // Øktforslagene ligger bare i oppgaven, aldri i `økter`.
    expect(butikk.getState().dokument!.økter).toEqual([]);
    expect(JSON.parse(s.data.get(LAGRINGSNØKKEL)!).oppgaver[0].forslag).toEqual(oppgave.forslag);
  });

  it("frist lagt til: ett kall med bare økter", () => {
    const { butikk, kall } = klar([{ ...A, frist: null }]);
    butikk.getState().endreOppgave("a", { ...utkastFra(a(butikk)), frist: "2026-11-08" });
    expect(kall).toHaveLength(1);
    expect(kall[0].forespørsel).toMatchObject({ ønsker: { felt: [], økter: true } });
  });

  it("endret frist forkaster ubesvarte øktforslag uten nytt kall, også med ny tekst", () => {
    const felt = { sammendrag: { verdi: "Les", kilde: "ki" as const } };
    const { s, butikk, kall } = klar([{ ...A, forslag: { felt, økter: FORSLAG } }]);
    butikk.getState().endreOppgave("a", { ...utkastFra(a(butikk)), frist: "2026-11-20" });
    expect(a(butikk).forslag).toEqual({ felt, økter: [] });
    expect(kall).toHaveLength(0);
    expect(JSON.parse(s.data.get(LAGRINGSNØKKEL)!).oppgaver[0].forslag).toEqual({ felt, økter: [] });

    const med = klar([{ ...A, forslag: { felt: {}, økter: FORSLAG } }]);
    med.butikk.getState().endreOppgave("a", { ...utkastFra(a(med.butikk)), tekst: "Ny", frist: "" });
    expect(a(med.butikk).forslag).toBeNull();
    expect(med.kall).toHaveLength(1);
    expect(med.kall[0].forespørsel).toMatchObject({ ønsker: { økter: false } });

    const ny = klar([{ ...A, forslag: { felt: {}, økter: FORSLAG } }]);
    ny.butikk.getState().endreOppgave("a", { ...utkastFra(a(ny.butikk)), tekst: "Ny", frist: "2026-11-20" });
    expect(a(ny.butikk).forslag).toBeNull();
    expect(ny.kall).toHaveLength(1);
    expect(ny.kall[0].forespørsel).toMatchObject({ ønsker: { økter: false } });
  });

  it("ny tekst med ubesvarte øktforslag: kall uten økter, og forslagene står", async () => {
    const { butikk, kall } = klar([{ ...A, forslag: { felt: {}, økter: FORSLAG } }]);
    butikk.getState().endreOppgave("a", { ...utkastFra(a(butikk)), tekst: "Ny tekst" });
    expect(a(butikk).forslag?.økter).toEqual(FORSLAG);
    expect(kall[0].forespørsel).toMatchObject({ ønsker: { økter: false } });
    await kall[0].svar({ ...OK, økter: [] });
    expect(a(butikk).forslag?.økter).toEqual(FORSLAG);
  });

  it("frist endret under kallet: øktene forkastes, feltene brukes", async () => {
    const { butikk, kall } = klar();
    butikk.getState().endreOppgave("a", { ...utkastFra(a(butikk)), tekst: "Ny tekst" });
    expect(kall[0].forespørsel).toMatchObject({ ønsker: { økter: true } });
    // Fjernet frist gir ikke noe nytt kall, så svaret på det første brukes.
    butikk.getState().endreOppgave("a", { ...utkastFra(a(butikk)), frist: "" });
    expect(kall).toHaveLength(1);
    await kall[0].svar(OK);
    expect(a(butikk)).toMatchObject({
      ventendeKall: null,
      forslag: { felt: { etikett: { verdi: "Skole", kilde: "ki" } }, økter: [] },
    });
  });

  it("økt lagt til under kallet: ingen øktforslag, feltene brukes", async () => {
    const { butikk, kall } = klar();
    butikk.getState().endreOppgave("a", { ...utkastFra(a(butikk)), tekst: "Ny tekst" });
    expect(kall[0].forespørsel).toMatchObject({ ønsker: { økter: true } });
    expect(butikk.getState().leggTilØkt("a", { dato: "2026-11-06", start: "12:00", slutt: "13:00" })).toBe(true);
    await kall[0].svar(OK);
    expect(a(butikk)).toMatchObject({
      ventendeKall: null,
      forslag: { felt: { etikett: { verdi: "Skole", kilde: "ki" } }, økter: [] },
    });
  });

  it("reserve på et kall med økter: ingen øktforslag", async () => {
    const { butikk, kall } = klar();
    butikk.getState().endreOppgave("a", { ...utkastFra(a(butikk)), tekst: "Betale husleie" });
    await kall[0].svar({ type: "reserve", årsak: "tidsavbrudd" });
    expect(a(butikk).forslag).toEqual({
      felt: { etikett: { verdi: "Privat", kilde: "regelbasert" }, prioritet: { verdi: "Høy", kilde: "regelbasert" } },
      økter: [],
    });
  });

  it("vedlikehold fjerner passerte øktforslag og lagrer", () => {
    const passert = { id: "f0", dato: "2026-11-02", start: "09:00", slutt: "10:00" };
    const { s, butikk } = klar([{ ...A, forslag: { felt: {}, økter: [passert, ...FORSLAG] } }]);
    butikk.getState().vedlikehold(NÅ);
    expect(a(butikk).forslag).toEqual({ felt: {}, økter: FORSLAG });
    expect(JSON.parse(s.data.get(LAGRINGSNØKKEL)!).oppgaver[0].forslag).toEqual({ felt: {}, økter: FORSLAG });

    butikk.getState().vedlikehold(new Date(2026, 10, 5, 8, 0));
    expect(a(butikk).forslag).toBeNull();
  });

  it("vedlikehold skriver ikke når ingen øktforslag er passert", () => {
    const { s, butikk } = klar([{ ...A, forslag: { felt: {}, økter: FORSLAG } }]);
    const før = butikk.getState().dokument;
    butikk.getState().vedlikehold(NÅ);
    expect(butikk.getState().dokument).toBe(før);
    expect(s.skrivinger).toEqual([]);
  });
});

describe("godtaForslag, godtaAlleForslag og besvarForslag (4.6)", () => {
  const SAMTYKKE = { svar: "ja" as const, tidspunkt: "2026-11-01T10:00:00.000Z", tekstversjon: GJELDENDE_SAMTYKKEVERSJON };
  const FORSLAG: NonNullable<Oppgave["forslag"]> = {
    felt: {
      etikett: { verdi: "Skole", kilde: "ki" },
      prioritet: { verdi: "Høy", kilde: "ki" },
      sammendrag: { verdi: "Skriv rapporten", kilde: "ki" },
    },
    økter: [],
  };
  const A: Oppgave = {
    id: "a",
    tekst: "Lever rapport",
    frist: null,
    prosjekt: null,
    etikett: null,
    prioritet: "Middels",
    sammendrag: null,
    notater: null,
    skjultForKi: false,
    createdAt: "2026-11-01T10:00:00.000Z",
    fullført: null,
    forslag: FORSLAG,
    ventendeKall: null,
  };

  function klar() {
    const start: Dokument = { ...nyttDokument(), samtykke: SAMTYKKE, oppgaver: [A] };
    const s = falskStorage({ [LAGRINGSNØKKEL]: JSON.stringify(start) });
    const spørKi = vi.fn(() => new Promise<KiSvar>(() => {}));
    const butikk = lagButikk({ lagring: lagLagring(() => s), spørKi });
    butikk.getState().lastInn();
    butikk.getState().settNå(new Date(2026, 10, 3, 9, 5));
    return { s, butikk, spørKi };
  }

  const a = (butikk: ReturnType<typeof lagButikk>) => butikk.getState().dokument!.oppgaver[0];
  const lagretA = (s: ReturnType<typeof falskStorage>) => JSON.parse(s.data.get(LAGRINGSNØKKEL)!).oppgaver[0];

  it("godtaForslag setter verdien, fjerner raden og lagrer, uten KI-kall", () => {
    const { s, butikk, spørKi } = klar();
    expect(butikk.getState().godtaForslag("a", "etikett")).toBe(true);
    expect(a(butikk)).toMatchObject({
      etikett: "Skole",
      forslag: { felt: { prioritet: FORSLAG.felt.prioritet, sammendrag: FORSLAG.felt.sammendrag }, økter: [] },
    });
    expect(lagretA(s)).toEqual(a(butikk));
    expect(spørKi).not.toHaveBeenCalled();
  });

  it("godta siste gir forslag null", () => {
    const { butikk } = klar();
    butikk.getState().godtaForslag("a", "etikett");
    butikk.getState().godtaForslag("a", "prioritet");
    expect(butikk.getState().godtaForslag("a", "sammendrag")).toBe(true);
    expect(a(butikk)).toMatchObject({ etikett: "Skole", prioritet: "Høy", sammendrag: "Skriv rapporten", forslag: null });
  });

  it("godtaAlleForslag setter alle tre og gir forslag null, uten KI-kall", () => {
    const { s, butikk, spørKi } = klar();
    expect(butikk.getState().godtaAlleForslag("a")).toBe(true);
    expect(a(butikk)).toMatchObject({ etikett: "Skole", prioritet: "Høy", sammendrag: "Skriv rapporten", forslag: null });
    expect(lagretA(s).forslag).toBeNull();
    expect(spørKi).not.toHaveBeenCalled();
  });

  it("besvarForslag fjerner raden uten å sette verdien (Endre lagret)", () => {
    const { butikk, spørKi } = klar();
    const førPrioritet = a(butikk).prioritet;
    // Uendret verdi (beslutning 1A): Lagre fra raden fjerner forslaget likevel.
    butikk.getState().endreOppgave("a", utkastFra(a(butikk)));
    expect(butikk.getState().besvarForslag("a", "prioritet")).toBe(true);
    expect(a(butikk)).toMatchObject({
      prioritet: førPrioritet,
      forslag: { felt: { etikett: FORSLAG.felt.etikett, sammendrag: FORSLAG.felt.sammendrag }, økter: [] },
    });
    expect(spørKi).not.toHaveBeenCalled();
  });

  it("Endre fra raden med ny verdi: endreOppgave fjerner forslaget, og besvarForslag gir false (bugfiks 2026-12-01)", () => {
    const { butikk } = klar();
    butikk.getState().endreOppgave("a", { ...utkastFra(a(butikk)), prioritet: "Lav" });
    expect(a(butikk)).toMatchObject({
      prioritet: "Lav",
      forslag: { felt: { etikett: FORSLAG.felt.etikett, sammendrag: FORSLAG.felt.sammendrag }, økter: [] },
    });
    expect(butikk.getState().besvarForslag("a", "prioritet")).toBe(false);
  });

  it("ukjent id eller felt uten forslag: false og ingen skriving", () => {
    const { s, butikk } = klar();
    const før = butikk.getState().dokument;
    const skrivinger = s.skrivinger.length;
    expect(butikk.getState().godtaForslag("finnes-ikke", "etikett")).toBe(false);
    expect(butikk.getState().godtaAlleForslag("finnes-ikke")).toBe(false);
    expect(butikk.getState().besvarForslag("finnes-ikke", "etikett")).toBe(false);
    butikk.getState().godtaAlleForslag("a");
    const etter = butikk.getState().dokument;
    expect(butikk.getState().godtaForslag("a", "etikett")).toBe(false);
    expect(butikk.getState().godtaAlleForslag("a")).toBe(false);
    expect(butikk.getState().besvarForslag("a", "etikett")).toBe(false);
    expect(butikk.getState().dokument).toBe(etter);
    expect(etter).not.toBe(før);
    expect(s.skrivinger).toHaveLength(skrivinger + 1);
  });

  it("sperret skriving og før innlasting: false og ingenting endres", () => {
    const { s, butikk } = klar();
    s.kastVedLes = true;
    butikk.getState().lastPåNytt();
    expect(butikk.getState().skrivingSperret).toBe(true);
    const før = butikk.getState().dokument;
    expect(butikk.getState().godtaForslag("a", "etikett")).toBe(false);
    expect(butikk.getState().godtaAlleForslag("a")).toBe(false);
    expect(butikk.getState().besvarForslag("a", "etikett")).toBe(false);
    expect(butikk.getState().dokument).toBe(før);

    const ny = lagButikk({ lagring: lagLagring(() => falskStorage()) });
    expect(ny.getState().godtaForslag("a", "etikett")).toBe(false);
    expect(ny.getState().godtaAlleForslag("a")).toBe(false);
    expect(ny.getState().besvarForslag("a", "etikett")).toBe(false);
  });
});

describe("godtaØktforslag og godtaAlleForslag med økter (6.6)", () => {
  const SAMTYKKE = { svar: "ja" as const, tidspunkt: "2026-11-01T10:00:00.000Z", tekstversjon: GJELDENDE_SAMTYKKEVERSJON };
  // Tirsdag 3. november 2026 kl. 09:00.
  const NÅ = new Date(2026, 10, 3, 9, 0);
  const F1 = { id: "f1", dato: "2026-11-04", start: "08:00", slutt: "10:00" };
  const F2 = { id: "f2", dato: "2026-11-05", start: "10:00", slutt: "12:00" };
  const PASSERT = { id: "p", dato: "2026-11-03", start: "08:00", slutt: "10:00" };
  const A: Oppgave = {
    id: "a",
    tekst: "Lever rapport",
    frist: "2026-11-10",
    prosjekt: null,
    etikett: null,
    prioritet: "Middels",
    sammendrag: null,
    notater: null,
    skjultForKi: false,
    createdAt: "2026-11-01T10:00:00.000Z",
    fullført: null,
    forslag: { felt: { etikett: { verdi: "Skole", kilde: "ki" } }, økter: [F1, F2] },
    ventendeKall: null,
  };

  function klar(oppgave: Oppgave = A) {
    const start: Dokument = { ...nyttDokument(), samtykke: SAMTYKKE, oppgaver: [oppgave] };
    const s = falskStorage({ [LAGRINGSNØKKEL]: JSON.stringify(start) });
    const spørKi = vi.fn(() => new Promise<KiSvar>(() => {}));
    const butikk = lagButikk({ lagring: lagLagring(() => s), spørKi });
    butikk.getState().lastInn();
    butikk.getState().settNå(NÅ);
    return { s, butikk, spørKi };
  }

  const dok = (butikk: ReturnType<typeof lagButikk>) => butikk.getState().dokument!;

  it("godta én: økt med kilde ki lagres i én skriving, forslaget borte, de andre står, uten KI-kall", () => {
    const { s, butikk, spørKi } = klar();
    const skrivinger = s.skrivinger.length;
    expect(butikk.getState().godtaØktforslag("a", "f1")).toBe(true);
    expect(dok(butikk).økter).toEqual([
      expect.objectContaining({
        oppgaveId: "a",
        dato: "2026-11-04",
        start: "08:00",
        slutt: "10:00",
        kilde: "ki",
        avhuket: null,
        createdAt: NÅ.toISOString(),
      }),
    ]);
    expect(dok(butikk).oppgaver[0].forslag).toEqual({ felt: A.forslag!.felt, økter: [F2] });
    expect(s.skrivinger).toHaveLength(skrivinger + 1);
    expect(JSON.parse(s.data.get(LAGRINGSNØKKEL)!).økter).toEqual(dok(butikk).økter);
    expect(spørKi).not.toHaveBeenCalled();
  });

  it("Endre, Lagre: økta får tiden fra utkastet, og ugyldig utkast endrer ingenting", () => {
    const { butikk } = klar();
    const før = dok(butikk);
    const ugyldig = { dato: "2026-11-04", start: "10:00", slutt: "09:00" };
    expect(butikk.getState().godtaØktforslag("a", "f1", ugyldig)).toBe(false);
    expect(dok(butikk)).toBe(før);
    expect(butikk.getState().godtaØktforslag("a", "f1", { dato: "2026-11-04", start: "09:00", slutt: "11:00" })).toBe(true);
    expect(dok(butikk).økter).toMatchObject([{ start: "09:00", slutt: "11:00", kilde: "ki" }]);
  });

  it("godtaAlleForslag: felt og alle økter i én skriving, forslag null", () => {
    const { s, butikk } = klar();
    const skrivinger = s.skrivinger.length;
    expect(butikk.getState().godtaAlleForslag("a")).toBe(true);
    expect(dok(butikk).oppgaver[0]).toMatchObject({ etikett: "Skole", forslag: null });
    expect(dok(butikk).økter.map((ø) => [ø.dato, ø.kilde])).toEqual([
      ["2026-11-04", "ki"],
      ["2026-11-05", "ki"],
    ]);
    expect(s.skrivinger).toHaveLength(skrivinger + 1);
  });

  it("passert forslag: kan ikke godtas, og godtaAlleForslag tar det ikke med", () => {
    const { butikk } = klar({ ...A, forslag: { felt: {}, økter: [PASSERT, F1] } });
    expect(butikk.getState().godtaØktforslag("a", "p")).toBe(false);
    expect(butikk.getState().godtaAlleForslag("a")).toBe(true);
    expect(dok(butikk).økter.map((ø) => ø.dato)).toEqual(["2026-11-04"]);
    expect(dok(butikk).oppgaver[0].forslag).toBeNull();
  });

  it("en manuell økt fjerner ikke ubesvarte øktforslag (beslutning 2)", () => {
    const { butikk } = klar();
    expect(butikk.getState().leggTilØkt("a", { dato: "2026-11-04", start: "13:00", slutt: "14:00" })).toBe(true);
    expect(dok(butikk).oppgaver[0].forslag?.økter).toEqual([F1, F2]);
  });

  it("ukjent forslag, fullført oppgave, sperret skriving, uten nå og før innlasting: false og ingenting endres", () => {
    const { butikk } = klar();
    const før = dok(butikk);
    expect(butikk.getState().godtaØktforslag("a", "finnes-ikke")).toBe(false);
    expect(butikk.getState().godtaØktforslag("finnes-ikke", "f1")).toBe(false);
    expect(dok(butikk)).toBe(før);

    const fullført = klar({ ...A, fullført: "2026-11-02T10:00:00.000Z" });
    expect(fullført.butikk.getState().godtaØktforslag("a", "f1")).toBe(false);

    const sperret = klar();
    sperret.s.kastVedLes = true;
    sperret.butikk.getState().lastPåNytt();
    expect(sperret.butikk.getState().skrivingSperret).toBe(true);
    const førSperret = dok(sperret.butikk);
    expect(sperret.butikk.getState().godtaØktforslag("a", "f1")).toBe(false);
    expect(sperret.butikk.getState().godtaAlleForslag("a")).toBe(false);
    expect(dok(sperret.butikk)).toBe(førSperret);

    const start: Dokument = { ...nyttDokument(), samtykke: SAMTYKKE, oppgaver: [A] };
    const utenNå = lagButikk({ lagring: lagLagring(() => falskStorage({ [LAGRINGSNØKKEL]: JSON.stringify(start) })) });
    utenNå.getState().lastInn();
    expect(utenNå.getState().godtaØktforslag("a", "f1")).toBe(false);

    const ny = lagButikk({ lagring: lagLagring(() => falskStorage()) });
    expect(ny.getState().godtaØktforslag("a", "f1")).toBe(false);
  });
});

describe("leggTilØkt (6.1)", () => {
  const NÅ = new Date("2026-12-03T11:00:00.000Z");
  const OPPGAVE: Oppgave = {
    id: "o1",
    tekst: "Innlevering",
    frist: "2026-12-05",
    prosjekt: null,
    etikett: "Skole",
    prioritet: "Middels",
    sammendrag: null,
    notater: null,
    skjultForKi: false,
    createdAt: "2026-12-01T10:00:00.000Z",
    fullført: null,
    forslag: null,
    ventendeKall: null,
  };
  const ØKT = { dato: "2026-12-04", start: "10:00", slutt: "12:00" };

  function klar(oppgaver: Oppgave[] = [OPPGAVE], samtykke: Dokument["samtykke"] = null) {
    const dokument: Dokument = { ...nyttDokument(), oppgaver, samtykke };
    const s = falskStorage({ [LAGRINGSNØKKEL]: JSON.stringify(dokument) });
    const spørKi = vi.fn<(f: Forespørsel) => Promise<KiSvar>>();
    const butikk = lagButikk({ lagring: lagLagring(() => s), spørKi });
    butikk.getState().lastInn();
    butikk.getState().settNå(NÅ);
    return { s, butikk, spørKi };
  }

  it("lagrer økta med kilde «manuell», avhuket null og createdAt fra nå, uten KI-kall", () => {
    const { s, butikk, spørKi } = klar();
    expect(butikk.getState().leggTilØkt("o1", ØKT)).toBe(true);
    const økter = butikk.getState().dokument!.økter;
    expect(økter).toEqual([
      {
        id: expect.any(String),
        oppgaveId: "o1",
        dato: "2026-12-04",
        start: "10:00",
        slutt: "12:00",
        kilde: "manuell",
        avhuket: null,
        createdAt: "2026-12-03T11:00:00.000Z",
      },
    ]);
    expect(JSON.parse(s.data.get(LAGRINGSNØKKEL)!).økter).toEqual(økter);
    expect(spørKi).not.toHaveBeenCalled();
  });

  it.each([
    ["15 minutter", { dato: "2026-12-04", start: "10:00", slutt: "10:15" }],
    ["kl. 02:00", { dato: "2026-12-04", start: "02:00", slutt: "03:00" }],
    ["i går", { dato: "2026-12-02", start: "10:00", slutt: "12:00" }],
    ["etter fristen", { dato: "2026-12-20", start: "10:00", slutt: "12:00" }],
  ])("ingen grenser: %s lagres", (_, utkast) => {
    const { butikk } = klar();
    expect(butikk.getState().leggTilØkt("o1", utkast)).toBe(true);
    expect(butikk.getState().dokument!.økter).toHaveLength(1);
  });

  it("ingen grenser: overlappende økter lagres begge", () => {
    const { butikk } = klar();
    expect(butikk.getState().leggTilØkt("o1", ØKT)).toBe(true);
    expect(butikk.getState().leggTilØkt("o1", { ...ØKT, start: "11:00", slutt: "13:00" })).toBe(true);
    expect(butikk.getState().dokument!.økter).toHaveLength(2);
  });

  it("virker med KI av og med 🔒", () => {
    const { butikk } = klar(
      [{ ...OPPGAVE, skjultForKi: true }],
      { svar: "nei", tidspunkt: "2026-12-01T10:00:00.000Z", tekstversjon: GJELDENDE_SAMTYKKEVERSJON },
    );
    expect(butikk.getState().leggTilØkt("o1", ØKT)).toBe(true);
  });

  it.each([
    ["slutt før start", { ...ØKT, start: "12:00", slutt: "10:00" }],
    ["lik start og slutt", { ...ØKT, slutt: "10:00" }],
    ["ugyldig dato", { ...ØKT, dato: "2026-02-30" }],
    ["tomt klokkeslett", { ...ØKT, start: "" }],
  ])("%s gir false og endrer ingenting", (_, utkast) => {
    const { s, butikk } = klar();
    const før = butikk.getState().dokument;
    expect(butikk.getState().leggTilØkt("o1", utkast)).toBe(false);
    expect(butikk.getState().dokument).toBe(før);
    expect(s.skrivinger).toEqual([]);
  });

  it("ukjent eller fullført oppgave gir false", () => {
    const { butikk } = klar([{ ...OPPGAVE, fullført: "2026-12-02T10:00:00.000Z" }]);
    expect(butikk.getState().leggTilØkt("o1", ØKT)).toBe(false);
    expect(butikk.getState().leggTilØkt("finnes-ikke", ØKT)).toBe(false);
    expect(butikk.getState().dokument!.økter).toEqual([]);
  });

  it("sperret skriving gir false og endrer ingenting", () => {
    const { s, butikk } = oppsett();
    s.kastVedLes = true;
    butikk.getState().lastInn();
    butikk.getState().settNå(NÅ);
    butikk.setState({ dokument: { ...butikk.getState().dokument!, oppgaver: [OPPGAVE] } });
    const før = butikk.getState().dokument;
    expect(butikk.getState().leggTilØkt("o1", ØKT)).toBe(false);
    expect(butikk.getState().dokument).toBe(før);
    expect(s.skrivinger).toEqual([]);
  });

  it("gir false før innlasting og uten nå", () => {
    const dokument: Dokument = { ...nyttDokument(), oppgaver: [OPPGAVE] };
    const { butikk } = oppsett({ [LAGRINGSNØKKEL]: JSON.stringify(dokument) });
    expect(butikk.getState().leggTilØkt("o1", ØKT)).toBe(false);
    butikk.getState().lastInn();
    expect(butikk.getState().leggTilØkt("o1", ØKT)).toBe(false);
    expect(butikk.getState().dokument!.økter).toEqual([]);
  });
});

describe("endreØktTid, slettØkt og hukAvØkt (6.2)", () => {
  const NÅ = new Date("2026-12-04T09:00:00.000Z");
  const OPPGAVE: Oppgave = {
    id: "o1",
    tekst: "Innlevering",
    frist: "2026-12-10",
    prosjekt: null,
    etikett: "Skole",
    prioritet: "Middels",
    sammendrag: null,
    notater: null,
    skjultForKi: false,
    createdAt: "2026-12-01T10:00:00.000Z",
    fullført: null,
    forslag: null,
    ventendeKall: null,
  };
  const økt = (felt: Partial<Økt> & { id: string; dato: string }): Økt => ({
    oppgaveId: "o1",
    start: "10:00",
    slutt: "12:00",
    kilde: "manuell",
    avhuket: null,
    createdAt: "2026-12-01T10:00:00.000Z",
    ...felt,
  });
  const TRE = [
    økt({ id: "ø1", dato: "2026-12-04", kilde: "ki", avhuket: "2026-12-04T08:00:00.000Z" }),
    økt({ id: "ø2", dato: "2026-12-05" }),
    økt({ id: "ø3", dato: "2026-12-06" }),
  ];
  const NY_TID = { dato: "2026-12-05", start: "14:00", slutt: "15:00" };

  function klar(oppgaver: Oppgave[] = [OPPGAVE], økter: Økt[] = TRE) {
    const dokument: Dokument = { ...nyttDokument(), oppgaver, økter };
    const s = falskStorage({ [LAGRINGSNØKKEL]: JSON.stringify(dokument) });
    const spørKi = vi.fn<(f: Forespørsel) => Promise<KiSvar>>();
    const butikk = lagButikk({ lagring: lagLagring(() => s), spørKi });
    butikk.getState().lastInn();
    butikk.getState().settNå(NÅ);
    return { s, butikk, spørKi };
  }

  it("Endre tid: bare den ene økta endres, og id, kilde, avhuket og createdAt beholdes, uten KI-kall", () => {
    const { s, butikk, spørKi } = klar();
    expect(butikk.getState().endreØktTid("ø1", NY_TID)).toBe(true);
    const økter = butikk.getState().dokument!.økter;
    expect(økter).toEqual([{ ...TRE[0], ...NY_TID }, TRE[1], TRE[2]]);
    expect(JSON.parse(s.data.get(LAGRINGSNØKKEL)!).økter).toEqual(økter);
    expect(spørKi).not.toHaveBeenCalled();
  });

  it("Endre tid uten endring skriver ikke", () => {
    const { s, butikk } = klar();
    const før = butikk.getState().dokument;
    expect(butikk.getState().endreØktTid("ø2", { dato: "2026-12-05", start: "10:00", slutt: "12:00" })).toBe(true);
    expect(butikk.getState().dokument).toBe(før);
    expect(s.skrivinger).toEqual([]);
  });

  it.each([
    ["slutt før start", { ...NY_TID, start: "15:00", slutt: "14:00" }],
    ["ugyldig dato", { ...NY_TID, dato: "2026-02-30" }],
    ["tomt klokkeslett", { ...NY_TID, slutt: "" }],
  ])("Endre tid med %s gir false og endrer ingenting", (_, utkast) => {
    const { s, butikk } = klar();
    const før = butikk.getState().dokument;
    expect(butikk.getState().endreØktTid("ø1", utkast)).toBe(false);
    expect(butikk.getState().dokument).toBe(før);
    expect(s.skrivinger).toEqual([]);
  });

  it("Slett fjerner bare den ene økta", () => {
    const { s, butikk } = klar();
    expect(butikk.getState().slettØkt("ø2")).toBe(true);
    expect(butikk.getState().dokument!.økter).toEqual([TRE[0], TRE[2]]);
    expect(JSON.parse(s.data.get(LAGRINGSNØKKEL)!).økter).toEqual([TRE[0], TRE[2]]);
  });

  it("huk av setter avhuket til nå; oppgaven fullføres ikke", () => {
    const { butikk, spørKi } = klar();
    expect(butikk.getState().hukAvØkt("ø2")).toBe(true);
    const { økter, oppgaver } = butikk.getState().dokument!;
    expect(økter[1]).toEqual({ ...TRE[1], avhuket: NÅ.toISOString() });
    expect(økter[0]).toEqual(TRE[0]);
    expect(økter[2]).toEqual(TRE[2]);
    expect(oppgaver[0].fullført).toBeNull();
    expect(butikk.getState().visning.snackbar).toBeNull();
    expect(spørKi).not.toHaveBeenCalled();
  });

  it("ringen er en bryter: huk av en avhuket økt setter avhuket tilbake til null", () => {
    const { butikk } = klar();
    expect(butikk.getState().hukAvØkt("ø1")).toBe(true);
    expect(butikk.getState().dokument!.økter[0]).toEqual({ ...TRE[0], avhuket: null });
    expect(butikk.getState().hukAvØkt("ø1")).toBe(true);
    expect(butikk.getState().dokument!.økter[0].avhuket).toBe(NÅ.toISOString());
  });

  it("ukjent økt gir false for alle tre", () => {
    const { s, butikk } = klar();
    expect(butikk.getState().endreØktTid("finnes-ikke", NY_TID)).toBe(false);
    expect(butikk.getState().slettØkt("finnes-ikke")).toBe(false);
    expect(butikk.getState().hukAvØkt("finnes-ikke")).toBe(false);
    expect(s.skrivinger).toEqual([]);
  });

  it("økt uten oppgave: alle tre gir false og endrer ingenting", () => {
    const { s, butikk } = klar([], TRE);
    const før = butikk.getState().dokument;
    expect(før!.økter).toEqual(TRE);
    expect(butikk.getState().endreØktTid("ø2", NY_TID)).toBe(false);
    expect(butikk.getState().slettØkt("ø2")).toBe(false);
    expect(butikk.getState().hukAvØkt("ø2")).toBe(false);
    expect(butikk.getState().dokument).toBe(før);
    expect(s.skrivinger).toEqual([]);
  });

  it("fullført oppgave: alle tre gir false og endrer ingenting", () => {
    const { s, butikk } = klar([{ ...OPPGAVE, fullført: "2026-12-03T10:00:00.000Z" }]);
    const før = butikk.getState().dokument;
    expect(butikk.getState().endreØktTid("ø2", NY_TID)).toBe(false);
    expect(butikk.getState().slettØkt("ø2")).toBe(false);
    expect(butikk.getState().hukAvØkt("ø2")).toBe(false);
    expect(butikk.getState().dokument).toBe(før);
    expect(s.skrivinger).toEqual([]);
  });

  it("sperret skriving: alle tre gir false og endrer ingenting", () => {
    const { s, butikk } = oppsett();
    s.kastVedLes = true;
    butikk.getState().lastInn();
    butikk.getState().settNå(NÅ);
    butikk.setState({ dokument: { ...butikk.getState().dokument!, oppgaver: [OPPGAVE], økter: TRE } });
    const før = butikk.getState().dokument;
    expect(butikk.getState().endreØktTid("ø2", NY_TID)).toBe(false);
    expect(butikk.getState().slettØkt("ø2")).toBe(false);
    expect(butikk.getState().hukAvØkt("ø2")).toBe(false);
    expect(butikk.getState().dokument).toBe(før);
    expect(s.skrivinger).toEqual([]);
  });

  it("før innlasting gir alle tre false, og hukAvØkt gir false uten nå", () => {
    const dokument: Dokument = { ...nyttDokument(), oppgaver: [OPPGAVE], økter: TRE };
    const { butikk } = oppsett({ [LAGRINGSNØKKEL]: JSON.stringify(dokument) });
    expect(butikk.getState().endreØktTid("ø2", NY_TID)).toBe(false);
    expect(butikk.getState().slettØkt("ø2")).toBe(false);
    expect(butikk.getState().hukAvØkt("ø2")).toBe(false);
    butikk.getState().lastInn();
    expect(butikk.getState().hukAvØkt("ø2")).toBe(false);
    expect(butikk.getState().dokument!.økter).toEqual(TRE);
  });
});

describe("foreslåNyTid, godtaNyTid og glemNyTid (6.9)", () => {
  // Mandag 2026-11-02 08:00, som i planleggingscase 1.
  const NÅ = new Date(2026, 10, 2, 8, 0);
  const T = "2026-11-01T10:00:00.000Z";
  const SAMTYKKE = { svar: "ja" as const, tidspunkt: T, tekstversjon: GJELDENDE_SAMTYKKEVERSJON };
  const OPPGAVE: Oppgave = {
    id: "o1",
    tekst: "Levere programmeringsoppgave",
    frist: "2026-11-06",
    prosjekt: null,
    etikett: null,
    prioritet: "Middels",
    sammendrag: null,
    notater: null,
    skjultForKi: false,
    createdAt: T,
    fullført: null,
    forslag: null,
    ventendeKall: null,
  };
  const ØKT: Økt = {
    id: "x1",
    oppgaveId: "o1",
    dato: "2026-11-02",
    start: "10:00",
    slutt: "12:00",
    kilde: "ki",
    avhuket: null,
    createdAt: T,
  };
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
  const FORSLAG = { dato: "2026-11-02", start: "13:00", slutt: "15:00" };
  const OK: KiSvar = { type: "ok", felt: {}, økter: [FORSLAG], forkastet: [] };

  function falskKi() {
    const kall: { forespørsel: Forespørsel; svar: (s: KiSvar) => Promise<void> }[] = [];
    const spørKi = vi.fn((forespørsel: Forespørsel) => {
      let løs!: (s: KiSvar) => void;
      const løfte = new Promise<KiSvar>((r) => (løs = r));
      kall.push({
        forespørsel,
        svar: async (s) => {
          løs(s);
          await løfte;
          await Promise.resolve();
        },
      });
      return løfte;
    });
    return { spørKi, kall };
  }

  function klar(
    endring: Partial<Dokument> = {},
    spørKi?: (f: Forespørsel) => Promise<KiSvar>,
  ) {
    const start: Dokument = {
      ...nyttDokument(),
      samtykke: SAMTYKKE,
      oppgaver: [OPPGAVE],
      økter: [ØKT],
      hendelser: [LEGETIME],
      ...endring,
    };
    const s = falskStorage({ [LAGRINGSNØKKEL]: JSON.stringify(start) });
    const ki = falskKi();
    const butikk = lagButikk({ lagring: lagLagring(() => s), spørKi: spørKi ?? ki.spørKi });
    butikk.getState().lastInn();
    butikk.getState().settNå(NÅ);
    return { s, butikk, ...ki };
  }

  const nyTid = (butikk: ReturnType<typeof lagButikk>) => butikk.getState().visning.nyTid;

  it("sender ett nyTid-kall med varighet, viser venter, og svaret blir forslaget", async () => {
    const { s, butikk, spørKi, kall } = klar();
    expect(butikk.getState().foreslåNyTid("x1")).toBe(true);
    expect(spørKi).toHaveBeenCalledTimes(1);
    expect(kall[0].forespørsel).toMatchObject({ type: "nyTid", øktId: "x1", varighet: 120 });
    expect(kall[0].forespørsel.utdrag.opptatt).toEqual([]);
    expect(nyTid(butikk).x1).toEqual({ type: "venter", kallId: expect.any(String) });
    // Kallet skriver ingenting.
    expect(s.skrivinger).toEqual([]);

    await kall[0].svar(OK);
    expect(nyTid(butikk).x1).toEqual({ type: "forslag", tid: FORSLAG });
    expect(s.skrivinger).toEqual([]);
  });

  it("et nytt trykk mens kallet venter, sender ikke", () => {
    const { butikk, spørKi } = klar();
    butikk.getState().foreslåNyTid("x1");
    expect(butikk.getState().foreslåNyTid("x1")).toBe(false);
    expect(spørKi).toHaveBeenCalledTimes(1);
  });

  it("et nytt trykk når forslaget står, sender et nytt kall og glemmer forslaget", async () => {
    const { butikk, spørKi, kall } = klar();
    butikk.getState().foreslåNyTid("x1");
    await kall[0].svar(OK);
    expect(butikk.getState().foreslåNyTid("x1")).toBe(true);
    expect(spørKi).toHaveBeenCalledTimes(2);
    expect(nyTid(butikk).x1.type).toBe("venter");
  });

  it.each([
    ["reserve: tidsavbrudd", { type: "reserve", årsak: "tidsavbrudd" }],
    ["reserve: tomt", { type: "reserve", årsak: "tomt" }],
    ["ok uten økt", { type: "ok", felt: {}, økter: [], forkastet: [] }],
  ] as const)("%s gir meldingen (ingen)", async (_, svar) => {
    const { butikk, kall } = klar();
    butikk.getState().foreslåNyTid("x1");
    await kall[0].svar(svar as KiSvar);
    expect(nyTid(butikk).x1).toEqual({ type: "ingen" });
  });

  it("kallgrensen: 10 kall siste 60 s gir meldingen uten forespørsel", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    const grense = lagKallgrense(() => Date.now());
    for (let i = 0; i < 10; i++) grense.prøv();
    try {
      const { butikk } = klar({}, lagSpørKi(grense));
      expect(butikk.getState().foreslåNyTid("x1")).toBe(true);
      await vi.waitFor(() => expect(nyTid(butikk).x1).toEqual({ type: "ingen" }));
      expect(fetch).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it.each([
    ["økta er slettet", (b: ReturnType<typeof lagButikk>) => b.getState().slettØkt("x1")],
    ["økta er avhuket", (b: ReturnType<typeof lagButikk>) => b.getState().hukAvØkt("x1")],
    [
      "økta har fått ny tid",
      (b: ReturnType<typeof lagButikk>) => b.getState().endreØktTid("x1", { dato: "2026-11-02", start: "16:00", slutt: "18:00" }),
    ],
    [
      "fristen er endret",
      (b: ReturnType<typeof lagButikk>) =>
        b.getState().endreOppgave("o1", { ...utkastFra(OPPGAVE), frist: "2026-11-05" }),
    ],
  ])("svaret forkastes stille når %s mens kallet pågikk", async (_, endring) => {
    const { butikk, kall } = klar();
    butikk.getState().foreslåNyTid("x1");
    endring(butikk);
    await kall[0].svar(OK);
    expect(nyTid(butikk).x1).toBeUndefined();
  });

  it("et ventende forslag-kall og ubesvarte forslag på oppgaven står urørt", async () => {
    const medForslag: Oppgave = {
      ...OPPGAVE,
      ventendeKall: { id: "k1", type: "forslag" },
      forslag: {
        felt: { etikett: { verdi: "Skole", kilde: "ki" } },
        økter: [{ id: "f1", dato: "2026-11-04", start: "09:00", slutt: "11:00" }],
      },
    };
    const { butikk, kall } = klar({ oppgaver: [medForslag] });
    // `lastInn` nullstiller ventende kall (AD-13): et kall som venter nå, settes her.
    butikk.setState({ dokument: { ...butikk.getState().dokument!, oppgaver: [medForslag] } });
    butikk.getState().foreslåNyTid("x1");
    expect(butikk.getState().dokument!.oppgaver[0]).toEqual(medForslag);
    await kall[0].svar(OK);
    expect(butikk.getState().dokument!.oppgaver[0]).toEqual(medForslag);
  });

  it.each([
    ["uten merke", { hendelser: [] }],
    ["KI av", { samtykke: { ...SAMTYKKE, svar: "nei" as const } }],
    ["🔒", { oppgaver: [{ ...OPPGAVE, skjultForKi: true }] }],
    ["uten frist", { oppgaver: [{ ...OPPGAVE, frist: null }] }],
    ["passert frist", { oppgaver: [{ ...OPPGAVE, frist: "2026-11-01" }] }],
    ["avhuket økt", { økter: [{ ...ØKT, avhuket: T }] }],
  ] as const)("%s: sender ikke", (_, endring) => {
    const { butikk, spørKi } = klar(endring as Partial<Dokument>);
    expect(butikk.getState().foreslåNyTid("x1")).toBe(false);
    expect(spørKi).not.toHaveBeenCalled();
    expect(nyTid(butikk)).toEqual({});
  });

  it("ukjent økt, sperret skriving og uten nå: sender ikke", () => {
    const { butikk, spørKi } = klar();
    expect(butikk.getState().foreslåNyTid("ukjent")).toBe(false);
    butikk.setState({ skrivingSperret: true });
    expect(butikk.getState().foreslåNyTid("x1")).toBe(false);
    butikk.setState({ skrivingSperret: false, nå: null });
    expect(butikk.getState().foreslåNyTid("x1")).toBe(false);
    expect(spørKi).not.toHaveBeenCalled();
  });

  it("godtaNyTid flytter økta med samme id, kilde og avhuket, og forslaget forsvinner", async () => {
    const { s, butikk, kall } = klar();
    butikk.getState().foreslåNyTid("x1");
    await kall[0].svar(OK);
    expect(butikk.getState().godtaNyTid("x1")).toBe(true);
    expect(butikk.getState().dokument!.økter).toEqual([{ ...ØKT, ...FORSLAG }]);
    expect(JSON.parse(s.data.get(LAGRINGSNØKKEL)!).økter).toEqual([{ ...ØKT, ...FORSLAG }]);
    expect(nyTid(butikk).x1).toBeUndefined();
  });

  it("godtaNyTid uten forslag gir false", async () => {
    const { butikk, kall } = klar();
    expect(butikk.getState().godtaNyTid("x1")).toBe(false);
    butikk.getState().foreslåNyTid("x1");
    expect(butikk.getState().godtaNyTid("x1")).toBe(false);
    await kall[0].svar({ type: "reserve", årsak: "tomt" });
    expect(butikk.getState().godtaNyTid("x1")).toBe(false);
    expect(butikk.getState().dokument!.økter).toEqual([ØKT]);
  });

  it("sperret skriving: Godta endrer ingenting, og forslaget står", async () => {
    const { s, butikk, kall } = klar();
    butikk.getState().foreslåNyTid("x1");
    await kall[0].svar(OK);
    butikk.setState({ skrivingSperret: true });
    const skrivinger = s.skrivinger.length;
    expect(butikk.getState().godtaNyTid("x1")).toBe(false);
    expect(butikk.getState().dokument!.økter).toEqual([ØKT]);
    expect(s.skrivinger).toHaveLength(skrivinger);
    expect(nyTid(butikk).x1).toEqual({ type: "forslag", tid: FORSLAG });
  });

  it("endreØktTid (Endre og Lagre) glemmer forslaget og flytter økta", async () => {
    const { butikk, kall } = klar();
    butikk.getState().foreslåNyTid("x1");
    await kall[0].svar(OK);
    expect(butikk.getState().endreØktTid("x1", { dato: "2026-11-02", start: "14:00", slutt: "16:00" })).toBe(true);
    expect(butikk.getState().dokument!.økter[0]).toMatchObject({ id: "x1", start: "14:00", slutt: "16:00", kilde: "ki" });
    expect(nyTid(butikk).x1).toBeUndefined();
  });

  it("glemNyTid glemmer én eller alle, og et svar etterpå forkastes", async () => {
    const { butikk, kall } = klar();
    butikk.getState().foreslåNyTid("x1");
    butikk.getState().glemNyTid("x1");
    expect(nyTid(butikk)).toEqual({});
    await kall[0].svar(OK);
    expect(nyTid(butikk)).toEqual({});

    butikk.getState().foreslåNyTid("x1");
    await kall[1].svar(OK);
    butikk.getState().glemNyTid();
    expect(nyTid(butikk)).toEqual({});
  });

  it("et eldre svar etter et nytt trykk forkastes", async () => {
    const { butikk, kall } = klar();
    butikk.getState().foreslåNyTid("x1");
    await kall[0].svar({ type: "reserve", årsak: "tomt" });
    butikk.getState().foreslåNyTid("x1");
    // Svaret på det første kallet kommer ikke igjen; det andre avgjør.
    await kall[1].svar(OK);
    expect(nyTid(butikk).x1).toEqual({ type: "forslag", tid: FORSLAG });
  });

  it("forslaget lagres aldri i dokumentet", async () => {
    const { s, butikk, kall } = klar();
    butikk.getState().foreslåNyTid("x1");
    await kall[0].svar(OK);
    butikk.getState().settFornavn("Ida");
    expect(s.data.get(LAGRINGSNØKKEL)).not.toContain("13:00");
  });
});
