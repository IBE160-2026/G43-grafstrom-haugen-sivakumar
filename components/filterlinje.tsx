"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { HakeIkon } from "@/components/ikoner";
import { Søkefelt } from "@/components/sokefelt";
import { SORTERINGER, type Etikett, type Filter, type Prioritet, type Sortering } from "@/kjerne/filter";
import { LISTER } from "@/kjerne/smarte-lister";
import { butikk, useButikk } from "@/lib/store";

const ETIKETTER: readonly Etikett[] = ["Skole", "Jobb", "Privat"];
const PRIORITETER: readonly Prioritet[] = ["Høy", "Middels", "Lav"];

/** Samme brytepunkt som `md:` i Tailwind. Over det er arket et nedtrekk. */
const PC = "(min-width: 48rem)";

const CHIP = "flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-meta";
/** `filter-chip`: valgt har pastellfyll, 2 px kant i `accent-ink` og hake. */
const CHIP_AV = `${CHIP} border-border-hairline bg-surface-raised text-text-primary`;
const CHIP_PÅ = `${CHIP} border-2 border-accent-ink bg-accent font-medium text-text-on-pastel`;

/** En filterknapp som kan trykkes inn. Hake og `aria-pressed` gjør at farge aldri er eneste signal. */
function Filterknapp({
  valgt,
  onClick,
  children,
}: {
  valgt: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button type="button" aria-pressed={valgt} onClick={onClick} className={valgt ? CHIP_PÅ : CHIP_AV}>
      {valgt && <HakeIkon className="size-4 shrink-0" />}
      {children}
    </button>
  );
}

