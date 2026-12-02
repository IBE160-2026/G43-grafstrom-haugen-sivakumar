"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Slettedialog } from "@/components/bekreftelsesdialog";
import { fokuser, fokuserSkrivefeltEllerKnapp, ringer } from "@/components/fokus";
import { HakeIkon, LåsIkon } from "@/components/ikoner";
import { PRIMÆR } from "@/components/knappestil";
import { visPrikk } from "@/kjerne/ki-forslag";
import { antallUferdigeØkter } from "@/kjerne/oppgave";
import type { Oppgave } from "@/kjerne/skjema";
import type { Søkestatus } from "@/kjerne/sok";
import { FULLFØR_MED_ØKTER, KI_BOKS, fullførMedØkter } from "@/kjerne/tekster";
import { butikk, useButikk } from "@/lib/store";

/** Ringen fylles og haken spretter (UX-DR8). */
const FYLL_MS = 300;
/** Så kollapser kortet (høyde og opasitet). Samme tid som `duration-200`. */
const KOLLAPS_MS = 200;

/**
 * Huker av oppgaven `id` og flytter fokus når ringen hadde det: til ringen
 * på neste kort, ellers forrige, ellers skrivefeltet eller den flytende
 * knappen. Fokus flyttes før `fullfør`, mens kortene ennå står.
 */
function fullførOgFlyttFokus(id: string): boolean {
  const alle = ringer();
  const egen = alle.find((r) => r.dataset.ringId === id);
  const hadde = egen !== undefined && document.activeElement === egen;
  const { visning, dokument } = butikk.getState();
  const { avhukes } = visning;
  // Øktene til oppgaven forsvinner fra listene sammen med den (6.3), så ringene deres er ikke naboer.
  const egneØkter = new Set(dokument?.økter.filter((ø) => ø.oppgaveId === id).map((ø) => ø.id));
  const i = egen ? alle.indexOf(egen) : -1;
  // Nabokortene står også etter `fullfør`, så de kan velges ut før.
  const naboer = [...alle.slice(i + 1), ...alle.slice(0, Math.max(i, 0)).reverse()].filter(
    (r) => !avhukes.includes(r.dataset.ringId ?? "") && !egneØkter.has(r.dataset.oktRing ?? ""),
  );
  const ok = butikk.getState().fullfør(id);
  // Fokus flyttes bare når oppgaven faktisk ble huket av.
  if (ok && hadde && !naboer.some((r) => r.isConnected && fokuser(r))) fokuserSkrivefeltEllerKnapp();
  return ok;
}

/**
 * Oppgavekortet (`task-card`): ring, tittel, sammendrag med «✦» og
 * merkelappene prosjekt, frist og prioritet. Hele kortet åpner detaljen
 * `/?oppgave=<id>` (1.7) gjennom én strukket lenke på tittelen, og
 * fokusringen står på kortet. Ringen (`check-ring`, 2.2) er en egen knapp
 * med `relative z-10` over lenken: den fylles og haken spretter, så
 * kollapser kortet, og først da kjører `fullfør`. Timerne startes i
 * `onClick`, så avhukingen fullføres også når kortet avmonteres (ny
 * sortering, navigering bort). `visning.avhukes` holder ringen fylt når
 * kortet monteres på nytt. ✦-prikken (`unanswered-dot`, 4.6) står ved
 * tittelen så lenge oppgaven har ubesvarte KI-forslag som kan vises
 * (`visPrikk`), og lenken får «Ubesvarte KI-forslag» i navnet. Som
 * søketreff (2.6) har kortet merkelappen *Aktiv* eller *Fullført* foran
 * fristen; et fullført kort har fylt, dekorativ ring som arkivraden,
 * tittelen gjennomstreket og ingen avhuking.
 *
 * 6.3: har oppgaven uferdige økter, spør ringen «Du har n økter igjen.
 * Fullføre likevel?» før animasjonen starter (også ved redusert bevegelse).
 * *Fullfør* i dialogen gir fokus tilbake til ringen og huker av som før;
 * *Avbryt* og Esc endrer ingenting.
 */
