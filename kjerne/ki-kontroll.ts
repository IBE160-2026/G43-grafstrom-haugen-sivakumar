import type { z } from "zod";
import {
  FELTNAVN,
  type Forespørsel,
  type KiSvar,
  modellsvarSkjema,
  passerForespørsel,
} from "./ki-kontrakt";
import { kontrollerØktforslag } from "./okter";
import type { Feltnavn } from "./reserve";
import { etikettSkjema, prioritetSkjema, øktForslagSkjema } from "./skjema";
import { fraLokaltTidspunkt } from "./tid";

/**
 * Kontrollen av modellsvaret (FR-14, NFR-6): gjør et svar fra Claude eller
 * mock om til et `KiSvar` før det sendes til nettleseren.
 *
 * Ren TypeScript: importerer bare fra `kjerne/` og `zod`. Ingen logging.
 */

type OkSvar = Extract<KiSvar, { type: "ok" }>;

const øktSkjema = øktForslagSkjema.omit({ id: true });

/** Verdien til et felt hvis den er gyldig, ellers `undefined`. */
function gyldigVerdi<N extends Feltnavn>(
  navn: N,
  verdi: string | undefined,
): OkSvar["felt"][N] | undefined {
  if (verdi === undefined) return undefined;
  if (navn === "sammendrag") {
    const trimmet = verdi.trim();
    return (trimmet.length > 0 ? trimmet : undefined) as OkSvar["felt"][N];
  }
  const skjema: z.ZodType = navn === "etikett" ? etikettSkjema : prioritetSkjema;
  const tolket = skjema.safeParse(verdi);
  return (tolket.success ? tolket.data : undefined) as OkSvar["felt"][N];
}

/**
 * Øktene som holder FR-49 mot utdraget, i rekkefølgen fra svaret. Hendelsene
 * i utdraget kan ha en nattevakt fra i går med `dato` før `periode.fra`, og
 * den er med i konteksten. «Nå» er `utdrag.nå`, ikke serverklokka. Økter
 * etter `periode.til` forkastes: kalenderen i utdraget slutter der, så de
 * kan ikke sjekkes mot hendelser og opptatt tid.
 */
function innenforGrensene(
  økter: OkSvar["økter"],
  utdrag: Forespørsel["utdrag"],
): OkSvar["økter"] {
  const frist = utdrag.oppgave.frist;
  if (frist === null) return [];
  const til = utdrag.periode?.til;
  const iPerioden = til === undefined ? økter : økter.filter((ø) => ø.dato <= til);
  return kontrollerØktforslag(iPerioden, {
    hendelser: utdrag.hendelser ?? [],
    godtatteØkter: utdrag.opptatt ?? [],
    frist,
    nå: fraLokaltTidspunkt(utdrag.nå),
  }).beholdt;
}

/**
 * Kontrollerer modellsvaret mot forespørselen:
 * - svar som ikke passer `modellsvarSkjema`, gir `reserve: ugyldig`
 * - bare ønskede felt beholdes. Et ønsket felt som er ugyldig, mangler eller
 *   er tomt etter trim, havner i `forkastet`
 * - økter beholdes bare når de er ønsket (ved `nyTid` høyst én). Hver økt
 *   med feil form droppes for seg, og så kontrolleres resten mot FR-49 med
 *   `kontrollerØktforslag` og konteksten fra utdraget (`hendelser`, `opptatt`,
 *   `oppgave.frist` og `utdrag.nå`, beslutning 2 i spec 6.5). Hver økt som
 *   bryter grensene, forkastes for seg, og høyst `MAKS_ØKTER` beholdes. Uten
 *   frist beholdes ingen
 * - fikk ingen ønsket del en verdi, blir svaret `reserve: tomt`
 * - passer resultatet ikke forespørselen, blir svaret `reserve: ugyldig`
 */
export function kontrollerModellsvar(
  forespørsel: Forespørsel,
  svar: unknown,
): KiSvar {
  const tolket = modellsvarSkjema.safeParse(svar);
  if (!tolket.success) return { type: "reserve", årsak: "ugyldig" };
  const modellsvar = tolket.data;

  const ønsketFelt: readonly Feltnavn[] =
    forespørsel.type === "forslag" ? forespørsel.ønsker.felt : [];
  const ønskerØkter =
    forespørsel.type === "forslag" ? forespørsel.ønsker.økter : true;

  const felt: OkSvar["felt"] = {};
  const forkastet: Feltnavn[] = [];
  for (const navn of FELTNAVN) {
    if (!ønsketFelt.includes(navn)) continue;
    const verdi = gyldigVerdi(navn, modellsvar.felt[navn]);
    if (verdi === undefined) {
      forkastet.push(navn);
    } else {
      (felt as Record<Feltnavn, string>)[navn] = verdi;
    }
  }

  let økter: OkSvar["økter"] = [];
  if (ønskerØkter) {
    for (const økt of modellsvar.økter) {
      const gyldig = øktSkjema.safeParse(økt);
      if (gyldig.success) økter.push(gyldig.data);
    }
    økter = innenforGrensene(økter, forespørsel.utdrag);
    if (forespørsel.type === "nyTid") økter = økter.slice(0, 1);
  }

  if (Object.keys(felt).length === 0 && økter.length === 0) {
    return { type: "reserve", årsak: "tomt" };
  }

  const resultat: KiSvar = { type: "ok", felt, økter, forkastet };
  return passerForespørsel(forespørsel, resultat)
    ? resultat
    : { type: "reserve", årsak: "ugyldig" };
}
