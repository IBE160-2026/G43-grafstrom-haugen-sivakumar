"use client";

import { useId, useRef, useState } from "react";
import { PRIMÆR_LITEN, SEKUNDÆR_LITEN } from "@/components/knappestil";
import { Oktskjema } from "@/components/oktskjema";
import { annonsering, kiBoks, radtekst, visReservelinje, øktradtekst } from "@/kjerne/ki-forslag";
import type { Feltnavn } from "@/kjerne/reserve";
import type { Øktutkast } from "@/kjerne/okt-utkast";
import type { Oppgave } from "@/kjerne/skjema";
import {
  KI_BOKS,
  endreForslagNavn,
  endreØktforslagNavn,
  godtaForslagNavn,
  godtaØktforslagNavn,
} from "@/kjerne/tekster";
import { butikk, useButikk } from "@/lib/store";

/**
 * KI-boksen på oppgavedetaljen (`ai-suggestion-box`, FR-9–FR-13, UX-DR14,
 * 4.6): skeletonen «✦ Lager forslag …» mens forslagskallet venter, og
 * deretter én rad per feltforslag med *Godta* og *Endre*, *Godta alle*
 * øverst og fristlinjen nederst. Hva som vises, avgjøres av `kiBoks` i
 * kjernen, så med KI av eller 🔒 vises ingenting. Rader fra reserveløsningen
 * har merket «regelbasert» (`fallback-badge`), og når alle radene er
 * regelbaserte, står reservelinjen under overskriften (4.7, beslutning B).
 *
 * 6.6: øktforslagene står under «✦ Foreslåtte økter» etter feltradene
 * (`suggested-session-row`), med dag, dato og tid og *Godta* / *Endre*.
 * *Endre* åpner øktskjemaet på raden, utfylt med forslaget (beslutning 1):
 * *Lagre* godtar forslaget med tiden fra skjemaet, og *Avbryt* lar det stå
 * og gir fokus tilbake til *Endre*. Forslag som har startet, vises ikke.
 * Boksen vises når det finnes felt- eller øktforslag.
 *
 * Live-regionen står alltid i DOM-en, så «N KI-forslag klare» leses opp når
 * skeletonen blir til en boks mens detaljen er åpen, og tømmes etter et svar.
 * Etter *Godta* får neste *Godta*-knapp fokus, eller `vedTom` når boksen er borte.
 */
