"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Bryter } from "@/components/bryter";
import { EksportImport } from "@/components/eksport-import";
import { PilVenstreIkon } from "@/components/ikoner";
import { FARE } from "@/components/oppgaveskjema";
import { DemoAdvarsel, Samtykketekst, Svarknapper } from "@/components/samtykke";
import { SlettAlleData } from "@/components/slett-alle-data";
import { kiErPå, samtykkestatus } from "@/kjerne/samtykke";
import type { Samtykke } from "@/kjerne/skjema";
import { HVA_SENDES_TIL_KI, LAGRING, PERSONVERN_VALG, SAMTYKKETEKST } from "@/kjerne/tekster";
import { PERSONVERNERKLÆRING } from "@/lib/ruter";
import { butikk, useButikk } from "@/lib/store";

/**
 * Venstre kolonne fra `lg`. Radene fylles i rekkefølge, og den siste (`1fr`)
 * tar resten av høyden. Det er plass til åtte rader, så Eksporter/Importer
 * (3.7) og Slett alle data (3.6) får plass uten at gridet må endres.
 */
const VENSTRE = "lg:col-start-1";

/** Del med overskrift i `section-label` og innhold på kortflate. */
function Del({
  tittel,
  className = "",
  children,
}: {
  tittel: string;
  className?: string;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section aria-labelledby={id} className={`mt-6 ${className}`}>
      <h2 id={id} className="section-label text-text-on-glow">
        {tittel}
      </h2>
      <div className="mt-2 rounded-lg border border-border-hairline bg-surface-raised p-4 text-body text-text-primary">
        {children}
      </div>
    </section>
  );
}

