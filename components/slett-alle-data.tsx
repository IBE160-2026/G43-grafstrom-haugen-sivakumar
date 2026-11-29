"use client";

import { useState } from "react";
import { Slettedialog } from "@/components/bekreftelsesdialog";
import { SLETT_ALLE_DATA_DIALOG } from "@/kjerne/tekster";
import { butikk } from "@/lib/store";

/**
 * «Slett alle data» (FR-40, 3.6): knappen og dialogen «Slette alle data?»
 * med den fastsatte teksten. Brukes både på feilsiden (1.3) og i Personvern
 * og data, så handlingen er den samme begge steder. *Avbryt* har
 * standardfokus, og Esc betyr *Avbryt* (`Slettedialog`). *Slett alt* kaller
 * `slettAlleData`; uten samtykke sender `AppTilstand` deretter til oppsettet.
 */
export function SlettAlleData({ tekst, className }: { tekst: string; className: string }) {
  const [åpen, settÅpen] = useState(false);
  return (
    <>
      <button type="button" className={className} onClick={() => settÅpen(true)}>
        {tekst}
      </button>
      <Slettedialog
        åpen={åpen}
        tittel={SLETT_ALLE_DATA_DIALOG.tittel}
        tekst={SLETT_ALLE_DATA_DIALOG.tekst}
        bekreft={SLETT_ALLE_DATA_DIALOG.knapper.slettAlt}
        vedSlett={() => butikk.getState().slettAlleData()}
        vedLukk={() => settÅpen(false)}
      />
    </>
  );
}
