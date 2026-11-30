"use client";

import { useId, useMemo, useRef, useState } from "react";
import { Filterlinje } from "@/components/filterlinje";
import { Hendelsesrad } from "@/components/hendelsesrad";
import { PilNedIkon } from "@/components/ikoner";
import { Oppgavekort } from "@/components/oppgavekort";
import { Oktkort } from "@/components/oktkort";
import { Søkefelt, ingenTreffTekst } from "@/components/sokefelt";
import { arkivet } from "@/kjerne/arkiv";
import { dagensHendelser } from "@/kjerne/hendelser";
import { erTomt, flatElementer, flatMerkelapp, passerFilter, type Sortering } from "@/kjerne/filter";
import { prosjektnavn } from "@/kjerne/prosjekter";
import { kiErPå } from "@/kjerne/samtykke";
import { erAktivtSøk, søk as søkI } from "@/kjerne/sok";
import { fristMerkelapp, listeFor, smarteLister, type SmartListe } from "@/kjerne/smarte-lister";
import { butikk, useButikk } from "@/lib/store";

/** Den opake flaten under glødsonen. Overgangen (`before:`) toner gløden ut mot den. */
const FLATE =
  "relative -mx-margin-mobile mt-6 bg-surface-base px-margin-mobile pb-2 before:pointer-events-none before:absolute before:inset-x-0 before:bottom-full before:h-6 before:bg-linear-to-b before:from-transparent before:to-surface-base md:-mx-margin-desktop md:px-margin-desktop";

/**
 * De smarte listene på Oppgaver (FR-20–26). Listene regnes ut av kjernen fra
 * dokumentet, filteret og `nå`, og følger klokka uten omlasting. Ved Frist
 * vises gruppene, der tomme grupper skjules, unntatt «I dag» uten filter.
 * Ved Prioritet og Nyeste vises én flat liste. Sorteringen er lokal og
 * starter på Frist hver gang lista vises (FR-26). Lista ligger på
 * `bg-surface-base` under glødsonen, så dempet tekst og varselfarge aldri
 * står på gløden. Har søket (2.6) minst ett ord, erstatter trefflista den
 * vanlige lista: aktive og fullførte treff uten filter, med *Aktiv* eller
 * *Fullført* og fristen på kortet.
 *
 * Øktene (6.1) står i lista for sin dato som «Økt n/N – <oppgave>», og ved
 * Prioritet og Nyeste rett etter oppgaven sin. De teller i antallet i
 * gruppeoverskriftene (den flate lista har ikke antall), og vises bare når
 * oppgaven deres passerer filteret.
 *
 * Dagens hendelser (5.4) står øverst i «I dag» og teller ikke i antallet.
 * Filteret gjelder ikke dem, så med filter vises «I dag» når den har
 * hendelser. Ved Prioritet og Nyeste står de øverst i den flate lista, og
 * uten aktive oppgaver over velkomstteksten. De vises ikke i søketreffene.
 */