export function KiBoks({
  oppgave,
  vedEndre,
  vedTom,
}: {
  oppgave: Oppgave;
  /** *Endre* på en rad: åpner Endre-skjemaet med fokus på feltet (beslutning 1). */
  vedEndre: (felt: Feltnavn) => void;
  /** Boksen forsvant etter et svar: fokus flyttes et annet sted. */
  vedTom: () => void;
}) {
  const samtykke = useButikk((s) => s.dokument?.samtykke ?? null);
  const nå = useButikk((s) => s.nå);
  const { skeleton, rader, økter } = kiBoks(oppgave, { samtykke }, nå);
  const antall = rader.length + økter.length;
  const boks = useRef<HTMLDivElement>(null);
  const øktOverskrift = useId();
  /** Øktforslaget som har *Endre*-skjemaet åpent, eller `null`. */
  const [endrerØkt, settEndrerØkt] = useState<string | null>(null);

  // Annonseringen settes når skeletonen blir til rader (justert under rendring).
  const [forrigeSkeleton, settForrigeSkeleton] = useState(skeleton);
  const [melding, settMelding] = useState("");
  if (forrigeSkeleton !== skeleton) {
    settForrigeSkeleton(skeleton);
    // Tømmes når skeletonen kommer, så samme tekst leses opp igjen neste gang.
    settMelding(!skeleton && antall > 0 ? annonsering(antall) : "");
  }

  /**
   * Etter et svar: tømmer meldingen og gir fokus til *Godta* på raden som tok
   * plassen til den besvarte (neste rad), eller den siste. Uten rader `vedTom`.
   */
  function etterSvar(indeks: number) {
    settMelding("");
    requestAnimationFrame(() => {
      const knapper = boks.current?.querySelectorAll<HTMLElement>("[data-ki-godta]") ?? [];
      const neste = knapper[Math.min(indeks, knapper.length - 1)];
      if (neste) neste.focus();
      else vedTom();
    });
  }

  function godta(felt: Feltnavn, indeks: number) {
    if (butikk.getState().godtaForslag(oppgave.id, felt)) etterSvar(indeks);
  }

  function godtaAlle() {
    if (butikk.getState().godtaAlleForslag(oppgave.id)) {
      settEndrerØkt(null);
      etterSvar(0);
    }
  }

  /** *Godta* på øktforslaget `id`, eller *Lagre* i skjemaet med `utkast`. Indeksen teller alle *Godta*-knappene. */
  function godtaØkt(id: string, indeks: number, utkast?: Øktutkast): boolean {
    const ok = butikk.getState().godtaØktforslag(oppgave.id, id, utkast);
    if (ok) {
      settEndrerØkt(null);
      etterSvar(indeks);
    }
    return ok;
  }

  /** *Avbryt* i skjemaet: forslaget står, og fokus går tilbake til *Endre* på raden. */
  function avbrytØkt(id: string) {
    settEndrerØkt(null);
    requestAnimationFrame(() => {
      boks.current?.querySelector<HTMLElement>(`[data-ki-endre-okt="${CSS.escape(id)}"]`)?.focus();
    });
  }

  return (
    <>
      <p aria-live="polite" className="sr-only">
        {melding}
      </p>
      {skeleton ? (
        <div data-ki-skeleton className="ki-boks mt-5 rounded-lg p-4">
          <p className="text-meta font-medium text-accent-ink">{KI_BOKS.lagerForslag}</p>
          <div aria-hidden="true" className="mt-3 flex flex-col gap-2">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-4 animate-pulse rounded-sm bg-surface-raised motion-reduce:animate-none"
                style={{ width: `${[70, 50, 85][i]}%` }}
              />
            ))}
          </div>
        </div>
      ) : (
        antall > 0 && (
          <div ref={boks} data-ki-boks className="ki-boks mt-5 rounded-lg p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-meta font-semibold text-accent-ink">{KI_BOKS.tittel}</h2>
              <button type="button" onClick={godtaAlle} className={PRIMÆR_LITEN}>
                {KI_BOKS.godtaAlle}
              </button>
            </div>
            {visReservelinje(rader) && (
              <p data-ki-reservelinje className="mt-1 text-meta text-text-primary">
                {KI_BOKS.reservelinje}
              </p>
            )}
            {rader.length > 0 && (
              <ul className="mt-2 flex flex-col">
                {rader.map((rad, indeks) => (
                  <li
                    key={rad.felt}
                    data-ki-rad={rad.felt}
                    className="flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-border-hairline py-2 first:border-t-0"
                  >
                    <p className="min-w-0 flex-1 basis-40 text-meta break-words text-text-primary">
                      {radtekst(rad)}
                      {rad.kilde === "regelbasert" && (
                        <>
                          {" "}
                          <span
                            data-ki-regelbasert
                            className="ml-1 inline-block rounded-sm bg-surface-raised px-1.5 py-px align-[1px] text-tag text-text-muted"
                          >
                            {KI_BOKS.regelbasert}
                          </span>
                        </>
                      )}
                    </p>
                    <div className="flex shrink-0 gap-2">
                      <button
                        type="button"
                        data-ki-godta
                        aria-label={godtaForslagNavn(rad.felt, rad.verdi)}
                        onClick={() => godta(rad.felt, indeks)}
                        className={PRIMÆR_LITEN}
                      >
                        {KI_BOKS.godta}
                      </button>
                      <button
                        type="button"
                        aria-label={endreForslagNavn(rad.felt)}
                        onClick={() => vedEndre(rad.felt)}
                        className={SEKUNDÆR_LITEN}
                      >
                        {KI_BOKS.endre}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {rader.length > 0 && <p className="mt-2 text-meta text-text-primary">{KI_BOKS.ingenFrist}</p>}
            {økter.length > 0 && nå && (
              <section aria-labelledby={øktOverskrift} data-ki-okter className="mt-3">
                <h3 id={øktOverskrift} className="text-meta font-semibold text-accent-ink">
                  {KI_BOKS.foreslåtteØkter}
                </h3>
                <ul className="mt-2 flex flex-col gap-2">
                  {økter.map((forslag, i) => {
                    const tid = øktradtekst(forslag, nå);
                    const indeks = rader.length + i;
                    return (
                      <li
                        key={forslag.id}
                        data-ki-okt={forslag.id}
                        className="rounded-md bg-surface-raised px-3 py-2 text-meta text-text-primary"
                      >
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <p data-ki-okt-tid className="min-w-0 flex-1 basis-40 break-words">
                            {tid}
                          </p>
                          {endrerØkt !== forslag.id && (
                            <div className="flex shrink-0 gap-2">
                              <button
                                type="button"
                                data-ki-godta
                                aria-label={godtaØktforslagNavn(tid)}
                                onClick={() => godtaØkt(forslag.id, indeks)}
                                className={PRIMÆR_LITEN}
                              >
                                {KI_BOKS.godta}
                              </button>
                              <button
                                type="button"
                                data-ki-endre-okt={forslag.id}
                                aria-label={endreØktforslagNavn(tid)}
                                onClick={() => settEndrerØkt(forslag.id)}
                                className={SEKUNDÆR_LITEN}
                              >
                                {KI_BOKS.endre}
                              </button>
                            </div>
                          )}
                        </div>
                        {endrerØkt === forslag.id && (
                          <Oktskjema
                            start={{ dato: forslag.dato, start: forslag.start, slutt: forslag.slutt }}
                            navn={KI_BOKS.endreØktforslag}
                            vedLagre={(utkast) => godtaØkt(forslag.id, indeks, utkast)}
                            vedAvbryt={() => avbrytØkt(forslag.id)}
                          />
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}
          </div>
        )
      )}
    </>
  );
}
