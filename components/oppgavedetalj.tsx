"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Slettedialog } from "@/components/bekreftelsesdialog";
import { HakeIkon, LåsIkon, PilVenstreIkon } from "@/components/ikoner";
import { KiBoks } from "@/components/ki-boks";
import { EndreOppgaveskjema, FARE, PRIMÆR, SEKUNDÆR } from "@/components/oppgaveskjema";
import { antallØkter, slettebekreftelse } from "@/kjerne/oppgave";
import type { Feltnavn } from "@/kjerne/reserve";
import type { Oppgave } from "@/kjerne/skjema";
import { fristTekst } from "@/kjerne/smarte-lister";
import { useButikk } from "@/lib/store";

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
 */
export function Oppgavedetalj({
  oppgave,
  vedLukk,
  vedFullfør,
  vedSlett,
}: {
  oppgave: Oppgave;
  vedLukk: () => void;
  /** *Fullfør* (2.2): lukker detaljen og huker av oppgaven. */
  vedFullfør: (id: string) => void;
  /** *Slett* bekreftet i dialogen (2.4): lukker detaljen og sletter oppgaven med øktene. */
  vedSlett: (id: string) => void;
}) {
  /** `null`: visningen. Ellers Endre, med feltet fra KI-boksen når det ble åpnet derfra. */
  const [endrer, settEndrer] = useState<{ forslagsfelt?: Feltnavn } | null>(null);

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
      vedLukk={vedLukk}
      vedEndre={(forslagsfelt) => settEndrer({ forslagsfelt })}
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

function Visning({
  oppgave,
  vedLukk,
  vedEndre,
  vedFullfør,
  vedSlett,
}: {
  oppgave: Oppgave;
  vedLukk: () => void;
  vedEndre: (forslagsfelt?: Feltnavn) => void;
  vedFullfør: () => void;
  vedSlett: () => void;
}) {
  const nå = useButikk((s) => s.nå);
  const økter = useButikk((s) => (s.dokument ? antallØkter(s.dokument, oppgave.id) : 0));
  const [bekrefter, settBekrefter] = useState(false);
  const bekreftelse = slettebekreftelse(økter);
  const tittel = useRef<HTMLHeadingElement>(null);

  // Tittelen får fokus når detaljen åpnes, og når Endre lukkes.
  useEffect(() => {
    tittel.current?.focus();
  }, []);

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
          <button type="button" onClick={vedFullfør} className={`${PRIMÆR} flex items-center gap-2`}>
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
    </div>
  );
}
