"use client";

import { SlettAlleData } from "@/components/slett-alle-data";
import { FEILSIDE } from "@/kjerne/tekster";
import { lastNed } from "@/lib/nedlasting";

const KNAPP = "min-h-11 rounded-full px-5 text-body font-medium";
/** button-secondary: kortflate og `border-input`. */
const SEKUNDÆR = `${KNAPP} border border-border-input bg-surface-raised text-text-primary`;

/** Vises når dataene er fra en nyere versjon eller skadet. Endrer aldri det lagrede selv. */
export function Feilside({ type, rå }: { type: "for-ny" | "ugyldig"; rå: string }) {
  const tekst = type === "for-ny" ? FEILSIDE.forNy : FEILSIDE.ugyldig;

  return (
    <main className="mx-auto max-w-xl px-margin-mobile py-8 md:px-margin-desktop md:py-12">
      <h1 className="text-greeting">{tekst.tittel}</h1>
      <p className="mt-2">{tekst.tekst}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" className={SEKUNDÆR} onClick={() => lastNed(rå)}>
          {FEILSIDE.knapper.lastNed}
        </button>
        {/* Samme knapp og dialog som i Personvern og data (3.6). */}
        <SlettAlleData tekst={FEILSIDE.knapper.slettAlleData} className={SEKUNDÆR} />
      </div>
    </main>
  );
}
