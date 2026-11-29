"use client";

import type { KeyboardEvent, Ref } from "react";
import { LupeIkon } from "@/components/ikoner";
import { butikk, useButikk } from "@/lib/store";

/** Plassholderen og navnet på feltet. */
export const SØK_I_OPPGAVER = "Søk i oppgaver";

/** «Fant ingenting på "<ord>". …» når søket ikke gir treff (UX-DR12). */
export function ingenTreffTekst(søk: string): string {
  const ord = søk.trim().split(/\s+/).join(" ");
  return `Fant ingenting på "${ord}". Sjekk stavingen eller prøv et annet ord.`;
}

/**
 * Søkefeltet (`search-field`, 2.6): pille med lupe og `border-input`. Teksten
 * ligger i butikkens `visning.søk`, så feltet på PC og toppfeltet på mobil
 * viser det samme. Esc tømmer søket; `vedLukk` lukker i tillegg toppfeltet
 * på mobil og flytter fokus til lupen. Uten `vedLukk` blir fokus i feltet.
 */
export function Søkefelt({
  felt,
  vedLukk,
  className = "",
}: {
  felt?: Ref<HTMLInputElement>;
  vedLukk?: () => void;
  className?: string;
}) {
  const søk = useButikk((s) => s.visning.søk);

  function vedTast(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key !== "Escape") return;
    // Ingenting å lukke: Esc går videre, f.eks. til detaljen som lukkes på Esc.
    if (søk === "" && !vedLukk) return;
    // Også Chrome tømmer `type=search` på Esc; her gjør butikken det.
    e.preventDefault();
    butikk.getState().settSøk("");
    vedLukk?.();
  }

  return (
    <div
      role="search"
      className={`min-h-11 items-center gap-2 rounded-full border border-border-input bg-surface-raised px-3 text-text-primary has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-accent-ink ${className}`}
    >
      <LupeIkon className="size-5 shrink-0 text-text-muted" />
      <input
        ref={felt}
        type="search"
        data-sokefelt
        aria-label={SØK_I_OPPGAVER}
        placeholder={SØK_I_OPPGAVER}
        autoComplete="off"
        enterKeyHint="search"
        value={søk}
        onChange={(e) => butikk.getState().settSøk(e.target.value)}
        onKeyDown={vedTast}
        className="min-h-10 w-full min-w-0 flex-1 bg-transparent text-body placeholder:text-text-muted focus-visible:outline-none"
      />
    </div>
  );
}
