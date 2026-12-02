import "server-only";
import type { Årsak } from "@/kjerne/reserve";
import gyldig from "@/tests/ki-testsett/mock/gyldig.json";
import nyTid from "@/tests/ki-testsett/mock/ny-tid.json";
import okterBryterFr49 from "@/tests/ki-testsett/mock/okter-bryter-fr49.json";
import okterGyldig from "@/tests/ki-testsett/mock/okter-gyldig.json";
import tomt from "@/tests/ki-testsett/mock/tomt.json";
import ugyldig from "@/tests/ki-testsett/mock/ugyldig.json";

/**
 * Mock-KI (AD-14): faste modellsvar fra `tests/ki-testsett/mock/`. Brukes bare
 * når `KI_MOCK=1`, og erstatter bare selve Claude-kallet. Ingen logging.
 */

/** Resultatet av et modellkall. `server/claude.ts` (4.3) gir samme form. */
export type Modellresultat =
  | { type: "svar"; svar: unknown }
  | { type: "reserve"; årsak: Årsak };

/**
 * Verdiene `x-ki-mock` kan ha. Uten header brukes `gyldig`. `okter-gyldig` og
 * `okter-bryter-fr49` gir mock-svarene med økter (planleggingscase 1 og 2).
 * `ny-tid` er svaret på *Foreslå ny tid* (6.9): én økt på en ledig tid i case 1.
 */
export const MOCKVALG = [
  "gyldig",
  "ugyldig",
  "tomt",
  "tidsavbrudd",
  "treg-10s",
  "okter-gyldig",
  "okter-bryter-fr49",
  "ny-tid",
] as const;

export type Mockvalg = (typeof MOCKVALG)[number];

const TREG_MS = 10_000;

/** Venter `ms`, eller kortere hvis `signal` avbrytes. Gir `true` ved avbrudd. */
function vent(ms: number, signal: AbortSignal): Promise<boolean> {
  if (signal.aborted) return Promise.resolve(true);
  return new Promise((ferdig) => {
    const tidtaker = setTimeout(() => {
      signal.removeEventListener("abort", vedAvbrudd);
      ferdig(false);
    }, ms);
    function vedAvbrudd() {
      clearTimeout(tidtaker);
      ferdig(true);
    }
    signal.addEventListener("abort", vedAvbrudd, { once: true });
  });
}

/** Det faste modellresultatet for et mockvalg. */
export async function hentMockSvar(
  valg: Mockvalg,
  signal: AbortSignal,
): Promise<Modellresultat> {
  switch (valg) {
    case "gyldig":
      return { type: "svar", svar: gyldig.svar };
    case "ugyldig":
      return { type: "svar", svar: ugyldig.svar };
    case "tomt":
      return { type: "svar", svar: tomt.svar };
    case "okter-gyldig":
      return { type: "svar", svar: okterGyldig.svar };
    case "okter-bryter-fr49":
      return { type: "svar", svar: okterBryterFr49.svar };
    case "ny-tid":
      return { type: "svar", svar: nyTid.svar };
    case "tidsavbrudd":
      return { type: "reserve", årsak: "tidsavbrudd" };
    case "treg-10s": {
      const avbrutt = await vent(TREG_MS, signal);
      return avbrutt
        ? { type: "reserve", årsak: "tidsavbrudd" }
        : { type: "svar", svar: gyldig.svar };
    }
  }
}
