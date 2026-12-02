"use client";

import Link from "next/link";
import { useMemo, useRef, type MouseEvent } from "react";
import { fokuser, fokuserSkrivefeltEllerKnapp, ringer } from "@/components/fokus";
import { HakeIkon } from "@/components/ikoner";
import { ENDRE_TID, Oktmerke } from "@/components/oktmerke";
import { visTid } from "@/kjerne/hendelser";
import type { Øktelement } from "@/kjerne/okt-liste";
import { øktmerker } from "@/kjerne/okt-merker";
import { visForeslåNyTid } from "@/kjerne/ny-tid";
import type { Hendelse } from "@/kjerne/skjema";
import { NY_TID, ØKTER, øktRingNavn, øktTittel } from "@/kjerne/tekster";
import { medParameter } from "@/lib/ruter";
import { butikk, useButikk } from "@/lib/store";

const INGEN_HENDELSER: readonly Hendelse[] = [];

/**
 * Øktkortet (`session-card`, 6.1) i de smarte listene og i dagslista i Kalender: «Økt n/N – <oppgave>»
 * i `task-title`, med dagen (når den vises) og tiden som merkelapp. Forfalt: 4 px stripe i
 * varselfarge til venstre, som oppgavekortet, og «Forfalt» for skjermlesere
 * (den flate lista har ingen overskrift som sier det). Kortet til oppgaven
 * som står i detaljen, får kant i `accent-ink` og `aria-current="true"`.
 *
 * Tittelen er en lenke til oppgavens detalj (`href`, standard `/?oppgave=<oppgaveId>`) som
 * dekker hele kortet (`after:inset-0`), med samme regler for `erstatt` og
 * `settÅpnetFraListe` som `Oppgavekort`.
 *
 * Ringen (`check-ring`, 6.2) er en bryter med `relative z-10` over lenken:
 * `hukAvØkt` setter eller fjerner `avhuket`, uten animasjon og snackbar, og
 * oppgaven fullføres ikke. En avhuket økt har fylt ring og strek over
 * tittelen, og står til dagen er over (`øktVises`). Forsvinner kortet (en
 * forfalt økt hukes av) mens ringen har fokus, går fokus til neste ring,
 * ellers forrige, ellers skrivefeltet eller den flytende knappen.
 *
 * Merkene (6.8) står under tiden når økta kolliderer med en hendelse eller
 * ligger etter fristen, og kortet får kant i `warn` (unntatt når det er
 * valgt, der `accent-ink` viser valget). *Endre tid* er en lenke over
 * kortlenken (`relative z-10`, som ringen) til
 * `href` med `&endreOkt=<øktId>` (på Oppgaver og i Kalender), som åpner detaljen med skjemaet åpent
 * på økta (beslutning 2A).
 *
 * 6.9: når `visForeslåNyTid` er sann (KI på, ikke 🔒, frist som ikke er
 * passert), står *Foreslå ny tid* ved siden av *Endre tid*, som en lenke til
 * `href` med `&nyTid=<øktId>` (beslutning 1A). Detaljen åpnes, sender kallet
 * én gang og viser svaret der.
 */
