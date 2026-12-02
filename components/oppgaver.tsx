"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Detaljpanelet, FAB, useDetaljpanel } from "@/components/detaljpanel";
import { Hilsen } from "@/components/hilsen";
import { useKiPåminnelse } from "@/components/ki-paminnelse";
import { Oppgaveliste } from "@/components/oppgaveliste";
import type { Nymodus } from "@/components/nymodus";
import { TOMT_UTKAST } from "@/kjerne/oppgave";
import { butikk } from "@/lib/store";

const NY_OPPGAVE = "/?ny=oppgave";

/** Om fokus står i et felt der «N» skal skrives som tekst. */
function iFelt(mål: EventTarget | null): boolean {
  if (!(mål instanceof HTMLElement)) return false;
  return mål.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(mål.tagName);
}

/**
 * Oppgaver med skjemaet Ny på `?ny=oppgave` (1.6) eller `?ny=hendelse` (5.3)
 * og detaljen på `?oppgave=<id>` (1.7) eller `?hendelse=<id>` (5.5) (AD-15, UX-DR9/10/13). Under `lg` er skjemaet og
 * detaljen en egen side, og lista har den flytende knappen. Fra `lg` står
 * lista med skrivefeltet til venstre og skjemaet eller detaljen i panelet
 * til høyre. Oppsettet styres bare med CSS-brytepunkt. Detaljene og
 * lukkingen deler Oppgaver med Kalender (`useDetaljpanel`, 5.6).
 */
export function Oppgaver({
  ny: nymodus,
  oppgaveId,
  hendelseId = null,
  endreOkt = null,
  nyTid = null,
}: {
  ny: Nymodus | null;
  oppgaveId: string | null;
  hendelseId?: string | null;
  /** Økta der *Endre tid* starter åpent i detaljen (6.8), fra `?endreOkt=`. */
  endreOkt?: string | null;
  /** Økta der *Foreslå ny tid* sendes når detaljen åpnes (6.9), fra `?nyTid=`. */
  nyTid?: string | null;
}) {
  const router = useRouter();
  const ny = nymodus !== null;
  const skrivefelt = useRef<HTMLInputElement>(null);
  const knapp = useRef<HTMLAnchorElement>(null);
  const [skjemanøkkel, settSkjemanøkkel] = useState(0);

  const panel = useDetaljpanel({ ny, oppgaveId, hendelseId, rute: "/" });
  const { oppgave, hendelse } = panel;
  // Under skrivefeltet på PC: en ny oppgave er aldri låst før skjemaet åpnes (3.5).
  const påminnelse = useKiPåminnelse(false);
  const påminnelseId = useId();
  const detaljId = oppgave?.id ?? null;
  const hendelseDetaljId = hendelse?.id ?? null;
  const detaljÅpen = detaljId !== null || hendelseDetaljId !== null;
  const panelÅpent = ny || detaljÅpen;

  // Når skjemaet eller detaljen lukkes (Lagre, tilbakepil, Esc eller
  // nettleserens tilbake), går fokus til kortet som var åpent, ellers til
  // skrivefeltet fra `lg` eller den flytende knappen under. Står et nytt
  // panel åpent, har det selv tatt fokus.
  const forrige = useRef({ ny, detaljId, hendelseDetaljId });
  useEffect(() => {
    const før = forrige.current;
    forrige.current = { ny, detaljId, hendelseDetaljId };
    if (ny || detaljId !== null || hendelseDetaljId !== null) return;
    if (!før.ny && før.detaljId === null && før.hendelseDetaljId === null) return;
    // Avhukingen i lista har alt flyttet fokus til ringen på neste kort.
    if (document.activeElement instanceof HTMLElement && document.activeElement.matches("[data-ring-id], [data-okt-ring]")) return;
    if (før.detaljId !== null) {
      const kort = document.querySelector<HTMLElement>(`a[data-oppgave-id="${CSS.escape(før.detaljId)}"]`);
      kort?.focus();
      // Kortet kan mangle (slettet, filtrert bort) eller ligge i en sammenfelt gruppe.
      if (kort && document.activeElement === kort) return;
    }
    if (før.hendelseDetaljId !== null) {
      const rad = document.querySelector<HTMLElement>(`[data-hendelse-id="${CSS.escape(før.hendelseDetaljId)}"] a`);
      rad?.focus();
      if (rad && document.activeElement === rad) return;
    }
    skrivefelt.current?.focus();
    if (document.activeElement !== skrivefelt.current) knapp.current?.focus();
  }, [ny, detaljId, hendelseDetaljId]);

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
    if (ny) {
      settSkjemanøkkel((n) => n + 1);
      // Fra «Ny hendelse»: skrivefeltet lager alltid en oppgave.
      if (nymodus === "hendelse") router.replace(NY_OPPGAVE);
    }
    // Fra en detalj erstattes adressen, så tilbake etter Lagre/Esc ikke åpner den igjen.
    else if (detaljÅpen) router.replace(NY_OPPGAVE);
    else router.push(NY_OPPGAVE);
  }

  return (
    <div className="lg:flex lg:items-start lg:gap-6">
      <div className={panelÅpent ? "hidden min-w-0 lg:block lg:flex-1" : "min-w-0 md:pb-20 lg:flex-1 lg:pb-0"}>
        <Hilsen />
        <input
          ref={skrivefelt}
          data-skrivefelt
          type="text"
          aria-label="Ny oppgave"
          aria-describedby={påminnelse ? påminnelseId : undefined}
          autoComplete="off"
          enterKeyHint="go"
          placeholder="+ Ny oppgave … skriv med egne ord"
          onKeyDown={vedSkrivefeltTast}
          className="mt-4 hidden min-h-11 w-full rounded-md border border-border-input bg-surface-raised px-3 py-2 text-body text-text-primary placeholder:text-text-muted lg:block"
        />
        {påminnelse && (
          <p id={påminnelseId} data-ki-paminnelse data-skrivefelt-paminnelse className="mt-1 hidden text-meta text-text-on-glow lg:block">
            {påminnelse}
          </p>
        )}
        <Oppgaveliste valgt={detaljId} valgtHendelse={hendelseDetaljId} erstatt={panelÅpent} />
      </div>

      {panelÅpent ? (
        <Detaljpanelet nymodus={nymodus} skjemanøkkel={skjemanøkkel} panel={panel} rute="/" endreOkt={endreOkt} nyTid={nyTid} />
      ) : (
        <Link
          ref={knapp}
          data-ny-knapp
          href={NY_OPPGAVE}
          className={FAB}
        >
          <span aria-hidden="true">+</span> Ny oppgave
        </Link>
      )}
    </div>
  );
}
