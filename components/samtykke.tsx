"use client";

import Link from "next/link";
import { SEKUNDÆR } from "@/components/oppgaveskjema";
import type { Samtykke } from "@/kjerne/skjema";
import { DEMO_ADVARSEL, SAMTYKKETEKST } from "@/kjerne/tekster";
import { PERSONVERNERKLÆRING } from "@/lib/ruter";

/**
 * Demo-advarselen (FR-65) som nøytral infoboks, ikke i varselfarge. Står over
 * KI-valget i førstegangsoppsettet og øverst i Personvern og data.
 */
export function DemoAdvarsel({ className = "" }: { className?: string }) {
  return (
    <div
      role="note"
      className={`rounded-lg border border-border-hairline bg-surface-raised p-4 text-body text-text-primary ${className}`}
    >
      <strong>{DEMO_ADVARSEL.tittel}</strong> {DEMO_ADVARSEL.tekst}
    </div>
  );
}

/**
 * Den fastsatte samtykketeksten ordrett (FR-35), uten overskriften, som
 * kortflate. Overskriften «Vil du bruke KI?» og knappene står hos den som
 * bruker kortet (oppsettet og Personvern og data, 3.4).
 */
export function Samtykketekst({ className = "" }: { className?: string }) {
  const { innledning, hvaSendes, navnSendesAldri, hvemFårDet, hvorLenge, duBestemmer, utenKi, lenke } =
    SAMTYKKETEKST;
  return (
    <div
      className={`flex flex-col gap-3 rounded-lg border border-border-hairline bg-surface-raised p-4 text-body text-text-primary ${className}`}
    >
      <p>{innledning}</p>
      <div>
        <p>
          <strong>{hvaSendes.tittel}</strong>
        </p>
        <ul className="list-disc pl-5">
          {hvaSendes.punkter.map((punkt) => (
            <li key={punkt}>{punkt}</li>
          ))}
        </ul>
      </div>
      <p>{navnSendesAldri}</p>
      <p>
        <strong>{hvemFårDet.tittel}</strong> {hvemFårDet.tekst}
      </p>
      <p>
        <strong>{hvorLenge.tittel}</strong> {hvorLenge.tekst}
      </p>
      <p>
        <strong>{duBestemmer.tittel}</strong>{" "}
        {duBestemmer.deler.map((del, i) => (
          <span key={i}>
            {i > 0 && " "}
            {typeof del === "string" ? del : <strong>{del.uthevet}</strong>}
          </span>
        ))}
      </p>
      <p>{utenKi}</p>
      <Link href={PERSONVERNERKLÆRING} className="flex min-h-11 items-center self-start text-accent-ink underline">
        {lenke}
      </Link>
    </div>
  );
}

/**
 * *Nei, uten KI* og *Ja, bruk KI*: like store, side om side, ingen
 * forhåndsvalgt og ingen primær (FR-35). Gruppen får navn fra overskriften.
 */
export function Svarknapper({
  overskriftId,
  vedSvar,
  className = "",
}: {
  overskriftId: string;
  vedSvar: (svar: NonNullable<Samtykke>["svar"]) => void;
  className?: string;
}) {
  return (
    <div role="group" aria-labelledby={overskriftId} className={`grid grid-cols-2 gap-3 ${className}`}>
      <button type="button" className={SEKUNDÆR} onClick={() => vedSvar("nei")}>
        {SAMTYKKETEKST.knapper.nei}
      </button>
      <button type="button" className={SEKUNDÆR} onClick={() => vedSvar("ja")}>
        {SAMTYKKETEKST.knapper.ja}
      </button>
    </div>
  );
}