/** «Hva sendes til KI»: ✓ for det som sendes, ✕ for det som ikke sendes. */
function HvaSendes({ className }: { className: string }) {
  return (
    <Del tittel={PERSONVERN_VALG.hvaSendesTilKi} className={className}>
      <ul className="flex flex-col gap-2">
        {HVA_SENDES_TIL_KI.sendes.map((punkt) => (
          <li key={punkt} className="flex gap-2">
            <span aria-hidden="true" className="shrink-0 text-accent-ink">
              ✓
            </span>
            <span>
              <span className="sr-only">Sendes: </span>
              {punkt}
            </span>
          </li>
        ))}
        {HVA_SENDES_TIL_KI.sendesIkke.map((punkt) => (
          <li key={punkt} className="flex gap-2">
            <span aria-hidden="true" className="shrink-0 text-text-muted">
              ✕
            </span>
            <span>
              <span className="sr-only">Sendes ikke: </span>
              {punkt}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-meta text-text-muted">{HVA_SENDES_TIL_KI.navnelinje}</p>
      <p className="mt-1 text-meta text-text-muted">{HVA_SENDES_TIL_KI.navnelinjeFR42}</p>
    </Del>
  );
}

/**
 * Personvern og data (FR-19, FR-36, FR-39, FR-65, UX-DR20, 3.4). Rekkefølgen
 * er fast: demo-advarsel, KI-forslag, Send aldri notater til KI, Send
 * hendelsestitler til KI (5.3), Hva sendes til KI, Lagring, Eksporter /
 * Importer (3.7), Slett alle data (3.6) og lenken til personvernerklæringen.
 * Fra `lg` står «Hva sendes til KI» i høyre kolonne og resten i venstre.
 *
 * KI-bryteren er på bare når `kiErPå` (AD-12). Av lagrer «nei» med en gang.
 * På viser samtykketeksten først, over bryterne, og ingenting lagres før
 * studenten har svart (besluttet i spec 3.4).
 */
export function Personvern() {
  const dokument = useButikk((s) => s.dokument);
  const [spør, settSpør] = useState(false);
  const overskrift = useRef<HTMLHeadingElement>(null);
  const kiBryter = useRef<HTMLButtonElement>(null);
  const overskriftId = useId();
  /** Satt etter svar, så fokus flyttes til bryteren når kortet er borte. */
  const tilBryter = useRef(false);

  useEffect(() => {
    if (spør) overskrift.current?.focus();
    else if (tilBryter.current) {
      tilBryter.current = false;
      kiBryter.current?.focus();
    }
  }, [spør]);

  if (!dokument) return null;
  const på = kiErPå(dokument);

  function vedKi(nyVerdi: boolean) {
    if (nyVerdi) {
      // Står kortet alt, får overskriften fokus igjen.
      if (spør) overskrift.current?.focus();
      settSpør(true);
    } else {
      butikk.getState().settSamtykke("nei");
    }
  }

  function svar(valg: NonNullable<Samtykke>["svar"]) {
    // Svaret lagres alltid, også «nei»: en eldre «ja» (annen tekstversjon) skal ikke bli stående.
    butikk.getState().settSamtykke(valg);
    tilBryter.current = true;
    settSpør(false);
  }

  return (
    <div className="max-w-2xl lg:max-w-none">
      <div className="flex items-center gap-1">
        <Link
          href="/innstillinger"
          aria-label="Tilbake til Innstillinger"
          className="-ml-2.5 flex size-11 shrink-0 items-center justify-center rounded-full text-text-primary"
        >
          <PilVenstreIkon className="size-6" />
        </Link>
        <h1 className="text-greeting">Personvern og data</h1>
      </div>

      <div className="lg:grid lg:grid-cols-2 lg:grid-rows-[repeat(8,auto)_1fr] lg:gap-x-8">
        <DemoAdvarsel className={`mt-4 ${VENSTRE}`} />

        {spør && (
          <section aria-labelledby={overskriftId} className={`mt-6 ${VENSTRE}`}>
            <h2
              ref={overskrift}
              id={overskriftId}
              tabIndex={-1}
              className="text-title text-text-on-glow outline-none"
            >
              {SAMTYKKETEKST.overskrift}
            </h2>
            <Samtykketekst className="mt-2" />
            <Svarknapper overskriftId={overskriftId} vedSvar={svar} className="mt-4" />
          </section>
        )}

        <div
          className={`mt-6 divide-y divide-border-hairline rounded-lg border border-border-hairline bg-surface-raised px-4 ${VENSTRE}`}
        >
          <div>
            <Bryter
              knappRef={kiBryter}
              etikett={PERSONVERN_VALG.kiForslag}
              hjelpetekst={samtykkestatus(dokument.samtykke)}
              på={på}
              vedEndring={vedKi}
            />
          </div>
          <div>
            <Bryter
              etikett={PERSONVERN_VALG.sendAldriNotater}
              på={dokument.innstillinger.sendAldriNotater}
              vedEndring={(verdi) => butikk.getState().settSendAldriNotater(verdi)}
            />
          </div>
          <div>
            <Bryter
              etikett={PERSONVERN_VALG.sendHendelsestitler.etikett}
              hjelpetekst={PERSONVERN_VALG.sendHendelsestitler.hjelpetekst}
              på={dokument.innstillinger.sendHendelsestitler}
              vedEndring={(verdi) => butikk.getState().settSendHendelsestitler(verdi)}
            />
          </div>
        </div>

        <HvaSendes className="lg:col-start-2 lg:row-[1/-1] lg:mt-4" />

        <Del tittel={PERSONVERN_VALG.lagring} className={VENSTRE}>
          <p>{LAGRING.tekst}</p>
        </Del>

        <div className={`mt-6 flex flex-col gap-3 ${VENSTRE}`}>
          <EksportImport />
          <SlettAlleData tekst={PERSONVERN_VALG.slettAlleData} className={`${FARE} w-full`} />
        </div>

        <Link
          href={PERSONVERNERKLÆRING}
          className={`mt-4 flex min-h-11 w-fit items-center text-accent-ink underline ${VENSTRE}`}
        >
          {PERSONVERN_VALG.personvernerklæring}
        </Link>
      </div>
    </div>
  );
}
