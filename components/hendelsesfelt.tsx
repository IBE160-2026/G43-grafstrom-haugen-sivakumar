"use client";

import { useEffect, useId, useImperativeHandle, useRef, useState, type Ref } from "react";
import { Bryter } from "@/components/bryter";
import { useKiHendelsePåminnelse } from "@/components/ki-paminnelse";
import { FELT, FELT_FEIL, LEDETEKST, type Feltsjekk } from "@/components/skjemastil";
import {
  HENDELSESFELT,
  validerGjentakelse,
  validerHendelse,
  type Gjenta,
  type Gjentakelsesfeil,
  type Hendelsesfeil,
  type Hendelsesfelt,
} from "@/kjerne/hendelser";
import type { Hendelsesskjemautkast } from "@/kjerne/hendelsesutkast";
import { GJENTAKELSE, KI_PÅMINNELSER, LÅS_VALG, SKJEMAFEIL, hendelseLåsHjelpetekst } from "@/kjerne/tekster";

/** Feltene i rekkefølge, med «Til og med» (5.7) sist. */
type Felt = Hendelsesfelt | "sluttdato";
const FELTENE: readonly Felt[] = [...HENDELSESFELT, "sluttdato"];

type Feil = Partial<Record<Hendelsesfelt, Hendelsesfeil>> & { sluttdato?: Gjentakelsesfeil };

const GJENTA: readonly Gjenta[] = ["ingen", "uke", "annenhver-uke"];

function feiltekst(felt: Felt, feil: Hendelsesfeil | Gjentakelsesfeil): string {
  if (felt === "tittel") return SKJEMAFEIL.tomTekst;
  if (felt === "sluttdato") {
    if (feil === "før-dato") return SKJEMAFEIL.sluttdatoFørDato;
    if (feil === "for-langt") return SKJEMAFEIL.sluttdatoForLangt;
    return SKJEMAFEIL.dato;
  }
  if (felt === "dato") return SKJEMAFEIL.dato;
  if (feil === "lik-start") return SKJEMAFEIL.likStart;
  return SKJEMAFEIL.klokkeslett;
}

/** Om start og slutt sammen er gyldige (begge `HH:mm` og ulike). */
function gyldigTidsrom(start: string, slutt: string): boolean {
  const r = validerHendelse({ tittel: "x", dato: "2000-01-01", start, slutt });
  return r.gyldig;
}

/**
 * Feltene i «Ny hendelse» (FR-44, FR-45, FR-37, FR-38, 5.3): Tittel, Dato,
 * Start og Slutt, med KI-påminnelsen under tittelen og «🔒 Skjul tittel for
 * KI» nederst. Kontrollert av skjemaet: verdiene står i `verdi`, og hver
 * endring går til `endre`. Feilene står ved feltet med `aria-invalid` og
 * vises først ved Lagre (`valider` via `ref`). Slutt før start er lov og
 * betyr neste dag.
 *
 * Med `medGjentakelse` (bare i Ny, 5.7) kommer «Gjenta: Ingen / Hver uke /
 * Annenhver uke» og, når Gjenta ikke er Ingen, «Til og med». Med Gjenta
 * Ingen blir sluttdatoen stående i utkastet, men den valideres ikke og
 * teller ikke i `ufullstendig()`.
 */
