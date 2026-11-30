"use client";

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { Slettedialog } from "@/components/bekreftelsesdialog";
import { HakeIkon, LåsIkon, PilVenstreIkon } from "@/components/ikoner";
import { KiBoks } from "@/components/ki-boks";
import { Oktskjema } from "@/components/oktskjema";
import { EndreOppgaveskjema, FARE, PRIMÆR, SEKUNDÆR } from "@/components/oppgaveskjema";
import { visTid } from "@/kjerne/hendelser";
import { oppgavensØkter } from "@/kjerne/okt-liste";
import { antallØkter, slettebekreftelse } from "@/kjerne/oppgave";
import type { Feltnavn } from "@/kjerne/reserve";
import type { Oppgave } from "@/kjerne/skjema";
import { fristTekst } from "@/kjerne/smarte-lister";
import { ØKTER } from "@/kjerne/tekster";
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

      <Oktliste oppgave={oppgave} />
    </div>
  );
}

/**
 * Øktene i detaljen (6.1): dato og tid, sortert etter dato og start, og
 * «+ Legg til økt» (`add-session-button`) under dem på alle aktive oppgaver,
 * også med KI av og 🔒 (FR-51, FR-38). Knappen åpner skjemaet for dag og tid
 * rett under øktene; *Lagre* og *Avbryt* lukker det, og fokus går tilbake
 * til knappen. *Endre tid*, *Slett* og avhuking kommer i 6.2.
 */
function Oktliste({ oppgave }: { oppgave: Oppgave }) {
  const nå = useButikk((s) => s.nå);
  const alle = useButikk((s) => s.dokument?.økter ?? null);
  const økter = useMemo(() => (alle ? oppgavensØkter(alle, oppgave.id) : []), [alle, oppgave.id]);
  const [skjemaÅpent, settSkjemaÅpent] = useState(false);
  const knapp = useRef<HTMLButtonElement>(null);
  const overskrift = useId();
  const aktiv = oppgave.fullført === null;

  if (!aktiv && økter.length === 0) return null;

  function lukk() {
    settSkjemaÅpent(false);
    // Knappen står igjen etter neste rendering.
    requestAnimationFrame(() => knapp.current?.focus());
  }

  return (
    <section aria-labelledby={overskrift} className="mt-5">
      <h2 id={overskrift} className="text-meta text-text-muted">
        {ØKTER.overskrift}
      </h2>
      {økter.length > 0 && (
        <ul className="mt-1 flex flex-col gap-1">
          {økter.map((økt) => (
            <li key={økt.id} data-okt-id={økt.id} className="text-body text-text-primary">
              {nå ? fristTekst(økt.dato, nå) : økt.dato} {visTid(økt)}
            </li>
          ))}
        </ul>
      )}
      {aktiv &&
        (skjemaÅpent ? (
          <Oktskjema
            vedLagre={(utkast) => {
              const ok = butikk.getState().leggTilØkt(oppgave.id, utkast);
              if (ok) lukk();
              return ok;
            }}
            vedAvbryt={lukk}
          />
        ) : (
          <button
            ref={knapp}
            type="button"
            onClick={() => settSkjemaÅpent(true)}
            className="mt-3 min-h-11 rounded-full border border-border-input bg-surface-raised px-5 text-body font-medium text-accent-ink"
          >
            {ØKTER.leggTil}
          </button>
        ))}
    </section>
  );
}
