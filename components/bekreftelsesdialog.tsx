"use client";

import { useEffect, useId, useRef, type KeyboardEvent } from "react";
import { fokuser } from "@/components/fokus";
import { FARE, SEKUNDÆR } from "@/components/knappestil";

/**
 * Bekreftelse før sletting (UX-DR17, 2.4; gjenbrukes av 5.5 og 6.2), og i 6.3
 * før en oppgave med uferdige økter fullføres (`bekreft` «Fullfør», `PRIMÆR`). Native
 * `<dialog>` med `showModal()`, som gjør resten av siden inert. Tab og
 * Shift+Tab går rundt mellom knappene, så fokus heller ikke går ut til
 * nettleserens adresselinje (det gjør Chrome ellers). *Avbryt*
 * har standardfokus, og Esc betyr *Avbryt*. Ved *Avbryt* og Esc går fokus
 * tilbake til elementet som hadde fokus da dialogen åpnet (opphavsknappen).
 *
 * *Slett* lukker dialogen, gir fokus til opphavsknappen og kjører så
 * `vedSlett`, som kan flytte fokus videre (og lar det stå på knappen når
 * ingenting ble slettet, f.eks. ved sperret skriving). `vedLukk` kjøres når
 * dialogen er lukket, uansett hvordan, så forelderen kan sette `åpen` til
 * false. Blir `åpen` false mens dialogen står åpen, lukkes den.
 *
 * Brukes også til «Er du sikker?» før et prosjekt slettes i Innstillinger
 * (2.7) og til «Forkaste endringene?» i skjemaene (`bekreft` «Forkast», uten
 * `tekst`).
 */
export function Slettedialog({
  åpen,
  tittel,
  tekst,
  vedSlett,
  vedLukk,
  bekreft = "Slett",
  bekreftStil = FARE,
}: {
  åpen: boolean;
  tittel: string;
  /** Brødteksten under tittelen. Uten tekst har dialogen bare tittel og knapper. */
  tekst?: string;
  vedSlett: () => void;
  vedLukk: () => void;
  /** Teksten på bekreftknappen, f.eks. «Slett alt» (3.6). Standard «Slett». */
  bekreft?: string;
  /** Stilen på bekreftknappen. Standard `button-danger`; import og eksport bruker primær (3.7). */
  bekreftStil?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const avbryt = useRef<HTMLButtonElement>(null);
  const opphav = useRef<HTMLElement | null>(null);
  /** Satt når *Slett* alt har plassert fokus, så lukkingen ikke flytter det tilbake. */
  const fokusSatt = useRef(false);
  const tittelId = useId();
  const tekstId = useId();

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (åpen && !d.open) {
      opphav.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      fokusSatt.current = false;
      d.showModal();
      avbryt.current?.focus();
    } else if (!åpen && d.open) {
      d.close();
    }
  }, [åpen]);

  /** Fokusfellen: Tab fra siste knapp gir første, Shift+Tab fra første gir siste. */
  function vedTast(e: KeyboardEvent<HTMLDialogElement>) {
    if (e.key !== "Tab") return;
    const knapper = [...e.currentTarget.querySelectorAll<HTMLElement>("button")];
    const første = knapper[0];
    const siste = knapper[knapper.length - 1];
    const aktiv = document.activeElement;
    if (e.shiftKey && (aktiv === første || !e.currentTarget.contains(aktiv))) {
      e.preventDefault();
      siste?.focus();
    } else if (!e.shiftKey && (aktiv === siste || !e.currentTarget.contains(aktiv))) {
      e.preventDefault();
      første?.focus();
    }
  }

  function slett() {
    fokusSatt.current = true;
    dialog.current?.close();
    const knapp = opphav.current;
    if (knapp?.isConnected) fokuser(knapp);
    vedSlett();
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby={tittelId}
      aria-describedby={tekst ? tekstId : undefined}
      onKeyDown={vedTast}
      onClose={() => {
        const knapp = opphav.current;
        if (!fokusSatt.current && knapp?.isConnected) fokuser(knapp);
        fokusSatt.current = false;
        opphav.current = null;
        vedLukk();
      }}
      className="m-auto w-[calc(100%-2*var(--margin-mobile))] max-w-md rounded-xl bg-surface-raised p-6 text-text-primary shadow-dialog backdrop:bg-black/50"
    >
      <h2 id={tittelId} className="text-title">
        {tittel}
      </h2>
      {tekst && (
        <p id={tekstId} className="mt-2">
          {tekst}
        </p>
      )}
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <button ref={avbryt} type="button" className={SEKUNDÆR} onClick={() => dialog.current?.close()}>
          Avbryt
        </button>
        <button type="button" className={bekreftStil} onClick={slett}>
          {bekreft}
        </button>
      </div>
    </dialog>
  );
}
