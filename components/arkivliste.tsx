"use client";

import { useEffect, useMemo, useState } from "react";
import { Arkivrad } from "@/components/arkivrad";
import { fokuser } from "@/components/fokus";
import { TOMT_ARKIV, arkivet } from "@/kjerne/arkiv";
import type { Oppgave } from "@/kjerne/skjema";
import { butikk, useButikk } from "@/lib/store";

const GJENOPPRETTET = "Gjenopprettet";
/** Tiden mellom tømt og ny tekst i live-regionen, så samme tekst annonseres igjen. */
const NY_TEKST_MS = 50;

/** Menyknappene på arkivradene, i rekkefølgen de står. */
function menyknapper(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>("button[data-arkiv-meny]"));
}

/**
 * Lista på Arkiv (FR-29–32): fullførte oppgaver som ikke er utløpt, sist
 * fullført øverst, regnet av kjernen fra dokumentet og `nå`. Lista ligger på
 * `bg-surface-base`, så `warn` aldri står på gløden. *Gjenopprett* annonseres
 * «Gjenopprettet» i en live-region som alltid står i DOM-en, og fokus går til
 * neste rads menyknapp, ellers forrige, ellers overskriften.
 */
export function Arkivliste() {
  const oppgaver = useButikk((s) => s.dokument?.oppgaver ?? null);
  const nå = useButikk((s) => s.nå);
  // Teller opp for hver gjenoppretting, så teksten settes på nytt også to ganger på rad.
  const [annonsert, settAnnonsert] = useState(0);
  const [melding, settMelding] = useState("");

  const rader = useMemo(() => (oppgaver && nå ? arkivet(oppgaver, nå) : null), [oppgaver, nå]);

  useEffect(() => {
    if (annonsert === 0) return;
    const t = setTimeout(() => settMelding(GJENOPPRETTET), NY_TEKST_MS);
    return () => clearTimeout(t);
  }, [annonsert]);

  function gjenopprett(id: string) {
    const alle = menyknapper();
    const i = alle.findIndex((k) => k.dataset.arkivMeny === id);
    const naboer = i < 0 ? [] : [...alle.slice(i + 1), ...alle.slice(0, i).reverse()];
    if (!butikk.getState().gjenopprett(id)) return;
    settMelding("");
    settAnnonsert((n) => n + 1);
    if (!naboer.some((k) => k.isConnected && fokuser(k))) {
      fokuser(document.querySelector<HTMLElement>("[data-arkiv-overskrift]"));
    }
  }

  return (
    <>
      <div role="status" className="sr-only">
        {melding}
      </div>
      {rader === null ? null : rader.length === 0 ? (
        <p className="mt-6 text-text-on-glow">{TOMT_ARKIV}</p>
      ) : (
        <div className="relative -mx-margin-mobile mt-6 bg-surface-base px-margin-mobile pt-4 pb-2 before:pointer-events-none before:absolute before:inset-x-0 before:bottom-full before:h-6 before:bg-linear-to-b before:from-transparent before:to-surface-base md:-mx-margin-desktop md:px-margin-desktop">
          <ul aria-label="Fullførte oppgaver" className="flex flex-col gap-1.5">
            {rader.map((oppgave) => (
              <li key={oppgave.id}>
                <Arkivrad oppgave={oppgave as Oppgave & { fullført: string }} nå={nå!} gjenopprett={gjenopprett} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
