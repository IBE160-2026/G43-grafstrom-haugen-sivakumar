"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Bryter } from "@/components/bryter";
import { HakeIkon, PilVenstreIkon } from "@/components/ikoner";
import { useKiPåminnelse } from "@/components/ki-paminnelse";
import { TIDLIGSTE_FRIST, TOMT_UTKAST, likeUtkast, sjekkUtkast, utkastFra, type Utkast } from "@/kjerne/oppgave";
import { prosjektnavn } from "@/kjerne/prosjekter";
import { etikettSkjema, type Oppgave } from "@/kjerne/skjema";
import { LÅS_VALG } from "@/kjerne/tekster";
import { butikk, useButikk } from "@/lib/store";

const ETIKETTER: readonly NonNullable<Oppgave["etikett"]>[] = etikettSkjema.options;
const PRIORITETER: readonly Oppgave["prioritet"][] = ["Lav", "Middels", "Høy"];

const KNAPP = "min-h-11 rounded-full px-5 text-body font-medium";
/** button-primary, button-secondary og button-danger, som ellers i appen. */
export const PRIMÆR = `${KNAPP} bg-accent text-text-on-pastel`;
export const SEKUNDÆR = `${KNAPP} border border-border-input bg-surface-raised text-text-primary`;
export const FARE = `${KNAPP} bg-warn text-surface-raised`;

/** `text-field`: kortflate, `border-input`, rund `md`. */
const FELT =
  "mt-1 block min-h-11 w-full rounded-md border border-border-input bg-surface-raised px-3 py-2 text-body text-text-primary placeholder:text-text-muted";
const LEDETEKST = "block text-meta text-text-primary";

/** Valgt knapp: pastellfyll og 2 px kant i `accent-ink`, som `filter-chip`. */
const VALG = "flex min-h-11 items-center justify-center gap-1.5 border text-meta";
const VALG_AV = `${VALG} border-border-input bg-surface-raised text-text-primary`;
const VALG_PÅ = `${VALG} border-2 border-accent-ink bg-accent font-medium text-text-on-pastel`;

/**
 * Skjemaet «Ny oppgave» (FR-1–5, UX-DR9/10). Feltene leses fra og skrives
 * til butikkens `visning.utkast`, så det som er skrevet ligger igjen om
 * skjemaet lukkes med nettleserens tilbakeknapp. «Endret» måles mot et tomt
 * skjema. Lagre og lukking går til `/` med `router.replace`, så
 * tilbakeknappen ikke åpner skjemaet igjen.
 */
export function NyOppgaveskjema() {
  const router = useRouter();
  const utkast = useButikk((s) => s.visning.utkast) ?? TOMT_UTKAST;
  return (
    <Oppgaveskjema
      tittel="Ny oppgave"
      verdi={utkast}
      // Et tomt skjema er det samme som ingen utkast, så *Forkast* tømmer det.
      settVerdi={(u) => butikk.getState().settUtkast(likeUtkast(u, TOMT_UTKAST) ? null : u)}
      startverdi={TOMT_UTKAST}
      // Med sperret skriving gir kommandoen `null`, skjemaet står åpent, og banneret forklarer.
      vedLagre={(u) => butikk.getState().opprettOppgave(u) !== null}
      vedLukk={() => router.replace("/")}
    />
  );
}

/**
 * Skjemaet «Endre oppgave» (FR-6, 1.7): utfylt med oppgavens verdier og med
 * Sammendrag. Endringene står i lokal tilstand og rører aldri
 * `visning.utkast`, så et påbegynt Ny-utkast blir stående. «Endret» måles
 * mot oppgaven slik den var da skjemaet ble åpnet.
 */
export function EndreOppgaveskjema({ oppgave, vedLukk }: { oppgave: Oppgave; vedLukk: () => void }) {
  const [start] = useState(() => utkastFra(oppgave));
  const [verdi, settVerdi] = useState(start);
  return (
    <Oppgaveskjema
      tittel="Endre oppgave"
      medSammendrag
      verdi={verdi}
      settVerdi={settVerdi}
      startverdi={start}
      vedLagre={(u) => butikk.getState().endreOppgave(oppgave.id, u)}
      vedLukk={vedLukk}
    />
  );
}