export function Oppgavekort({
  oppgave,
  frist,
  forfalt,
  valgt = false,
  erstatt = false,
  status,
  href = `/?oppgave=${encodeURIComponent(oppgave.id)}`,
}: {
  oppgave: Oppgave;
  /** Fristmerkelappen fra `fristMerkelapp`, eller `null` når den ikke vises. */
  frist: string | null;
  forfalt: boolean;
  /** Kortet til oppgaven som står i detaljen. Gir `aria-current="true"`. */
  valgt?: boolean;
  /**
   * Et panel står allerede åpent: lenken erstatter adressen i stedet for å
   * legge til en ny, så Esc etter A → B går til lista og ikke tilbake til A.
   */
  erstatt?: boolean;
  /** Bare i trefflista for søket: merkelappen *Aktiv* eller *Fullført*. */
  status?: Søkestatus;
  /** Detaljen kortet åpner. Standard `/?oppgave=<id>`; Kalender (5.6) åpner den over valgt dag. */
  href?: string;
}) {
  const fullført = status === "Fullført";
  const fylt = useButikk((s) => s.visning.avhukes.includes(oppgave.id));
  // Bare boolen abonneres på, så kortet ikke rendres på nytt hvert minutt når `nå` endres.
  const prikk = useButikk((s) => visPrikk(oppgave, { samtykke: s.dokument?.samtykke ?? null }, s.nå));
  const [kollapser, settKollapser] = useState(false);
  /**
   * Dialogen før avhuking (6.3): antall uferdige økter og et løpenummer, eller
   * `null` når den er lukket. Hver åpning er en ny dialog (`key`), så en
   * sen `close` fra forrige åpning ikke lukker den nye.
   */
  const [spør, settSpør] = useState<{ antall: number; nr: number } | null>(null);
  const åpninger = useRef(0);

  /** Ringen: spør først når oppgaven har uferdige økter (6.3), ellers huk av. */
  function vedRing() {
    const { dokument, skrivingSperret, visning } = butikk.getState();
    // Sperret skriving eller allerede på vei ut: ingen dialog, som før.
    if (!dokument || skrivingSperret || visning.avhukes.includes(oppgave.id)) return hukAv();
    const uferdige = antallUferdigeØkter(dokument, oppgave.id);
    if (uferdige > 0) settSpør({ antall: uferdige, nr: ++åpninger.current });
    else hukAv();
  }

  function hukAv() {
    const id = oppgave.id;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      if (butikk.getState().skrivingSperret) return;
      fullførOgFlyttFokus(id);
      return;
    }
    // Sperret skriving, dobbeltklikk eller allerede fullført: ingen animasjon.
    if (!butikk.getState().startAvhuking(id)) return;
    setTimeout(() => {
      settKollapser(true);
      setTimeout(() => {
        if (!fullførOgFlyttFokus(id)) settKollapser(false);
      }, KOLLAPS_MS);
    }, FYLL_MS);
  }

  const merkelapper: {
    type: "prosjekt" | "status" | "frist" | "prioritet";
    navn: string;
    tekst: string;
    høy?: boolean;
  }[] = [];
  if (oppgave.prosjekt) merkelapper.push({ type: "prosjekt", navn: "Prosjekt", tekst: oppgave.prosjekt });
  if (status) merkelapper.push({ type: "status", navn: "Status", tekst: status });
  if (frist) merkelapper.push({ type: "frist", navn: "Frist", tekst: frist });
  merkelapper.push({
    type: "prioritet",
    navn: "Prioritet",
    tekst: oppgave.prioritet,
    høy: oppgave.prioritet === "Høy",
  });

  return (
    <div
      className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
        kollapser ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr]"
      }`}
    >
      <div className={`min-h-0 ${kollapser ? "overflow-hidden" : ""}`}>
        <div
          data-kort
          className={`relative flex items-start gap-3 rounded-lg border bg-surface-raised p-3 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-accent-ink ${
            valgt ? "border-accent-ink" : "border-border-hairline"
          } ${forfalt ? "border-l-4 border-l-warn" : ""}`}
        >
          {fullført ? (
            // Bare pynt, som på arkivraden: en fullført oppgave hukes ikke av.
            <span aria-hidden="true" className="-mx-3 -my-2.5 flex size-11 shrink-0 items-center justify-center">
              <span className="flex size-5 items-center justify-center rounded-full border-2 border-accent-ink bg-accent">
                <HakeIkon strokeWidth={3} className="size-3.5 text-text-on-pastel" />
              </span>
            </span>
          ) : (
            <button
              type="button"
              data-ring-id={oppgave.id}
              aria-label={`Huk av: ${oppgave.tekst}`}
              onClick={vedRing}
              className="relative z-10 -mx-3 -my-2.5 flex size-11 shrink-0 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent-ink"
            >
              <span
                data-ring
                className={`flex size-5 items-center justify-center rounded-full border-2 border-accent-ink transition-colors duration-300 ${
                  fylt ? "bg-accent" : ""
                }`}
              >
                {fylt && <HakeIkon strokeWidth={3} className="size-3.5 animate-sprett text-text-on-pastel" />}
              </span>
            </button>
          )}
          {spør !== null && (
            <Slettedialog
              key={spør.nr}
              åpen
              {...fullførMedØkter(spør.antall)}
              bekreft={FULLFØR_MED_ØKTER.bekreft}
              bekreftStil={PRIMÆR}
              vedSlett={hukAv}
              vedLukk={() => settSpør((s) => (s?.nr === spør.nr ? null : s))}
            />
          )}
          <div className="min-w-0 flex-1">
            <p className={`text-task-title break-words ${fullført ? "line-through" : ""}`}>
              <Link
                href={href}
                scroll={false}
                replace={erstatt}
                aria-current={valgt ? "true" : undefined}
                data-oppgave-id={oppgave.id}
                onClick={(e) => {
                  // Ny fane eller nytt vindu er ikke «åpnet fra lista» i denne fanen.
                  if (erstatt || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
                  butikk.getState().settÅpnetFraListe(true);
                }}
                className="after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none"
              >
                {oppgave.tekst}
                {oppgave.skjultForKi && (
                  <>
                    {" "}
                    <LåsIkon className="inline size-3.5 align-[-1px] text-text-muted" />
                    <span className="sr-only">Skjult for KI</span>
                  </>
                )}
                {prikk && (
                  <>
                    {" "}
                    <span
                      data-unanswered-dot
                      aria-hidden="true"
                      className="inline-block size-2 rounded-full bg-accent-ink align-middle"
                    />
                    <span className="sr-only">{KI_BOKS.ubesvarte}</span>
                  </>
                )}
              </Link>
            </p>
            {oppgave.sammendrag && (
              <p className="mt-0.5 truncate text-meta text-accent-ink">
                <span aria-hidden="true">✦ </span>
                {oppgave.sammendrag}
              </p>
            )}
            <ul className="mt-1.5 flex flex-wrap gap-1.5">
              {merkelapper.map(({ type, navn, tekst, høy }) => (
                <li
                  key={type}
                  className={`rounded-sm border bg-surface-base px-1.5 py-px text-tag ${
                    høy ? "border-warn text-warn" : "border-border-hairline text-text-muted"
                  }`}
                >
                  <span className="sr-only">{navn}: </span>
                  {tekst}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