/** En gruppe valg i arket. Ett valg per kategori: nytt valg erstatter, trykk på valgt fjerner. */
function Valggruppe<T extends string>({
  tittel,
  valg,
  valgt,
  velg,
  tomtekst,
}: {
  tittel: string;
  valg: readonly T[];
  valgt: T | null;
  velg: (verdi: T | null) => void;
  tomtekst?: string;
}) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id} className="mt-5 first:mt-0">
      <h3 id={id} className="section-label mb-2 text-text-muted">
        {tittel}
      </h3>
      {valg.length === 0 ? (
        <p className="text-meta text-text-muted">{tomtekst}</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {valg.map((verdi) => (
            <Filterknapp key={verdi} valgt={verdi === valgt} onClick={() => velg(verdi === valgt ? null : verdi)}>
              {verdi}
            </Filterknapp>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Etikettknappene Alle / Skole / Jobb / Privat (`filter-chip`). Én etikett
 * er valgt om gangen, og valget ligger i `visning.filter.etikett`, så
 * Oppgaver og Kalender (5.6, beslutning 2B) deler det.
 */
export function Etikettknapper() {
  const etikett = useButikk((s) => s.visning.filter.etikett);
  const settEtikett = (verdi: Etikett | null) => butikk.getState().settFilter({ etikett: verdi });
  return (
    <>
      <Filterknapp valgt={etikett === null} onClick={() => settEtikett(null)}>
        Alle
      </Filterknapp>
      {ETIKETTER.map((e) => (
        <Filterknapp key={e} valgt={etikett === e} onClick={() => settEtikett(e)}>
          {e}
        </Filterknapp>
      ))}
    </>
  );
}

/**
 * Filterknappene på Oppgaver (UX-DR11): etikett, «☰ Filter» med ark nedenfra
 * på mobil og nedtrekk på PC, aktive valg fra arket som knapper med «×», og
 * sorteringsmenyen. Filteret ligger i butikkens `visning`, sorteringen hos
 * lista. Søkefeltet (2.6) står sist på første rad fra `md`. Mens et søk er
 * aktivt (`søker`), ser trefflista bort fra filteret, så filterknappene og
 * sorteringen skjules; filteret står som før når søket lukkes. Feltet står
 * på samme plass i treet hele tiden, så det beholder fokus.
 */
export function Filterlinje({
  prosjekter,
  sortering,
  settSortering,
  filterKnapp,
  søker,
}: {
  /** Prosjektnavnene på de aktive oppgavene. */
  prosjekter: readonly string[];
  sortering: Sortering;
  settSortering: (sortering: Sortering) => void;
  /** «☰ Filter», som får fokus når en knapp som hadde fokus forsvinner. */
  filterKnapp: RefObject<HTMLButtonElement | null>;
  /** Søket har minst ett ord: bare søkefeltet vises. */
  søker: boolean;
}) {
  const filter = useButikk((s) => s.visning.filter);
  const settFilter = (endring: Partial<Filter>) => butikk.getState().settFilter(endring);

  const aktive: { kategori: "prioritet" | "frist" | "prosjekt"; verdi: string }[] = [];
  if (filter.prioritet) aktive.push({ kategori: "prioritet", verdi: filter.prioritet });
  if (filter.frist) aktive.push({ kategori: "frist", verdi: filter.frist });
  if (filter.prosjekt) aktive.push({ kategori: "prosjekt", verdi: filter.prosjekt });

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        {!søker && (
          <>
            <Etikettknapper />
            <Filterark filter={filter} prosjekter={prosjekter} settFilter={settFilter} knapp={filterKnapp} />
          </>
        )}
        <Søkefelt className="hidden md:ml-auto md:flex md:w-64" />
      </div>
      <div className={`mt-2 flex-wrap items-center gap-2 ${søker ? "hidden" : "flex"}`}>
        {aktive.map(({ kategori, verdi }) => (
          <button
            key={kategori}
            type="button"
            aria-label={`Fjern filter: ${verdi}`}
            onClick={() => {
              settFilter({ [kategori]: null });
              filterKnapp.current?.focus();
            }}
            className={CHIP_PÅ}
          >
            {verdi}
            <span aria-hidden="true" className="text-body leading-none">
              ×
            </span>
          </button>
        ))}
        <Sorteringsmeny sortering={sortering} settSortering={settSortering} />
      </div>
    </div>
  );
}

/**
 * «☰ Filter» og arket. På mobil er arket en modal dialog nederst på skjermen
 * (fokusfelle og bakteppe), på PC et nedtrekk under knappen. Esc lukker
 * begge, og fokus går tilbake til knappen.
 */
function Filterark({
  filter,
  prosjekter,
  settFilter,
  knapp,
}: {
  filter: Filter;
  prosjekter: readonly string[];
  settFilter: (endring: Partial<Filter>) => void;
  knapp: RefObject<HTMLButtonElement | null>;
}) {
  const [åpen, settÅpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const omslag = useRef<HTMLDivElement>(null);
  const tittel = useId();
  const arkId = useId();

  function åpne() {
    const d = dialog.current;
    if (!d || d.open) return;
    if (window.matchMedia(PC).matches) d.show();
    else d.showModal();
    settÅpen(true);
    (d.querySelector<HTMLElement>("[aria-pressed=true]") ?? d.querySelector<HTMLElement>("button"))?.focus();
  }

  function lukk(tilbakeFokus: boolean) {
    dialog.current?.close();
    settÅpen(false);
    if (tilbakeFokus) knapp.current?.focus();
  }

  // Nedtrekket på PC lukkes av klikk utenfor, og arket lukkes når skjermen
  // går over brytepunktet, siden mobil og PC åpner det på hver sin måte.
  useEffect(() => {
    if (!åpen) return;
    const medier = window.matchMedia(PC);
    const vedBytte = () => lukk(dialog.current?.contains(document.activeElement) ?? false);
    const vedTrykk = (e: PointerEvent) => {
      const d = dialog.current;
      if (!d?.open || d.matches(":modal")) return;
      if (!omslag.current?.contains(e.target as Node)) lukk(false);
    };
    medier.addEventListener("change", vedBytte);
    document.addEventListener("pointerdown", vedTrykk);
    return () => {
      medier.removeEventListener("change", vedBytte);
      document.removeEventListener("pointerdown", vedTrykk);
    };
    // `lukk` bruker bare refs og stabile settere.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [åpen]);

  // På omslaget, så Esc også virker fra «☰ Filter».
  function vedTast(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Escape" && dialog.current?.open) {
      e.preventDefault();
      lukk(true);
    }
  }

  return (
    <div
      ref={omslag}
      onKeyDown={vedTast}
      // Nedtrekket på PC lukkes når fokus går ut av det (Tab), uten å ta fokus.
      onBlur={(e) => {
        const d = dialog.current;
        if (!d?.open || d.matches(":modal")) return;
        if (!omslag.current?.contains(e.relatedTarget as Node | null)) lukk(false);
      }}
      className="relative"
    >
      <button
        ref={knapp}
        type="button"
        aria-haspopup="dialog"
        aria-controls={arkId}
        aria-expanded={åpen}
        onClick={() => (åpen ? lukk(true) : åpne())}
        className={CHIP_AV}
      >
        <span aria-hidden="true">☰</span>
        Filter
      </button>
      <dialog
        ref={dialog}
        id={arkId}
        aria-labelledby={tittel}
        // Den modale dialogen lukkes av Esc også uten `onKeyDown` (`cancel`).
        onClose={() => settÅpen(false)}
        // Klikk på bakteppet treffer selve dialogen, ikke innholdet.
        onClick={(e) => e.target === e.currentTarget && lukk(true)}
        className="fixed inset-x-0 top-auto bottom-0 m-0 max-h-[85dvh] w-full max-w-none overflow-y-auto rounded-t-xl bg-surface-raised p-0 text-text-primary shadow-dialog backdrop:bg-black/50 md:absolute md:inset-x-auto md:top-full md:bottom-auto md:left-0 md:z-20 md:mt-2 md:w-80 md:rounded-xl md:border md:border-border-hairline"
      >
        <div className="p-5">
          <h2 id={tittel} className="text-title">
            Filter
          </h2>
          <div className="mt-4">
            <Valggruppe
              tittel="Prioritet"
              valg={PRIORITETER}
              valgt={filter.prioritet}
              velg={(prioritet) => settFilter({ prioritet })}
            />
            <Valggruppe
              tittel="Frist"
              valg={LISTER}
              valgt={filter.frist}
              velg={(frist) => settFilter({ frist })}
            />
            <Valggruppe
              tittel="Prosjekt"
              valg={prosjekter}
              valgt={filter.prosjekt}
              velg={(prosjekt) => settFilter({ prosjekt })}
              tomtekst="Ingen aktive oppgaver har prosjekt."
            />
          </div>
          <div className="mt-6 flex justify-end">
            <button
              type="button"
              onClick={() => lukk(true)}
              className="min-h-11 rounded-full border border-border-input bg-surface-raised px-5 text-body font-medium text-text-primary"
            >
              Ferdig
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}

/** «⇅ <valgt>» med en liten meny. Valgt sortering har hake. */
function Sorteringsmeny({
  sortering,
  settSortering,
}: {
  sortering: Sortering;
  settSortering: (sortering: Sortering) => void;
}) {
  const [åpen, settÅpen] = useState(false);
  const knapp = useRef<HTMLButtonElement>(null);
  const meny = useRef<HTMLUListElement>(null);
  const omslag = useRef<HTMLDivElement>(null);
  const menyId = useId();

  const punkter = () => [...(meny.current?.querySelectorAll<HTMLElement>("[role=menuitemradio]") ?? [])];

  useEffect(() => {
    if (!åpen) return;
    (punkter().find((p) => p.getAttribute("aria-checked") === "true") ?? punkter()[0])?.focus();
    const vedTrykk = (e: PointerEvent) => {
      if (!omslag.current?.contains(e.target as Node)) settÅpen(false);
    };
    document.addEventListener("pointerdown", vedTrykk);
    return () => document.removeEventListener("pointerdown", vedTrykk);
  }, [åpen]);

  function lukk() {
    settÅpen(false);
    knapp.current?.focus();
  }

  function vedTast(e: KeyboardEvent<HTMLUListElement>) {
    const alle = punkter();
    const i = alle.indexOf(document.activeElement as HTMLElement);
    switch (e.key) {
      case "Escape":
        e.preventDefault();
        lukk();
        return;
      case "Tab":
        settÅpen(false);
        return;
      case "ArrowDown":
        e.preventDefault();
        alle[(i + 1) % alle.length]?.focus();
        return;
      case "ArrowUp":
        e.preventDefault();
        alle[(i - 1 + alle.length) % alle.length]?.focus();
        return;
      case "Home":
        e.preventDefault();
        alle[0]?.focus();
        return;
      case "End":
        e.preventDefault();
        alle[alle.length - 1]?.focus();
        return;
    }
  }

  return (
    <div ref={omslag} className="relative ml-auto">
      <button
        ref={knapp}
        type="button"
        aria-haspopup="menu"
        aria-expanded={åpen}
        aria-controls={åpen ? menyId : undefined}
        onClick={() => settÅpen((v) => !v)}
        className="flex min-h-11 items-center gap-1 rounded-full px-3 text-meta text-text-primary"
      >
        <span aria-hidden="true">⇅</span>
        <span className="sr-only">Sortering: </span>
        {sortering}
      </button>
      {åpen && (
        <ul
          ref={meny}
          id={menyId}
          role="menu"
          aria-label="Sortering"
          onKeyDown={vedTast}
          className="absolute top-full right-0 z-20 mt-1 min-w-44 rounded-md border border-border-hairline bg-surface-raised py-1 text-text-primary shadow-dialog"
        >
          {SORTERINGER.map((s) => (
            <li key={s} role="none">
              <button
                type="button"
                role="menuitemradio"
                aria-checked={s === sortering}
                tabIndex={-1}
                onClick={() => {
                  settSortering(s);
                  lukk();
                }}
                className="flex min-h-11 w-full items-center gap-2 px-4 text-left text-body"
              >
                <span className="flex size-4 shrink-0 items-center">
                  {s === sortering && <HakeIkon className="size-4" />}
                </span>
                {s}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
