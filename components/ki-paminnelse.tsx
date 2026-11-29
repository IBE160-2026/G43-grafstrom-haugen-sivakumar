"use client";

import { kiErPå } from "@/kjerne/samtykke";
import { KI_PÅMINNELSER, oppgavePåminnelse } from "@/kjerne/tekster";
import { useButikk } from "@/lib/store";

/**
 * KI-påminnelsen for en oppgave (`ai-reminder`, FR-37, 3.5), eller `null`
 * når KI er av. Med 🔒 er den «Sendes ikke til KI.», ellers teksten om hva
 * som sendes, uten «og notatene» når «Send aldri notater til KI» er på.
 * Bare `kiErPå` avgjør om KI er på (AD-12).
 */
export function useKiPåminnelse(låst: boolean): string | null {
  return useButikk((s) => {
    if (!s.dokument || !kiErPå(s.dokument)) return null;
    if (låst) return KI_PÅMINNELSER.oppgaveLåst;
    return oppgavePåminnelse(s.dokument.innstillinger.sendAldriNotater);
  });
}
