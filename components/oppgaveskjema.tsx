"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { HakeIkon, PilVenstreIkon } from "@/components/ikoner";
import { TOMT_UTKAST, erTomtUtkast, sjekkUtkast, type Utkast } from "@/kjerne/oppgave";
import { prosjektnavn } from "@/kjerne/prosjekter";
import { etikettSkjema, type Oppgave } from "@/kjerne/skjema";
import { butikk, useButikk } from "@/lib/store";

const ETIKETTER: readonly NonNullable<Oppgave["etikett"]>[] = etikettSkjema.options;
const PRIORITETER: readonly Oppgave["prioritet"][] = ["Lav", "Middels", "Høy"];

const KNAPP = "min-h-11 rounded-full px-5 text-body font-medium";
/** button-primary, button-secondary og button-danger, som ellers i appen. */
const PRIMÆR = `${KNAPP} bg-accent text-text-on-pastel`;
const SEKUNDÆR = `${KNAPP} border border-border-input bg-surface-raised text-text-primary`;
const FARE = `${KNAPP} bg-warn text-surface-raised`;

/** `text-field`: kortflate, `border-input`, rund `md`. */
const FELT =
  "mt-1 block min-h-11 w-full rounded-md border border-border-input bg-surface-raised px-3 py-2 text-body text-text-primary placeholder:text-text-muted";
const LEDETEKST = "block text-meta text-text-primary";

/** Valgt knapp: pastellfyll og 2 px kant i `accent-ink`, som `filter-chip`. */
const VALG = "flex min-h-11 items-center justify-center gap-1.5 border text-meta";
const VALG_AV = `${VALG} border-border-input bg-surface-raised text-text-primary`;
const VALG_PÅ = `${VALG} border-2 border-accent-ink bg-accent font-medium text-text-on-pastel`;

/** Gjeldende utkast, eller et tomt skjema når ingenting er skrevet. */
function gjeldende(): Utkast {
  return butikk.getState().visning.utkast ?? TOMT_UTKAST;
}

function endre(felt: Partial<Utkast>) {
  butikk.getState().settUtkast({ ...gjeldende(), ...felt });
}

/**
 * Skjemaet «Ny oppgave» (FR-1–5, UX-DR9/10). Feltene leses fra og skrives
 * til butikkens `visning.utkast`, så det som er skrevet ligger igjen om
 * skjemaet lukkes med nettleserens tilbakeknapp. Tilbakepil og Esc spør
 * «Forkaste endringene?» når skjemaet er ulikt et tomt skjema. Lagre og
 * lukking går til `/` med `router.replace`, så tilbakeknappen ikke åpner
 * skjemaet igjen.
 */
