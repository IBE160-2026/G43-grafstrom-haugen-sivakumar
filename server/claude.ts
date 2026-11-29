import "server-only";
import Anthropic, {
  AnthropicError,
  APIConnectionTimeoutError,
  APIError,
  APIUserAbortError,
} from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { type Forespørsel, modellsvarSkjema } from "@/kjerne/ki-kontrakt";
import type { Modellresultat } from "@/server/mock";
import { SYSTEMPROMPT } from "@/server/systemprompt";

/**
 * Claude-kallet (AD-7): gir samme `Modellresultat` som mocken. Svaret
 * kontrolleres av kjernen i ruta. Ingen logging (NFR-3), ingen nye forsøk og
 * ingen fallback-modell.
 */

export const MODELL = "claude-sonnet-5-5";
// Må være under `TIDSFRIST_MS` (15 s) i `lib/ki/klient.ts` (NFR-12, AD-7).
export const SERVERFRIST_MS = 13_000;
const MAKS_TOKENS = 4_096;

/** Det ruta trenger av klienten. Kan injiseres i tester. */
export type Claudeklient = { messages: Pick<Anthropic["messages"], "parse"> };

/**
 * Henter et modellsvar fra Claude. Uten nøkkel i `ANTHROPIC_API_KEY` gis
 * `ingen-nokkel` før noen klient lages eller kalles. Nøkkelen sendes
 * eksplisitt, så SDK-en aldri leter etter andre legitimasjoner.
 */
export async function hentClaudeSvar(
  forespørsel: Forespørsel,
  signal: AbortSignal,
  klient?: Claudeklient,
): Promise<Modellresultat> {
  const nøkkel = process.env.ANTHROPIC_API_KEY?.trim();
  if (!nøkkel) return { type: "reserve", årsak: "ingen-nokkel" };
  // `baseURL` settes fast, så `ANTHROPIC_BASE_URL` aldri sender nøkkel og data
  // til en annen vert.
  klient ??= new Anthropic({
    apiKey: nøkkel,
    baseURL: "https://api.anthropic.com",
    maxRetries: 0,
    logLevel: "off",
  });

  const { type, ...innhold } = forespørsel;
  void type;

  try {
    const melding = await klient.messages.parse(
      {
        model: MODELL,
        max_tokens: MAKS_TOKENS,
        system: SYSTEMPROMPT,
        messages: [{ role: "user", content: JSON.stringify(innhold) }],
        output_config: {
          effort: "low",
          format: zodOutputFormat(modellsvarSkjema),
        },
      },
      {
        signal: AbortSignal.any([signal, AbortSignal.timeout(SERVERFRIST_MS)]),
      },
    );
    if (melding.stop_reason === "refusal") {
      return { type: "reserve", årsak: "avvist" };
    }
    return { type: "svar", svar: melding.parsed_output ?? null };
  } catch (feil) {
    if (
      feil instanceof APIUserAbortError ||
      feil instanceof APIConnectionTimeoutError
    ) {
      return { type: "reserve", årsak: "tidsavbrudd" };
    }
    if (feil instanceof APIError) return { type: "reserve", årsak: "api-feil" };
    // Parse-feil fra SDK-en: svaret kunne ikke tolkes, så kjernen gir `ugyldig`.
    if (feil instanceof AnthropicError) return { type: "svar", svar: null };
    throw feil;
  }
}
