import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  ARKIV_FORKLARING,
  SLETTES_ETTER_MS,
  TOMT_ARKIV,
  arkivet,
  dagerIgjen,
  erSisteDøgn,
  erUtløpt,
  ryddArkiv,
  slettesTekst,
} from "@/kjerne/arkiv";
import { utenOppgaver } from "@/kjerne/oppgave";
import { nyttDokument, type Dokument, type Oppgave, type Økt } from "@/kjerne/skjema";

const NÅ = new Date("2026-11-29T12:00:00.000Z");
const T = 60 * 60 * 1000;
const D = 24 * T;

/** `fullført` som ligger `ms` før `nå`. */
function før(ms: number, nå: Date = NÅ): string {
  return new Date(nå.getTime() - ms).toISOString();
}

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

describe("dagerIgjen og slettesTekst", () => {
  it("rett etter avhuking: 7 dager", () => {
    expect(dagerIgjen(før(0), NÅ)).toBe(7);
    expect(slettesTekst(7)).toBe("Slettes om 7 dager");
  });

  it("midt i: 3 døgn og 1 time siden gir 4 dager", () => {
    expect(dagerIgjen(før(3 * D + T), NÅ)).toBe(4);
    expect(slettesTekst(4)).toBe("Slettes om 4 dager");
  });

  it("siste døgn: 6 døgn og 1 min siden gir «Slettes i morgen»", () => {
    expect(dagerIgjen(før(6 * D + 60_000), NÅ)).toBe(1);
    expect(slettesTekst(1)).toBe("Slettes i morgen");
  });

  it("like før grensen: 1 ms igjen gir «Slettes i morgen»", () => {
    const fullført = før(SLETTES_ETTER_MS - 1);
    expect(dagerIgjen(fullført, NÅ)).toBe(1);
    expect(erUtløpt({ fullført }, NÅ)).toBe(false);
  });

  it("klokke foran: fullført 30 s etter nå gir 7, aldri 8", () => {
    expect(dagerIgjen(new Date(NÅ.getTime() + 30_000).toISOString(), NÅ)).toBe(7);
  });

  it("2 dager gir flertall, ikke «i morgen»", () => {
    expect(dagerIgjen(før(5 * D), NÅ)).toBe(2);
    expect(slettesTekst(2)).toBe("Slettes om 2 dager");
  });

  it("erSisteDøgn gjelder bare 1 dag igjen", () => {
    expect(erSisteDøgn(1)).toBe(true);
    expect(erSisteDøgn(2)).toBe(false);
  });

  it("utløpt klemmes til 1", () => {
    expect(dagerIgjen(før(10 * D), NÅ)).toBe(1);
  });
});

describe("erUtløpt", () => {
  it("grensen: nøyaktig 7 × 24 t er utløpt", () => {
    expect(erUtløpt({ fullført: før(SLETTES_ETTER_MS) }, NÅ)).toBe(true);
  });

  it("aktive oppgaver er aldri utløpt", () => {
    expect(erUtløpt({ fullført: null }, NÅ)).toBe(false);
  });

  it("sommertid: 7 døgn og 59 min i ms er utløpt, selv om kalenderen sier 1 min igjen", () => {
    // 24. okt 12:00 (CEST) → 31. okt 11:59 (CET).
    const fullført = new Date(2026, 9, 24, 12, 0).toISOString();
    const nå = new Date(2026, 9, 31, 11, 59);
    expect(fullført).toBe("2026-10-24T10:00:00.000Z");
    expect(nå.toISOString()).toBe("2026-10-31T10:59:00.000Z");
    expect(erUtløpt({ fullført }, nå)).toBe(true);
  });
});