export function Oppgaveskjema() {
  const router = useRouter();
  const utkast = useButikk((s) => s.visning.utkast) ?? TOMT_UTKAST;
  const oppgaver = useButikk((s) => s.dokument?.oppgaver ?? null);
  const prosjekter = useMemo(() => (oppgaver ? prosjektnavn(oppgaver) : []), [oppgaver]);
  const [feil, settFeil] = useState(false);
  const [fristFeil, settFristFeil] = useState(false);

  const tekst = useRef<HTMLInputElement>(null);
  const frist = useRef<HTMLInputElement>(null);
  /**
   * Halvt utfylt dato: feltet gir `value=""`, men `validity.badInput` er sann.
   * Leses fra feltet, fordi nettleseren ikke alltid sender `input` når verdien står på "".
   */
  const fristUfullstendig = () => frist.current?.validity.badInput ?? false;
  const dialog = useRef<HTMLDialogElement>(null);
  const avbryt = useRef<HTMLButtonElement>(null);

  const id = useId();
  const tittel = `${id}-tittel`;
  const tekstId = `${id}-tekst`;
  const hjelpId = `${id}-hjelp`;
  const feilId = `${id}-feil`;
  const fristId = `${id}-frist`;
  const fristFeilId = `${id}-frist-feil`;
  const prosjektId = `${id}-prosjekt`;
  const forslagId = `${id}-forslag`;
  const notaterId = `${id}-notater`;
  const etikettId = `${id}-etikett`;
  const prioritetId = `${id}-prioritet`;
  const dialogTittel = `${id}-dialog`;

  useEffect(() => {
    tekst.current?.focus();
  }, []);

  function lukk() {
    router.replace("/");
  }

  /** Tilbakepil og Esc: spør først når noe er endret. */
  function beOmLukking() {
    if (erTomtUtkast(gjeldende()) && !fristUfullstendig()) {
      lukk();
      return;
    }
    if (dialog.current?.open) return;
    dialog.current?.showModal();
    avbryt.current?.focus();
  }

  function forkast() {
    butikk.getState().settUtkast(null);
    dialog.current?.close();
    lukk();
  }

  function lagre(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const nå = gjeldende();
    const sjekk = sjekkUtkast(nå);
    const tomTekst = !sjekk.ok && sjekk.feil === "tom-tekst";
    // Sjekkes for seg, så begge feilene vises når begge feltene er feil.
    const ugyldigFrist =
      fristUfullstendig() || !sjekkUtkast({ ...nå, tekst: "x" }).ok;
    settFeil(tomTekst);
    settFristFeil(ugyldigFrist);
    if (tomTekst || ugyldigFrist) {
      (tomTekst ? tekst : frist).current?.focus();
      return;
    }
    // Med sperret skriving gir kommandoen `null`, skjemaet står åpent, og banneret forklarer.
    if (butikk.getState().opprettOppgave(nå) !== null) lukk();
  }

  function vedTast(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key !== "Escape" || dialog.current?.contains(e.target as Node)) return;
    e.preventDefault();
    beOmLukking();
  }

  function vedPrioritetTast(e: KeyboardEvent<HTMLDivElement>) {
    // Med Alt/Ctrl/Meta tilhører piltasten nettleseren (Alt+venstre er «tilbake»).
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const steg = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (steg === undefined) return;
    e.preventDefault();
    const i = PRIORITETER.indexOf(gjeldende().prioritet);
    const ny = PRIORITETER[(i + steg + PRIORITETER.length) % PRIORITETER.length];
    endre({ prioritet: ny });
    e.currentTarget.querySelector<HTMLElement>(`[data-verdi="${ny}"]`)?.focus();
  }

  const beskrivelse = feil ? `${feilId} ${hjelpId}` : hjelpId;

  return (
    <div onKeyDown={vedTast}>
      <form onSubmit={lagre} noValidate aria-labelledby={tittel}>
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Tilbake"
            onClick={beOmLukking}
            className="-ml-2.5 flex size-11 shrink-0 items-center justify-center rounded-full text-text-primary"
          >
            <PilVenstreIkon className="size-6" />
          </button>
          <h1 id={tittel} className="min-w-0 flex-1 text-title">
            Ny oppgave
          </h1>
          <button type="submit" className={PRIMÆR}>
            Lagre
          </button>
        </div>

        <div className="mt-5">
          <label htmlFor={tekstId} className={LEDETEKST}>
            Oppgave <span aria-hidden="true">*</span>
          </label>
          <input
            ref={tekst}
            id={tekstId}
            type="text"
            autoComplete="off"
            aria-required="true"
            aria-invalid={feil || undefined}
            aria-describedby={beskrivelse}
            value={utkast.tekst}
            onChange={(e) => {
              endre({ tekst: e.target.value });
              if (feil && e.target.value.trim() !== "") settFeil(false);
            }}
            className={`${FELT} ${feil ? "border-2 border-warn" : ""}`}
          />
          {feil && (
            <p id={feilId} className="mt-1 text-meta text-warn">
              Skriv inn hva du skal gjøre
            </p>
          )}
          <p id={hjelpId} className="mt-1 text-meta text-text-muted">
            Bare oppgaveteksten er påkrevd. Resten kan stå tomt.
          </p>
        </div>

        <div className="mt-4">
          <label htmlFor={fristId} className={LEDETEKST}>
            Frist
          </label>
          <input
            ref={frist}
            id={fristId}
            type="date"
            max="9999-12-31"
            aria-invalid={fristFeil || undefined}
            aria-describedby={fristFeil ? fristFeilId : undefined}
            value={utkast.frist}
            onChange={(e) => {
              endre({ frist: e.target.value });
              if (fristFeil) settFristFeil(false);
            }}
            className={`${FELT} ${fristFeil ? "border-2 border-warn" : ""}`}
          />
          {fristFeil && (
            <p id={fristFeilId} className="mt-1 text-meta text-warn">
              Skriv inn en gyldig dato
            </p>
          )}
        </div>

        <div className="mt-4">
          <label htmlFor={prosjektId} className={LEDETEKST}>
            Prosjekt
          </label>
          <input
            id={prosjektId}
            type="text"
            autoComplete="off"
            list={forslagId}
            value={utkast.prosjekt}
            onChange={(e) => endre({ prosjekt: e.target.value })}
            className={FELT}
          />
          <datalist id={forslagId}>
            {prosjekter.map((navn) => (
              <option key={navn} value={navn} />
            ))}
          </datalist>
        </div>

        <div role="group" aria-labelledby={etikettId} className="mt-4">
          <p id={etikettId} className={LEDETEKST}>
            Etikett
          </p>
          <div className="mt-1 flex flex-wrap gap-2">
            {ETIKETTER.map((etikett) => {
              const valgt = utkast.etikett === etikett;
              return (
                <button
                  key={etikett}
                  type="button"
                  aria-pressed={valgt}
                  onClick={() => endre({ etikett: valgt ? null : etikett })}
                  className={`${valgt ? VALG_PÅ : VALG_AV} rounded-full px-4`}
                >
                  {valgt && <HakeIkon className="size-4 shrink-0" />}
                  {etikett}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4">
          <p id={prioritetId} className={LEDETEKST}>
            Prioritet
          </p>
          <div
            role="group"
            aria-labelledby={prioritetId}
            onKeyDown={vedPrioritetTast}
            className="mt-1 grid grid-cols-3 gap-2"
          >
            {PRIORITETER.map((prioritet) => {
              const valgt = utkast.prioritet === prioritet;
              return (
                <button
                  key={prioritet}
                  type="button"
                  data-verdi={prioritet}
                  aria-pressed={valgt}
                  onClick={() => endre({ prioritet })}
                  className={`${valgt ? VALG_PÅ : VALG_AV} rounded-md px-2`}
                >
                  {prioritet}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4">
          <label htmlFor={notaterId} className={LEDETEKST}>
            Notater
          </label>
          <textarea
            id={notaterId}
            rows={4}
            value={utkast.notater}
            onChange={(e) => endre({ notater: e.target.value })}
            className={`${FELT} resize-y`}
          />
        </div>
      </form>

      <dialog
        ref={dialog}
        aria-labelledby={dialogTittel}
        className="m-auto w-[calc(100%-2*var(--margin-mobile))] max-w-md rounded-xl bg-surface-raised p-6 text-text-primary shadow-dialog backdrop:bg-black/50"
      >
        <h2 id={dialogTittel} className="text-title">
          Forkaste endringene?
        </h2>
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button ref={avbryt} type="button" className={SEKUNDÆR} onClick={() => dialog.current?.close()}>
            Avbryt
          </button>
          <button type="button" className={FARE} onClick={forkast}>
            Forkast
          </button>
        </div>
      </dialog>
    </div>
  );
}
