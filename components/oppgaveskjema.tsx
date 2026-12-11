"use client";

import { useRouter } from "next/navigation";
import {
  useEffect,
  useId,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
} from "react";
import { Slettedialog, Valgdialog } from "@/components/bekreftelsesdialog";
import { Bryter } from "@/components/bryter";
import { Hendelsesfelt } from "@/components/hendelsesfelt";
import { HakeIkon, PilVenstreIkon } from "@/components/ikoner";
import { useKiPåminnelse } from "@/components/ki-paminnelse";
import { PRIMÆR, TILBAKE } from "@/components/knappestil";
import { iSerie, type Omfang } from "@/kjerne/hendelser";
import { NYMODUSER, nyOverskrift, type Nymodus } from "@/components/nymodus";
import { FELT, FELT_FEIL, LEDETEKST, type Feltsjekk } from "@/components/skjemastil";
import {
  TOMT_HENDELSESUTKAST,
  likeHendelsesutkast,
  uendretHendelse,
  utkastFraHendelse,
  type Hendelsesskjemautkast,
} from "@/kjerne/hendelsesutkast";
import { TIDLIGSTE_FRIST, TOMT_UTKAST, likeUtkast, sjekkUtkast, utkastFra, type Utkast } from "@/kjerne/oppgave";
import { prosjektnavn } from "@/kjerne/prosjekter";
import type { Feltnavn } from "@/kjerne/reserve";
import { etikettSkjema, type Hendelse, type Oppgave } from "@/kjerne/skjema";
import { GJENTAKELSE, LÅS_VALG, SKJEMAFEIL } from "@/kjerne/tekster";
import { medParameter } from "@/lib/ruter";
import { butikk, useButikk } from "@/lib/store";

const ETIKETTER: readonly NonNullable<Oppgave["etikett"]>[] = etikettSkjema.options;
const PRIORITETER: readonly Oppgave["prioritet"][] = ["Lav", "Middels", "Høy"];

/** Valgt knapp: pastellfyll og 2 px kant i `accent-ink`, som `filter-chip`. */
const VALG = "flex min-h-11 items-center justify-center gap-1.5 border text-meta";
const VALG_AV = `${VALG} border-border-input bg-surface-raised text-text-primary`;
const VALG_PÅ = `${VALG} border-2 border-accent-ink bg-accent font-medium text-text-on-pastel`;

/**
 * Skjemaet Ny (FR-1–5, FR-44, UX-DR9/10, 1.6 og 5.3) med velgeren
 * [Oppgave | Hendelse] øverst. Feltene leses fra og skrives til butikkens
 * `visning.utkast` og `visning.hendelsesutkast`, så det som er skrevet
 * ligger igjen om skjemaet lukkes med nettleserens tilbakeknapp. Ved bytte
 * følger oppgaveteksten med som tittel og tilbake; de andre feltene blir
 * stående i sin modus. «Endret» måles mot et tomt skjema i modusen som
 * vises. Lagre og *Forkast* tømmer begge utkastene. Lagre og lukking går
 * til `rute` (standard `/`) med `router.replace`, så tilbakeknappen ikke
 * åpner skjemaet igjen, og bytte av modus erstatter `?ny=` på samme rute.
 *
 * Fra Kalender (5.6) er `dag` fylt ut som frist og dato. Da regnes både et
 * tomt skjema og et skjema med bare den dagen som uendret, og et utkast med
 * bare dagen tømmes når skjemaet forsvinner (Lagre, lukking, tilbake, annen
 * fane), så dagen ikke blir stående til neste gang skjemaet åpnes.
 */
