import {
  kiSvarSkjema,
  passerForespørsel,
  type Forespørsel,
  type KiSvar,
} from "@/kjerne/ki-kontrakt";
import type { Årsak } from "@/kjerne/reserve";
import { kallgrense, type Kallgrense } from "./kallgrense";

/**
 * KI-klienten (AD-8): eneste kode som kaller `/api/ki`. Sender en
 * `Forespørsel`, avbryter etter 15 s og gir alltid et gyldig `KiSvar`.
 * Endrer aldri tilstand, importerer ikke butikken og logger ingenting (NFR-3).
 */

/** Tidsfristen for hele kallet, også lesingen av svaret (NFR-12). */
export const TIDSFRIST_MS = 15_000;

const reserve = (årsak: Årsak): KiSvar => ({ type: "reserve", årsak });

function erTidsavbrudd(feil: unknown): boolean {
  return feil instanceof Error && feil.name === "TimeoutError";
}

/** Leser body-en, men gir opp når signalet avbryter. */
function lesInnenFrist(svar: Response, signal: AbortSignal): Promise<string> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(signal.reason);
      return;
    }
    const avbryt = () => reject(signal.reason);
    signal.addEventListener("abort", avbryt, { once: true });
    svar
      .text()
      .then(resolve, reject)
      .finally(() => signal.removeEventListener("abort", avbryt));
  });
}

function tolk(forespørsel: Forespørsel, status: number, tekst: string): KiSvar {
  let json: unknown;
  try {
    json = JSON.parse(tekst);
  } catch {
    json = undefined;
  }
  const svar = kiSvarSkjema.safeParse(json);
  if (svar.success && passerForespørsel(forespørsel, svar.data)) {
    return svar.data;
  }
  return reserve(status >= 200 && status < 300 ? "ugyldig" : "api-feil");
}

/** Lager `spørKi` med en egen kallgrense. Brukes i testene. */
export function lagSpørKi(grense: Kallgrense) {
  return async function spørKi(forespørsel: Forespørsel): Promise<KiSvar> {
    if (!grense.prøv()) return reserve("kallgrense");

    try {
      const signal = AbortSignal.timeout(TIDSFRIST_MS);
      const svar = await fetch("/api/ki", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(forespørsel),
        signal,
      });
      let tekst: string;
      try {
        tekst = await lesInnenFrist(svar, signal);
      } catch (feil) {
        if (erTidsavbrudd(feil)) return reserve("tidsavbrudd");
        tekst = "";
      }
      return tolk(forespørsel, svar.status, tekst);
    } catch (feil) {
      return reserve(erTidsavbrudd(feil) ? "tidsavbrudd" : "api-feil");
    }
  };
}

/**
 * Sender forespørselen til `/api/ki`. Avviser aldri: hvert utfall er et
 * `KiSvar` som passer `kiSvarSkjema`, også ved tidsavbrudd, nettverksfeil og
 * kallgrense.
 */
export const spørKi: (forespørsel: Forespørsel) => Promise<KiSvar> =
  lagSpørKi(kallgrense);
