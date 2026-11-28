// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { TOMT_FILTER } from "@/kjerne/filter";
import { TOMT_UTKAST, utkastFra, type Utkast } from "@/kjerne/oppgave";
import { GJELDENDE_SAMTYKKEVERSJON } from "@/kjerne/samtykke";
import { nyttDokument, type Dokument, type Oppgave } from "@/kjerne/skjema";
import { LAGRINGSNØKKEL, lagLagring } from "@/lib/storage";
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

  it("gyldige data: ingen skriving ved oppstart", () => {
    const { s, butikk } = oppsett({ [LAGRINGSNØKKEL]: JSON.stringify(fulltDokument()) });
    butikk.getState().lastInn();
    expect(butikk.getState()).toMatchObject({
      status: "klar",
      dokument: fulltDokument(),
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
    butikk.getState().slettProsjekt("IBE160");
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
    expect(butikk.getState().visning).toEqual({ filter: TOMT_FILTER, utkast: UTKAST, åpnetFraListe: false });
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
