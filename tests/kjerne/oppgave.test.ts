import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  SLETT_OPPGAVE,
  TIDLIGSTE_FRIST,
  TOMT_UTKAST,
  antallUferdigeØkter,
  antallØkter,
  endretOppgave,
  erTomtUtkast,
  likeUtkast,
  nyOppgave,
  sjekkUtkast,
  slettebekreftelse,
  utkastFra,
  type Utkast,
} from "@/kjerne/oppgave";
import { nyttDokument, type Dokument, type Oppgave, type Økt } from "@/kjerne/skjema";
import { oppgaveSkjema } from "@/kjerne/skjema";
import { listeFor } from "@/kjerne/smarte-lister";

// Onsdag 4. november 2026 kl. 12 i Oslo.
const NÅ = new Date("2026-11-04T11:00:00.000Z");

function utkast(felt: Partial<Utkast>): Utkast {
  return { ...TOMT_UTKAST, ...felt };
}

describe("sjekkUtkast", () => {
  it("tekst er nok", () => {
    expect(sjekkUtkast(utkast({ tekst: "Lese kap. 4" }))).toEqual({ ok: true });
  });

  it.each([[""], ["   "], ["\n\t"]])("tom tekst (%j) gir tom-tekst, også med frist", (tekst) => {
    expect(sjekkUtkast(utkast({ tekst, frist: "2026-11-04" }))).toEqual({ ok: false, feil: "tom-tekst" });
  });

  it.each([
    ["10000-01-15"],
    ["2026-02-30"],
    ["2026-13-01"],
    ["15.01.2026"],
    ["0001-11-06"],
    ["0026-11-06"],
    ["1026-11-06"],
    ["1999-12-31"],
  ])("ugyldig frist (%s) gir ugyldig-frist", (frist) => {
    expect(sjekkUtkast(utkast({ tekst: "Lese kap. 4", frist }))).toEqual({ ok: false, feil: "ugyldig-frist" });
  });

  it("tidligste frist er 2000-01-01", () => {
    expect(TIDLIGSTE_FRIST).toBe("2000-01-01");
  });

  it("gyldig eller tom frist er greit", () => {
    expect(sjekkUtkast(utkast({ tekst: "Lese kap. 4", frist: TIDLIGSTE_FRIST }))).toEqual({ ok: true });
    expect(sjekkUtkast(utkast({ tekst: "Lese kap. 4", frist: "2026-12-04" }))).toEqual({ ok: true });
    expect(sjekkUtkast(utkast({ tekst: "Lese kap. 4", frist: "9999-12-31" }))).toEqual({ ok: true });
    expect(sjekkUtkast(utkast({ tekst: "Lese kap. 4", frist: "" }))).toEqual({ ok: true });
  });
});

describe("nyOppgave", () => {
  it("bare tekst: Middels, alle andre felt null, i «Ingen frist»", () => {
    const oppgave = nyOppgave(utkast({ tekst: "Lese kap. 4" }), "id-1", NÅ);
    expect(oppgave).toEqual({
      id: "id-1",
      tekst: "Lese kap. 4",
      frist: null,
      prosjekt: null,
      etikett: null,
      prioritet: "Middels",
      sammendrag: null,
      notater: null,
      skjultForKi: false,
      createdAt: "2026-11-04T11:00:00.000Z",
      fullført: null,
      forslag: null,
      ventendeKall: null,
    });
    expect(listeFor(oppgave.frist, NÅ)).toBe("Ingen frist");
    expect(oppgaveSkjema.parse(oppgave)).toEqual(oppgave);
  });

  it("alle felt: verdiene trimmet, i «I dag»", () => {
    const oppgave = nyOppgave(
      {
        tekst: "  Levere oblig  ",
        frist: "2026-11-04",
        prosjekt: " IBE160 ",
        etikett: "Skole",
        prioritet: "Høy",
        // Ny-skjemaet har ikke Sammendrag-feltet, så verdien brukes aldri.
        sammendrag: "ignoreres",
        notater: "  Husk forsiden\n",
        skjultForKi: false,
      },
      "id-2",
      NÅ,
    );
    expect(oppgave).toMatchObject({
      tekst: "Levere oblig",
      frist: "2026-11-04",
      prosjekt: "IBE160",
      etikett: "Skole",
      prioritet: "Høy",
      notater: "Husk forsiden",
    });
    expect(listeFor(oppgave.frist, NÅ)).toBe("I dag");
    expect(oppgaveSkjema.parse(oppgave)).toEqual(oppgave);
  });

  it("tomme valgfrie felt blir null", () => {
    const oppgave = nyOppgave(utkast({ tekst: "X", prosjekt: "  ", notater: "" }), "id-3", NÅ);
    expect(oppgave.prosjekt).toBeNull();
    expect(oppgave.notater).toBeNull();
    expect(oppgaveSkjema.safeParse(oppgave).success).toBe(true);
  });

  it("endrer ikke utkastet", () => {
    const før = utkast({ tekst: " A " });
    nyOppgave(før, "id-4", NÅ);
    expect(før.tekst).toBe(" A ");
  });
});