export function Nyskjema({ modus, rute = "/", dag }: { modus: Nymodus; rute?: string; dag?: string }) {
  const router = useRouter();
  const utkast = useButikk((s) => s.visning.utkast) ?? TOMT_UTKAST;
  const hendelse = useButikk((s) => s.visning.hendelsesutkast) ?? TOMT_HENDELSESUTKAST;
  const felt = useRef<Feltsjekk>(null);
  // Etter et bytte skal fokus bli på velgeren, ikke hoppe til første felt.
  const [byttet, settByttet] = useState(false);
  // Det skjemaet regnes som uendret mot: tomt, eller med dagen fra Kalender.
  const startOppgave = dag ? { ...TOMT_UTKAST, frist: dag } : TOMT_UTKAST;
  const startHendelse = dag ? { ...TOMT_HENDELSESUTKAST, dato: dag } : TOMT_HENDELSESUTKAST;

  // Når skjemaet forsvinner, tømmes utkast med bare dagen fra Kalender. Etter
  // en tidsfrist, så Strict Modes avmonter-og-monter i utvikling ikke tømmer
  // utkastet rett etter at skjemaet åpnes.
  const montert = useRef(false);
  useEffect(() => {
    montert.current = true;
    if (!dag) return;
    const oppgave = { ...TOMT_UTKAST, frist: dag };
    const hendelse = { ...TOMT_HENDELSESUTKAST, dato: dag };
    return () => {
      montert.current = false;
      setTimeout(() => {
        if (montert.current) return;
        const s = butikk.getState();
        if (s.visning.utkast && likeUtkast(s.visning.utkast, oppgave)) s.settUtkast(null);
        if (s.visning.hendelsesutkast && likeHendelsesutkast(s.visning.hendelsesutkast, hendelse)) {
          s.settHendelsesutkast(null);
        }
      }, 0);
    };
  }, [dag]);

  // Et tomt skjema er det samme som ingen utkast.
  const settOppgave = (u: Utkast) => butikk.getState().settUtkast(likeUtkast(u, TOMT_UTKAST) ? null : u);
  const settHendelse = (h: Hendelsesskjemautkast) =>
    butikk.getState().settHendelsesutkast(likeHendelsesutkast(h, TOMT_HENDELSESUTKAST) ? null : h);

  // Teksten følger med bare når den ikke er tom, så et tomt felt aldri
  // overskriver det som står i den andre modusen.
  function bytt(ny: Nymodus) {
    if (ny === modus) return;
    if (ny === "hendelse") {
      if (utkast.tekst.trim() !== "") settHendelse({ ...hendelse, tittel: utkast.tekst });
    } else if (hendelse.tittel.trim() !== "") settOppgave({ ...utkast, tekst: hendelse.tittel });
    settByttet(true);
    router.replace(medParameter(rute, "ny", ny), { scroll: false });
  }

  // Uendret: tomt, eller med bare dagen fra Kalender (også når adressen er åpnet direkte og utkastet er tomt).
  const endret =
    modus === "hendelse"
      ? () =>
          !(likeHendelsesutkast(hendelse, TOMT_HENDELSESUTKAST) || likeHendelsesutkast(hendelse, startHendelse)) ||
          (felt.current?.ufullstendig() ?? false)
      : () =>
          !(likeUtkast(utkast, TOMT_UTKAST) || likeUtkast(utkast, startOppgave)) ||
          (felt.current?.ufullstendig() ?? false);

  function lagre(): boolean {
    if (!felt.current?.valider()) return false;
    // Med sperret skriving gir kommandoen `null`, skjemaet står åpent, og banneret forklarer.
    const s = butikk.getState();
    return (modus === "hendelse" ? s.opprettHendelse(hendelse) : s.opprettOppgave(utkast)) !== null;
  }

  function forkast() {
    const s = butikk.getState();
    s.settUtkast(null);
    s.settHendelsesutkast(null);
  }

  return (
    <Skjemaramme
      overskrift={nyOverskrift(modus)}
      endret={endret}
      vedLagre={lagre}
      vedForkast={forkast}
      vedLukk={() => router.replace(rute)}
      velger={<Modusvelger modus={modus} vedValg={bytt} />}
    >
      {modus === "hendelse" ? (
        <Hendelsesfelt
          ref={felt}
          verdi={hendelse}
          endre={(endring) => settHendelse({ ...hendelse, ...endring })}
          fokusVedStart={!byttet}
          medGjentakelse
        />
      ) : (
        <Oppgavefelt
          ref={felt}
          verdi={utkast}
          endre={(endring) => settOppgave({ ...utkast, ...endring })}
          fokusVedStart={!byttet}
        />
      )}
    </Skjemaramme>
  );
}

