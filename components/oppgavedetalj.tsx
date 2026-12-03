"use client";

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { Slettedialog } from "@/components/bekreftelsesdialog";
import { HakeIkon, LåsIkon, PilVenstreIkon } from "@/components/ikoner";
import { KiBoks } from "@/components/ki-boks";
import { fokuser } from "@/components/fokus";
import { Meny } from "@/components/meny";
import { ENDRE_TID, Oktmerke } from "@/components/oktmerke";
import { Oktskjema } from "@/components/oktskjema";
import { FARE, PRIMÆR, PRIMÆR_LITEN, SEKUNDÆR, SEKUNDÆR_LITEN } from "@/components/knappestil";
import { EndreOppgaveskjema } from "@/components/oppgaveskjema";
import { visTid } from "@/kjerne/hendelser";
import { øktradtekst } from "@/kjerne/ki-forslag";
import { visForeslåNyTid } from "@/kjerne/ny-tid";
import { oppgavensØkter } from "@/kjerne/okt-liste";
import { øktmerker } from "@/kjerne/okt-merker";
import { utkastFraØkt } from "@/kjerne/okt-utkast";
import { antallUferdigeØkter, antallØkter, slettebekreftelse } from "@/kjerne/oppgave";
import type { Feltnavn } from "@/kjerne/reserve";
import type { Hendelse, Oppgave } from "@/kjerne/skjema";
import { fristTekst } from "@/kjerne/smarte-lister";
import {
  FULLFØR_MED_ØKTER,
  KI_BOKS,
  NY_TID,
  SLETT_ØKT,
  ØKTER,
  fullførMedØkter,
  nyTidTekst,
  øktMenyNavn,
} from "@/kjerne/tekster";
import { butikk, useButikk } from "@/lib/store";

/**
 * Oppgavedetaljen på `/?oppgave=<id>` (FR-6, FR-23, UX-DR13/26): egen side
 * under `lg`, panel fra `lg`. Rendres med `key={id}`, så et annet kort gir en
 * ny detalj og forkaster det som står i Endre. *Endre* åpner skjemaet i
 * samme flate, som lokal tilstand og ikke som egen adresse (AD-15). Det
 * gjør også *Endre* på en rad i KI-boksen (4.6), med fokus på feltet.
 *
 * Esc lytter på dokumentet og lukker detaljen bare når Endre og ingen
 * dialog er åpen, så én Esc aldri lukker både Endre og detaljen, eller både
 * slettedialogen og detaljen.
 *
 * `endreOkt` (6.8, beslutning 2A) er en engangsbestilling: hver ny, gyldig
 * verdi åpner *Endre tid* på den økta, både når detaljen åpnes og når den
 * alt står åpen. Når adressen ryddes (`endreOkt` blir `null`), skjer
 * ingenting, så skjemaet står og fokus blir der det er. En ukjent økt, en
 * økt på en annen oppgave, en avhuket økt eller en fullført oppgave
 * ignoreres stille, og det gjør også en bestilling mens Endre står åpent
 * (utkastet der skal ikke gå tapt).
 *
 * `nyTid` (6.9, beslutning 1A) er en engangsbestilling av *Foreslå ny tid*
 * fra et øktkort: hver ny verdi på en uavhuket økt på denne, aktive oppgaven
 * sender kallet én gang (`foreslåNyTid`), og svaret vises i detaljen. Er
 * økta ukjent, avhuket eller uten merke, eller viser knappen seg ikke av
 * andre grunner, sendes ingenting, og detaljen åpnes som vanlig.
 *
 * Forslag og meldinger fra *Foreslå ny tid* ligger bare i minnet og glemmes
 * når en detalj åpnes (beslutning 2), så de er borte etter at detaljen er
 * lukket.
 */
