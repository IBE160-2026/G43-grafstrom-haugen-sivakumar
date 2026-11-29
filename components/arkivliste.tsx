"use client";

import { useEffect, useMemo, useState } from "react";
import { Arkivrad } from "@/components/arkivrad";
import { Slettedialog } from "@/components/bekreftelsesdialog";
import { fokuser } from "@/components/fokus";
import { TOMT_ARKIV, arkivet } from "@/kjerne/arkiv";
import { antallØkter, slettebekreftelse } from "@/kjerne/oppgave";
import type { Oppgave } from "@/kjerne/skjema";
import { butikk, useButikk } from "@/lib/store";

const GJENOPPRETTET = "Gjenopprettet";
const SLETTET = "Slettet";
/** Tiden mellom tømt og ny tekst i live-regionen, så samme tekst annonseres igjen. */
const NY_TEKST_MS = 50;

/** Menyknappene på arkivradene, i rekkefølgen de står. */
function menyknapper(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>("button[data-arkiv-meny]"));
}

/** Menyknappene etter raden `id`, så de før i omvendt rekkefølge: neste, ellers forrige. */
function naboer(id: string): HTMLElement[] {
  const alle = menyknapper();
  const i = alle.findIndex((k) => k.dataset.arkivMeny === id);
  return i < 0 ? [] : [...alle.slice(i + 1), ...alle.slice(0, i).reverse()];
}

/** Fokus til første nabo som fortsatt står, ellers overskriften. */
function fokuserNabo(kandidater: HTMLElement[]) {
  if (!kandidater.some((k) => k.isConnected && fokuser(k))) {
    fokuser(document.querySelector<HTMLElement>("[data-arkiv-overskrift]"));
  }
}

/**
 * Lista på Arkiv (FR-29–34): fullførte oppgaver som ikke er utløpt, sist
 * fullført øverst, regnet av kjernen fra dokumentet og `nå`. Lista ligger på
 * `bg-surface-base`, så `warn` aldri står på gløden. *Gjenopprett* og
 * *Slett nå* (etter bekreftelse) annonseres i en live-region som alltid
 * står i DOM-en, og fokus går til neste rads menyknapp, ellers forrige,
 * ellers overskriften. Det finnes én slettedialog for hele lista; den
 * lukkes hvis den valgte oppgaven forsvinner (annen fane, `vedlikehold`).
 */
export function Arkivliste() {
  const oppgaver = useButikk((s) => s.dokument?.oppgaver ?? null);
  const nå = useButikk((s) => s.nå);
  // Teller opp for hver annonsering, så teksten settes på nytt også to ganger på rad.
  const [annonse, settAnnonse] = useState<{ tekst: string; nr: number } | null>(null);
  const [melding, settMelding] = useState("");
  const [valgt, settValgt] = useState<string | null>(null);

  const rader = useMemo(() => (oppgaver && nå ? arkivet(oppgaver, nå) : null), [oppgaver, nå]);
  // Forsvinner den valgte oppgaven (annen fane, `vedlikehold`), blir `åpen`
  // false. Dialogen lukkes da, og `vedLukk` glemmer valget.
  const valgtFinnes = valgt !== null && (rader?.some((o) => o.id === valgt) ?? false);
  const antall = useButikk((s) => (valgt !== null && s.dokument ? antallØkter(s.dokument, valgt) : 0));
  const bekreftelse = slettebekreftelse(antall);

  useEffect(() => {
    if (annonse === null) return;
    const t = setTimeout(() => settMelding(annonse.tekst), NY_TEKST_MS);
    return () => clearTimeout(t);
  }, [annonse]);

  function annonser(tekst: string) {
    settMelding("");
    settAnnonse((a) => ({ tekst, nr: (a?.nr ?? 0) + 1 }));
  }

  function gjenopprett(id: string) {
    const kandidater = naboer(id);
    if (!butikk.getState().gjenopprett(id)) return;
    annonser(GJENOPPRETTET);
    fokuserNabo(kandidater);
  }

  /** *Slett* i dialogen. Med sperret skriving står fokus på menyknappen. */
  function slett() {
    if (valgt === null) return;
    const kandidater = naboer(valgt);
    if (!butikk.getState().slettOppgave(valgt)) return;
    annonser(SLETTET);
    fokuserNabo(kandidater);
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
                <Arkivrad
                  oppgave={oppgave as Oppgave & { fullført: string }}
                  nå={nå!}
                  gjenopprett={gjenopprett}
                  slett={settValgt}
                />
              </li>
            ))}
          </ul>
        </div>
      )}
      <Slettedialog
        åpen={valgtFinnes}
        tittel={bekreftelse.tittel}
        tekst={bekreftelse.tekst}
        vedSlett={slett}
        vedLukk={() => settValgt(null)}
      />
    </>
  );
}