/** Velgeren [Oppgave | Hendelse] (`segmented-toggle`, 5.3). Bare i Ny. */
function Modusvelger({ modus, vedValg }: { modus: Nymodus; vedValg: (modus: Nymodus) => void }) {
  return (
    <div
      role="group"
      aria-label="Hva vil du legge inn?"
      className="mt-4 flex w-full rounded-full border border-border-input bg-surface-raised p-1"
    >
      {NYMODUSER.map(({ verdi, navn }) => {
        const valgt = verdi === modus;
        return (
          <button
            key={verdi}
            type="button"
            aria-pressed={valgt}
            onClick={() => vedValg(verdi)}
            className={`min-h-11 min-w-0 flex-1 rounded-full border-2 px-2 text-body leading-tight ${
              valgt
                ? "border-accent-ink bg-accent font-medium text-text-on-pastel"
                : "border-transparent text-text-primary"
            }`}
          >
            {navn}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Skjemaet «Endre oppgave» (FR-6, 1.7): utfylt med oppgavens verdier og med
 * Sammendrag, uten velger. Endringene står i lokal tilstand og rører aldri
 * `visning.utkast`, så et påbegynt Ny-utkast blir stående. «Endret» måles
 * mot oppgaven slik den var da skjemaet ble åpnet.
 *
 * Åpnet fra *Endre* på en rad i KI-boksen (4.6, beslutning 1) får
 * `forslagsfelt` fokus, og forslaget til feltet fjernes (`besvarForslag`)
 * først når skjemaet lagres, også når verdien er uendret. Er verdien
 * endret, har `endreOppgave` alt fjernet forslaget, og `besvarForslag` gir
 * `false`. *Forkast* eller tilbake lar forslaget stå.
 */
export function EndreOppgaveskjema({
  oppgave,
  vedLukk,
  forslagsfelt,
}: {
  oppgave: Oppgave;
  vedLukk: () => void;
  forslagsfelt?: Feltnavn;
}) {
  const [start] = useState(() => utkastFra(oppgave));
  const [verdi, settVerdi] = useState(start);
  const felt = useRef<Feltsjekk>(null);

  function lagre(): boolean {
    if (!(felt.current?.valider() ?? false)) return false;
    const s = butikk.getState();
    if (!s.endreOppgave(oppgave.id, verdi)) return false;
    // Forslaget kan alt være erstattet av et nytt svar; lagringen gjelder uansett.
    if (forslagsfelt) s.besvarForslag(oppgave.id, forslagsfelt);
    return true;
  }

  return (
    <Skjemaramme
      overskrift="Endre oppgave"
      endret={() => !likeUtkast(verdi, start) || (felt.current?.ufullstendig() ?? false)}
      vedLagre={lagre}
      vedForkast={() => settVerdi(start)}
      vedLukk={vedLukk}
    >
      <Oppgavefelt
        ref={felt}
        medSammendrag
        verdi={verdi}
        endre={(endring) => settVerdi({ ...verdi, ...endring })}
        fokusVedStart
        fokusFelt={forslagsfelt}
      />
    </Skjemaramme>
  );
}

/**
 * Skjemaet «Endre hendelse» (FR-64, 5.5): feltene fra «Ny hendelse», utfylt
 * med hendelsens verdier og uten velger og uten Gjenta. Endringene står i
 * lokal tilstand og rører aldri `visning.hendelsesutkast`. «Endret» måles
 * mot hendelsen med `uendretHendelse`, med trimmet tittel, likt for Lagre og
 * for Esc og tilbakepila.
 *
 * Lagre for en forekomst i en serie (FR-47, 5.7): valider, sjekk om noe er
 * endret (uendret lukker uten dialog), vis valget «Endre gjentakende
 * hendelse», og lagre med omfanget. Er datoen endret, viser valget bare
 * *Avbryt* og *Bare denne*. *Avbryt* og Esc lar skjemaet stå med endringene.
 * Gir butikken `false` (sperret skriving), lukkes dialogen, og skjemaet står.
 */
export function EndreHendelsesskjema({ hendelse, vedLukk }: { hendelse: Hendelse; vedLukk: () => void }) {
  const [start] = useState(() => utkastFraHendelse(hendelse));
  const [verdi, settVerdi] = useState(start);
  const [velger, settVelger] = useState(false);
  const felt = useRef<Feltsjekk>(null);
  const nyDato = verdi.dato !== hendelse.dato;

  function lagre(): boolean {
    if (!(felt.current?.valider() ?? false)) return false;
    // Som butikken og Esc: tittelen trimmes, så et mellomrom foran eller bak gir ikke valget.
    if (uendretHendelse(hendelse, verdi)) return true;
    if (iSerie(hendelse)) {
      settVelger(true);
      return false;
    }
    return butikk.getState().endreHendelse(hendelse.id, verdi);
  }

  function lagreMed(omfang: Omfang) {
    if (butikk.getState().endreHendelse(hendelse.id, verdi, omfang)) vedLukk();
  }

  return (
    <>
      <Skjemaramme
        overskrift="Endre hendelse"
        // Som Lagre: tittelen trimmes, så et mellomrom foran eller bak gir ikke «Forkaste endringene?».
        endret={() => !uendretHendelse(hendelse, verdi) || (felt.current?.ufullstendig() ?? false)}
        vedLagre={lagre}
        vedForkast={() => settVerdi(start)}
        vedLukk={vedLukk}
      >
        <Hendelsesfelt
          ref={felt}
          verdi={verdi}
          endre={(endring) => settVerdi({ ...verdi, ...endring })}
          fokusVedStart
        />
      </Skjemaramme>
      <Valgdialog
        åpen={velger}
        tittel={GJENTAKELSE.endreTittel}
        tekst={nyDato ? GJENTAKELSE.nyDatoTekst : GJENTAKELSE.endreTekst}
        valg={[
          { tekst: GJENTAKELSE.bareDenne, stil: PRIMÆR, vedValg: () => lagreMed("denne") },
          ...(nyDato ? [] : [{ tekst: GJENTAKELSE.senere, stil: PRIMÆR, vedValg: () => lagreMed("senere") }]),
        ]}
        vedLukk={() => settVelger(false)}
      />
    </>
  );
}

/**
 * Rammen rundt skjemaet: tilbakepil, overskrift, Lagre og dialogen
 * «Forkaste endringene?». Tilbakepil og Esc spør når `endret()` er sann.
 * *Forkast* kaller `vedForkast` og lukker. Lagre kaller `vedLagre`, og
 * lukker når den gir `true`.
 */
function Skjemaramme({
  overskrift,
  endret,
  vedLagre,
  vedForkast,
  vedLukk,
  velger,
  children,
}: {
  overskrift: string;
  endret: () => boolean;
  /** Validerer og lagrer. `false` når ingenting ble lagret (ugyldig, sperret skriving). */
  vedLagre: () => boolean;
  vedForkast: () => void;
  vedLukk: () => void;
  velger?: ReactNode;
  children: ReactNode;
}) {
  const [spør, settSpør] = useState(false);
  const tittel = useId();

  /** Tilbakepil og Esc: spør først når noe er endret. */
  function beOmLukking() {
    if (!endret()) {
      vedLukk();
      return;
    }
    settSpør(true);
  }

  function forkast() {
    vedForkast();
    vedLukk();
  }

  function lagre(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (vedLagre()) vedLukk();
  }

  function vedTast(e: KeyboardEvent<HTMLDivElement>) {
    // Esc i dialogen er *Avbryt* der (`cancel`), ikke en ny lukking av skjemaet.
    if (e.key !== "Escape" || (e.target instanceof Element && e.target.closest("dialog"))) return;
    e.preventDefault();
    beOmLukking();
  }

  return (
    <div onKeyDown={vedTast}>
      <form onSubmit={lagre} noValidate aria-labelledby={tittel}>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={beOmLukking}
            className={TILBAKE}
          >
            <PilVenstreIkon className="size-6" />
            Tilbake
          </button>
          <h1 id={tittel} className="min-w-0 flex-1 text-title">
            {overskrift}
          </h1>
          <button type="submit" className={PRIMÆR}>
            Lagre
          </button>
        </div>
        {velger}
        {children}
      </form>

      <Slettedialog
        åpen={spør}
        tittel="Forkaste endringene?"
        bekreft="Forkast"
        vedSlett={forkast}
        vedLukk={() => settSpør(false)}
      />
    </div>
  );
}

/**
 * Feltene i oppgaveskjemaet, kontrollert av innpakningen. Feilene vises ved
 * Lagre (`valider` via `ref`), ved feltet og med fokus på første ugyldige.
 */
function Oppgavefelt({
  verdi: utkast,
  endre,
  fokusVedStart,
  fokusFelt,
  medSammendrag = false,
  ref,
}: {
  verdi: Utkast;
  endre: (felt: Partial<Utkast>) => void;
  fokusVedStart: boolean;
  /** Feltet som får fokus ved start i stedet for teksten (*Endre* i KI-boksen, 4.6). */
  fokusFelt?: Feltnavn;
  medSammendrag?: boolean;
  ref?: Ref<Feltsjekk>;
}) {
  const oppgaver = useButikk((s) => s.dokument?.oppgaver ?? null);
  const prosjekter = useMemo(() => (oppgaver ? prosjektnavn(oppgaver) : []), [oppgaver]);
  const [feil, settFeil] = useState(false);
  const [fristFeil, settFristFeil] = useState(false);

  const tekst = useRef<HTMLInputElement>(null);
  const frist = useRef<HTMLInputElement>(null);
  const etiketter = useRef<HTMLDivElement>(null);
  const prioriteter = useRef<HTMLDivElement>(null);
  const sammendrag = useRef<HTMLInputElement>(null);
  /**
   * Halvt utfylt dato: feltet gir `value=""`, men `validity.badInput` er sann.
   * Leses fra feltet, fordi nettleseren ikke alltid sender `input` når verdien står på "".
   */
  const fristUfullstendig = () => frist.current?.validity.badInput ?? false;

  const id = useId();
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
  const påminnelseId = `${id}-paminnelse`;
  const påminnelse = useKiPåminnelse(utkast.skjultForKi);

  // Fokus i teksten når skjemaet åpnes, men ikke når studenten bytter modus.
  // Fra KI-boksen får feltet fokus: valgt knapp (eller første etikett) eller sammendraget.
  const [fokuser] = useState(fokusVedStart);
  const [startfelt] = useState(fokusFelt);
  useEffect(() => {
    if (!fokuser) return;
    const mål =
      startfelt === "etikett"
        ? (etiketter.current?.querySelector<HTMLElement>('[aria-pressed="true"]') ??
          etiketter.current?.querySelector<HTMLElement>("button"))
        : startfelt === "prioritet"
          ? prioriteter.current?.querySelector<HTMLElement>('[aria-pressed="true"]')
          : startfelt === "sammendrag"
            ? sammendrag.current
            : tekst.current;
    (mål ?? tekst.current)?.focus();
  }, [fokuser, startfelt]);

  useImperativeHandle(ref, () => ({
    valider() {
      const sjekk = sjekkUtkast(utkast);
      const tomTekst = !sjekk.ok && sjekk.feil === "tom-tekst";
      // Sjekkes for seg, så begge feilene vises når begge feltene er feil.
      const ugyldigFrist = fristUfullstendig() || !sjekkUtkast({ ...utkast, tekst: "x" }).ok;
      settFeil(tomTekst);
      settFristFeil(ugyldigFrist);
      if (tomTekst || ugyldigFrist) {
        (tomTekst ? tekst : frist).current?.focus();
        return false;
      }
      return true;
    },
    ufullstendig: fristUfullstendig,
  }));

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
    <>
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
          className={`${FELT} ${feil ? FELT_FEIL : ""}`}
        />
        {feil && (
          <p id={feilId} className="mt-1 text-meta text-warn">
            {SKJEMAFEIL.tomTekst}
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
          className={`${FELT} ${fristFeil ? FELT_FEIL : ""}`}
        />
        {fristFeil && (
          <p id={fristFeilId} className="mt-1 text-meta text-warn">
            {SKJEMAFEIL.dato}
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
        <div ref={etiketter} className="mt-1 flex flex-wrap gap-2">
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
          ref={prioriteter}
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
            ref={sammendrag}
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
    </>
  );
}