export function Oppgavedetalj({
  oppgave,
  endreOkt = null,
  nyTid = null,
  vedLukk,
  vedFullfør,
  vedSlett,
}: {
  oppgave: Oppgave;
  endreOkt?: string | null;
  /** Økta der *Foreslå ny tid* sendes når detaljen åpnes (6.9), fra `?nyTid=`. */
  nyTid?: string | null;
  vedLukk: () => void;
  /**
   * *Fullfør* (2.2): lukker detaljen og huker av oppgaven. Med uferdige
   * økter kalles den først når studenten har svart *Fullfør* i dialogen (6.3).
   */
  vedFullfør: (id: string) => void;
  /** *Slett* bekreftet i dialogen (2.4): lukker detaljen og sletter oppgaven med øktene. */
  vedSlett: (id: string) => void;
}) {
  /** `null`: visningen. Ellers Endre, med feltet fra KI-boksen når det ble åpnet derfra. */
  const [endrer, settEndrer] = useState<{ forslagsfelt?: Feltnavn } | null>(null);
  /** Om `id` er en uavhuket økt på denne, aktive oppgaven. */
  function gyldig(id: string | null): id is string {
    if (id === null || oppgave.fullført !== null) return false;
    const økt = butikk.getState().dokument?.økter.find((ø) => ø.id === id);
    return økt !== undefined && økt.oppgaveId === oppgave.id && økt.avhuket === null;
  }
  // Den siste bestillingen fra `?endreOkt=`. Et nytt objekt per bestilling,
  // så samme økt to ganger åpner skjemaet igjen. Glemmes når Endre åpnes,
  // så visningen etter Endre ikke åpner skjemaet på nytt.
  const [bestilling, settBestilling] = useState<Bestilling | null>(() =>
    gyldig(endreOkt) ? { økt: endreOkt } : null,
  );
  // Juster tilstand når prop endres: bare en ny, ikke-tom verdi er en bestilling.
  const [forrigeEndreOkt, settForrigeEndreOkt] = useState(endreOkt);
  if (endreOkt !== forrigeEndreOkt) {
    settForrigeEndreOkt(endreOkt);
    if (endrer === null && gyldig(endreOkt)) settBestilling({ økt: endreOkt });
  }
  // Den siste bestillingen fra `?nyTid=` (6.9), som `endreOkt`.
  const [nyTidBestilling, settNyTidBestilling] = useState<Bestilling | null>(() =>
    gyldig(nyTid) ? { økt: nyTid } : null,
  );
  const [forrigeNyTid, settForrigeNyTid] = useState(nyTid);
  if (nyTid !== forrigeNyTid) {
    settForrigeNyTid(nyTid);
    if (endrer === null && gyldig(nyTid)) settNyTidBestilling({ økt: nyTid });
  }

  // Detaljen er åpnet: forslag og meldinger fra en tidligere detalj glemmes
  // (6.9, beslutning 2). Refen holder dette til én gang per detalj, også når
  // StrictMode kjører effekten to ganger. Står før kallet under, så et kall
  // fra `?nyTid=` ikke glemmes med en gang.
  const glemt = useRef(false);
  useEffect(() => {
    if (glemt.current) return;
    glemt.current = true;
    butikk.getState().glemNyTid();
  }, []);

  // Hver bestilling sender kallet én gang. `foreslåNyTid` sjekker merke, KI og frist.
  const sendt = useRef<Bestilling | null>(null);
  useEffect(() => {
    if (nyTidBestilling === null || sendt.current === nyTidBestilling) return;
    sendt.current = nyTidBestilling;
    butikk.getState().foreslåNyTid(nyTidBestilling.økt);
  }, [nyTidBestilling]);

  useEffect(() => {
    if (endrer) return;
    function vedTast(e: KeyboardEvent) {
      // Skjemaet kaller `preventDefault` når det selv tar Esc.
      if (e.key !== "Escape" || e.defaultPrevented || e.isComposing) return;
      if (document.querySelector("dialog[open]")) return;
      e.preventDefault();
      vedLukk();
    }
    document.addEventListener("keydown", vedTast);
    return () => document.removeEventListener("keydown", vedTast);
  }, [endrer, vedLukk]);

  if (endrer)
    return (
      <EndreOppgaveskjema
        oppgave={oppgave}
        forslagsfelt={endrer.forslagsfelt}
        vedLukk={() => settEndrer(null)}
      />
    );
  return (
    <Visning
      oppgave={oppgave}
      bestilling={bestilling}
      vedLukk={vedLukk}
      vedEndre={(forslagsfelt) => {
        settBestilling(null);
        settEndrer({ forslagsfelt });
      }}
      vedFullfør={() => vedFullfør(oppgave.id)}
      vedSlett={() => vedSlett(oppgave.id)}
    />
  );
}

