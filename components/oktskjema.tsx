"use client";

import { useEffect, useId, useRef, useState } from "react";
import { PRIMÆR, SEKUNDÆR } from "@/components/oppgaveskjema";
import { FELT, FELT_FEIL, LEDETEKST } from "@/components/skjemastil";
import { ØKTFELT, TOMT_ØKTUTKAST, validerØkt, type Øktfeil, type Øktfelt, type Øktutkast } from "@/kjerne/okt-utkast";
import { SKJEMAFEIL, ØKTER } from "@/kjerne/tekster";

type Feil = Partial<Record<Øktfelt, Øktfeil>>;

function feiltekst(felt: Øktfelt, feil: Øktfeil): string {
  if (felt === "dato") return SKJEMAFEIL.dato;
  if (feil === "før-start") return SKJEMAFEIL.likStart;
  return SKJEMAFEIL.klokkeslett;
}

/**
 * Det lille skjemaet for dag og tid (6.1, beslutning 2) rett i
 * oppgavedetaljen: Dato, Start og Slutt med *Lagre* og *Avbryt*. Feilene står
 * ved feltet med `aria-invalid` og vises ved Lagre, og innholdet beholdes.
 * Esc er *Avbryt*. *Endre tid* (6.2) bruker det samme skjemaet, fylt ut via
 * `start` og med eget navn.
 *
 * `vedLagre` gir `true` når økta er lagret; da lukker kalleren skjemaet.
 */
export function Oktskjema({
  start: startverdi = TOMT_ØKTUTKAST,
  navn = ØKTER.skjema,
  vedLagre,
  vedAvbryt,
}: {
  start?: Øktutkast;
  /** Det tilgjengelige navnet på skjemaet. Standard «Ny økt». */
  navn?: string;
  vedLagre: (utkast: Øktutkast) => boolean;
  vedAvbryt: () => void;
}) {
  const [verdi, settVerdi] = useState<Øktutkast>(startverdi);
  const [feil, settFeil] = useState<Feil>({});
  const dato = useRef<HTMLInputElement>(null);
  const start = useRef<HTMLInputElement>(null);
  const slutt = useRef<HTMLInputElement>(null);
  const felt = { dato, start, slutt };
  const id = useId();

  useEffect(() => {
    dato.current?.focus();
  }, []);

  /** Halvt utfylt dato eller klokkeslett: feltet gir `""`, men `validity.badInput` er sann. */
  const halvt = (f: Øktfelt) => felt[f].current?.validity.badInput ?? false;

  function lagre() {
    const resultat = validerØkt(verdi);
    const nye: Feil = resultat.gyldig ? {} : { ...resultat.feil };
    for (const f of ØKTFELT) if (halvt(f)) nye[f] = "ugyldig";
    // En halvt utfylt start gjør «slutt etter start» meningsløst.
    if (nye.slutt === "før-start" && nye.start) delete nye.slutt;
    settFeil(nye);
    const første = ØKTFELT.find((f) => nye[f]);
    if (første) {
      felt[første].current?.focus();
      return;
    }
    vedLagre(verdi);
  }

  /** Endrer feltet og fjerner feilen ved det. Endret start fjerner også «før start» ved Slutt. */
  function endre(f: Øktfelt, ny: string) {
    settVerdi((v) => ({ ...v, [f]: ny }));
    if (!feil[f] && !(f === "start" && feil.slutt === "før-start")) return;
    const uten = { ...feil };
    delete uten[f];
    if (f === "start" && uten.slutt === "før-start") delete uten.slutt;
    settFeil(uten);
  }

  function feltet(f: Øktfelt, type: "date" | "time", etikett: string) {
    const feilId = `${id}-${f}-feil`;
    return (
      <div className="min-w-0">
        <label htmlFor={`${id}-${f}`} className={LEDETEKST}>
          {etikett} <span aria-hidden="true">*</span>
        </label>
        <input
          ref={felt[f]}
          id={`${id}-${f}`}
          type={type}
          max={type === "date" ? "9999-12-31" : undefined}
          aria-required="true"
          aria-invalid={feil[f] ? true : undefined}
          aria-describedby={feil[f] ? feilId : undefined}
          value={verdi[f]}
          onChange={(e) => endre(f, e.target.value)}
          className={`${FELT} ${feil[f] ? FELT_FEIL : ""}`}
        />
        {feil[f] && (
          <p id={feilId} className="mt-1 text-meta text-warn">
            {feiltekst(f, feil[f])}
          </p>
        )}
      </div>
    );
  }

  return (
    <form
      aria-label={navn}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        lagre();
      }}
      onKeyDown={(e) => {
        if (e.key !== "Escape" || e.nativeEvent.isComposing) return;
        // Detaljen lukkes ikke av den samme Esc.
        e.preventDefault();
        vedAvbryt();
      }}
      className="mt-3 rounded-lg border border-border-hairline bg-surface-base p-3"
    >
      {feltet("dato", "date", ØKTER.dato)}
      <div className="mt-3 grid grid-cols-2 gap-3">
        {feltet("start", "time", ØKTER.start)}
        {feltet("slutt", "time", ØKTER.slutt)}
      </div>
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="submit" className={PRIMÆR}>
          {ØKTER.lagre}
        </button>
        <button type="button" onClick={vedAvbryt} className={SEKUNDÆR}>
          {ØKTER.avbryt}
        </button>
      </div>
    </form>
  );
}