/**
 * Selve skjemaet, kontrollert av innpakningen. Tilbakepil og Esc spør
 * «Forkaste endringene?» når skjemaet er ulikt `startverdi`. *Forkast*
 * setter verdien tilbake til `startverdi` og lukker. Lagre kaller
 * `vedLagre`, og lukker når den gir `true`.
 */
function Oppgaveskjema({
  tittel: overskrift,
  verdi: utkast,
  settVerdi,
  startverdi,
  vedLagre,
  vedLukk,
  medSammendrag = false,
}: {
  tittel: string;
  verdi: Utkast;
  settVerdi: (utkast: Utkast) => void;
  startverdi: Utkast;
  /** Lagrer utkastet. `false` når ingenting ble lagret (f.eks. sperret skriving). */
  vedLagre: (utkast: Utkast) => boolean;
  vedLukk: () => void;
  medSammendrag?: boolean;
}) {
  function endre(felt: Partial<Utkast>) {
    settVerdi({ ...utkast, ...felt });
  }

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
  const sammendragId = `${id}-sammendrag`;
  const etikettId = `${id}-etikett`;
  const prioritetId = `${id}-prioritet`;
  const dialogTittel = `${id}-dialog`;
  const påminnelseId = `${id}-paminnelse`;
  const påminnelse = useKiPåminnelse(utkast.skjultForKi);

  useEffect(() => {
    tekst.current?.focus();
  }, []);

  /** Tilbakepil og Esc: spør først når noe er endret. */
  function beOmLukking() {
    if (likeUtkast(utkast, startverdi) && !fristUfullstendig()) {
      vedLukk();
      return;
    }
    if (dialog.current?.open) return;
    dialog.current?.showModal();
    avbryt.current?.focus();
  }

  function forkast() {
    settVerdi(startverdi);
    dialog.current?.close();
    vedLukk();
  }

  function lagre(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const sjekk = sjekkUtkast(utkast);
    const tomTekst = !sjekk.ok && sjekk.feil === "tom-tekst";
    // Sjekkes for seg, så begge feilene vises når begge feltene er feil.
    const ugyldigFrist =
      fristUfullstendig() || !sjekkUtkast({ ...utkast, tekst: "x" }).ok;
    settFeil(tomTekst);
    settFristFeil(ugyldigFrist);
    if (tomTekst || ugyldigFrist) {
      (tomTekst ? tekst : frist).current?.focus();
      return;
    }
    if (vedLagre(utkast)) vedLukk();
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
    const i = PRIORITETER.indexOf(utkast.prioritet);
    const ny = PRIORITETER[(i + steg + PRIORITETER.length) % PRIORITETER.length];
    endre({ prioritet: ny });
    e.currentTarget.querySelector<HTMLElement>(`[data-verdi="${ny}"]`)?.focus();
  }

  const beskrivelse = [feil && feilId, hjelpId, påminnelse && påminnelseId].filter(Boolean).join(" ");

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
            {overskrift}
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
          {påminnelse && (
            <p id={påminnelseId} data-ki-paminnelse className="mt-1 text-meta text-text-muted">
              {påminnelse}
            </p>
          )}
        </div>

        <div className="mt-4">
          <label htmlFor={fristId} className={LEDETEKST}>
            Frist
          </label>
          <input
            ref={frist}
            id={fristId}
            type="date"
            min={TIDLIGSTE_FRIST}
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

        {medSammendrag && (
          <div className="mt-4">
            <label htmlFor={sammendragId} className={LEDETEKST}>
              Sammendrag
            </label>
            <input
              id={sammendragId}
              type="text"
              autoComplete="off"
              value={utkast.sammendrag}
              onChange={(e) => endre({ sammendrag: e.target.value })}
              className={FELT}
            />
          </div>
        )}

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

        {/* 🔒 (FR-38): nederst i skjemaet, også når KI er av. Følger utkastet og Lagre. */}
        <div className="mt-4">
          <Bryter
            etikett={LÅS_VALG.oppgave}
            på={utkast.skjultForKi}
            vedEndring={(skjultForKi) => endre({ skjultForKi })}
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
