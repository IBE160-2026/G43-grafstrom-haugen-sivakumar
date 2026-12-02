"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef } from "react";
import { Hendelsesdetalj } from "@/components/hendelsesdetalj";
import { Oppgavedetalj } from "@/components/oppgavedetalj";
import { nyOverskrift, type Nymodus } from "@/components/nymodus";
import { Nyskjema } from "@/components/oppgaveskjema";
import type { Omfang } from "@/kjerne/hendelser";
import type { Hendelse, Oppgave } from "@/kjerne/skjema";
import { medParameter } from "@/lib/ruter";
import { butikk, useButikk } from "@/lib/store";

/** Egen side under `lg` (opak flate, ikke på gløden), panel til høyre fra `lg`. */
export const PANEL =
  "-mx-margin-mobile -mt-3 bg-surface-base px-margin-mobile pt-3 pb-6 md:-mx-margin-desktop md:-mt-6 md:px-margin-desktop md:pt-6 lg:sticky lg:top-6 lg:m-0 lg:w-panel lg:shrink-0 lg:rounded-lg lg:border lg:border-border-hairline lg:bg-surface-raised lg:p-4";

/** Den flytende knappen «+ Ny oppgave» under `lg` (`fab`), på Oppgaver og i Kalender (5.6). */
export const FAB =
  "fixed right-margin-mobile bottom-[calc(3.5rem+env(safe-area-inset-bottom)+1rem)] z-10 flex min-h-14 items-center gap-1 rounded-full bg-accent px-5 text-body font-medium text-text-on-pastel shadow-fab md:right-margin-desktop md:bottom-6 lg:hidden";

export type Detaljpanel = {
  /** Oppgaven i detaljen, eller `null`. */
  oppgave: Oppgave | null;
  /** Hendelsen i detaljen, eller `null`. */
  hendelse: Hendelse | null;
  lukkDetalj: () => void;
  fullførFraDetalj: (id: string) => void;
  slettFraDetalj: (id: string) => void;
  /** Med omfanget fra valget i en serie (5.7). Standard «Bare denne». */
  slettHendelseFraDetalj: (id: string, omfang?: Omfang) => void;
};

/**
 * Detaljene over en side (AD-15): oppgavedetaljen på `?oppgave=<id>` (1.7)
 * og hendelsesdetaljen på `?hendelse=<id>` (5.5), på Oppgaver (`/`) og i
 * Kalender (5.6, beslutning 1B). `rute` er adressen lukking går tilbake til
 * når detaljen ikke ble åpnet fra et kort på siden (da går lukking tilbake i
 * historikken). `?ny=` vinner over `?hendelse=`, og `?hendelse=` over `?oppgave=`.
 */
