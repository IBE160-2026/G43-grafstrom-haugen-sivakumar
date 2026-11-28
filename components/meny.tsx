"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";

export type Menyvalg = {
  tekst: string;
  /** Kjøres etter at menyen er lukket og fokus står på knappen igjen, så valget kan flytte fokus videre. */
  vedValg: () => void;
};

/**
 * Menyknapp med meny (2.3, gjenbrukes av 2.4 og 6.2). Knappen har
 * `aria-haspopup="menu"` og `aria-expanded`. Enter, Space og ↓ åpner og gir
 * fokus til første valg; ↑/↓ (rundt), Home og End flytter; Esc lukker og
 * gir fokus tilbake til knappen; Tab, klikk utenfor og fokus som går ut av
 * menyen på andre måter (f.eks. skjermleserens markør) lukker.
 */
export function Meny({
  navn,
  valg,
  menynavn,
  knappData,
  children,
}: {
  /** Tilgjengelig navn på knappen, f.eks. «Mer for <oppgavetekst>». */
  navn: string;
  valg: readonly Menyvalg[];
  /** Navnet på selve menyen. Standard er knappens navn. */
  menynavn?: string;
  /** Dataattributter på knappen, så andre komponenter kan finne den. */
  knappData?: Record<`data-${string}`, string>;
  /** Det som står på knappen. */
  children: ReactNode;
}) {
  const [åpen, settÅpen] = useState(false);
  const knapp = useRef<HTMLButtonElement>(null);
  const meny = useRef<HTMLUListElement>(null);
  const omslag = useRef<HTMLDivElement>(null);
  const menyId = useId();

  const punkter = () => [...(meny.current?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? [])];

  useEffect(() => {
    if (!åpen) return;
    punkter()[0]?.focus();
    const vedTrykk = (e: PointerEvent) => {
      if (!omslag.current?.contains(e.target as Node)) settÅpen(false);
    };
    document.addEventListener("pointerdown", vedTrykk);
    return () => document.removeEventListener("pointerdown", vedTrykk);
  }, [åpen]);

  /** Lukker menyen med én gang (ute av DOM-en) og gir fokus til knappen. */
  function lukk() {
    flushSync(() => settÅpen(false));
    knapp.current?.focus();
  }

  function vedKnappetast(e: KeyboardEvent<HTMLButtonElement>) {
    if (e.key === "ArrowDown" && !åpen) {
      e.preventDefault();
      settÅpen(true);
    }
  }

  function vedTast(e: KeyboardEvent<HTMLUListElement>) {
    const alle = punkter();
    const i = alle.indexOf(document.activeElement as HTMLElement);
    switch (e.key) {
      case "Escape":
        e.preventDefault();
        lukk();
        return;
      case "Tab":
        settÅpen(false);
        return;
      case "ArrowDown":
        e.preventDefault();
        alle[(i + 1) % alle.length]?.focus();
        return;
      case "ArrowUp":
        e.preventDefault();
        alle[(i - 1 + alle.length) % alle.length]?.focus();
        return;
      case "Home":
        e.preventDefault();
        alle[0]?.focus();
        return;
      case "End":
        e.preventDefault();
        alle[alle.length - 1]?.focus();
        return;
    }
  }

  return (
    <div
      ref={omslag}
      onBlur={(e) => {
        if (åpen && !omslag.current?.contains(e.relatedTarget as Node | null)) settÅpen(false);
      }}
      className="relative"
    >
      <button
        ref={knapp}
        type="button"
        aria-label={navn}
        aria-haspopup="menu"
        aria-expanded={åpen}
        aria-controls={åpen ? menyId : undefined}
        onClick={() => settÅpen((v) => !v)}
        onKeyDown={vedKnappetast}
        className="flex size-11 items-center justify-center rounded-full text-text-primary focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent-ink"
        {...knappData}
      >
        {children}
      </button>
      {åpen && (
        <ul
          ref={meny}
          id={menyId}
          role="menu"
          aria-label={menynavn ?? navn}
          onKeyDown={vedTast}
          className="absolute top-full right-0 z-20 mt-1 min-w-44 rounded-md border border-border-hairline bg-surface-raised py-1 text-text-primary shadow-dialog"
        >
          {valg.map(({ tekst, vedValg }) => (
            <li key={tekst} role="none">
              <button
                type="button"
                role="menuitem"
                tabIndex={-1}
                onClick={() => {
                  lukk();
                  vedValg();
                }}
                className="flex min-h-11 w-full items-center px-4 text-left text-body focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent-ink"
              >
                {tekst}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
