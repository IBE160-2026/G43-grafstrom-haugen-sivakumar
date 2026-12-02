"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Detaljpanelet, FAB, PANEL, useDetaljpanel } from "@/components/detaljpanel";
import { Etikettknapper } from "@/components/filterlinje";
import { Hendelsesrad } from "@/components/hendelsesrad";
import { ForrigeIkon, NesteIkon, PilNedIkon } from "@/components/ikoner";
import type { Nymodus } from "@/components/nymodus";
import { Oktkort } from "@/components/oktkort";
import { Oppgavekort } from "@/components/oppgavekort";
import {
  UKEDAGER_KORT,
  UKEDAGSNAVN,
  celletittel,
  dagIMåned,
  dagOverskrift,
  dagTekst,
  elementerEtterDag,
  flyttDag,
  flyttMåned,
  gyldigDag,
  ingenFrist,
  månedsoverskrift,
  månedsrutenett,
  sammeMåned,
  synligeIDag,
  type Kalenderelement,
} from "@/kjerne/kalender";
import { TOMT_HENDELSESUTKAST } from "@/kjerne/hendelsesutkast";
import { TOMT_UTKAST } from "@/kjerne/oppgave";
import type { Oppgave } from "@/kjerne/skjema";
import { KALENDER_TEKSTER, flereTil, ingenFristOverskrift } from "@/kjerne/tekster";
import { lokalDato } from "@/kjerne/tid";
import { KALENDER, medParameter } from "@/lib/ruter";
import { butikk, useButikk } from "@/lib/store";

/** Høyst så mange titler i en dag fra `md`; resten blir «+n til». */
const MAKS_I_DAG = 3;

/** Knappene i topplinjen: minst 44 × 44 px. */
const TOPPKNAPP =
  "flex min-h-11 min-w-11 items-center justify-center rounded-full border border-border-input bg-surface-raised px-3 text-meta font-medium text-text-primary";

/** «+ Ny» (`button-primary`, liten). */
const NY_KNAPP =
  "flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full bg-accent px-4 text-meta font-medium text-text-on-pastel";

/** Opak flate under gløden på mobil og nettbrett, så dempet tekst og varselfarge aldri står på gløden. */
const FLATE = "-mx-margin-mobile bg-surface-base px-margin-mobile md:-mx-margin-desktop md:px-margin-desktop";

/** Dagslista: under rutenettet under `lg`, panelet til høyre fra `lg`. */
const DAGSLISTE = `${FLATE} mt-6 pt-4 pb-2 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:sticky lg:top-6 lg:m-0 lg:w-panel lg:rounded-lg lg:border lg:border-border-hairline lg:bg-surface-raised lg:p-4`;

/** Adressen til Kalender med valgt dag. */
function kalenderRute(dag: string): string {
  return `${KALENDER}?dag=${dag}`;
}

/**
 * Kalender med månedsvisning (FR-27, UX-DR17, 5.6) på `/kalender?dag=YYYY-MM-DD`.
 * Hva som vises på hver dag, avgjør kjernen (`kjerne/kalender.ts`). Valgt dag
 * står i adressen og skrives med `router.replace`; uten eller med ugyldig
 * `?dag` er valgt dag i dag. Rutenettet er en `grid` med roving tabindex, og
 * piltastene flytter valgt dag (±1 / ±7), også over månedsgrensen.
 *
 * Under `md` har dagene prikker, fra `md` titler (høyst tre, så «+n til»).
 * Dagslista står under rutenettet, fra `lg` i panelet til høyre. Detaljene og
 * skjemaet Ny åpnes over Kalender (beslutning 1B) med samme parametre som på
 * Oppgaver, og lukking går tilbake til `/kalender?dag=…`. «+ Ny» og den
 * flytende knappen fyller ut valgt dag som frist og dato i utkastene.
 */
