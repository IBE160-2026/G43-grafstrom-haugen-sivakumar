"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Hendelsesdetalj } from "@/components/hendelsesdetalj";
import { Hilsen } from "@/components/hilsen";
import { useKiPåminnelse } from "@/components/ki-paminnelse";
import { Oppgavedetalj } from "@/components/oppgavedetalj";
import { Oppgaveliste } from "@/components/oppgaveliste";
import { nyOverskrift, type Nymodus } from "@/components/nymodus";
import { Nyskjema } from "@/components/oppgaveskjema";
import { TOMT_UTKAST } from "@/kjerne/oppgave";
import { butikk, useButikk } from "@/lib/store";

const NY_OPPGAVE = "/?ny=oppgave";

/** Egen side under `lg` (opak flate, ikke på gløden), panel til høyre fra `lg`. */
const PANEL =
  "-mx-margin-mobile -mt-3 bg-surface-base px-margin-mobile pt-3 pb-6 md:-mx-margin-desktop md:-mt-6 md:px-margin-desktop md:pt-6 lg:sticky lg:top-6 lg:m-0 lg:w-panel lg:shrink-0 lg:rounded-lg lg:border lg:border-border-hairline lg:bg-surface-raised lg:p-4";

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
 * til høyre. Oppsettet styres bare med CSS-brytepunkt.
 */