export function useDetaljpanel({
  ny,
  oppgaveId,
  hendelseId,
  rute,
}: {
  ny: boolean;
  oppgaveId: string | null;
  hendelseId: string | null;
  rute: string;
}): Detaljpanel {
  const router = useRouter();
  const hendelse = useButikk((s) =>
    ny || hendelseId === null ? null : (s.dokument?.hendelser.find((h) => h.id === hendelseId) ?? null),
  );
  const oppgave = useButikk((s) =>
    ny || hendelseId !== null || oppgaveId === null
      ? null
      : (s.dokument?.oppgaver.find((o) => o.id === oppgaveId) ?? null),
  );
  const klar = useButikk((s) => s.status === "klar" && s.dokument !== null);
  const detaljId = oppgave?.id ?? null;
  const hendelseDetaljId = hendelse?.id ?? null;
  const detaljFullført = oppgave !== null && oppgave.fullført !== null;

  // Oppgaven eller hendelsen som er slettet fra detaljen (2.4, 5.5). Detaljen
  // er alt på vei til å lukkes, så `ukjent` skal ikke erstatte adressen i tillegg.
  const slettet = useRef<string | null>(null);

  // Ukjent id (eller slettet i en annen fane): siden uten detalj, uten feilmelding.
  const åpenId = ny ? null : (hendelseId ?? oppgaveId);
  const ukjent = åpenId !== null && klar && (hendelseId !== null ? hendelse === null : oppgave === null);
  useEffect(() => {
    if (slettet.current !== null && åpenId !== slettet.current) slettet.current = null;
    if (ukjent && slettet.current !== åpenId) router.replace(rute, { scroll: false });
  }, [ukjent, åpenId, router, rute]);

  /** Tilbake i historikken når et kort åpnet detaljen, ellers erstatt med `rute`. */
  const lukkDetalj = useCallback(() => {
    if (butikk.getState().visning.åpnetFraListe) router.back();
    else router.replace(rute, { scroll: false });
  }, [router, rute]);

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
   * *Slett*. Fokus etterpå bestemmer siden.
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

  /**
   * *Slett* bekreftet i hendelsesdetaljen (5.5): som `slettFraDetalj`, med
   * `slettHendelse` og omfanget fra valget i en serie (5.7).
   */
  const slettHendelseFraDetalj = useCallback(
    (id: string, omfang: Omfang = "denne") => {
      if (butikk.getState().skrivingSperret) return;
      slettet.current = id;
      lukkDetalj();
      butikk.getState().slettHendelse(id, omfang);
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

  // Når detaljene er lukket, gjelder ikke lenger flagget fra kortet.
  useEffect(() => {
    if (detaljId === null) lukker.current = null;
    if (detaljId === null && hendelseDetaljId === null) butikk.getState().settÅpnetFraListe(false);
  }, [detaljId, hendelseDetaljId]);

  // Flagget gjelder bare så lenge siden står: kommer studenten tilbake
  // til detaljen fra en annen side, skal ikke lukking gå tilbake dit.
  useEffect(() => () => butikk.getState().settÅpnetFraListe(false), []);

  return { oppgave, hendelse, lukkDetalj, fullførFraDetalj, slettFraDetalj, slettHendelseFraDetalj };
}

/**
 * Panelet med skjemaet Ny, hendelsesdetaljen eller oppgavedetaljen, eller
 * `null` når ingenting er åpent. `rute` er siden skjemaet går tilbake til,
 * og `dag` er dagen Kalender har fylt ut i utkastene (5.6).
 *
 * `endreOkt` (6.8, beslutning 2A) er en engangsbestilling av *Endre tid* på
 * en økt i oppgavedetaljen, ikke tilstand. `key` forblir `oppgave.id`, så
 * parameteren aldri laster detaljen på nytt (et åpent Endre-skjema eller en
 * slettedialog går ikke tapt). Når detaljen har lest bestillingen, fjernes
 * `endreOkt` fra adressen med `router.replace` til `?oppgave=<id>` uten ny
 * historikkoppføring. Da endrer et nytt klikk på samme *Endre tid* alltid
 * adressen, og omlasting eller tilbake åpner ikke skjemaet igjen.
 *
 * `nyTid` (6.9, beslutning 1A) er en engangsbestilling av *Foreslå ny tid* på
 * samme måte: detaljen sender kallet, og `nyTid` fjernes fra adressen, så
 * omlasting eller tilbake ikke sender et nytt kall.
 */
export function Detaljpanelet({
  nymodus,
  skjemanøkkel = 0,
  panel,
  rute,
  dag,
  endreOkt = null,
  nyTid = null,
  className = PANEL,
}: {
  nymodus: Nymodus | null;
  skjemanøkkel?: number;
  panel: Detaljpanel;
  rute: string;
  dag?: string;
  endreOkt?: string | null;
  nyTid?: string | null;
  className?: string;
}) {
  const router = useRouter();
  const { hendelse, oppgave } = panel;
  // Detaljen har lest bestillingen i samme rendering (barnas rendering og
  // effekter kommer før denne), så adressen kan ryddes.
  const bestilt = endreOkt !== null || nyTid !== null;
  const ryddId = nymodus === null && hendelse === null && bestilt ? (oppgave?.id ?? null) : null;
  useEffect(() => {
    if (ryddId !== null) router.replace(medParameter(rute, "oppgave", ryddId), { scroll: false });
  }, [ryddId, endreOkt, nyTid, router, rute]);
  if (nymodus !== null) {
    return (
      <section aria-label={nyOverskrift(nymodus)} className={className}>
        <Nyskjema key={skjemanøkkel} modus={nymodus} rute={rute} dag={dag} />
      </section>
    );
  }
  if (hendelse) {
    return (
      <section aria-label="Hendelse" className={className}>
        <Hendelsesdetalj
          key={hendelse.id}
          hendelse={hendelse}
          vedLukk={panel.lukkDetalj}
          vedSlett={panel.slettHendelseFraDetalj}
        />
      </section>
    );
  }
  if (oppgave) {
    return (
      <section aria-label="Oppgave" className={className}>
        <Oppgavedetalj
          key={oppgave.id}
          oppgave={oppgave}
          endreOkt={endreOkt}
          nyTid={nyTid}
          vedLukk={panel.lukkDetalj}
          vedFullfør={panel.fullførFraDetalj}
          vedSlett={panel.slettFraDetalj}
        />
      </section>
    );
  }
  return null;
}