export function Oktkort({
  element,
  dag,
  forfalt,
  valgt = false,
  erstatt = false,
  href = `/?oppgave=${encodeURIComponent(element.oppgave.id)}`,
}: {
  element: Øktelement;
  /** Dagsmerkelappen fra `fristMerkelapp`/`flatMerkelapp`, eller `null`. */
  dag: string | null;
  forfalt: boolean;
  /** Oppgaven til økta står i detaljen. Gir `aria-current="true"`. */
  valgt?: boolean;
  /** Et panel står allerede åpent: lenken erstatter adressen i stedet for å legge til. */
  erstatt?: boolean;
  /** Adressen til oppgavens detalj. Kalender åpner den over Kalender-ruten (`?dag=…&oppgave=…`). */
  href?: string;
}) {
  const { økt, oppgave, nummer, av } = element;
  const ring = useRef<HTMLButtonElement>(null);
  const tid = dag ? `${dag} ${visTid(økt)}` : visTid(økt);
  const avhuket = økt.avhuket !== null;
  const hendelser = useButikk((s) => s.dokument?.hendelser ?? INGEN_HENDELSER);
  const merker = useMemo(() => øktmerker(økt, oppgave, hendelser), [økt, oppgave, hendelser]);
  const samtykke = useButikk((s) => s.dokument?.samtykke ?? null);
  const nå = useButikk((s) => s.nå);
  const kanForeslå = useMemo(
    () => visForeslåNyTid(økt, { samtykke, oppgaver: [oppgave], hendelser }, nå),
    [økt, oppgave, hendelser, samtykke, nå],
  );

  /** Lenkene på kortet. Ny fane eller nytt vindu er ikke «åpnet fra lista» i denne fanen. */
  function vedLenke(e: MouseEvent) {
    if (erstatt || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    butikk.getState().settÅpnetFraListe(true);
  }

  function hukAv() {
    const egen = ring.current;
    const hadde = egen !== null && document.activeElement === egen;
    const alle = ringer();
    const i = egen ? alle.indexOf(egen) : -1;
    const naboer = [...alle.slice(i + 1), ...alle.slice(0, Math.max(i, 0)).reverse()];
    if (!butikk.getState().hukAvØkt(økt.id) || !hadde) return;
    // Kortet står igjen i «I dag»; i «Forfalt» forsvinner det etter neste rendering.
    requestAnimationFrame(() => {
      if (egen?.isConnected) return;
      if (!naboer.some((r) => r.isConnected && fokuser(r))) fokuserSkrivefeltEllerKnapp();
    });
  }

  return (
    <div
      data-okt-id={økt.id}
      className={`relative flex items-start gap-3 rounded-lg border bg-surface-raised p-3 has-[a:not([data-endre-okt]):not([data-foresla-ny-tid]):focus-visible]:outline-2 has-[a:not([data-endre-okt]):not([data-foresla-ny-tid]):focus-visible]:outline-offset-2 has-[a:not([data-endre-okt]):not([data-foresla-ny-tid]):focus-visible]:outline-accent-ink ${
        valgt ? "border-accent-ink" : merker.length > 0 ? "border-warn" : "border-border-hairline"
      } ${forfalt ? "border-l-4 border-l-warn" : ""}`}
    >
      <button
        ref={ring}
        type="button"
        data-okt-ring={økt.id}
        aria-label={øktRingNavn(nummer, av, oppgave.tekst, avhuket)}
        onClick={hukAv}
        className="relative z-10 -mx-3 -my-2.5 flex size-11 shrink-0 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent-ink"
      >
        <span
          data-ring
          className={`flex size-5 items-center justify-center rounded-full border-2 border-accent-ink ${
            avhuket ? "bg-accent" : ""
          }`}
        >
          {avhuket && <HakeIkon strokeWidth={3} className="size-3.5 text-text-on-pastel" />}
        </span>
      </button>
      <div className="min-w-0 flex-1">
        <p className={`text-task-title break-words ${avhuket ? "line-through" : ""}`}>
          <Link
            href={href}
            scroll={false}
            replace={erstatt}
            aria-current={valgt ? "true" : undefined}
            onClick={vedLenke}
            className="after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none"
          >
            {øktTittel(nummer, av, oppgave.tekst)}
            {avhuket && <span className="sr-only"> {ØKTER.avhuket}</span>}
            {forfalt && <span className="sr-only"> (Forfalt)</span>}
          </Link>
        </p>
        <ul className="mt-1.5 flex flex-wrap gap-1.5">
          <li className="rounded-sm border border-border-hairline bg-surface-base px-1.5 py-px text-tag text-text-muted">
            <span className="sr-only">Tid: </span>
            {tid}
          </li>
        </ul>
        <Oktmerke
          merker={merker}
          endre={(beskrivelse) => (
            <Link
              href={medParameter(href, "endreOkt", økt.id)}
              scroll={false}
              replace={erstatt}
              aria-describedby={beskrivelse}
              data-endre-okt={økt.id}
              onClick={vedLenke}
              className={`relative z-10 ${ENDRE_TID} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-ink`}
            >
              {ØKTER.endreTid}
            </Link>
          )}
          foreslå={
            kanForeslå
              ? (beskrivelse) => (
                  <Link
                    href={medParameter(href, "nyTid", økt.id)}
                    scroll={false}
                    replace={erstatt}
                    aria-describedby={beskrivelse}
                    data-foresla-ny-tid={økt.id}
                    onClick={vedLenke}
                    className={`relative z-10 ${ENDRE_TID} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-ink`}
                  >
                    {NY_TID.foreslå}
                  </Link>
                )
              : undefined
          }
        />
      </div>
    </div>
  );
}