/** Tomt felt: «–» for øyet og «ingen» for skjermlesere. */
function Tomt() {
  return (
    <>
      <span aria-hidden="true">–</span>
      <span className="sr-only">ingen</span>
    </>
  );
}

/** Et felt i detaljen: navnet i `dt`, verdien i `dd`. Gjenbrukes av hendelsesdetaljen (5.5). */
export function Felt({ navn, children }: { navn: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-meta text-text-muted">{navn}</dt>
      <dd className="mt-0.5 text-body break-words whitespace-pre-line text-text-primary">{children}</dd>
    </div>
  );
}

/** En bestilling på økta `økt`: *Endre tid* fra `?endreOkt=` (6.8) eller *Foreslå ny tid* fra `?nyTid=` (6.9). */
type Bestilling = { økt: string };

function Visning({
  oppgave,
  bestilling,
  vedLukk,
  vedEndre,
  vedFullfør,
  vedSlett,
}: {
  oppgave: Oppgave;
  /** Siste bestilling av *Endre tid* fra `?endreOkt=` (6.8), eller `null`. */
  bestilling: Bestilling | null;
  vedLukk: () => void;
  vedEndre: (forslagsfelt?: Feltnavn) => void;
  vedFullfør: () => void;
  vedSlett: () => void;
}) {
  const nå = useButikk((s) => s.nå);
  const økter = useButikk((s) => (s.dokument ? antallØkter(s.dokument, oppgave.id) : 0));
  const [bekrefter, settBekrefter] = useState(false);
  const bekreftelse = slettebekreftelse(økter);
  /**
   * Dialogen før *Fullfør* (6.3): antall uferdige økter og et løpenummer, eller
   * `null` når den er lukket. Hver åpning er en ny dialog (`key`), så en sen
   * `close` fra forrige åpning ikke lukker den nye.
   */
  const [spør, settSpør] = useState<{ antall: number; nr: number } | null>(null);
  const åpninger = useRef(0);

  /** *Fullfør*: spør først når oppgaven har uferdige økter (6.3), før detaljen lukkes. */
  function fullfør() {
    const { dokument, skrivingSperret } = butikk.getState();
    const uferdige = dokument && !skrivingSperret ? antallUferdigeØkter(dokument, oppgave.id) : 0;
    if (uferdige > 0) settSpør({ antall: uferdige, nr: ++åpninger.current });
    else vedFullfør();
  }
  const tittel = useRef<HTMLHeadingElement>(null);

  // Tittelen får fokus når detaljen åpnes, og når Endre lukkes. Står
  // *Endre tid* åpent fra start (6.8), har skjemaet alt tatt fokus. Bare
  // verdien ved montering teller: senere bestillinger flytter ikke fokus hit.
  const [startetMedSkjema] = useState(bestilling !== null);
  useEffect(() => {
    if (!startetMedSkjema) tittel.current?.focus();
  }, [startetMedSkjema]);

  return (
    <div>
      <div className="flex items-start gap-2">
        <button
          type="button"
          aria-label="Tilbake"
          onClick={vedLukk}
          className="-ml-2.5 flex size-11 shrink-0 items-center justify-center rounded-full text-text-primary"
        >
          <PilVenstreIkon className="size-6" />
        </button>
        <h1 ref={tittel} tabIndex={-1} className="min-w-0 flex-1 pt-1.5 text-title break-words outline-none">
          {oppgave.tekst}
        </h1>
        <button type="button" onClick={() => vedEndre()} className={`${SEKUNDÆR} shrink-0`}>
          Endre
        </button>
      </div>

      {oppgave.skjultForKi && (
        <p className="mt-2 flex items-center gap-1.5 text-meta text-text-muted">
          <LåsIkon className="size-4 shrink-0" />
          Skjult for KI
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        {oppgave.fullført === null && (
          <button type="button" onClick={fullfør} className={`${PRIMÆR} flex items-center gap-2`}>
            <HakeIkon className="size-5" />
            Fullfør
          </button>
        )}
        <button type="button" onClick={() => settBekrefter(true)} className={FARE}>
          Slett
        </button>
      </div>
      <Slettedialog
        åpen={bekrefter}
        tittel={bekreftelse.tittel}
        tekst={bekreftelse.tekst}
        vedSlett={vedSlett}
        vedLukk={() => settBekrefter(false)}
      />
      {spør !== null && (
        <Slettedialog
          key={spør.nr}
          åpen
          {...fullførMedØkter(spør.antall)}
          bekreft={FULLFØR_MED_ØKTER.bekreft}
          bekreftStil={PRIMÆR}
          vedSlett={vedFullfør}
          vedLukk={() => settSpør((s) => (s?.nr === spør.nr ? null : s))}
        />
      )}

      <KiBoks oppgave={oppgave} vedEndre={vedEndre} vedTom={() => tittel.current?.focus()} />

      <dl className="mt-5 flex flex-col gap-4">
        <Felt navn="Frist">{oppgave.frist && nå ? fristTekst(oppgave.frist, nå) : <Tomt />}</Felt>
        <Felt navn="Prosjekt">{oppgave.prosjekt ?? <Tomt />}</Felt>
        <Felt navn="Etikett">{oppgave.etikett ?? <Tomt />}</Felt>
        <Felt navn="Prioritet">{oppgave.prioritet}</Felt>
        <Felt navn="Sammendrag">
          {oppgave.sammendrag ? (
            <span className="text-accent-ink">
              <span aria-hidden="true">✦ </span>
              {oppgave.sammendrag}
            </span>
          ) : (
            <Tomt />
          )}
        </Felt>
        <Felt navn="Notater">{oppgave.notater ?? <Tomt />}</Felt>
      </dl>

      <Oktliste oppgave={oppgave} bestilling={bestilling} />
    </div>
  );
}

const INGEN_HENDELSER: readonly Hendelse[] = [];

/**
 * Øktene i detaljen (6.1): dato og tid, sortert etter dato og start, og
 * «+ Legg til økt» (`add-session-button`) under dem på alle aktive oppgaver,
 * også med KI av og 🔒 (FR-51, FR-38). Knappen åpner skjemaet for dag og tid
 * rett under øktene; *Lagre* og *Avbryt* lukker det, og fokus går tilbake
 * til knappen.
 *
 * 6.2: på en aktiv oppgave har hver økt en «…»-meny med *Endre tid* og
 * *Slett* (FR-64). *Endre tid* åpner det samme skjemaet på raden, fylt ut
 * med øktas tid; *Lagre* og *Avbryt* gir fokus tilbake til «…»-knappen.
 * *Slett* bekreftes i slettedialogen, og fokus går så til neste økt, ellers
 * til «+ Legg til økt». Bare ett skjema står åpent om gangen. En avhuket økt
 * har strek over. n/N regnes av kjernen og lagres ikke.
 *
 * 6.8: en økt som kolliderer med en hendelse eller ligger etter fristen, har
 * merket under raden med *Endre tid*, som åpner det samme skjemaet og gir
 * fokus tilbake som i 6.2. Mens skjemaet står åpent, vises bare teksten.
 * Hver ny `bestilling` (fra `?endreOkt=`) åpner skjemaet på den økta, også
 * når lista alt står.
 *
 * 6.9: når `visForeslåNyTid` er sann, har merket også *Foreslå ny tid*.
 * Trykket sender kallet (`foreslåNyTid`), og mens det venter, står
 * «✦ Lager forslag …» i stedet for knappen (med fokus). Svaret står under
 * merket: «Ny tid: …» med *Godta* og *Endre*, eller «KI svarte ikke. Flytt
 * økta selv med Endre tid.». Begge leses opp fra statusområdet
 * (`role="status"`), også når kallet kom fra kortet. Kommer svaret mens fokus er
 * borte (ventelinjen forsvant), går fokus til *Godta*, ellers til *Endre tid*.
 * *Godta* flytter økta (`godtaNyTid`), og fokus går til «…»-knappen. *Endre*
 * åpner skjemaet utfylt med forslaget: *Lagre* flytter økta, *Avbryt* lar
 * forslaget stå og gir fokus tilbake til *Endre*. *Endre tid* glemmer
 * forslaget.
 */
function Oktliste({ oppgave, bestilling }: { oppgave: Oppgave; bestilling: Bestilling | null }) {
  const nå = useButikk((s) => s.nå);
  const alle = useButikk((s) => s.dokument?.økter ?? null);
  const hendelser = useButikk((s) => s.dokument?.hendelser ?? INGEN_HENDELSER);
  const samtykke = useButikk((s) => s.dokument?.samtykke ?? null);
  const nyTid = useButikk((s) => s.visning.nyTid);
  const økter = useMemo(() => (alle ? oppgavensØkter(alle, oppgave.id) : []), [alle, oppgave.id]);
  /**
   * `"ny"`: «+ Legg til økt» er åpent. Ellers skjemaet på økta `økt`: *Endre
   * tid*, eller *Endre* på forslaget fra *Foreslå ny tid* (`fraForslag`).
   */
  const [skjema, settSkjema] = useState<Skjema | null>(
    bestilling ? { økt: bestilling.økt, fraForslag: false } : null,
  );
  // Juster tilstand når prop endres: en ny bestilling åpner skjemaet på økta.
  const [forrigeBestilling, settForrigeBestilling] = useState(bestilling);
  if (bestilling !== forrigeBestilling) {
    settForrigeBestilling(bestilling);
    if (bestilling !== null) settSkjema({ økt: bestilling.økt, fraForslag: false });
  }
  /** Økta som står i slettedialogen. */
  const [sletter, settSletter] = useState<string | null>(null);
  const knapp = useRef<HTMLButtonElement>(null);
  const liste = useRef<HTMLUListElement>(null);
  const overskrift = useId();
  const aktiv = oppgave.fullført === null;

  // Når et svar på *Foreslå ny tid* kommer og ventelinjen med fokus er borte,
  // får *Godta* (eller *Endre tid*) fokus. Ellers flyttes ikke fokus.
  const forrigeNyTid = useRef(nyTid);
  useEffect(() => {
    const før = forrigeNyTid.current;
    forrigeNyTid.current = nyTid;
    const aktivt = document.activeElement;
    if (aktivt !== null && aktivt !== document.body) return;
    for (const [id, tilstand] of Object.entries(før)) {
      // Bare når et svar er kommet: en glemt eller forkastet venting flytter ikke fokus.
      const nå = nyTid[id];
      if (tilstand.type !== "venter" || nå === undefined || nå.type === "venter") continue;
      const mål = nå.type === "forslag" ? `[data-ny-tid-godta="${CSS.escape(id)}"]` : `[data-endre-okt="${CSS.escape(id)}"]`;
      fokuser(liste.current?.querySelector<HTMLElement>(mål) ?? null);
      return;
    }
  }, [nyTid]);

  if (!aktiv && økter.length === 0) return null;

  /** Elementet `selektor` i lista, når det står. */
  const element = (selektor: string) => liste.current?.querySelector<HTMLElement>(selektor) ?? null;
  /** «…»-knappen til økta `id`, når den står. */
  const menyknapp = (id: string) => element(`[data-okt-meny="${CSS.escape(id)}"]`);

  function lukk(fokus: string | null) {
    settSkjema(null);
    // Knappen står igjen etter neste rendering.
    requestAnimationFrame(() => {
      if (fokus === null || !fokuser(menyknapp(fokus))) knapp.current?.focus();
    });
  }

  function slett(id: string) {
    const i = økter.findIndex((ø) => ø.id === id);
    const neste = i >= 0 ? (økter[i + 1]?.id ?? null) : null;
    // Ved sperret skriving står fokus igjen på «…»-knappen.
    if (!butikk.getState().slettØkt(id)) return;
    requestAnimationFrame(() => {
      if (neste === null || !fokuser(menyknapp(neste))) knapp.current?.focus();
    });
  }

  /** *Endre tid*: forslaget fra *Foreslå ny tid* glemmes, og skjemaet åpnes (6.9). */
  function endreTid(id: string) {
    butikk.getState().glemNyTid(id);
    settSkjema({ økt: id, fraForslag: false });
  }

  /** *Foreslå ny tid*: sender kallet, og ventelinjen får fokus. */
  function foreslå(id: string) {
    if (!butikk.getState().foreslåNyTid(id)) return;
    requestAnimationFrame(() => fokuser(element(`[data-ny-tid-venter="${CSS.escape(id)}"]`)));
  }

  /** *Godta* på forslaget: økta flyttes, og fokus går til «…»-knappen. Ved sperret skriving står alt. */
  function godta(id: string) {
    if (!butikk.getState().godtaNyTid(id)) return;
    requestAnimationFrame(() => {
      if (!fokuser(menyknapp(id))) knapp.current?.focus();
    });
  }

  return (
    <section aria-labelledby={overskrift} className="mt-5">
      <h2 id={overskrift} className="text-meta text-text-muted">
        {ØKTER.overskrift}
      </h2>
      {økter.length > 0 && (
        <ul ref={liste} className="mt-1 flex flex-col gap-1">
          {økter.map((økt, i) => {
            const åpent = skjema !== null && skjema !== "ny" && skjema.økt === økt.id ? skjema : null;
            const kanForeslå =
              aktiv && nå !== null && visForeslåNyTid(økt, { samtykke, oppgaver: [oppgave], hendelser }, nå);
            const tilstand = kanForeslå ? nyTid[økt.id] : undefined;
            const forslag = tilstand?.type === "forslag" && nå ? { tid: tilstand.tid, tekst: øktradtekst(tilstand.tid, nå) } : null;
            return (
              <li key={økt.id} data-okt-id={økt.id} className="text-body text-text-primary">
                <div className="flex min-h-11 items-center justify-between gap-3">
                  <span data-okt-tid className={økt.avhuket !== null ? "line-through" : undefined}>
                    {nå ? fristTekst(økt.dato, nå) : økt.dato} {visTid(økt)}
                    {økt.avhuket !== null && <span className="sr-only"> {ØKTER.avhuket}</span>}
                  </span>
                  {aktiv && åpent === null && (
                    <Meny
                      navn={øktMenyNavn(i + 1, økter.length, oppgave.tekst)}
                      knappData={{ "data-okt-meny": økt.id }}
                      valg={[
                        { tekst: ØKTER.endreTid, vedValg: () => endreTid(økt.id) },
                        { tekst: ØKTER.slett, vedValg: () => settSletter(økt.id) },
                      ]}
                    >
                      <span aria-hidden="true" className="text-title leading-none">
                        …
                      </span>
                    </Meny>
                  )}
                </div>
                <Oktmerke
                  merker={øktmerker(økt, oppgave, hendelser)}
                  endre={
                    aktiv && åpent === null
                      ? (beskrivelse) => (
                          <button
                            type="button"
                            aria-describedby={beskrivelse}
                            data-endre-okt={økt.id}
                            onClick={() => endreTid(økt.id)}
                            className={ENDRE_TID}
                          >
                            {ØKTER.endreTid}
                          </button>
                        )
                      : undefined
                  }
                  foreslå={
                    kanForeslå && åpent === null
                      ? (beskrivelse) =>
                          tilstand?.type === "venter" ? (
                            <p
                              tabIndex={-1}
                              data-ny-tid-venter={økt.id}
                              className="flex min-h-11 items-center text-meta font-medium text-accent-ink outline-none"
                            >
                              {KI_BOKS.lagerForslag}
                            </p>
                          ) : (
                            <button
                              type="button"
                              aria-describedby={beskrivelse}
                              data-foresla-ny-tid={økt.id}
                              onClick={() => foreslå(økt.id)}
                              className={ENDRE_TID}
                            >
                              {NY_TID.foreslå}
                            </button>
                          )
                      : undefined
                  }
                >
                  {forslag && åpent === null && (
                    <div
                      data-ny-tid={økt.id}
                      className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-md bg-surface-raised px-3 py-2 text-meta text-text-primary"
                    >
                      <p className="min-w-0 flex-1 basis-40 break-words">{nyTidTekst(forslag.tekst)}</p>
                      <div className="flex shrink-0 gap-2">
                        <button
                          type="button"
                          data-ny-tid-godta={økt.id}
                          aria-label={`${NY_TID.godta}: ${nyTidTekst(forslag.tekst)}`}
                          onClick={() => godta(økt.id)}
                          className={PRIMÆR_LITEN}
                        >
                          {NY_TID.godta}
                        </button>
                        <button
                          type="button"
                          data-ny-tid-endre={økt.id}
                          aria-label={`${NY_TID.endre}: ${nyTidTekst(forslag.tekst)}`}
                          onClick={() => settSkjema({ økt: økt.id, fraForslag: true })}
                          className={SEKUNDÆR_LITEN}
                        >
                          {NY_TID.endre}
                        </button>
                      </div>
                    </div>
                  )}
                  {/*
                   * Statusområdet står mens knappen kan vises, så svaret leses opp når
                   * teksten kommer, også når kallet kom fra lenken på kortet og fokus
                   * står der. «Ny tid: …» er bare for skjermlesere, for raden over viser den.
                   */}
                  {kanForeslå && åpent === null && (
                    <p
                      role="status"
                      data-ny-tid-status={økt.id}
                      className={tilstand?.type === "ingen" ? "mt-1.5 text-meta text-text-primary" : undefined}
                    >
                      {tilstand?.type === "ingen" ? (
                        NY_TID.ingenSvar
                      ) : forslag ? (
                        <span className="sr-only">{nyTidTekst(forslag.tekst)}</span>
                      ) : null}
                    </p>
                  )}
                </Oktmerke>
                {aktiv && åpent !== null && (
                  <Oktskjema
                    start={åpent.fraForslag && forslag ? forslag.tid : utkastFraØkt(økt)}
                    navn={åpent.fraForslag && forslag ? NY_TID.endreSkjema : ØKTER.endreSkjema}
                    vedLagre={(utkast) => {
                      const ok = butikk.getState().endreØktTid(økt.id, utkast);
                      if (ok) lukk(økt.id);
                      return ok;
                    }}
                    vedAvbryt={() => {
                      if (!åpent.fraForslag) return lukk(økt.id);
                      // Forslaget står, og fokus går tilbake til *Endre* på raden.
                      settSkjema(null);
                      requestAnimationFrame(() => {
                        if (!fokuser(element(`[data-ny-tid-endre="${CSS.escape(økt.id)}"]`))) fokuser(menyknapp(økt.id));
                      });
                    }}
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}
      {aktiv &&
        (skjema === "ny" ? (
          <Oktskjema
            vedLagre={(utkast) => {
              const ok = butikk.getState().leggTilØkt(oppgave.id, utkast);
              if (ok) lukk(null);
              return ok;
            }}
            vedAvbryt={() => lukk(null)}
          />
        ) : (
          <button
            ref={knapp}
            type="button"
            onClick={() => settSkjema("ny")}
            className="mt-3 min-h-11 rounded-full border border-border-input bg-surface-raised px-5 text-body font-medium text-accent-ink"
          >
            {ØKTER.leggTil}
          </button>
        ))}
      <Slettedialog
        åpen={sletter !== null}
        tittel={SLETT_ØKT.tittel}
        tekst={SLETT_ØKT.tekst}
        vedSlett={() => {
          if (sletter !== null) slett(sletter);
        }}
        vedLukk={() => settSletter(null)}
      />
    </section>
  );
}

/** Skjemaet i øktlista: «+ Legg til økt» (`"ny"`) eller skjemaet på en økt. */
type Skjema = "ny" | { økt: string; fraForslag: boolean };
