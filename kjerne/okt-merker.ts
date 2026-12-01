import { intervall, overlapper } from "./okter";
import type { Hendelse, Oppgave, Økt } from "./skjema";

/**
 * Merkene på en økt (6.8, FR-52, UX-DR23): «⚠ Kolliderer med <tittel>» og
 * «⚠ Etter fristen». Ren TypeScript: merkene regnes ut av dataene og lagres
 * aldri, så de forsvinner av seg selv når økta, hendelsen eller fristen
 * endres. Appen flytter aldri økta selv.
 *
 * Gjelder alle økter i `økter`, også `kilde: "manuell"` (beslutning 1A).
 */

export type Øktmerke = { type: "kollisjon"; tittel: string } | { type: "etter-frist" };

/**
 * Merkene på `økt`, med kollisjon først.
 *
 * - **Kollisjon:** økta overlapper en hendelse (halvåpne intervaller, så kant
 *   i kant er ikke kollisjon; en hendelse som slutter neste dag, regnes inn i
 *   neste dag). Ved flere nevnes den første etter dato og start. Tittelen
 *   brukes alltid lokalt, også med 🔒 (🔒 gjelder bare KI). Andre økter gir
 *   aldri merke.
 * - **Etter fristen:** `økt.dato > oppgave.frist`. Uten frist: aldri.
 *
 * Avhukede økter og økter på fullførte oppgaver får ingen merker.
 */
export function øktmerker(
  økt: Pick<Økt, "dato" | "start" | "slutt" | "avhuket">,
  oppgave: Pick<Oppgave, "frist" | "fullført">,
  hendelser: readonly Pick<Hendelse, "tittel" | "dato" | "start" | "slutt">[],
): Øktmerke[] {
  if (økt.avhuket !== null || oppgave.fullført !== null) return [];

  const merker: Øktmerke[] = [];
  const egen = intervall(økt);
  let første: (typeof hendelser)[number] | null = null;
  for (const h of hendelser) {
    if (!overlapper(egen, intervall(h))) continue;
    if (første === null || `${h.dato}T${h.start}` < `${første.dato}T${første.start}`) første = h;
  }
  if (første !== null) merker.push({ type: "kollisjon", tittel: første.tittel });
  if (oppgave.frist !== null && økt.dato > oppgave.frist) merker.push({ type: "etter-frist" });
  return merker;
}
