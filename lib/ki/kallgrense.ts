import { millisekunder } from "@/lib/klokke";

/**
 * Kallgrensen for `/api/ki` (NFR-12, AD-8): høyst 10 sendte kall i et glidende
 * vindu på 60 s. `forslag` og `nyTid` teller likt.
 *
 * Grensen ligger bare i minnet og gjelder per fane (AD-8), ikke per nettleser
 * som NFR-12 sier: ingenting lagres, og fanene deler ikke grensen. Bare sendte
 * kall registreres. Et kall som stoppes av grensen, teller ikke (beslutning 1
 * i spec 4.4), så KI er tilgjengelig igjen 60 s etter det eldste sendte kallet.
 */
export const KALLGRENSE = { kall: 10, vinduMs: 60_000 } as const;

export type Kallgrense = {
  /** Registrerer et kall og gir `true` når det er plass, ellers `false`. */
  prøv(): boolean;
};

export function lagKallgrense(nå: () => number = millisekunder): Kallgrense {
  let sendt: number[] = [];

  return {
    prøv() {
      const t = nå();
      // Kall eldre enn vinduet faller ut. Kall «i framtida» (klokka er stilt
      // tilbake) klemmes til nå: de teller fortsatt, men høyst 60 s til.
      sendt = sendt
        .map((s) => Math.min(s, t))
        .filter((s) => t - s < KALLGRENSE.vinduMs);
      if (sendt.length >= KALLGRENSE.kall) return false;
      sendt.push(t);
      return true;
    },
  };
}

/** Én kallgrense for fanen. */
export const kallgrense: Kallgrense = lagKallgrense();
