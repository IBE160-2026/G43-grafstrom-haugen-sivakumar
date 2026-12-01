"use client";

import Link from "next/link";
import { LåsIkon } from "@/components/ikoner";
import { visTid } from "@/kjerne/hendelser";
import type { Hendelse } from "@/kjerne/skjema";
import { butikk } from "@/lib/store";

/**
 * Hendelsesraden (`event-row`, FR-48) øverst i «I dag»: kortflate med kant i
 * `border-subtle`, uten avkrysningsring. Klokkeslettet står først, med
 * «(+1 dag)» når hendelsen slutter neste dag, så tittelen. Med 🔒 vises
 * låsikonet med skjermlesertekst, som på oppgavekortet.
 *
 * Tittelen er en lenke til detaljen på `?hendelse=<id>` (5.5) som dekker
 * hele raden (`after:inset-0`), med samme regler for `erstatt`,
 * `aria-current` og `settÅpnetFraListe` som `Oppgavekort`.
 */
export function Hendelsesrad({
  hendelse,
  valgt = false,
  erstatt = false,
  href = `/?hendelse=${encodeURIComponent(hendelse.id)}`,
}: {
  hendelse: Hendelse;
  /** Raden til hendelsen som står i detaljen. Gir `aria-current="true"`. */
  valgt?: boolean;
  /** Et panel står allerede åpent: lenken erstatter adressen i stedet for å legge til. */
  erstatt?: boolean;
  /** Detaljen raden åpner. Standard `/?hendelse=<id>`; Kalender (5.6) åpner den over valgt dag. */
  href?: string;
}) {
  return (
    <div
      data-hendelse-id={hendelse.id}
      className={`relative flex min-h-11 items-baseline gap-3 rounded-lg border bg-surface-raised p-3 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-accent-ink ${
        valgt ? "border-accent-ink" : "border-border-subtle"
      }`}
    >
      <span className="shrink-0 text-meta text-text-muted">{visTid(hendelse)}</span>
      <p className="min-w-0 flex-1 text-task-title break-words">
        <Link
          href={href}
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
          {hendelse.tittel}
          {hendelse.skjulTittelForKi && (
            <>
              {" "}
              <LåsIkon className="inline size-3.5 align-[-1px] text-text-muted" />
              <span className="sr-only">Skjult for KI</span>
            </>
          )}
        </Link>
      </p>
    </div>
  );
}
