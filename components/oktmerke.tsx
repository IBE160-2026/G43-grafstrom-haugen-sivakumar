import { useId, type ReactNode } from "react";
import type { Øktmerke } from "@/kjerne/okt-merker";
import { øktmerkeTekst } from "@/kjerne/tekster";

/** Sekundærknappen *Endre tid* i merket (`button-secondary`, minst 44 px høy). */
export const ENDRE_TID =
  "inline-flex min-h-11 items-center rounded-full border border-border-input bg-surface-raised px-4 text-meta font-medium text-text-primary";

/**
 * Øktvarselet (`session-warning`, 6.8): hvert merke med ⚠ og tekst i `warn`
 * og `tag`-typografi (farge er aldri eneste signal), og *Endre tid* som
 * sekundærknapp. `endre` får id-ene til merketekstene, så knappen eller
 * lenken kan beskrives av dem (`aria-describedby`). Hvert merke har sin egen
 * id, så en beskrivelse med to merker blir «⚠ Kolliderer med Legetime ⚠ Etter
 * fristen» og ikke sammenskrevet. Uten `endre` vises bare teksten, for
 * eksempel mens skjemaet står åpent på økta.
 *
 * 6.9: `foreslå` står ved siden av *Endre tid* (*Foreslå ny tid*, eller
 * «✦ Lager forslag …» mens kallet venter) og får de samme id-ene. `children`
 * står under merket: svarraden med *Godta* og *Endre*, eller meldingen når KI
 * ikke svarte.
 */
export function Oktmerke({
  merker,
  endre,
  foreslå,
  children,
}: {
  merker: readonly Øktmerke[];
  endre?: (beskrivelse: string) => ReactNode;
  foreslå?: (beskrivelse: string) => ReactNode;
  children?: ReactNode;
}) {
  const id = useId();
  if (merker.length === 0) return null;
  const beskrivelse = merker.map((merke) => `${id}-${merke.type}`).join(" ");
  return (
    <>
      <div data-okt-merke className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
        <p className="flex flex-col text-tag text-warn">
          {merker.map((merke) => (
            <span key={merke.type} id={`${id}-${merke.type}`}>
              {øktmerkeTekst(merke)}
            </span>
          ))}
        </p>
        {endre?.(beskrivelse)}
        {foreslå?.(beskrivelse)}
      </div>
      {children}
    </>
  );
}
