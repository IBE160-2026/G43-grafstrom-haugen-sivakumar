"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Logo, PersonvernLenke } from "@/components/ramme";
import { DemoAdvarsel, Samtykketekst, Svarknapper } from "@/components/samtykke";
import { IMPORT_DIALOG, SAMTYKKETEKST } from "@/kjerne/tekster";
import type { Samtykke } from "@/kjerne/skjema";
import { OPPSTART } from "@/lib/ruter";
import { butikk, useButikk } from "@/lib/store";

const KNAPP = "min-h-11 rounded-full px-5 text-body font-medium";
/** button-primary: pastell og `text-on-pastel`. */
const PRIMÆR = `${KNAPP} bg-accent text-text-on-pastel`;

/** To prikker øverst, og «Steg 1 av 2» for skjermlesere. */
function Steg({ nr }: { nr: 1 | 2 }) {
  return (
    <div className="flex gap-1.5">
      <span className="sr-only">Steg {nr} av 2</span>
      {[1, 2].map((i) => (
        <span
          key={i}
          aria-hidden="true"
          className={`h-1.5 w-6 rounded-full ${i <= nr ? "bg-accent-ink" : "bg-border-input"}`}
        />
      ))}
    </div>
  );
}

/** Helside med glød (`onboarding-page`): ett spørsmål, knappene nederst. */
function Side({ nr, children }: { nr: 1 | 2; children: ReactNode }) {
  return (
    <div className="glod min-h-dvh">
      <main className="mx-auto flex min-h-dvh max-w-md flex-col px-margin-mobile pt-8 pb-8">
        <Steg nr={nr} />
        {children}
      </main>
    </div>
  );
}

/** Steg 1: fornavn til hilsenen. Lagres ved Fortsett, ikke ved Hopp over. */
function Fornavn() {
  const router = useRouter();
  const lagret = useButikk((s) => s.dokument?.profil?.fornavn ?? "");
  const importert = useButikk((s) => s.visning.importert);
  // Teksten settes litt etter montering, så live-regionen faktisk leses opp.
  const [lest, settLest] = useState(false);
  useEffect(() => {
    if (!importert) return;
    const t = setTimeout(() => settLest(true), 50);
    return () => clearTimeout(t);
  }, [importert]);
  const visImport = importert && lest;
  const [utkast, settUtkast] = useState(lagret);
  const felt = useId();
  const hjelp = useId();

  function fortsett(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    butikk.getState().settFornavn(utkast);
    butikk.getState().lukkImportmelding();
    router.push(`${OPPSTART}?steg=2`);
  }

  return (
    <Side nr={1}>
      {/* Etter import (3.7): nøytral statuslinje, ikke varselfarge. Forsvinner når hun går videre. */}
      <p role="status" className={visImport ? "mt-6 rounded-lg border border-border-hairline bg-surface-raised p-3 text-body text-text-primary" : ""}>
        {visImport ? IMPORT_DIALOG.suksess : ""}
      </p>
      <Logo className={visImport ? "mt-6" : "mt-8"} />
      <h1 className="mt-6 text-greeting">Hei! Hva heter du?</h1>
      <form onSubmit={fortsett} className="mt-6 flex flex-1 flex-col">
        <label htmlFor={felt} className="block text-meta text-text-primary">
          Fornavn
        </label>
        <input
          id={felt}
          type="text"
          autoComplete="given-name"
          aria-describedby={hjelp}
          value={utkast}
          onChange={(e) => settUtkast(e.target.value)}
          className="mt-1 block min-h-11 w-full rounded-md border border-border-input bg-surface-raised px-3 text-body text-text-primary"
        />
        <p id={hjelp} className="mt-1 text-meta text-text-on-glow">
          Bare for hilsenen. Lagres på denne enheten.
        </p>
        <div className="mt-auto flex flex-col gap-2 pt-8">
          <button type="submit" className={PRIMÆR}>
            Fortsett
          </button>
          <button
            type="button"
            onClick={() => {
              butikk.getState().lukkImportmelding();
              router.push(`${OPPSTART}?steg=2`);
            }}
            className={`${KNAPP} text-text-primary`}
          >
            Hopp over
          </button>
        </div>
        {/* Personvernlenken nederst på hver side (FR-41); oppsettet har ingen ramme. */}
        <PersonvernLenke aktiv={false} className="mt-4 self-center" />
      </form>
    </Side>
  );
}

/** Steg 2: demo-advarselen og samtykketeksten ordrett, og Ja/Nei like store. */
function KiValg() {
  const tittel = useId();
  const overskriftRef = useRef<HTMLHeadingElement>(null);

  // `AppTilstand` er eneste sted som omdirigerer (AD-15): med et svar sender
  // den bort fra `/oppstart` til Oppgaver.
  function svar(valg: NonNullable<Samtykke>["svar"]) {
    butikk.getState().settSamtykke(valg);
  }

  // Overskriften får fokus, så fokus ikke faller til `body` når steg 1 forsvinner.
  useEffect(() => {
    overskriftRef.current?.focus();
  }, []);

  return (
    <Side nr={2}>
      <h1 ref={overskriftRef} id={tittel} tabIndex={-1} className="mt-6 text-greeting outline-none">
        {SAMTYKKETEKST.overskrift}
      </h1>
      <DemoAdvarsel className="mt-4" />
      <Samtykketekst className="mt-4" />
      <Svarknapper overskriftId={tittel} vedSvar={svar} className="mt-auto pt-6" />
    </Side>
  );
}

/** Førstegangsoppsettet på `/oppstart`. Vises bare når KI-valget ikke er besvart. */
export function Oppstart({ steg }: { steg: 1 | 2 }) {
  return steg === 1 ? <Fornavn /> : <KiValg />;
}
