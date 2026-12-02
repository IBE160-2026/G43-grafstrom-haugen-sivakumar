import type { Forespørsel, KiSvar } from "./ki-kontrakt";
import { kanSpørreOmØkter } from "./ki-trigger";
import { øktmerker } from "./okt-merker";
import { kanSendes } from "./samtykke";
import type { Dokument, Økt } from "./skjema";
import { tilMinutter } from "./tid";
import { lagUtdrag } from "./utdrag";

/**
 * *Foreslå ny tid* (6.9, FR-53): når knappen vises, forespørselen og om et
 * svar skal brukes. Kallet går utenom `oppgave.ventendeKall`, `oppgave.forslag`
 * og `mottaKiSvar`, så et `forslag`-kall som venter og ubesvarte forslag står
 * urørt. Svaret ligger bare i minnet (beslutning 2).
 *
 * Ren TypeScript uten klokke: «nå» kommer inn som parameter.
 */

type DokumentForNyTid = Pick<Dokument, "samtykke" | "oppgaver" | "hendelser" | "økter" | "innstillinger">;

/** Tiden et svar foreslår. */
export type NyTid = Pick<Økt, "dato" | "start" | "slutt">;

/**
 * Det kallet ble sendt for: økta og tiden den hadde, og fristen oppgaven
 * hadde. Svaret forkastes når noe av dette er endret (`nyTidSvar`).
 */
export type NyTidKall = {
  øktId: string;
  oppgaveId: string;
  tid: NyTid;
  frist: string | null;
};

/**
 * Om *Foreslå ny tid* vises på økta: den har minst ett merke (6.8), er ikke
 * huket av, oppgaven er aktiv, `kanSendes` er sann (KI på og ikke 🔒) og
 * `kanSpørreOmØkter` er sann (fristen finnes og er ikke passert, beslutning 4).
 */
export function visForeslåNyTid(
  økt: Pick<Økt, "oppgaveId" | "dato" | "start" | "slutt" | "avhuket">,
  dokument: {
    samtykke: Dokument["samtykke"];
    oppgaver: readonly Dokument["oppgaver"][number][];
    hendelser: readonly Dokument["hendelser"][number][];
  },
  nå: Date | null,
): boolean {
  if (nå === null || økt.avhuket !== null) return false;
  const oppgave = dokument.oppgaver.find((o) => o.id === økt.oppgaveId);
  if (!oppgave || oppgave.fullført !== null) return false;
  if (!kanSendes(oppgave, dokument) || !kanSpørreOmØkter(oppgave.frist, nå)) return false;
  return øktmerker(økt, oppgave, dokument.hendelser).length > 0;
}

/** Øktas lengde i hele minutter, eller `undefined` når den ikke er 1–1440. */
export function varighet(tid: NyTid): number | undefined {
  const minutter = tilMinutter(tid.dato, tid.slutt) - tilMinutter(tid.dato, tid.start);
  return Number.isInteger(minutter) && minutter >= 1 && minutter <= 1440 ? minutter : undefined;
}

/**
 * Forespørselen `{ type: "nyTid", øktId, varighet, utdrag }` og det kallet
 * gjelder, eller `null` når knappen ikke vises (`visForeslåNyTid`), økta er
 * ukjent eller utdraget ikke kan lages. Utdraget har ikke økta selv i
 * `opptatt` (AD-9).
 */
export function nyTidKall(
  dokument: DokumentForNyTid,
  øktId: string,
  nå: Date,
): { forespørsel: Forespørsel; kall: NyTidKall } | null {
  const økt = dokument.økter.find((ø) => ø.id === øktId);
  if (!økt || !visForeslåNyTid(økt, dokument, nå)) return null;
  const oppgave = dokument.oppgaver.find((o) => o.id === økt.oppgaveId);
  if (!oppgave) return null;
  const utdrag = lagUtdrag(oppgave, dokument, nå, { type: "nyTid", øktId });
  if (utdrag === null) return null;
  const tid = { dato: økt.dato, start: økt.start, slutt: økt.slutt };
  const minutter = varighet(tid);
  return {
    forespørsel: { type: "nyTid", øktId, ...(minutter !== undefined ? { varighet: minutter } : {}), utdrag },
    kall: { øktId, oppgaveId: oppgave.id, tid, frist: oppgave.frist },
  };
}

/**
 * Hva svaret på et `nyTid`-kall gir:
 * - `forkast`: økta er slettet, huket av, har fått ny tid eller ligger på en
 *   annen oppgave, oppgaven er borte eller fullført, fristen er endret, eller
 *   KI er slått av eller oppgaven har fått 🔒 mens kallet pågikk. Forkastes
 *   uten melding (som 6.5, beslutning 1A)
 * - `forslag`: `ok` med én økt
 * - `ingen`: `reserve` (alle årsaker, også `kallgrense` og `tidsavbrudd`)
 *   eller `ok` uten økt. Da vises «KI svarte ikke. Flytt økta selv med Endre tid.»
 */
export function nyTidSvar(
  dokument: Pick<Dokument, "samtykke" | "oppgaver" | "økter">,
  kall: NyTidKall,
  svar: KiSvar,
): { type: "forkast" } | { type: "forslag"; tid: NyTid } | { type: "ingen" } {
  const økt = dokument.økter.find((ø) => ø.id === kall.øktId);
  const oppgave = dokument.oppgaver.find((o) => o.id === kall.oppgaveId);
  if (
    !økt ||
    !oppgave ||
    økt.oppgaveId !== oppgave.id ||
    økt.avhuket !== null ||
    oppgave.fullført !== null ||
    økt.dato !== kall.tid.dato ||
    økt.start !== kall.tid.start ||
    økt.slutt !== kall.tid.slutt ||
    oppgave.frist !== kall.frist ||
    !kanSendes(oppgave, dokument)
  ) {
    return { type: "forkast" };
  }
  if (svar.type === "ok" && svar.økter.length === 1) {
    const [ny] = svar.økter;
    return { type: "forslag", tid: { dato: ny.dato, start: ny.start, slutt: ny.slutt } };
  }
  return { type: "ingen" };
}
