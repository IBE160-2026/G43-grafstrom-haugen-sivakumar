"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Slettedialog } from "@/components/bekreftelsesdialog";
import { PRIMÆR, SEKUNDÆR } from "@/components/oppgaveskjema";
import { EKSPORT_ADVARSEL, IMPORT_DIALOG, PERSONVERN_VALG } from "@/kjerne/tekster";
import { lastNed } from "@/lib/nedlasting";
import { butikk } from "@/lib/store";

/** Tiden mellom tømt og ny tekst i live-regionen, så samme melding annonseres igjen. */
const NY_TEKST_MS = 50;

/**
 * *Eksporter* og *Importer* i Personvern og data (FR-43, 3.7), like store og
 * side om side. *Eksporter* viser advarselen i en dialog før hele dokumentet
 * lagres som fil (besluttet i spec 3.7). *Importer* åpner filvelgeren, og
 * når en fil er valgt, spør dialogen «Importere data?». Etter *Importer*
 * går fila gjennom `importer` i butikken: ved suksess er samtykket `null`,
 * og `AppTilstand` sender til oppsettet, der «Importen er fullført.» står.
 * Ved feil endres ingenting, og feilmeldingen annonseres her.
 */
export function EksportImport() {
  const [eksporterer, settEksporterer] = useState(false);
  const [fil, settFil] = useState<File | null>(null);
  const [annonse, settAnnonse] = useState(0);
  const [melding, settMelding] = useState("");
  const filvelger = useRef<HTMLInputElement>(null);
  const importKnapp = useRef<HTMLButtonElement>(null);

  // Feilmeldingen settes litt etter at regionen er tømt, så den leses opp hver gang.
  useEffect(() => {
    if (annonse === 0) return;
    const t = setTimeout(() => settMelding(IMPORT_DIALOG.feil), NY_TEKST_MS);
    return () => clearTimeout(t);
  }, [annonse]);

  function visFeil() {
    settMelding("");
    settAnnonse((n) => n + 1);
  }

  function eksporter() {
    const { dokument } = butikk.getState();
    if (dokument) lastNed(JSON.stringify(dokument, null, 2));
  }

  function vedFil(e: ChangeEvent<HTMLInputElement>) {
    const valgt = e.target.files?.[0];
    // Tømmes, så samme fil kan velges igjen.
    e.target.value = "";
    if (!valgt) return;
    // Dialogen gir fokus tilbake til knappen som åpnet den.
    importKnapp.current?.focus();
    settMelding("");
    settFil(valgt);
  }

  /** *Importer* i dialogen: først nå leses fila (AD-3), og ingenting endres ved feil. */
  async function importer() {
    if (fil === null) return;
    let innhold: string;
    try {
      innhold = await fil.text();
    } catch {
      visFeil();
      return;
    }
    if (butikk.getState().importer(innhold) === "feil") visFeil();
  }

  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          className={`${SEKUNDÆR} w-full`}
          onClick={() => {
            settMelding("");
            settEksporterer(true);
          }}
        >
          {PERSONVERN_VALG.eksporter}
        </button>
        <button
          ref={importKnapp}
          type="button"
          className={`${SEKUNDÆR} w-full`}
          onClick={() => filvelger.current?.click()}
        >
          {PERSONVERN_VALG.importer}
        </button>
      </div>
      <input
        ref={filvelger}
        type="file"
        accept=".json,application/json"
        tabIndex={-1}
        aria-hidden="true"
        className="hidden"
        data-importfil
        onChange={vedFil}
      />
      <p role="status" className={melding ? "mt-2 text-meta text-warn" : ""}>
        {melding}
      </p>

      <Slettedialog
        åpen={eksporterer}
        tittel={PERSONVERN_VALG.eksporter}
        tekst={EKSPORT_ADVARSEL.tekst}
        bekreft={PERSONVERN_VALG.eksporter}
        bekreftStil={PRIMÆR}
        vedSlett={eksporter}
        vedLukk={() => settEksporterer(false)}
      />
      <Slettedialog
        åpen={fil !== null}
        tittel={IMPORT_DIALOG.tittel}
        tekst={IMPORT_DIALOG.tekst}
        bekreft={IMPORT_DIALOG.knapper.importer}
        bekreftStil={PRIMÆR}
        vedSlett={importer}
        vedLukk={() => settFil(null)}
      />
    </>
  );
}