describe("erTomtUtkast", () => {
  it("tomt skjema er tomt", () => {
    expect(erTomtUtkast(TOMT_UTKAST)).toBe(true);
    expect(erTomtUtkast({ ...TOMT_UTKAST })).toBe(true);
  });

  it.each<[string, Partial<Utkast>]>([
    ["tekst", { tekst: "A" }],
    ["mellomrom i tekst", { tekst: " " }],
    ["frist", { frist: "2026-11-04" }],
    ["prosjekt", { prosjekt: "IBE160" }],
    ["etikett", { etikett: "Jobb" }],
    ["prioritet", { prioritet: "Lav" }],
    ["sammendrag", { sammendrag: "s" }],
    ["notater", { notater: "n" }],
  ])("%s teller som endring", (_navn, felt) => {
    expect(erTomtUtkast(utkast(felt))).toBe(false);
  });
});

describe("likeUtkast", () => {
  it("like felt er like, også som ulike objekter", () => {
    expect(likeUtkast(utkast({ tekst: "A" }), utkast({ tekst: "A" }))).toBe(true);
  });

  it("mellomrom teller som forskjell", () => {
    expect(likeUtkast(utkast({ tekst: "A" }), utkast({ tekst: "A " }))).toBe(false);
  });
});

const EKSISTERENDE: Oppgave = {
  id: "id-1",
  tekst: "Levere oblig",
  frist: "2026-11-13",
  prosjekt: "IBE160",
  etikett: "Skole",
  prioritet: "Høy",
  sammendrag: "Oblig 2 i IBE160",
  notater: "Husk forsiden",
  skjultForKi: true,
  createdAt: "2026-11-01T10:00:00.000Z",
  fullført: null,
  forslag: { felt: { prioritet: { verdi: "Lav", kilde: "ki" } }, økter: [] },
  ventendeKall: { id: "kall-1", type: "forslag" },
};

describe("utkastFra", () => {
  it("fyller alle feltene, også sammendrag", () => {
    expect(utkastFra(EKSISTERENDE)).toEqual({
      tekst: "Levere oblig",
      frist: "2026-11-13",
      prosjekt: "IBE160",
      etikett: "Skole",
      prioritet: "Høy",
      sammendrag: "Oblig 2 i IBE160",
      notater: "Husk forsiden",
      skjultForKi: true,
    });
  });

  it("tomme felt blir tom streng", () => {
    const tom = { ...EKSISTERENDE, frist: null, prosjekt: null, etikett: null, sammendrag: null, notater: null };
    expect(utkastFra(tom)).toEqual({ ...TOMT_UTKAST, tekst: "Levere oblig", prioritet: "Høy", skjultForKi: true });
  });
});

describe("endretOppgave", () => {
  it("uendret utkast gir lik oppgave", () => {
    expect(endretOppgave(EKSISTERENDE, utkastFra(EKSISTERENDE))).toEqual(EKSISTERENDE);
  });

  it("trimmer, gjør tomme felt til null og beholder resten", () => {
    const endret = endretOppgave(EKSISTERENDE, {
      tekst: "  Levere oblig 2 ",
      frist: "",
      prosjekt: " Statistikk ",
      etikett: null,
      prioritet: "Lav",
      sammendrag: "   ",
      notater: "",
      skjultForKi: true,
    });
    expect(endret).toEqual({
      ...EKSISTERENDE,
      tekst: "Levere oblig 2",
      frist: null,
      prosjekt: "Statistikk",
      etikett: null,
      prioritet: "Lav",
      sammendrag: null,
      notater: null,
    });
    expect(endret.id).toBe(EKSISTERENDE.id);
    expect(endret.createdAt).toBe(EKSISTERENDE.createdAt);
    expect(endret.skjultForKi).toBe(true);
    expect(endret.forslag).toBe(EKSISTERENDE.forslag);
    expect(endret.ventendeKall).toBe(EKSISTERENDE.ventendeKall);
    expect(oppgaveSkjema.safeParse(endret).success).toBe(true);
  });

  it("ny frist flytter oppgaven til «I dag», og fjernet frist til «Ingen frist»", () => {
    expect(listeFor(endretOppgave(EKSISTERENDE, utkast({ tekst: "A", frist: "2026-11-04" })).frist, NÅ)).toBe("I dag");
    expect(listeFor(endretOppgave(EKSISTERENDE, utkast({ tekst: "A" })).frist, NÅ)).toBe("Ingen frist");
  });

  it("sammendrag kan skrives selv", () => {
    const uten = { ...EKSISTERENDE, sammendrag: null };
    expect(endretOppgave(uten, { ...utkastFra(uten), sammendrag: " Kort " }).sammendrag).toBe("Kort");
  });
});

