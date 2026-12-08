import "server-only";
import { z } from "zod";
import { type Forespørsel, modellsvarSkjema } from "@/kjerne/ki-kontrakt";
import { SERVERFRIST_MS } from "@/server/claude";
import type { Modellresultat } from "@/server/mock";
import { SYSTEMPROMPT } from "@/server/systemprompt";

/**
 * OpenRouter som proof-of-concept (spec 4.11): gir samme `Modellresultat` som
 * `server/claude.ts`. Brukes bare med `KI_LEVERANDOR=openrouter` og bare med
 * fiktive data, fordi gratismodeller kan trene på det som sendes. Svaret
 * kontrolleres av kjernen i ruta. Ingen logging (NFR-3), ingen nye forsøk og
 * ingen fallback-modell eller -leverandør.
 */

export const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
/** Gratismodell som støtter `structured_outputs`. Overstyres med `OPENROUTER_MODEL`. */
export const STANDARDMODELL = "nvidia/nemotron-3.5-super-vl:free";

/** JSON Schema for `response_format`, laget fra kontrakten i kjernen. */
const { $schema, ...MODELLSVAR_SCHEMA } = z.toJSONSchema(modellsvarSkjema);
void $schema;

/** Modellen fra `OPENROUTER_MODEL` (trimmet), ellers standardmodellen. */
function valgtModell(): string {
  return process.env.OPENROUTER_MODEL?.trim() || STANDARDMODELL;
}

/** Den delen av OpenRouter-svaret koden leser. Alt annet ignoreres. */
type Fullføring = {
  error?: unknown;
  choices?: {
    finish_reason?: string | null;
    error?: unknown;
    message?: { content?: unknown; refusal?: unknown };
  }[];
};

/**
 * Henter et modellsvar fra OpenRouter. Uten nøkkel i `OPENROUTER_API_KEY`
 * gis `ingen-nokkel` før noe sendes. `hent` kan injiseres i tester.
 */
export async function hentOpenRouterSvar(
  forespørsel: Forespørsel,
  signal: AbortSignal,
  hent: typeof fetch = fetch,
): Promise<Modellresultat> {
  const nøkkel = process.env.OPENROUTER_API_KEY?.trim();
  if (!nøkkel) return { type: "reserve", årsak: "ingen-nokkel" };

  const { type, ...innhold } = forespørsel;
  void type;

  const avbrudd = AbortSignal.any([
    signal,
    AbortSignal.timeout(SERVERFRIST_MS),
  ]);

  let fullføring: Fullføring;
  try {
    const respons = await hent(OPENROUTER_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${nøkkel}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: valgtModell(),
        messages: [
          { role: "system", content: SYSTEMPROMPT },
          { role: "user", content: JSON.stringify(innhold) },
        ],
        response_format: {
          type: "json_schema",
          json_schema: { name: "modellsvar", strict: true, schema: MODELLSVAR_SCHEMA },
        },
        provider: { require_parameters: true },
      }),
      signal: avbrudd,
      redirect: "error",
    });
    // Innholdet i et feilsvar leses ikke.
    if (!respons.ok) return { type: "reserve", årsak: "api-feil" };
    try {
      fullføring = (await respons.json()) as Fullføring;
    } catch (feil) {
      if (avbrudd.aborted) throw feil;
      return { type: "svar", svar: null };
    }
  } catch {
    return avbrudd.aborted
      ? { type: "reserve", årsak: "tidsavbrudd" }
      : { type: "reserve", årsak: "api-feil" };
  }

  if (typeof fullføring !== "object" || fullføring === null) {
    return { type: "svar", svar: null };
  }
  // OpenRouter kan gi 200 med `error` når modellen feiler underveis.
  if (fullføring.error !== undefined && fullføring.error !== null) {
    return { type: "reserve", årsak: "api-feil" };
  }
  const valg = Array.isArray(fullføring.choices) ? fullføring.choices[0] : undefined;
  // Feil i selve valget (modellen feilet underveis) er en API-feil.
  if (
    valg?.finish_reason === "error" ||
    (valg?.error !== undefined && valg.error !== null)
  ) {
    return { type: "reserve", årsak: "api-feil" };
  }
  const melding = valg?.message;
  if (
    valg?.finish_reason === "content_filter" ||
    (typeof melding?.refusal === "string" && melding.refusal.trim() !== "")
  ) {
    return { type: "reserve", årsak: "avvist" };
  }
  if (typeof melding?.content !== "string") return { type: "svar", svar: null };
  try {
    return { type: "svar", svar: JSON.parse(melding.content) as unknown };
  } catch {
    return { type: "svar", svar: null };
  }
}
