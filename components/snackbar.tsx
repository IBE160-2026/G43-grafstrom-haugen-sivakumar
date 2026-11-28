"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { fokuser, fokuserKort, fokuserSkrivefeltEllerKnapp } from "@/components/fokus";
import { butikk, useButikk } from "@/lib/store";

const TEKST = "Flyttet til Arkiv";
/** Hvor lenge snackbaren står (ca. 5 s). */
const VARIGHET_MS = 5_000;
/** Nedtellingen går i steg, så den kan stå stille uten å lese klokka (AD-5). */
const STEG_MS = 100;
/** Tiden mellom tømt og ny tekst i live-regionen, så samme tekst annonseres igjen. */
const NY_TEKST_MS = 50;

/**
 * Snackbaren «Flyttet til Arkiv · Angre» etter avhuking (FR-32, UX-DR8).
 * Den ligger i `visning`, så den lever videre når detaljen lukkes og ved
 * navigering. Én om gangen: en ny erstatter den forrige og starter tiden på
 * nytt. Tiden står stille mens *Angre* har fokus eller pekeren står over.
 *
 * Live-regionen (`role="status"`) står alltid i DOM-en, også uten snackbar.
 * Teksten tømmes og settes på nytt for hver nye snackbar, så den annonseres
 * også to ganger på rad. *Angre* ligger utenfor regionen.
 *
 * Plassering, sentrert i innholdsflaten (ikke over sidemenyen): under `md`
 * over bunnmenyen og den flytende knappen, `md`–`lg` over den flytende
 * knappen, og nederst fra `lg`.
 */
export function Snackbar() {
  const snackbar = useButikk((s) => s.visning.snackbar);
  const id = snackbar?.id ?? null;
  const [vist, settVist] = useState<string | null>(null);
  const [fokus, settFokus] = useState(false);
  const [peker, settPeker] = useState(false);
  const gjenstår = useRef(VARIGHET_MS);
  const pause = fokus || peker;
  const aktiv = snackbar !== null;

  // Forsvinner *Angre* mens den har fokus eller peker, kommer ingen blur eller
  // pointerleave. Nullstilles derfor når snackbaren blir borte.
  const [varAktiv, settVarAktiv] = useState(aktiv);
  if (aktiv !== varAktiv) {
    settVarAktiv(aktiv);
    if (!aktiv) {
      settFokus(false);
      settPeker(false);
    }
  }

  // Teksten kommer litt etter at regionen er tømt.
  useEffect(() => {
    if (id === null) return;
    const t = setTimeout(() => settVist(id), NY_TEKST_MS);
    return () => clearTimeout(t);
  }, [id]);

  // Ny snackbar: hele tiden på nytt.
  useEffect(() => {
    gjenstår.current = VARIGHET_MS;
  }, [id]);

  useEffect(() => {
    if (id === null || pause) return;
    let t: ReturnType<typeof setTimeout>;
    const tikk = () => {
      gjenstår.current -= STEG_MS;
      if (gjenstår.current <= 0) butikk.getState().lukkSnackbar();
      else t = setTimeout(tikk, STEG_MS);
    };
    t = setTimeout(tikk, STEG_MS);
    return () => clearTimeout(t);
  }, [id, pause]);

  function angre() {
    if (!snackbar) return;
    const { oppgaveId } = snackbar;
    // Tegnes straks, så kortet står i lista når fokus flyttes.
    let ok = false;
    flushSync(() => {
      ok = butikk.getState().gjenopprett(oppgaveId);
    });
    // Kunne ikke angres (f.eks. sperret skriving): snackbaren lukkes.
    if (!ok) {
      butikk.getState().lukkSnackbar();
      return;
    }
    // Uten kort, skrivefelt eller flytende knapp (f.eks. på Arkiv): `main`.
    if (!fokuserKort(oppgaveId) && !fokuserSkrivefeltEllerKnapp()) {
      fokuser(document.querySelector<HTMLElement>("main"));
    }
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(8.75rem+env(safe-area-inset-bottom))] z-20 flex justify-center px-margin-mobile md:left-sidebar md:bottom-[5.75rem] md:px-margin-desktop lg:bottom-6">
      <div
        data-snackbar
        className={
          aktiv
            ? "pointer-events-auto flex max-w-full items-center gap-2 rounded-full bg-snackbar-bg py-1 pr-1.5 pl-5 text-body text-snackbar-text shadow-fab"
            : ""
        }
      >
        <p role="status" className={aktiv ? "" : "sr-only"}>
          {aktiv && vist === id ? TEKST : ""}
        </p>
        {aktiv && (
          <button
            type="button"
            onClick={angre}
            onFocus={() => settFokus(true)}
            onBlur={() => settFokus(false)}
            onPointerEnter={() => settPeker(true)}
            onPointerLeave={() => settPeker(false)}
            className="min-h-11 shrink-0 rounded-full px-4 font-semibold text-snackbar-action focus-visible:outline-snackbar-action"
          >
            Angre
          </button>
        )}
      </div>
    </div>
  );
}
