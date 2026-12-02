"use client";

import { useEffect, useRef, useState } from "react";
import { Slettedialog, Valgdialog } from "@/components/bekreftelsesdialog";
import { LåsIkon, PilVenstreIkon } from "@/components/ikoner";
import { Felt } from "@/components/oppgavedetalj";
import { FARE, SEKUNDÆR } from "@/components/knappestil";
import { EndreHendelsesskjema } from "@/components/oppgaveskjema";
import { iSerie, visTid, type Omfang } from "@/kjerne/hendelser";
import type { Hendelse } from "@/kjerne/skjema";
import { fristTekst } from "@/kjerne/smarte-lister";
import { GJENTAKELSE, SLETT_HENDELSE, gjentakelseTekst } from "@/kjerne/tekster";
import { useButikk } from "@/lib/store";

/**
 * Hendelsesdetaljen på `/?hendelse=<id>` (FR-64, 5.5), bygd som
 * oppgavedetaljen: egen side under `lg`, panel fra `lg`. Rendres med
 * `key={id}`. *Endre* åpner «Endre hendelse» i samme flate, som lokal
 * tilstand. Esc lytter på dokumentet og lukker detaljen bare når verken
 * Endre eller en dialog er åpen.
 *
 * For en forekomst i en serie (5.7) viser detaljen «Gjentas», og *Slett*
 * spør «Bare denne / Denne og alle senere». Detaljen eier valget, så det
 * virker overalt der detaljen brukes (Oppgaver og Kalender).
 */
export function Hendelsesdetalj({
  hendelse,
  vedLukk,
  vedSlett,
}: {
  hendelse: Hendelse;
  vedLukk: () => void;
  /** *Slett* bekreftet i dialogen: lukker detaljen og sletter hendelsen, med omfanget i en serie (5.7). */
  vedSlett: (id: string, omfang: Omfang) => void;
}) {
  const [endrer, settEndrer] = useState(false);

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

  if (endrer) return <EndreHendelsesskjema hendelse={hendelse} vedLukk={() => settEndrer(false)} />;
  return (
    <Visning
      hendelse={hendelse}
      vedLukk={vedLukk}
      vedEndre={() => settEndrer(true)}
      vedSlett={(omfang) => vedSlett(hendelse.id, omfang)}
    />
  );
}

function Visning({
  hendelse,
  vedLukk,
  vedEndre,
  vedSlett,
}: {
  hendelse: Hendelse;
  vedLukk: () => void;
  vedEndre: () => void;
  vedSlett: (omfang: Omfang) => void;
}) {
  const nå = useButikk((s) => s.nå);
  const [bekrefter, settBekrefter] = useState(false);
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
          {hendelse.tittel}
        </h1>
        <button type="button" onClick={vedEndre} className={`${SEKUNDÆR} shrink-0`}>
          Endre
        </button>
      </div>

      {hendelse.skjulTittelForKi && (
        <p className="mt-2 flex items-center gap-1.5 text-meta text-text-muted">
          <LåsIkon className="size-4 shrink-0" />
          Skjult for KI
        </p>
      )}

      <dl className="mt-5 flex flex-col gap-4">
        <Felt navn="Dato">{nå ? fristTekst(hendelse.dato, nå) : hendelse.dato}</Felt>
        <Felt navn="Tid">{visTid(hendelse)}</Felt>
        {iSerie(hendelse) && (
          <Felt navn={GJENTAKELSE.gjentas}>
            {nå ? gjentakelseTekst(hendelse.gjentakelse, nå) : hendelse.gjentakelse.sluttdato}
          </Felt>
        )}
      </dl>

      <div className="mt-6">
        <button type="button" onClick={() => settBekrefter(true)} className={FARE}>
          Slett
        </button>
      </div>
      {iSerie(hendelse) ? (
        <Valgdialog
          åpen={bekrefter}
          tittel={SLETT_HENDELSE.tittel}
          tekst={SLETT_HENDELSE.tekst}
          valg={[
            { tekst: GJENTAKELSE.bareDenne, stil: FARE, vedValg: () => vedSlett("denne") },
            { tekst: GJENTAKELSE.senere, stil: FARE, vedValg: () => vedSlett("senere") },
          ]}
          vedLukk={() => settBekrefter(false)}
        />
      ) : (
        <Slettedialog
          åpen={bekrefter}
          tittel={SLETT_HENDELSE.tittel}
          tekst={SLETT_HENDELSE.tekst}
          vedSlett={() => vedSlett("denne")}
          vedLukk={() => settBekrefter(false)}
        />
      )}
    </div>
  );
}