export function Kalender({
  dag: dagParam,
  ny: nymodus,
  oppgaveId,
  hendelseId,
  endreOkt = null,
  nyTid = null,
}: {
  /** `?dag=` slik den står i adressen, også ugyldig. */
  dag: string | null;
  ny: Nymodus | null;
  oppgaveId: string | null;
  hendelseId: string | null;
  /** Økta der *Endre tid* starter åpent i detaljen (6.8), fra `?endreOkt=`. */
  endreOkt?: string | null;
  /** Økta der *Foreslå ny tid* sendes når detaljen åpnes (6.9), fra `?nyTid=`. */
  nyTid?: string | null;
}) {
  const router = useRouter();
  const nå = useButikk((s) => s.nå);
  const oppgaver = useButikk((s) => s.dokument?.oppgaver ?? null);
  const hendelser = useButikk((s) => s.dokument?.hendelser ?? null);
  const økter = useButikk((s) => s.dokument?.økter ?? null);
  const filter = useButikk((s) => s.visning.filter);

  // Dagen som er valgt, men ennå ikke står i adressen (`router.replace` er
  // på vei). Gjør piltastene raske. Forsvinner når adressen har tatt igjen.
  const [ventende, settVentende] = useState<string | null>(null);
  if (ventende !== null && ventende === dagParam) settVentende(null);
  const idag = nå ? lokalDato(nå) : null;
  const valgtDag = ventende ?? (nå ? gyldigDag(dagParam, nå) : null);
  const rute = valgtDag ? kalenderRute(valgtDag) : KALENDER;

  const ny = nymodus !== null;
  const panel = useDetaljpanel({ ny, oppgaveId, hendelseId, rute });
  const detaljId = panel.oppgave?.id ?? null;
  const hendelseDetaljId = panel.hendelse?.id ?? null;
  const panelÅpent = ny || detaljId !== null || hendelseDetaljId !== null;

  const uker = useMemo(() => (valgtDag ? månedsrutenett(valgtDag) : []), [valgtDag]);
  const kart = useMemo(
    () =>
      oppgaver && hendelser && økter && nå
        ? elementerEtterDag({ oppgaver, hendelser, økter }, uker.flat(), filter, nå)
        : new Map<string, Kalenderelement[]>(),
    [oppgaver, hendelser, økter, uker, filter, nå],
  );
  const utenFrist = useMemo(
    () => (oppgaver && nå ? ingenFrist(oppgaver, filter, nå) : []),
    [oppgaver, filter, nå],
  );

  // Dagen som skal ha fokus når den er tegnet (piltaster og trykk i rutenettet).
  const fokusDag = useRef<string | null>(null);
  useEffect(() => {
    if (fokusDag.current === null || fokusDag.current !== valgtDag) return;
    fokusDag.current = null;
    document.querySelector<HTMLElement>(`[data-dag="${valgtDag}"]`)?.focus();
  }, [valgtDag]);

  // Når skjemaet eller detaljen lukkes, går fokus til kortet eller raden som
  // var åpen, ellers til valgt dag i rutenettet.
  const forrige = useRef({ ny, detaljId, hendelseDetaljId });
  // Øktkortet i dagslista hvis lenke sist ble trykket, så fokus kan gå tilbake dit når detaljen lukkes.
  const fraØkt = useRef<{ øktId: string; oppgaveId: string } | null>(null);
  useEffect(() => {
    const før = forrige.current;
    forrige.current = { ny, detaljId, hendelseDetaljId };
    if (ny || detaljId !== null || hendelseDetaljId !== null) return;
    if (!før.ny && før.detaljId === null && før.hendelseDetaljId === null) return;
    if (document.activeElement instanceof HTMLElement && document.activeElement.matches("[data-ring-id]")) return;
    const mål =
      (før.detaljId !== null &&
        fraØkt.current?.oppgaveId === før.detaljId &&
        document.querySelector<HTMLElement>(`[data-okt-id="${CSS.escape(fraØkt.current.øktId)}"] a`)) ||
      (før.detaljId !== null &&
        document.querySelector<HTMLElement>(`a[data-oppgave-id="${CSS.escape(før.detaljId)}"]`)) ||
      (før.hendelseDetaljId !== null &&
        document.querySelector<HTMLElement>(`[data-hendelse-id="${CSS.escape(før.hendelseDetaljId)}"] a`)) ||
      null;
    fraØkt.current = null;
    mål?.focus();
    if (mål && document.activeElement === mål) return;
    document.querySelector<HTMLElement>("[data-dag][tabindex='0']")?.focus();
  }, [ny, detaljId, hendelseDetaljId]);

  const månedId = useId();
  const dagId = useId();

  if (!nå || !oppgaver || !hendelser || !valgtDag || !idag) {
    return <h1 className="text-greeting">Kalender</h1>;
  }

  /** Velger `dag` og skriver den i adressen. Med `fokus` får dagen fokus når den er tegnet. */
  function velg(dag: string, fokus = false) {
    if (fokus) fokusDag.current = dag;
    if (dag === valgtDag && !panelÅpent) {
      if (fokus) document.querySelector<HTMLElement>(`[data-dag="${dag}"]`)?.focus();
      fokusDag.current = null;
      return;
    }
    settVentende(dag);
    router.replace(kalenderRute(dag), { scroll: false });
  }

  function vedTast(e: KeyboardEvent<HTMLDivElement>) {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const steg = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (steg === undefined || valgtDag === null) return;
    e.preventDefault();
    velg(flyttDag(valgtDag, steg), true);
  }

  /** «+ Ny» og den flytende knappen: valgt dag som frist og dato. Annen tekst i utkastene beholdes. */
  function fyllUt() {
    if (valgtDag === null) return;
    const s = butikk.getState();
    s.settUtkast({ ...(s.visning.utkast ?? TOMT_UTKAST), frist: valgtDag });
    s.settHendelsesutkast({ ...(s.visning.hendelsesutkast ?? TOMT_HENDELSESUTKAST), dato: valgtDag });
  }

  const nyHref = medParameter(rute, "ny", "oppgave");
  const iMåneden = uker.flat().filter((d) => sammeMåned(d, valgtDag));
  const tomMåned = iMåneden.every((d) => (kart.get(d)?.length ?? 0) === 0);
  const dagens = kart.get(valgtDag) ?? [];
  const skjulUnderLg = panelÅpent ? "hidden lg:block" : "";

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start lg:gap-x-6">
      <div className={`min-w-0 lg:col-start-1 lg:row-start-1 ${skjulUnderLg}`}>
        <h1 className="text-greeting">Kalender</h1>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-label="Forrige måned"
            onClick={() => velg(flyttMåned(valgtDag, -1))}
            className={TOPPKNAPP}
          >
            <ForrigeIkon className="size-5" />
          </button>
          <h2 id={månedId} aria-live="polite" className="min-w-36 text-center text-title">
            {månedsoverskrift(valgtDag)}
          </h2>
          <button
            type="button"
            aria-label="Neste måned"
            onClick={() => velg(flyttMåned(valgtDag, 1))}
            className={TOPPKNAPP}
          >
            <NesteIkon className="size-5" />
          </button>
          <button type="button" onClick={() => velg(idag)} className={`${TOPPKNAPP} ml-auto`}>
            {KALENDER_TEKSTER.iDag}
          </button>
          {/* Ikke mens skjemaet eller en detalj står i panelet: et nytt trykk ville overskrevet utkastet. */}
          {!panelÅpent && (
            <Link href={nyHref} onClick={fyllUt} data-topp-ny className={`${NY_KNAPP} hidden lg:flex`}>
              {KALENDER_TEKSTER.ny}
            </Link>
          )}
        </div>

        <div role="group" aria-label="Etikett" className="mt-3 flex flex-wrap items-center gap-2">
          <Etikettknapper />
        </div>

        <div
          role="grid"
          aria-labelledby={månedId}
          onKeyDown={vedTast}
          className="mt-3 -mx-margin-mobile overflow-hidden border-y border-border-hairline bg-surface-raised md:mx-0 md:rounded-lg md:border"
        >
          <div role="row" className="grid grid-cols-7 border-b border-border-hairline">
            {UKEDAGER_KORT.map((kort, i) => (
              <div key={kort} role="columnheader" className="py-1.5 text-center text-tag text-text-muted">
                <span aria-hidden="true">{kort}</span>
                <span className="sr-only">{UKEDAGSNAVN[i]}</span>
              </div>
            ))}
          </div>
          {uker.map((uke) => (
            <div key={uke[0]} role="row" className="grid grid-cols-7">
              {uke.map((dag) => (
                <Dag
                  key={dag}
                  dag={dag}
                  elementer={kart.get(dag) ?? []}
                  valgt={dag === valgtDag}
                  iDag={dag === idag}
                  iMåneden={sammeMåned(dag, valgtDag)}
                  vedValg={() => velg(dag, true)}
                />
              ))}
            </div>
          ))}
        </div>

        {tomMåned && <p className="mt-3 text-body text-text-on-glow">{KALENDER_TEKSTER.tomMåned}</p>}
      </div>

      {panelÅpent ? (
        <Detaljpanelet
          nymodus={nymodus}
          panel={panel}
          rute={rute}
          dag={valgtDag}
          endreOkt={endreOkt}
          nyTid={nyTid}
          className={`${PANEL} lg:col-start-2 lg:row-span-2 lg:row-start-1`}
        />
      ) : (
        <section aria-labelledby={dagId} data-dagsliste className={DAGSLISTE}>
          <div className="flex items-center gap-2">
            <h2 id={dagId} className="min-w-0 flex-1 text-title">
              {dagOverskrift(valgtDag)}
            </h2>
            {/* `data-ny-knapp`: fokus hit når siste kort er huket av fra `lg`, der den flytende knappen er skjult. */}
            <Link href={nyHref} onClick={fyllUt} data-dag-ny data-ny-knapp className={NY_KNAPP}>
              {KALENDER_TEKSTER.ny}
            </Link>
          </div>
          {dagens.length === 0 ? (
            <p className="mt-3 text-body text-text-primary">{KALENDER_TEKSTER.friDag}</p>
          ) : (
            <ul
              className="mt-3 flex flex-col gap-1.5"
              onClickCapture={(e) => {
                // Bare lenken åpner detaljen; ringen huker av.
                const lenke = (e.target as HTMLElement).closest("a");
                const øktId = lenke?.closest("[data-okt-id]")?.getAttribute("data-okt-id");
                const element = dagens.find((d) => d.type === "økt" && d.økt.id === øktId);
                fraØkt.current = element?.type === "økt" ? { øktId: element.økt.id, oppgaveId: element.oppgave.id } : null;
              }}
            >
              {dagens.map((e) =>
                e.type === "hendelse" ? (
                  <li key={`hendelse-${e.hendelse.id}`}>
                    <Hendelsesrad hendelse={e.hendelse} href={medParameter(rute, "hendelse", e.hendelse.id)} />
                  </li>
                ) : e.type === "økt" ? (
                  <li key={`økt-${e.økt.id}`}>
                    <Oktkort
                      element={e}
                      dag={null}
                      forfalt={e.forfalt}
                      href={medParameter(rute, "oppgave", e.oppgave.id)}
                    />
                  </li>
                ) : (
                  <li key={e.oppgave.id}>
                    <Oppgavekort
                      oppgave={e.oppgave}
                      frist={null}
                      forfalt={e.forfalt}
                      href={medParameter(rute, "oppgave", e.oppgave.id)}
                    />
                  </li>
                ),
              )}
            </ul>
          )}
        </section>
      )}

      {utenFrist.length > 0 && (
        <IngenFrist
          oppgaver={utenFrist}
          rute={rute}
          valgt={detaljId}
          erstatt={panelÅpent}
          className={`${FLATE} pt-4 pb-2 lg:col-start-1 lg:row-start-2 lg:mx-0 lg:mt-2 lg:px-0 ${skjulUnderLg}`}
        />
      )}

      {!panelÅpent && (
        <Link href={nyHref} onClick={fyllUt} data-ny-knapp className={FAB}>
          <span aria-hidden="true">+</span> Ny oppgave
        </Link>
      )}
    </div>
  );
}

