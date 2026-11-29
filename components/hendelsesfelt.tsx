"use client";

import { useEffect, useId, useImperativeHandle, useRef, useState, type Ref } from "react";
import { Bryter } from "@/components/bryter";
import { useKiHendelsePåminnelse } from "@/components/ki-paminnelse";
import { FELT, FELT_FEIL, LEDETEKST, type Feltsjekk } from "@/components/skjemastil";
import { HENDELSESFELT, validerHendelse, type Hendelsesfeil, type Hendelsesfelt } from "@/kjerne/hendelser";
import type { Hendelsesskjemautkast } from "@/kjerne/hendelsesutkast";
import { KI_PÅMINNELSER, LÅS_VALG, SKJEMAFEIL, hendelseLåsHjelpetekst } from "@/kjerne/tekster";

type Feil = Partial<Record<Hendelsesfelt, Hendelsesfeil>>;

function feiltekst(felt: Hendelsesfelt, feil: Hendelsesfeil): string {
  if (felt === "tittel") return SKJEMAFEIL.tomTekst;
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
 */
export function Hendelsesfelt({
  verdi,
  endre,
  fokusVedStart,
  ref,
}: {
  verdi: Hendelsesskjemautkast;
  endre: (felt: Partial<Hendelsesskjemautkast>) => void;
  fokusVedStart: boolean;
  ref?: Ref<Feltsjekk>;
}) {
  const [feil, settFeil] = useState<Feil>({});
  const tittel = useRef<HTMLInputElement>(null);
  const dato = useRef<HTMLInputElement>(null);
  const start = useRef<HTMLInputElement>(null);
  const slutt = useRef<HTMLInputElement>(null);
  const felt = { tittel, dato, start, slutt };
  const påminnelse = useKiHendelsePåminnelse(verdi.skjulTittelForKi);

  const id = useId();
  const påminnelseId = `${id}-paminnelse`;
  const ider = Object.fromEntries(HENDELSESFELT.map((f) => [f, `${id}-${f}`])) as Record<Hendelsesfelt, string>;
  const feilIder = Object.fromEntries(HENDELSESFELT.map((f) => [f, `${id}-${f}-feil`])) as Record<
    Hendelsesfelt,
    string
  >;

  /** Halvt utfylt dato eller klokkeslett: feltet gir `""`, men `validity.badInput` er sann. */
  const halvt = (f: Hendelsesfelt) => felt[f].current?.validity.badInput ?? false;

  useImperativeHandle(ref, () => ({
    valider() {
      const resultat = validerHendelse(verdi);
      const nye: Feil = resultat.gyldig ? {} : { ...resultat.feil };
      for (const f of ["dato", "start", "slutt"] as const) {
        if (halvt(f)) nye[f] = "ugyldig";
      }
      // En halvt utfylt start gjør «lik start» meningsløst.
      if (nye.slutt === "lik-start" && nye.start) delete nye.slutt;
      settFeil(nye);
      const første = HENDELSESFELT.find((f) => nye[f]);
      if (første) felt[første].current?.focus();
      return første === undefined;
    },
    ufullstendig() {
      return halvt("dato") || halvt("start") || halvt("slutt");
    },
  }));

  // Fokus i tittelen når skjemaet åpnes, men ikke når studenten bytter modus.
  const [fokuser] = useState(fokusVedStart);
  useEffect(() => {
    if (fokuser) tittel.current?.focus();
  }, [fokuser]);

  /** Endrer feltet og fjerner feilen ved det. Endret start fjerner også «lik start» ved Slutt. */
  function endreFelt(f: Hendelsesfelt, ny: string) {
    endre({ [f]: ny });
    if (!feil[f] && !(f === "start" && feil.slutt === "lik-start")) return;
    const uten = { ...feil };
    if (f !== "tittel" || ny.trim() !== "") delete uten[f];
    if (f === "start" && uten.slutt === "lik-start") delete uten.slutt;
    settFeil(uten);
  }

  function beskrivelse(f: Hendelsesfelt, ekstra?: string | false) {
    return [feil[f] && feilIder[f], ekstra].filter(Boolean).join(" ") || undefined;
  }

  function feiltekstVed(f: Hendelsesfelt) {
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
