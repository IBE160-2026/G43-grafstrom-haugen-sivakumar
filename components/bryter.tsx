"use client";

import { useId, type Ref } from "react";

/**
 * Bryter (`privacy-switch`, 3.4; gjenbrukes for 🔒 i skjemaet i 3.5): hele
 * raden er én knapp med `role="switch"` og `aria-checked`. Etiketten gir
 * navnet, og hjelpeteksten (`meta`) beskriver den. Sporet er `accent-ink` når
 * den er på og `border-input` når den er av; trykkflaten er minst 44 px.
 */
export function Bryter({
  etikett,
  hjelpetekst,
  på,
  vedEndring,
  knappRef,
}: {
  etikett: string;
  hjelpetekst?: string | null;
  på: boolean;
  vedEndring: (på: boolean) => void;
  knappRef?: Ref<HTMLButtonElement>;
}) {
  const etikettId = useId();
  const hjelpId = useId();
  return (
    <button
      ref={knappRef}
      type="button"
      role="switch"
      aria-checked={på}
      aria-labelledby={etikettId}
      aria-describedby={hjelpetekst ? hjelpId : undefined}
      onClick={() => vedEndring(!på)}
      className="flex min-h-11 w-full items-center gap-4 rounded-md py-2 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-ink"
    >
      <span className="min-w-0 flex-1">
        <span id={etikettId} className="block text-body text-text-primary">
          {etikett}
        </span>
        {hjelpetekst && (
          <span id={hjelpId} className="mt-0.5 block text-meta text-text-muted">
            {hjelpetekst}
          </span>
        )}
      </span>
      <span
        aria-hidden="true"
        data-spor
        className={`relative h-6 w-10 shrink-0 rounded-full transition-colors ${
          på ? "bg-accent-ink" : "bg-border-input"
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 size-5 rounded-full bg-surface-raised shadow-sm transition-transform ${
            på ? "translate-x-4" : ""
          }`}
        />
      </span>
    </button>
  );
}
