"use client";

import { HakeIkon } from "@/components/ikoner";
import { Meny } from "@/components/meny";
import { dagerIgjen, erSisteDøgn, slettesTekst } from "@/kjerne/arkiv";
import type { Oppgave } from "@/kjerne/skjema";

/**
 * Arkivraden (`archive-row`, UX-DR16): fylt ring (bare pynt), tittel med
 * strek over, nedtellingen «Slettes om N dager» (siste døgn «Slettes i
 * morgen» i `warn`) og «…»-menyen med *Gjenopprett* og *Slett nå*. Raden
 * har ingen lenke til detaljen.
 */
export function Arkivrad({
  oppgave,
  nå,
  gjenopprett,
  slett,
}: {
  oppgave: Oppgave & { fullført: string };
  nå: Date;
  gjenopprett: (id: string) => void;
  /** *Slett nå* (2.4): åpner slettedialogen for oppgaven. */
  slett: (id: string) => void;
}) {
  const dager = dagerIgjen(oppgave.fullført, nå);
  return (
    <div
      data-arkivrad
      className="flex items-center gap-3 rounded-lg border border-border-hairline bg-surface-raised py-1 pr-1 pl-3"
    >
      <span
        aria-hidden="true"
        className="flex size-5 shrink-0 items-center justify-center rounded-full border-2 border-accent-ink bg-accent"
      >
        <HakeIkon strokeWidth={3} className="size-3.5 text-text-on-pastel" />
      </span>
      <div className="min-w-0 flex-1 py-1.5">
        <p className="text-task-title break-words text-text-primary line-through">{oppgave.tekst}</p>
        <p className={`mt-0.5 text-meta ${erSisteDøgn(dager) ? "text-warn" : "text-text-muted"}`}>{slettesTekst(dager)}</p>
      </div>
      <Meny
        navn={`Mer for ${oppgave.tekst}`}
        knappData={{ "data-arkiv-meny": oppgave.id }}
        valg={[
          { tekst: "Gjenopprett", vedValg: () => gjenopprett(oppgave.id) },
          { tekst: "Slett nå", vedValg: () => slett(oppgave.id) },
        ]}
      >
        <span aria-hidden="true" className="text-title leading-none">
          …
        </span>
      </Meny>
    </div>
  );
}