export function Hendelsesfelt({
  verdi,
  endre,
  fokusVedStart,
  medGjentakelse = false,
  ref,
}: {
  verdi: Hendelsesskjemautkast;
  endre: (felt: Partial<Hendelsesskjemautkast>) => void;
  fokusVedStart: boolean;
  /** Vis Gjenta og «Til og med» (5.7). Bare i Ny. */
  medGjentakelse?: boolean;
  ref?: Ref<Feltsjekk>;
}) {
  const [feil, settFeil] = useState<Feil>({});
  const tittel = useRef<HTMLInputElement>(null);
  const dato = useRef<HTMLInputElement>(null);
  const start = useRef<HTMLInputElement>(null);
  const slutt = useRef<HTMLInputElement>(null);
  const sluttdato = useRef<HTMLInputElement>(null);
  const felt = { tittel, dato, start, slutt, sluttdato };
  /** Om «Til og med» vises og gjelder. */
  const gjentas = medGjentakelse && verdi.gjenta !== "ingen";
  const påminnelse = useKiHendelsePåminnelse(verdi.skjulTittelForKi);

  const id = useId();
  const påminnelseId = `${id}-paminnelse`;
  const ider = Object.fromEntries(FELTENE.map((f) => [f, `${id}-${f}`])) as Record<Felt, string>;
  const feilIder = Object.fromEntries(FELTENE.map((f) => [f, `${id}-${f}-feil`])) as Record<Felt, string>;

  /** Halvt utfylt dato eller klokkeslett: feltet gir `""`, men `validity.badInput` er sann. */
  const halvt = (f: Felt) => felt[f].current?.validity.badInput ?? false;

  useImperativeHandle(ref, () => ({
    valider() {
      const resultat = validerHendelse(verdi);
      const nye: Feil = resultat.gyldig ? {} : { ...resultat.feil };
      for (const f of ["dato", "start", "slutt"] as const) {
        if (halvt(f)) nye[f] = "ugyldig";
      }
      // En halvt utfylt start gjør «lik start» meningsløst.
      if (nye.slutt === "lik-start" && nye.start) delete nye.slutt;
      if (gjentas) {
        // En halvt utfylt dato skal ikke gi «før datoen» eller «for langt».
        const regel = validerGjentakelse(halvt("dato") ? "" : verdi.dato, verdi.gjenta, verdi.sluttdato);
        if (halvt("sluttdato")) nye.sluttdato = "ugyldig";
        else if (!regel.gyldig) nye.sluttdato = regel.feil;
      }
      settFeil(nye);
      const første = FELTENE.find((f) => nye[f]);
      if (første) felt[første].current?.focus();
      return første === undefined;
    },
    ufullstendig() {
      return halvt("dato") || halvt("start") || halvt("slutt") || (gjentas && halvt("sluttdato"));
    },
  }));

  // Fokus i tittelen når skjemaet åpnes, men ikke når studenten bytter modus.
  const [fokuser] = useState(fokusVedStart);
  useEffect(() => {
    if (fokuser) tittel.current?.focus();
  }, [fokuser]);

  /**
   * Endrer feltet og fjerner feilen ved det. Endret start fjerner også «lik
   * start» ved Slutt, og endret dato «før datoen» og «for langt» ved «Til og med».
   */
  function endreFelt(f: Felt, ny: string) {
    endre({ [f]: ny });
    const sluttdatoMotDato = f === "dato" && (feil.sluttdato === "før-dato" || feil.sluttdato === "for-langt");
    if (!feil[f] && !(f === "start" && feil.slutt === "lik-start") && !sluttdatoMotDato) return;
    const uten = { ...feil };
    if (f !== "tittel" || ny.trim() !== "") delete uten[f];
    if (f === "start" && uten.slutt === "lik-start") delete uten.slutt;
    if (sluttdatoMotDato) delete uten.sluttdato;
    settFeil(uten);
  }

  function beskrivelse(f: Felt, ekstra?: string | false) {
    return [feil[f] && feilIder[f], ekstra].filter(Boolean).join(" ") || undefined;
  }

  function feiltekstVed(f: Felt) {
    const kode = feil[f];
    if (!kode) return null;
    return (
      <p id={feilIder[f]} className="mt-1 text-meta text-warn">
        {feiltekst(f, kode)}
      </p>
    );
  }

  function tidsfelt(f: "start" | "slutt", etikett: string) {
    return (
      <div className="min-w-0">
        <label htmlFor={ider[f]} className={LEDETEKST}>
          {etikett} <span aria-hidden="true">*</span>
        </label>
        <input
          ref={f === "start" ? start : slutt}
          id={ider[f]}
          type="time"
          aria-required="true"
          aria-invalid={feil[f] ? true : undefined}
          aria-describedby={beskrivelse(f)}
          value={verdi[f]}
          onChange={(e) => endreFelt(f, e.target.value)}
          className={`${FELT} ${feil[f] ? FELT_FEIL : ""}`}
        />
        {feiltekstVed(f)}
      </div>
    );
  }

  const visHjelpetekst = verdi.skjulTittelForKi && gyldigTidsrom(verdi.start, verdi.slutt);

  return (
    <>
      <div className="mt-5">
        <label htmlFor={ider.tittel} className={LEDETEKST}>
          Tittel <span aria-hidden="true">*</span>
        </label>
        <input
          ref={tittel}
          id={ider.tittel}
          type="text"
          autoComplete="off"
          aria-required="true"
          aria-invalid={feil.tittel ? true : undefined}
          aria-describedby={beskrivelse("tittel", påminnelse !== null && påminnelseId)}
          value={verdi.tittel}
          onChange={(e) => endreFelt("tittel", e.target.value)}
          className={`${FELT} ${feil.tittel ? FELT_FEIL : ""}`}
        />
        {feiltekstVed("tittel")}
        {påminnelse && (
          <div id={påminnelseId} data-ki-paminnelse className="mt-1 text-meta text-text-muted">
            {påminnelse === KI_PÅMINNELSER.hendelseLåst ? (
              <p>{påminnelse}</p>
            ) : (
              <>
                <p>{påminnelse.tekst}</p>
                <p className="mt-1">{påminnelse.advarsel}</p>
              </>
            )}
          </div>
        )}
      </div>

      <div className="mt-4">
        <label htmlFor={ider.dato} className={LEDETEKST}>
          Dato <span aria-hidden="true">*</span>
        </label>
        <input
          ref={dato}
          id={ider.dato}
          type="date"
          max="9999-12-31"
          aria-required="true"
          aria-invalid={feil.dato ? true : undefined}
          aria-describedby={beskrivelse("dato")}
          value={verdi.dato}
          onChange={(e) => endreFelt("dato", e.target.value)}
          className={`${FELT} ${feil.dato ? FELT_FEIL : ""}`}
        />
        {feiltekstVed("dato")}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        {tidsfelt("start", "Start")}
        {tidsfelt("slutt", "Slutt")}
      </div>

      {medGjentakelse && (
        <div className="mt-4">
          <p id={`${id}-gjenta`} className={LEDETEKST}>
            {GJENTAKELSE.gjenta}
          </p>
          <div
            role="group"
            aria-labelledby={`${id}-gjenta`}
            className="mt-1 flex w-full rounded-full border border-border-input bg-surface-raised p-1"
          >
            {GJENTA.map((g) => {
              const valgt = g === verdi.gjenta;
              return (
                <button
                  key={g}
                  type="button"
                  aria-pressed={valgt}
                  onClick={() => {
                    endre({ gjenta: g });
                    // Med Ingen gjelder ikke sluttdatoen, og feilen ved den forsvinner.
                    if (g === "ingen" && feil.sluttdato) {
                      const uten = { ...feil };
                      delete uten.sluttdato;
                      settFeil(uten);
                    }
                  }}
                  className={`min-h-11 min-w-0 flex-1 rounded-full border-2 px-2 text-body leading-tight ${
                    valgt
                      ? "border-accent-ink bg-accent font-medium text-text-on-pastel"
                      : "border-transparent text-text-primary"
                  }`}
                >
                  {GJENTAKELSE[g]}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {gjentas && (
        <div className="mt-4">
          <label htmlFor={ider.sluttdato} className={LEDETEKST}>
            {GJENTAKELSE.tilOgMed} <span aria-hidden="true">*</span>
          </label>
          <input
            ref={sluttdato}
            id={ider.sluttdato}
            type="date"
            max="9999-12-31"
            aria-required="true"
            aria-invalid={feil.sluttdato ? true : undefined}
            aria-describedby={beskrivelse("sluttdato")}
            value={verdi.sluttdato}
            onChange={(e) => endreFelt("sluttdato", e.target.value)}
            className={`${FELT} ${feil.sluttdato ? FELT_FEIL : ""}`}
          />
          {feiltekstVed("sluttdato")}
        </div>
      )}

      {/* 🔒 (FR-38): nederst i skjemaet, også når KI er av. */}
      <div className="mt-4">
        <Bryter
          etikett={LÅS_VALG.hendelse}
          hjelpetekst={visHjelpetekst ? hendelseLåsHjelpetekst(verdi.start, verdi.slutt) : null}
          på={verdi.skjulTittelForKi}
          vedEndring={(skjulTittelForKi) => endre({ skjulTittelForKi })}
        />
      </div>
    </>
  );
}