describe("arkivet", () => {
  it("viser fullførte som ikke er utløpt, sist fullført først og id ved likhet", () => {
    const aktiv = oppgave({ id: "a" });
    const gammel = oppgave({ id: "b", fullført: før(5 * D) });
    const ny = oppgave({ id: "c", fullført: før(T) });
    const likD = oppgave({ id: "d", fullført: før(2 * D) });
    const likE = oppgave({ id: "e", fullført: før(2 * D) });
    const utløpt = oppgave({ id: "f", fullført: før(SLETTES_ETTER_MS) });
    expect(arkivet([aktiv, gammel, likE, utløpt, ny, likD], NÅ).map((o) => o.id)).toEqual([
      "c",
      "d",
      "e",
      "b",
    ]);
  });

  it("fullført på nytt: tiden regnes fra siste fullført", () => {
    // Først fullført for 8 døgn siden, gjenopprettet, og fullført igjen nå.
    const igjen = oppgave({ id: "a", fullført: før(0) });
    expect(arkivet([igjen], NÅ)).toHaveLength(1);
    expect(dagerIgjen(igjen.fullført!, NÅ)).toBe(7);
  });

  it("tomt arkiv gir tom liste", () => {
    expect(arkivet([oppgave({ id: "a" })], NÅ)).toEqual([]);
  });
});

describe("ryddArkiv", () => {
  function dokument(): Dokument {
    return {
      ...nyttDokument(),
      oppgaver: [
        oppgave({ id: "a" }),
        oppgave({ id: "b", fullført: før(SLETTES_ETTER_MS) }),
        oppgave({ id: "c", fullført: før(SLETTES_ETTER_MS - 1) }),
      ],
      økter: [økt("ø1", "a"), økt("ø2", "b"), økt("ø3", "b"), økt("ø4", "c")],
    };
  }

  it("sletter utløpte oppgaver og alle øktene deres, og lar resten stå", () => {
    const ryddet = ryddArkiv(dokument(), NÅ);
    expect(ryddet.oppgaver.map((o) => o.id)).toEqual(["a", "c"]);
    expect(ryddet.økter.map((ø) => ø.id)).toEqual(["ø1", "ø4"]);
  });

  it("gir samme objekt når ingenting er utløpt", () => {
    const d = dokument();
    const tidlig = new Date(NÅ.getTime() - 1);
    expect(ryddArkiv(d, tidlig)).toBe(d);
  });

  it("sommertid: slettes etter 7 døgn i ms", () => {
    const d: Dokument = {
      ...nyttDokument(),
      oppgaver: [oppgave({ id: "a", fullført: "2026-10-24T10:00:00.000Z" })],
    };
    expect(ryddArkiv(d, new Date("2026-10-31T10:59:00.000Z")).oppgaver).toEqual([]);
  });
});

describe("utenOppgaver", () => {
  it("fjerner oppgavene og øktene med samme oppgaveId", () => {
    const d: Dokument = {
      ...nyttDokument(),
      oppgaver: [oppgave({ id: "a" }), oppgave({ id: "b" })],
      økter: [økt("ø1", "a"), økt("ø2", "b")],
    };
    const ut = utenOppgaver(d, ["a"]);
    expect(ut.oppgaver.map((o) => o.id)).toEqual(["b"]);
    expect(ut.økter.map((ø) => ø.id)).toEqual(["ø2"]);
  });

  it("gir samme objekt når ingen id finnes", () => {
    const d = nyttDokument();
    expect(utenOppgaver(d, ["x"])).toBe(d);
  });
});

describe("kildekoden", () => {
  const kilde = readFileSync(fileURLToPath(new URL("../../kjerne/arkiv.ts", import.meta.url)), "utf8");

  it("leser aldri klokka og bruker ikke window", () => {
    expect(kilde).not.toMatch(/Date\.now/);
    expect(kilde).not.toMatch(/new Date\(\s*\)/);
    expect(kilde).not.toMatch(/\bwindow\b/);
  });
});

describe("tekstene", () => {
  const experience = readFileSync(
    fileURLToPath(
      new URL(
        "../../docs/ux-designs/ux-G43-grafstrom-haugen-sivakumar-2026-11-09/EXPERIENCE.md",
        import.meta.url,
      ),
    ),
    "utf8",
  );

  it("forklaringen og tomteksten står ordrett i EXPERIENCE.md", () => {
    expect(experience).toContain(ARKIV_FORKLARING);
    expect(experience).toContain(TOMT_ARKIV);
  });
});