export function Oppgaveliste({
  valgt = null,
  valgtHendelse = null,
  erstatt = false,
}: {
  /** Id-en til oppgaven i detaljen (1.7), eller `null`. */
  valgt?: string | null;
  /** Id-en til hendelsen i detaljen (5.5), eller `null`. */
  valgtHendelse?: string | null;
  /** Et panel står åpent, så kortene erstatter adressen i stedet for å legge til. */
  erstatt?: boolean;
} = {}) {
  // Hver verdi for seg: en selektor som lager nye objekter gir evig rendering.
  const oppgaver = useButikk((s) => s.dokument?.oppgaver ?? null);
  const hendelser = useButikk((s) => s.dokument?.hendelser ?? null);
  const økter = useButikk((s) => s.dokument?.økter ?? null);
  const nå = useButikk((s) => s.nå);
  const kiPå = useButikk((s) => s.dokument !== null && kiErPå(s.dokument));
  const filter = useButikk((s) => s.visning.filter);
  const søk = useButikk((s) => s.visning.søk);
  const [sortering, settSortering] = useState<Sortering>("Frist");
  const filterKnapp = useRef<HTMLButtonElement>(null);

  const aktive = useMemo(() => oppgaver?.filter((o) => o.fullført === null) ?? null, [oppgaver]);
  const prosjekter = useMemo(() => (aktive ? prosjektnavn(aktive) : []), [aktive]);
  const filtrert = useMemo(
    () => (aktive && nå ? aktive.filter((o) => passerFilter(o, filter, nå)) : null),
    [aktive, filter, nå],
  );
  // Hendelsene filtreres ikke. Utvalget (dagens, ikke over) gjør kjernen.
  const lister = useMemo(
    () =>
      filtrert && nå && sortering === "Frist"
        ? smarteLister({ oppgaver: filtrert, hendelser: hendelser ?? [], økter: økter ?? [] }, nå)
        : null,
    [filtrert, hendelser, økter, nå, sortering],
  );
  const dagens = useMemo(() => (hendelser && nå ? dagensHendelser(hendelser, nå) : []), [hendelser, nå]);
  const flat = useMemo(
    // Øktene følger oppgaven sin, og bare når oppgaven passerer filteret (6.1).
    () =>
      filtrert && nå && sortering !== "Frist"
        ? flatElementer({ oppgaver: filtrert, økter: økter ?? [] }, sortering, nå)
        : null,
    [filtrert, økter, nå, sortering],
  );
  const søker = erAktivtSøk(søk);
  const treff = useMemo(() => (oppgaver && nå && søker ? søkI(oppgaver, søk, nå) : null), [oppgaver, nå, søk, søker]);
  const harArkiv = useMemo(() => (oppgaver && nå ? arkivet(oppgaver, nå).length > 0 : false), [oppgaver, nå]);

  if (!oppgaver || !aktive || !filtrert || !nå) return null;

  // Live-regionen står hele tiden mens lista vises, også uten søk, så
  // «Fant ingenting …» blir lest opp når den dukker opp. `farge` er
  // `text-on-glow` når den står i glødsonen.
  const ingenTreff = (farge: string) => (
    <div aria-live="polite">
      {treff?.length === 0 && <p className={`mt-6 text-body ${farge}`}>{ingenTreffTekst(søk)}</p>}
    </div>
  );

  // Nøkkelen har med status: et aktivt treff som hukes av, kommer tilbake som
  // fullført og skal få et nytt kort, ikke det som kollapset.
  const trefflista = treff && treff.length > 0 && (
    <ul aria-label="Søketreff" className="mt-6 flex flex-col gap-1.5">
      {treff.map(({ oppgave, status }) => (
        <li key={`${status}-${oppgave.id}`}>
          <Oppgavekort
            oppgave={oppgave}
            status={status}
            frist={flatMerkelapp(oppgave.frist, nå)}
            forfalt={status === "Aktiv" && listeFor(oppgave.frist, nå) === "Forfalt"}
            valgt={oppgave.id === valgt}
            erstatt={erstatt}
          />
        </li>
      ))}
    </ul>
  );

  if (aktive.length === 0) {
    return (
      <>
        {/*
          Uten aktive oppgaver kan Arkiv fortsatt søkes i: fra PC i feltet her
          (filterlinja vises ikke), på mobil med lupen. Feltet står først, så
          det beholder fokus når søket starter.
        */}
        {(harArkiv || søker) && <Søkefelt className="mt-4 hidden md:flex md:w-64" />}
        {ingenTreff("text-text-on-glow")}
        {søker ? (
          trefflista && <div className={`${FLATE} pt-2`}>{trefflista}</div>
        ) : (
          <>
            {dagens.length > 0 && (
              <ul aria-label="Dagens hendelser" className="mt-4 mb-3 flex flex-col gap-1.5">
                {dagens.map((hendelse) => (
                  <li key={hendelse.id}>
                    <Hendelsesrad hendelse={hendelse} valgt={hendelse.id === valgtHendelse} erstatt={erstatt} />
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-1 flex items-start gap-2">
              <p className="text-text-on-glow">
                {kiPå ? "Skriv inn det første du må huske – KI hjelper deg å sortere." : "Skriv inn det første du må huske."}
              </p>
              {/* Peker mot «+ Ny oppgave»: den flytende knappen nede til høyre, eller skrivefeltet over fra `lg`. */}
              <span aria-hidden="true" data-pil className="text-title text-text-on-glow">
                <span className="lg:hidden">↘</span>
                <span className="hidden lg:inline">↑</span>
              </span>
            </div>
          </>
        )}
      </>
    );
  }

  const utenFilter = erTomt(filter);

  // Overgangen (`before:`) fyller mellomrommet over flaten og toner gløden ut
  // mot `surface-base`, så kanten ikke synes. Den ligger over filterlinja, så
  // filterknapper, overskrifter og kort står alltid på opak flate.
  return (
    <div className={`${FLATE} pt-4`}>
      <Filterlinje
        prosjekter={prosjekter}
        sortering={sortering}
        settSortering={settSortering}
        filterKnapp={filterKnapp}
        søker={søker}
      />
      {ingenTreff("text-text-primary")}
      {søker ? (
        trefflista
      ) : (
        <>
          {flat
            ? (flat.length > 0 || dagens.length > 0) && (
                <ul aria-label={`Oppgaver sortert etter ${sortering.toLowerCase()}`} className="mt-6 flex flex-col gap-1.5">
                  {dagens.map((hendelse) => (
                    <li key={`hendelse-${hendelse.id}`}>
                      <Hendelsesrad hendelse={hendelse} valgt={hendelse.id === valgtHendelse} erstatt={erstatt} />
                    </li>
                  ))}
                  {flat.map((element) =>
                    element.type === "økt" ? (
                      <li key={`okt-${element.økt.id}`}>
                        <Oktkort
                          element={element}
                          dag={flatMerkelapp(element.økt.dato, nå)}
                          forfalt={listeFor(element.økt.dato, nå) === "Forfalt"}
                          valgt={element.oppgave.id === valgt}
                          erstatt={erstatt}
                        />
                      </li>
                    ) : (
                      <li key={element.oppgave.id}>
                        <Oppgavekort
                          oppgave={element.oppgave}
                          frist={flatMerkelapp(element.oppgave.frist, nå)}
                          forfalt={listeFor(element.oppgave.frist, nå) === "Forfalt"}
                          valgt={element.oppgave.id === valgt}
                          erstatt={erstatt}
                        />
                      </li>
                    ),
                  )}
                </ul>
              )
            : lister!
                // Tomme grupper skjules, unntatt «I dag» uten filter eller med hendelser.
                .filter((l) => l.antall > 0 || (l.liste === "I dag" && (utenFilter || l.elementer.length > 0)))
                .map((l) =>
                  l.liste === "Ingen frist" ? (
                    <IngenFrist key={l.liste} gruppe={l} nå={nå} valgt={valgt} valgtHendelse={valgtHendelse} erstatt={erstatt} />
                  ) : (
                    <div key={l.liste} className="mt-6">
                      <h2
                        className={`section-label mb-2 ${l.liste === "Forfalt" ? "text-warn" : "text-text-muted"}`}
                      >
                        {l.liste} · {l.antall}
                      </h2>
                      {/* Heiingen bare når «I dag» verken har oppgaver eller hendelser. */}
                      {l.elementer.length === 0 ? (
                        <p className="text-meta text-text-muted">Alt unna i dag 🎉 Nyt kvelden!</p>
                      ) : (
                        <Kort gruppe={l} nå={nå} valgt={valgt} valgtHendelse={valgtHendelse} erstatt={erstatt} />
                      )}
                    </div>
                  ),
                )}
          {filtrert.length === 0 && (
            <div className="mt-6">
              <p className="text-body text-text-primary">Ingen oppgaver med dette filteret.</p>
              <button
                type="button"
                onClick={() => {
                  butikk.getState().nullstillFilter();
                  filterKnapp.current?.focus();
                }}
                className="mt-3 min-h-11 rounded-full border border-border-input bg-surface-raised px-5 text-body font-medium text-text-primary"
              >
                Fjern filter
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

type Kortvalg = { valgt: string | null; valgtHendelse: string | null; erstatt: boolean };

function Kort({
  gruppe,
  nå,
  id,
  hidden,
  valgt,
  valgtHendelse,
  erstatt,
}: { gruppe: SmartListe; nå: Date; id?: string; hidden?: boolean } & Kortvalg) {
  return (
    <ul id={id} hidden={hidden} className="flex flex-col gap-1.5">
      {gruppe.elementer.map((element) =>
        element.type === "økt" ? (
          <li key={`okt-${element.økt.id}`}>
            <Oktkort
              element={element}
              dag={fristMerkelapp(element.økt.dato, nå)}
              forfalt={gruppe.liste === "Forfalt"}
              valgt={element.oppgave.id === valgt}
              erstatt={erstatt}
            />
          </li>
        ) : element.type === "hendelse" ? (
          <li key={`hendelse-${element.hendelse.id}`}>
            <Hendelsesrad
              hendelse={element.hendelse}
              valgt={element.hendelse.id === valgtHendelse}
              erstatt={erstatt}
            />
          </li>
        ) : (
          <li key={element.oppgave.id}>
            <Oppgavekort
              oppgave={element.oppgave}
              frist={fristMerkelapp(element.oppgave.frist, nå)}
              forfalt={gruppe.liste === "Forfalt"}
              valgt={element.oppgave.id === valgt}
              erstatt={erstatt}
            />
          </li>
        ),
      )}
    </ul>
  );
}

/** «Ingen frist» kan felles sammen. Åpen som standard, og valget lagres ikke. */
function IngenFrist({ gruppe, nå, valgt, valgtHendelse, erstatt }: { gruppe: SmartListe; nå: Date } & Kortvalg) {
  const [åpen, settÅpen] = useState(true);
  const id = useId();
  return (
    <div className="mt-6">
      <h2 className="section-label text-text-muted">
        <button
          type="button"
          aria-expanded={åpen}
          aria-controls={id}
          onClick={() => settÅpen((v) => !v)}
          className="-ml-1 flex min-h-11 items-center gap-1 rounded-sm px-1 uppercase"
        >
          {gruppe.liste} · {gruppe.antall}
          <PilNedIkon className={`size-4 transition-transform ${åpen ? "" : "-rotate-90"}`} />
        </button>
      </h2>
      <Kort gruppe={gruppe} nå={nå} id={id} hidden={!åpen} valgt={valgt} valgtHendelse={valgtHendelse} erstatt={erstatt} />
    </div>
  );
}
