import { forespørselSkjema, type KiSvar } from "@/kjerne/ki-kontrakt";
import { kontrollerModellsvar } from "@/kjerne/ki-kontroll";
import { hentClaudeSvar } from "@/server/claude";
import { hentOpenRouterSvar } from "@/server/openrouter";
import {
  hentMockSvar,
  MOCKVALG,
  type Mockvalg,
  type Modellresultat,
} from "@/server/mock";

/**
 * `POST /api/ki` (AD-6, AD-11): eneste vei til KI. Sjekker `Host`, validerer
 * forespørselen, henter et modellsvar og kontrollerer det i kjernen før det
 * sendes tilbake. Logger aldri noe (NFR-3).
 */

const LOKALE_VERTER = new Set(["127.0.0.1", "localhost"]);

/** Om `Host` har vertsnavnet `127.0.0.1` eller `localhost`. Porten er lov. */
function erLokalVert(host: string | null): boolean {
  if (!host) return false;
  try {
    return LOKALE_VERTER.has(new URL(`http://${host}`).hostname);
  } catch {
    return false;
  }
}

/** Mockvalget fra `x-ki-mock`, eller `null` for en ukjent verdi. */
function tolkMockvalg(header: string | null): Mockvalg | null {
  if (header === null) return "gyldig";
  return (MOCKVALG as readonly string[]).includes(header)
    ? (header as Mockvalg)
    : null;
}

function svar(kiSvar: KiSvar, status = 200): Response {
  return Response.json(kiSvar, { status });
}

const UGYLDIG: KiSvar = { type: "reserve", årsak: "ugyldig" };

export async function POST(request: Request): Promise<Response> {
  if (!erLokalVert(request.headers.get("host"))) {
    return new Response(null, { status: 403 });
  }

  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return svar(UGYLDIG, 400);
    }

    const forespørsel = forespørselSkjema.safeParse(body);
    if (!forespørsel.success) return svar(UGYLDIG, 400);

    let resultat: Modellresultat;
    // Mocken sjekkes først, så e2e aldri når en ekte modell. I produksjon
    // (`npm start`) ignoreres `KI_MOCK` og `x-ki-mock`, så demoen bruker Claude,
    // eller OpenRouter med `KI_LEVERANDOR=openrouter`.
    if (
      process.env.KI_MOCK === "1" &&
      process.env.NODE_ENV !== "production"
    ) {
      const valg = tolkMockvalg(request.headers.get("x-ki-mock"));
      if (valg === null) return svar(UGYLDIG, 400);
      resultat = await hentMockSvar(valg, request.signal);
    } else if (process.env.KI_LEVERANDOR === "openrouter") {
      // Proof-of-concept (spec 4.11): av som standard, bare med fiktive data.
      resultat = await hentOpenRouterSvar(forespørsel.data, request.signal);
    } else {
      resultat = await hentClaudeSvar(forespørsel.data, request.signal);
    }

    if (resultat.type === "reserve") {
      return svar({ type: "reserve", årsak: resultat.årsak });
    }
    return svar(kontrollerModellsvar(forespørsel.data, resultat.svar));
  } catch {
    return svar({ type: "reserve", årsak: "api-feil" });
  }
}
