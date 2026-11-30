"use client";

import Link from "next/link";
import { visTid } from "@/kjerne/hendelser";
import type { Øktelement } from "@/kjerne/okt-liste";
import { øktTittel } from "@/kjerne/tekster";
import { butikk } from "@/lib/store";

/**
 * Øktkortet (`session-card`, 6.1) i de smarte listene: «Økt n/N – <oppgave>»
 * i `task-title`, med dagen (når den vises) og tiden som merkelapp. Ingen
 * avkrysningsring ennå (avhuking kommer i 6.2). Forfalt: 4 px stripe i
 * varselfarge til venstre, som oppgavekortet, og «Forfalt» for skjermlesere
 * (den flate lista har ingen overskrift som sier det). Kortet til oppgaven
 * som står i detaljen, får kant i `accent-ink` og `aria-current="true"`.
 *
 * Tittelen er en lenke til oppgavens detalj på `?oppgave=<oppgaveId>` som
 * dekker hele kortet (`after:inset-0`), med samme regler for `erstatt` og
 * `settÅpnetFraListe` som `Oppgavekort`.
 */
export function Oktkort({
  element,
  dag,
  forfalt,
  valgt = false,
  erstatt = false,
}: {
  element: Øktelement;
  /** Dagsmerkelappen fra `fristMerkelapp`/`flatMerkelapp`, eller `null`. */
  dag: string | null;
  forfalt: boolean;
  /** Oppgaven til økta står i detaljen. Gir `aria-current="true"`. */
  valgt?: boolean;
  /** Et panel står allerede åpent: lenken erstatter adressen i stedet for å legge til. */
  erstatt?: boolean;
}) {
  const { økt, oppgave, nummer, av } = element;
  const tid = dag ? `${dag} ${visTid(økt)}` : visTid(økt);
  return (
    <div
      data-okt-id={økt.id}
      className={`relative rounded-lg border bg-surface-raised p-3 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-accent-ink ${
        valgt ? "border-accent-ink" : "border-border-hairline"
      } ${forfalt ? "border-l-4 border-l-warn" : ""}`}
    >
      <p className="text-task-title break-words">
        <Link
          href={`/?oppgave=${encodeURIComponent(oppgave.id)}`}
          scroll={false}
          replace={erstatt}
          aria-current={valgt ? "true" : undefined}
          onClick={(e) => {
            // Ny fane eller nytt vindu er ikke «åpnet fra lista» i denne fanen.
            if (erstatt || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
            butikk.getState().settÅpnetFraListe(true);
          }}
          className="after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none"
        >
          {øktTittel(nummer, av, oppgave.tekst)}
          {forfalt && <span className="sr-only"> (Forfalt)</span>}
        </Link>
      </p>
      <ul className="mt-1.5 flex flex-wrap gap-1.5">
        <li className="rounded-sm border border-border-hairline bg-surface-base px-1.5 py-px text-tag text-text-muted">
          <span className="sr-only">Tid: </span>
          {tid}
        </li>
      </ul>
    </div>
  );
}
