import { utenOppgaver } from "./oppgave";
import type { Dokument, Oppgave } from "./skjema";

/**
 * Arkivregelen (FR-29–31, AD-1, AD-5). Ren TypeScript: «nå» kommer alltid inn
 * som parameter. Nedtellingen på arkivraden og ryddingen bruker de samme
 * funksjonene, så teksten og slettingen aldri er uenige. Tiden regnes i
 * millisekunder fra siste `fullført`, ikke i kalenderdager, så sommertid
 * ikke spiller inn.
 */

/** Ett døgn i millisekunder. */
const DØGN_MS = 24 * 60 * 60 * 1000;

/** En fullført oppgave slettes 7 × 24 timer etter siste fullføring. */
export const SLETTES_ETTER_MS = 7 * DØGN_MS;

/** Forklaringen øverst på Arkiv, ordrett fra EXPERIENCE.md (Tilstander → Arkiv). */
export const ARKIV_FORKLARING = "Fullførte oppgaver ligger her i 7 dager. Så slettes de automatisk.";

/** Tomt arkiv, ordrett fra EXPERIENCE.md. */
export const TOMT_ARKIV = "Ingen fullførte oppgaver ennå – hold på! 💪";

/**
 * Medgått tid siden `fullført`, aldri negativ: `fullført` kan ligge litt
 * foran `nå`, som bare oppdateres hvert minutt (eller kommer fra en annen fane).
 */
function medgått(fullført: string, nå: Date): number {
  return Math.max(0, nå.getTime() - Date.parse(fullført));
}

/**
 * Antall påbegynte døgn igjen før oppgaven slettes, avrundet opp og klemt
 * til 1–7. Utløpte oppgaver gir 1, men vises ikke (se `arkivet`).
 */
export function dagerIgjen(fullført: string, nå: Date): number {
  const igjen = SLETTES_ETTER_MS - medgått(fullført, nå);
  return Math.min(7, Math.max(1, Math.ceil(igjen / DØGN_MS)));
}

/** Fullført for minst 7 × 24 timer siden. Aktive oppgaver er aldri utløpt. */
export function erUtløpt(oppgave: Pick<Oppgave, "fullført">, nå: Date): boolean {
  return oppgave.fullført !== null && medgått(oppgave.fullført, nå) >= SLETTES_ETTER_MS;
}

/**
 * Oppgavene i Arkiv: fullførte som ikke er utløpt, sist fullført først og
 * `id` ved likhet. Utløpte skjules mellom to ryddinger, så en rad aldri viser
 * «Slettes om 0 dager».
 */
export function arkivet(oppgaver: readonly Oppgave[], nå: Date): Oppgave[] {
  return oppgaver
    .filter((o) => o.fullført !== null && !erUtløpt(o, nå))
    .sort((a, b) => {
      const tid = Date.parse(b.fullført!) - Date.parse(a.fullført!);
      if (tid !== 0) return tid;
      return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
    });
}

/** Siste døgn før sletting: «Slettes i morgen» i `warn`. */
export function erSisteDøgn(dager: number): boolean {
  return dager <= 1;
}

/** «Slettes om N dager», siste døgn «Slettes i morgen». */
export function slettesTekst(dager: number): string {
  return erSisteDøgn(dager) ? "Slettes i morgen" : `Slettes om ${dager} dager`;
}

/**
 * Sletter utløpte oppgaver sammen med øktene deres (AD-4). Gir samme objekt
 * når ingenting er utløpt, så butikken kan la være å skrive.
 */
export function ryddArkiv(dokument: Dokument, nå: Date): Dokument {
  const utløpte = dokument.oppgaver.filter((o) => erUtløpt(o, nå)).map((o) => o.id);
  if (utløpte.length === 0) return dokument;
  return utenOppgaver(dokument, utløpte);
}
