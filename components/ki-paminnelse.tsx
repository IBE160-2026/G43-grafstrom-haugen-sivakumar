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

/**
 * KI-påminnelsen for en hendelse (`ai-reminder`, FR-37, 5.3), eller `null`
 * når KI er av. Med 🔒 eller når «Send hendelsestitler til KI» er av, er
 * den «KI ser bare at du er opptatt.», ellers teksten og advarselen.
 * Gir faste konstanter, så verdien er stabil mellom gjengivelser.
 */
export function useKiHendelsePåminnelse(
  låst: boolean,
): typeof KI_PÅMINNELSER.hendelse | typeof KI_PÅMINNELSER.hendelseLåst | null {
  return useButikk((s) => {
    if (!s.dokument || !kiErPå(s.dokument)) return null;
    if (låst || !s.dokument.innstillinger.sendHendelsestitler) return KI_PÅMINNELSER.hendelseLåst;
    return KI_PÅMINNELSER.hendelse;
  });
}