describe("antallØkter og slettebekreftelse (2.4)", () => {
  function økt(id: string, oppgaveId: string): Økt {
    return {
      id,
      oppgaveId,
      dato: "2026-11-20",
      start: "09:00",
      slutt: "10:00",
      kilde: "manuell",
      avhuket: null,
      createdAt: "2026-11-01T10:00:00.000Z",
    };
  }

  it("teller bare øktene med samme oppgaveId", () => {
    const d: Dokument = { ...nyttDokument(), økter: [økt("ø1", "a"), økt("ø2", "a"), økt("ø3", "b")] };
    expect(antallØkter(d, "a")).toBe(2);
    expect(antallØkter(d, "b")).toBe(1);
    expect(antallØkter(d, "c")).toBe(0);
  });

  it("antallUferdigeØkter teller bare øktene som ikke er huket av, uansett dato (6.3)", () => {
    const d: Dokument = {
      ...nyttDokument(),
      økter: [
        økt("ø1", "a"),
        { ...økt("ø2", "a"), dato: "2026-10-01" },
        { ...økt("ø3", "a"), avhuket: "2026-11-02T10:00:00.000Z" },
        økt("ø4", "b"),
      ],
    };
    expect(antallUferdigeØkter(d, "a")).toBe(2);
    expect(antallUferdigeØkter(d, "b")).toBe(1);
    expect(antallUferdigeØkter(d, "c")).toBe(0);
    expect(antallUferdigeØkter({ ...d, økter: [d.økter[2]] }, "a")).toBe(0);
  });

  it("gir tittel og tekst for 0, 1 og n økter", () => {
    expect(slettebekreftelse(0)).toEqual({ tittel: "Er du sikker?", tekst: "Oppgaven kan ikke gjenopprettes." });
    expect(slettebekreftelse(1)).toEqual({
      tittel: "Er du sikker?",
      tekst: "Oppgaven og 1 økt slettes. Det kan ikke angres.",
    });
    expect(slettebekreftelse(2)).toEqual({
      tittel: "Er du sikker?",
      tekst: "Oppgaven og 2 økter slettes. Det kan ikke angres.",
    });
  });

  it("tekstene for 0 og n økter står ordrett i EXPERIENCE.md", () => {
    const experience = readFileSync(
      fileURLToPath(
        new URL(
          "../../docs/ux-designs/ux-G43-grafstrom-haugen-sivakumar-2026-11-09/EXPERIENCE.md",
          import.meta.url,
        ),
      ),
      "utf8",
    );
    expect(experience).toContain(`«${SLETT_OPPGAVE.tittel} ${slettebekreftelse(0).tekst}»`);
    expect(experience).toContain(`«${slettebekreftelse(7).tekst.replace("7", "n")}»`);
  });
});

describe("🔒 skjultForKi i utkastet (3.5)", () => {
  it("TOMT_UTKAST har 🔒 av", () => {
    expect(TOMT_UTKAST.skjultForKi).toBe(false);
  });

  it("likeUtkast ser forskjell på 🔒", () => {
    expect(likeUtkast(utkast({ tekst: "A" }), utkast({ tekst: "A", skjultForKi: true }))).toBe(false);
  });

  it("nyOppgave tar 🔒 fra utkastet", () => {
    expect(nyOppgave(utkast({ tekst: "Privat", skjultForKi: true }), "id-2", NÅ).skjultForKi).toBe(true);
  });

  it("endretOppgave låser opp og låser, og beholder forslag og ventende kall", () => {
    const opp = endretOppgave(EKSISTERENDE, { ...utkastFra(EKSISTERENDE), skjultForKi: false });
    expect(opp.skjultForKi).toBe(false);
    expect(opp.forslag).toBe(EKSISTERENDE.forslag);
    expect(opp.ventendeKall).toBe(EKSISTERENDE.ventendeKall);
    const låst = endretOppgave({ ...EKSISTERENDE, skjultForKi: false }, utkastFra(EKSISTERENDE));
    expect(låst.skjultForKi).toBe(true);
  });
});
