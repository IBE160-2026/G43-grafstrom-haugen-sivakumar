"use client";

import Link from "next/link";
import { LåsIkon } from "@/components/ikoner";
import type { Oppgave } from "@/kjerne/skjema";
import { butikk } from "@/lib/store";

/**
 * Oppgavekortet (`task-card`): ring, tittel, sammendrag med «✦» og
 * merkelappene prosjekt, frist og prioritet. Hele kortet åpner detaljen
 * `/?oppgave=<id>` (1.7) gjennom én strukket lenke på tittelen, og
 * fokusringen står på kortet. Ringen er bare dekor til avhukingen kommer i
 * 2.2; da må den få `relative z-10` for å ligge over lenken.
 */
export function Oppgavekort({
  oppgave,
  frist,
  forfalt,
  valgt = false,
  erstatt = false,
}: {
  oppgave: Oppgave;
  /** Fristmerkelappen fra `fristMerkelapp`, eller `null` når den ikke vises. */
  frist: string | null;
  forfalt: boolean;
  /** Kortet til oppgaven som står i detaljen. Gir `aria-current="true"`. */
  valgt?: boolean;
  /**
   * Et panel står allerede åpent: lenken erstatter adressen i stedet for å
   * legge til en ny, så Esc etter A → B går til lista og ikke tilbake til A.
   */
  erstatt?: boolean;
}) {
  const merkelapper: { type: "prosjekt" | "frist" | "prioritet"; navn: string; tekst: string; høy?: boolean }[] = [];
  if (oppgave.prosjekt) merkelapper.push({ type: "prosjekt", navn: "Prosjekt", tekst: oppgave.prosjekt });
  if (frist) merkelapper.push({ type: "frist", navn: "Frist", tekst: frist });
  merkelapper.push({
    type: "prioritet",
    navn: "Prioritet",
    tekst: oppgave.prioritet,
    høy: oppgave.prioritet === "Høy",
  });

  return (
    <div
      className={`relative flex items-start gap-3 rounded-lg border bg-surface-raised p-3 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-accent-ink ${
        valgt ? "border-accent-ink" : "border-border-hairline"
      } ${forfalt ? "border-l-4 border-l-warn" : ""}`}
    >
      <span aria-hidden="true" className="mt-0.5 size-5 shrink-0 rounded-full border-2 border-accent-ink" />
      <div className="min-w-0 flex-1">
        <p className="text-task-title break-words">
          <Link
            href={`/?oppgave=${encodeURIComponent(oppgave.id)}`}
            scroll={false}
            replace={erstatt}
            aria-current={valgt ? "true" : undefined}
            data-oppgave-id={oppgave.id}
            onClick={(e) => {
              // Ny fane eller nytt vindu er ikke «åpnet fra lista» i denne fanen.
              if (erstatt || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
              butikk.getState().settÅpnetFraListe(true);
            }}
            className="after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none"
          >
            {oppgave.tekst}
            {oppgave.skjultForKi && (
              <>
                {" "}
                <LåsIkon className="inline size-3.5 align-[-1px] text-text-muted" />
                <span className="sr-only">Skjult for KI</span>
              </>
            )}
          </Link>
        </p>
        {oppgave.sammendrag && (
          <p className="mt-0.5 truncate text-meta text-accent-ink">
            <span aria-hidden="true">✦ </span>
            {oppgave.sammendrag}
          </p>
        )}
        <ul className="mt-1.5 flex flex-wrap gap-1.5">
          {merkelapper.map(({ type, navn, tekst, høy }) => (
            <li
              key={type}
              className={`rounded-sm border bg-surface-base px-1.5 py-px text-tag ${
                høy ? "border-warn text-warn" : "border-border-hairline text-text-muted"
              }`}
            >
              <span className="sr-only">{navn}: </span>
              {tekst}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