export function Oppgaver({
  ny: nymodus,
  oppgaveId,
  hendelseId = null,
}: {
  ny: Nymodus | null;
  oppgaveId: string | null;
  hendelseId?: string | null;
}) {
  const router = useRouter();
  const ny = nymodus !== null;
  const skrivefelt = useRef<HTMLInputElement>(null);
  const knapp = useRef<HTMLAnchorElement>(null);
  const [skjemanøkkel, settSkjemanøkkel] = useState(0);

  // `?ny=` vinner over `?hendelse=`, og `?hendelse=` over `?oppgave=`.
  const hendelse = useButikk((s) =>
    ny || hendelseId === null ? null : (s.dokument?.hendelser.find((h) => h.id === hendelseId) ?? null),
  );
  const oppgave = useButikk((s) =>
    ny || hendelseId !== null || oppgaveId === null
      ? null
      : (s.dokument?.oppgaver.find((o) => o.id === oppgaveId) ?? null),
  );
  const klar = useButikk((s) => s.status === "klar" && s.dokument !== null);
  // Under skrivefeltet på PC: en ny oppgave er aldri låst før skjemaet åpnes (3.5).
  const påminnelse = useKiPåminnelse(false);
  const påminnelseId = useId();
  const detaljId = oppgave?.id ?? null;
  const hendelseDetaljId = hendelse?.id ?? null;
  const detaljFullført = oppgave !== null && oppgave.fullført !== null;
  const detaljÅpen = detaljId !== null || hendelseDetaljId !== null;
  const panelÅpent = ny || detaljÅpen;

  // Oppgaven eller hendelsen som er slettet fra detaljen (2.4, 5.5). Detaljen
  // er alt på vei til å lukkes, så `ukjent` skal ikke erstatte adressen i tillegg.
  const slettet = useRef<string | null>(null);

  // Ukjent id (eller slettet i en annen fane): lista uten detalj, uten feilmelding.
  const åpenId = ny ? null : (hendelseId ?? oppgaveId);
  const ukjent = åpenId !== null && klar && (hendelseId !== null ? hendelse === null : oppgave === null);
  useEffect(() => {
    if (slettet.current !== null && åpenId !== slettet.current) slettet.current = null;
    if (ukjent && slettet.current !== åpenId) router.replace("/", { scroll: false });
  }, [ukjent, åpenId, router]);

  /** Tilbake i historikken når et kort åpnet detaljen, ellers erstatt med `/`. */
  const lukkDetalj = useCallback(() => {
    if (butikk.getState().visning.åpnetFraListe) router.back();
    else router.replace("/", { scroll: false });
  }, [router]);

  // Detaljen som lukkes fordi oppgaven er fullført (2.2), så den bare lukkes én gang.
  const lukker = useRef<string | null>(null);

  /** *Fullfør* i detaljen: lukker detaljen først, så `fullfør`. */
  const fullførFraDetalj = useCallback(
    (id: string) => {
      if (butikk.getState().skrivingSperret) return;
      lukker.current = id;
      lukkDetalj();
      butikk.getState().fullfør(id);
    },
    [lukkDetalj],
  );

  /**
   * *Slett* bekreftet i detaljen (2.4): lukker detaljen først, så
   * `slettOppgave`. Med sperret skriving skjer ingenting, og fokus står på
   * *Slett*. Fokus etterpå følger effekten under: kortet mangler, så
   * skrivefeltet fra `lg`, ellers knappen «Ny oppgave».
   */
  const slettFraDetalj = useCallback(
    (id: string) => {
      if (butikk.getState().skrivingSperret) return;
      slettet.current = id;
      lukkDetalj();
      butikk.getState().slettOppgave(id);
    },
    [lukkDetalj],
  );

  /** *Slett* bekreftet i hendelsesdetaljen (5.5): som `slettFraDetalj`, med `slettHendelse`. */
  const slettHendelseFraDetalj = useCallback(
    (id: string) => {
      if (butikk.getState().skrivingSperret) return;
      slettet.current = id;
      lukkDetalj();
      butikk.getState().slettHendelse(id);
    },
    [lukkDetalj],
  );

  // Fullføres oppgaven i detaljen et annet sted (ringen i lista, en annen
  // fane), lukkes detaljen. Bare ved overgangen fra aktiv til fullført for
  // samme oppgave: en detalj som åpnes for en alt fullført oppgave, står.
  const forrigeDetalj = useRef<{ id: string | null; fullført: boolean }>({ id: null, fullført: false });
  useEffect(() => {
    const før = forrigeDetalj.current;
    forrigeDetalj.current = { id: detaljId, fullført: detaljFullført };
    if (detaljId === null || før.id !== detaljId || før.fullført || !detaljFullført) return;
    if (lukker.current === detaljId) return;
    lukker.current = detaljId;
    lukkDetalj();
  }, [detaljFullført, detaljId, lukkDetalj]);

  // Når skjemaet eller detaljen lukkes (Lagre, tilbakepil, Esc eller
  // nettleserens tilbake), går fokus til kortet som var åpent, ellers til
  // skrivefeltet fra `lg` eller den flytende knappen under. Står et nytt
  // panel åpent, har det selv tatt fokus.
  const forrige = useRef({ ny, detaljId, hendelseDetaljId });
  useEffect(() => {
    const før = forrige.current;
    forrige.current = { ny, detaljId, hendelseDetaljId };
    if (detaljId === null) lukker.current = null;
    if (detaljId === null && hendelseDetaljId === null) butikk.getState().settÅpnetFraListe(false);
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

  // Flagget gjelder bare så lenge Oppgaver står: kommer studenten tilbake
  // til detaljen fra en annen side, skal ikke lukking gå tilbake dit.
  useEffect(() => () => butikk.getState().settÅpnetFraListe(false), []);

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

      {nymodus !== null ? (
        <section aria-label={nyOverskrift(nymodus)} className={PANEL}>
          <Nyskjema key={skjemanøkkel} modus={nymodus} />
        </section>
      ) : hendelse ? (
        <section aria-label="Hendelse" className={PANEL}>
          <Hendelsesdetalj
            key={hendelse.id}
            hendelse={hendelse}
            vedLukk={lukkDetalj}
            vedSlett={slettHendelseFraDetalj}
          />
        </section>
      ) : oppgave ? (
        <section aria-label="Oppgave" className={PANEL}>
          <Oppgavedetalj
            key={oppgave.id}
            oppgave={oppgave}
            vedLukk={lukkDetalj}
            vedFullfør={fullførFraDetalj}
            vedSlett={slettFraDetalj}
          />
        </section>
      ) : (
        <Link
          ref={knapp}
          data-ny-knapp
          href={NY_OPPGAVE}
          className="fixed right-margin-mobile bottom-[calc(3.5rem+env(safe-area-inset-bottom)+1rem)] z-10 flex min-h-14 items-center gap-1 rounded-full bg-accent px-5 text-body font-medium text-text-on-pastel shadow-fab md:right-margin-desktop md:bottom-6 lg:hidden"
        >
          <span aria-hidden="true">+</span> Ny oppgave
        </Link>
      )}
    </div>
  );
}