/**
 * Én dag i rutenettet: en knapp med teksten for skjermleser som navn
 * (`dagTekst`, skjult tekst i knappen; tall, prikker og titler er `aria-hidden`). Dagens dato har tallet i en ring, valgt dag pastellfyll og
 * 2 px kant. Under `md` prikker, én per type (økter som hul ring); fra `md`
 * titler (`celletittel`), økter som «HH:MM <oppgave> n/N». Er dagen full,
 * holdes siste plass av til fristen (`synligeIDag`); hele tittelen står i `title`.
 */
function Dag({
  dag,
  elementer,
  valgt,
  iDag,
  iMåneden,
  vedValg,
}: {
  dag: string;
  elementer: readonly Kalenderelement[];
  valgt: boolean;
  iDag: boolean;
  iMåneden: boolean;
  vedValg: () => void;
}) {
  const harOppgave = elementer.some((e) => e.type === "oppgave" && !e.forfalt);
  const harHendelse = elementer.some((e) => e.type === "hendelse");
  const harForfalt = elementer.some((e) => e.type === "oppgave" && e.forfalt);
  const harØkt = elementer.some((e) => e.type === "økt" && !e.forfalt);
  const harForfaltØkt = elementer.some((e) => e.type === "økt" && e.forfalt);
  const synlige = synligeIDag(elementer, MAKS_I_DAG);
  const resten = elementer.length - synlige.length;

  return (
    <div role="gridcell" aria-selected={valgt} className="min-w-0 border-t border-border-hairline">
      <button
        type="button"
        data-dag={dag}
        tabIndex={valgt ? 0 : -1}
        aria-current={iDag ? "date" : undefined}
        onClick={vedValg}
        className={`flex h-full min-h-12 w-full min-w-11 flex-col items-center gap-0.5 px-0.5 py-1 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent-ink md:min-h-24 md:items-stretch md:px-1 ${
          valgt
            ? "border-2 border-accent-ink bg-accent text-text-on-pastel"
            : `border-2 border-transparent ${iMåneden ? "text-text-primary" : "text-text-muted"}`
        }`}
      >
        {/* Navnet er teksten for skjermleser; det synlige er pynt med samme innhold. */}
        <span className="sr-only">{dagTekst(dag, elementer)}</span>
        <span
          aria-hidden="true"
          className={`flex size-7 shrink-0 items-center justify-center rounded-full text-meta md:self-start ${
            iDag ? "border-2 border-accent-ink font-semibold" : ""
          }`}
        >
          {dagIMåned(dag)}
        </span>
        <span aria-hidden="true" className="flex gap-0.5 md:hidden">
          {harOppgave && <span data-prikk="oppgave" className="size-1.5 rounded-full bg-accent-ink" />}
          {harForfalt && <span data-prikk="forfalt" className="size-1.5 rounded-full bg-warn" />}
          {harØkt && <span data-prikk="økt" className="size-1.5 rounded-full border-[1.5px] border-accent-ink" />}
          {harForfaltØkt && <span data-prikk="økt-forfalt" className="size-1.5 rounded-full border-[1.5px] border-warn" />}
          {harHendelse && <span data-prikk="hendelse" className="size-1.5 rounded-full bg-text-muted" />}
        </span>
        <span aria-hidden="true" className="hidden min-w-0 flex-col md:flex">
          {synlige.map((e) => (
            <span
              key={e.type === "hendelse" ? `h-${e.hendelse.id}` : e.type === "økt" ? `ø-${e.økt.id}` : `o-${e.oppgave.id}`}
              data-tittel
              title={celletittel(e)}
              className={`truncate text-tag ${e.type === "økt" && e.økt.avhuket !== null ? "line-through" : ""} ${
                valgt
                  ? "text-text-on-pastel"
                  : e.type === "hendelse"
                    ? "text-text-muted"
                    : e.forfalt
                      ? "text-warn"
                      : iMåneden
                        ? "text-text-primary"
                        : "text-text-muted"
              }`}
            >
              {celletittel(e)}
            </span>
          ))}
          {resten > 0 && (
            <span data-flere className="truncate text-tag font-medium">
              {flereTil(resten)}
            </span>
          )}
        </span>
      </button>
    </div>
  );
}

