"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Hilsen } from "@/components/hilsen";
import { Oppgaveliste } from "@/components/oppgaveliste";
import { Oppgaveskjema } from "@/components/oppgaveskjema";
import { TOMT_UTKAST } from "@/kjerne/oppgave";
import { butikk } from "@/lib/store";

const NY_OPPGAVE = "/?ny=oppgave";

/** Om fokus står i et felt der «N» skal skrives som tekst. */
function iFelt(mål: EventTarget | null): boolean {
  if (!(mål instanceof HTMLElement)) return false;
  return mål.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(mål.tagName);
}

/**
 * Oppgaver med skjemaet «Ny oppgave» på `?ny=oppgave` (AD-15, UX-DR9/10).
 * Under `lg` er skjemaet en egen side og lista har den flytende knappen. Fra
 * `lg` står lista med skrivefeltet til venstre og skjemaet i panelet til
 * høyre. Oppsettet styres bare med CSS-brytepunkt.
 */
export function Oppgaver({ ny }: { ny: boolean }) {
  const router = useRouter();
  const skrivefelt = useRef<HTMLInputElement>(null);
  const knapp = useRef<HTMLAnchorElement>(null);
  const [skjemanøkkel, settSkjemanøkkel] = useState(0);
  const varÅpen = useRef(ny);

  // Når skjemaet lukkes (Lagre, tilbakepil, Esc eller nettleserens tilbake),
  // går fokus til skrivefeltet fra `lg` eller den flytende knappen under.
  useEffect(() => {
    if (varÅpen.current && !ny) {
      skrivefelt.current?.focus();
      if (document.activeElement !== skrivefelt.current) knapp.current?.focus();
    }
    varÅpen.current = ny;
  }, [ny]);

  // «N» fokuserer skrivefeltet når fokus ikke står i et felt.
  useEffect(() => {
    function vedTast(e: globalThis.KeyboardEvent) {
      if (e.key !== "n" && e.key !== "N") return;
      if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || iFelt(e.target)) return;
      const felt = skrivefelt.current;
      if (!felt) return;
      felt.focus();
      if (document.activeElement === felt) e.preventDefault();
    }
    document.addEventListener("keydown", vedTast);
    return () => document.removeEventListener("keydown", vedTast);
  }, []);

  // Enter starter et nytt utkast med bare teksten og åpner panelet.
  function vedSkrivefeltTast(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
    e.preventDefault();
    const tekst = e.currentTarget.value;
    if (tekst !== "") butikk.getState().settUtkast({ ...TOMT_UTKAST, tekst });
    e.currentTarget.value = "";
    if (ny) settSkjemanøkkel((n) => n + 1);
    else router.push(NY_OPPGAVE);
  }

  return (
    <div className="lg:flex lg:items-start lg:gap-6">
      <div className={ny ? "hidden min-w-0 lg:block lg:flex-1" : "min-w-0 md:pb-20 lg:flex-1 lg:pb-0"}>
        <Hilsen />
        <input
          ref={skrivefelt}
          type="text"
          aria-label="Ny oppgave"
          autoComplete="off"
          enterKeyHint="go"
          placeholder="+ Ny oppgave … skriv med egne ord"
          onKeyDown={vedSkrivefeltTast}
          className="mt-4 hidden min-h-11 w-full rounded-md border border-border-input bg-surface-raised px-3 py-2 text-body text-text-primary placeholder:text-text-muted lg:block"
        />
        <Oppgaveliste />
      </div>

      {ny ? (
        <section
          aria-label="Ny oppgave"
          className="-mx-margin-mobile -mt-3 bg-surface-base px-margin-mobile pt-3 pb-6 md:-mx-margin-desktop md:-mt-6 md:px-margin-desktop md:pt-6 lg:sticky lg:top-6 lg:m-0 lg:w-panel lg:shrink-0 lg:rounded-lg lg:border lg:border-border-hairline lg:bg-surface-raised lg:p-4"
        >
          <Oppgaveskjema key={skjemanøkkel} />
        </section>
      ) : (
        <Link
          ref={knapp}
          href={NY_OPPGAVE}
          className="fixed right-margin-mobile bottom-[calc(3.5rem+env(safe-area-inset-bottom)+1rem)] z-10 flex min-h-14 items-center gap-1 rounded-full bg-accent px-5 text-body font-medium text-text-on-pastel shadow-fab md:right-margin-desktop md:bottom-6 lg:hidden"
        >
          <span aria-hidden="true">+</span> Ny oppgave
        </Link>
      )}
    </div>
  );
}