/** «Ingen frist (n)», sammenleggbar og lukket fra start. Valget lagres ikke. */
function IngenFrist({
  oppgaver,
  rute,
  valgt,
  erstatt,
  className,
}: {
  oppgaver: readonly Oppgave[];
  rute: string;
  /** Oppgaven i detaljen, eller `null`. */
  valgt: string | null;
  /** Et panel står åpent (fra `lg` står kortene ved siden av), så lenkene erstatter adressen. */
  erstatt: boolean;
  className: string;
}) {
  const [åpen, settÅpen] = useState(false);
  const id = useId();
  return (
    <section className={className}>
      <h2 className="section-label text-text-muted">
        <button
          type="button"
          aria-expanded={åpen}
          aria-controls={id}
          onClick={() => settÅpen((v) => !v)}
          className="-ml-1 flex min-h-11 items-center gap-1 rounded-sm px-1 uppercase"
        >
          {ingenFristOverskrift(oppgaver.length)}
          <PilNedIkon className={`size-4 transition-transform ${åpen ? "" : "-rotate-90"}`} />
        </button>
      </h2>
      <ul id={id} hidden={!åpen} className="flex flex-col gap-1.5">
        {oppgaver.map((oppgave) => (
          <li key={oppgave.id}>
            <Oppgavekort
              oppgave={oppgave}
              frist={null}
              forfalt={false}
              valgt={oppgave.id === valgt}
              erstatt={erstatt}
              href={medParameter(rute, "oppgave", oppgave.id)}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
