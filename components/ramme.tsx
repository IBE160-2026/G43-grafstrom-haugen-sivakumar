"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ComponentType, type ReactNode, type SVGProps } from "react";
import { ArkivIkon, InnstillingerIkon, KalenderIkon, LupeIkon, LåsIkon, OppgaverIkon } from "@/components/ikoner";
import { Snackbar } from "@/components/snackbar";
import { SØK_I_OPPGAVER, Søkefelt } from "@/components/sokefelt";
import { butikk, useButikk } from "@/lib/store";
import { PERSONVERN_VALG } from "@/kjerne/tekster";
import { KALENDER, PERSONVERN, PERSONVERNERKLÆRING } from "@/lib/ruter";

type Fane = {
  href: "/" | typeof KALENDER | "/arkiv" | "/innstillinger" | typeof PERSONVERN;
  navn: string;
  Ikon: ComponentType<SVGProps<SVGSVGElement>>;
};

/** Hovedfanene. Kalender (5.6) står mellom Oppgaver og Arkiv. */
const FANER: readonly Fane[] = [
  { href: "/", navn: "Oppgaver", Ikon: OppgaverIkon },
  { href: KALENDER, navn: "Kalender", Ikon: KalenderIkon },
  { href: "/arkiv", navn: "Arkiv", Ikon: ArkivIkon },
];

const INNSTILLINGER: Fane = { href: "/innstillinger", navn: "Innstillinger", Ikon: InnstillingerIkon };
/** Personvern og data (3.4): nederst i sidemenyen på PC; på mobil via Innstillinger. */
const PERSONVERN_FANE: Fane = { href: PERSONVERN, navn: "Personvern og data", Ikon: LåsIkon };

function erAktiv(stinavn: string, href: Fane["href"]) {
  return href === "/" ? stinavn === "/" : stinavn === href || stinavn.startsWith(`${href}/`);
}

/** «due**Next**», med «Next» i `accent-ink`. */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <p className={`text-title ${className}`}>
      due<span className="text-accent-ink">Next</span>
    </p>
  );
}

function SidemenyLenke({ fane, aktiv }: { fane: Fane; aktiv: boolean }) {
  const { Ikon } = fane;
  return (
    <Link
      href={fane.href}
      aria-current={aktiv ? "page" : undefined}
      className={`flex min-h-11 items-center gap-3 rounded-md px-3 text-body ${
        aktiv ? "bg-accent font-semibold text-text-on-pastel" : "text-text-muted hover:text-text-primary"
      }`}
    >
      <Ikon className="size-5 shrink-0" />
      {fane.navn}
    </Link>
  );
}

/**
 * `privacy-link` (FR-41): liten, dempet og understreket. Står nederst i
 * sidemenyen på PC og nederst på hver side på mobil.
 */
/** Lenken «Personvernerklæring» (FR-41). Brukes også nederst i førstegangsoppsettet. */
export function PersonvernLenke({ aktiv, className = "" }: { aktiv: boolean; className?: string }) {
  return (
    <Link
      href={PERSONVERNERKLÆRING}
      aria-current={aktiv ? "page" : undefined}
      className={`flex min-h-11 items-center rounded-sm text-meta text-text-muted underline hover:text-text-primary ${className}`}
    >
      {PERSONVERN_VALG.personvernerklæring}
    </Link>
  );
}

/**
 * Søket øverst på mobil (2.6), bare på Oppgaver. Lupen står til venstre for
 * ⚙; trykk gjør at feltet fyller toppen med *Avbryt* til høyre og får fokus.
 * Feltet står åpent så lenge det står noe i søket, også etter navigering.
 * Esc og *Avbryt* tømmer søket, lukker feltet og gir fokus til lupen.
 */
function Mobilsøk({ innstillinger }: { innstillinger: ReactNode }) {
  const søk = useButikk((s) => s.visning.søk);
  // Står det noe i søket når toppen monteres (tilbake fra en annen side), er
  // feltet åpnet, så det ikke lukkes når teksten slettes.
  const [åpnet, settÅpnet] = useState(() => butikk.getState().visning.søk !== "");
  const åpen = åpnet || søk !== "";
  const felt = useRef<HTMLInputElement>(null);
  const lupe = useRef<HTMLButtonElement>(null);
  // Hvem som skal ha fokus etter neste bytte mellom lupe og felt.
  const fokus = useRef<"felt" | "lupe" | null>(null);

  useEffect(() => {
    if (fokus.current === "felt" && åpen) felt.current?.focus();
    if (fokus.current === "lupe" && !åpen) lupe.current?.focus();
    fokus.current = null;
  }, [åpen]);

  function lukk() {
    butikk.getState().settSøk("");
    settÅpnet(false);
    fokus.current = "lupe";
  }

  if (åpen) {
    return (
      <>
        <Søkefelt felt={felt} vedLukk={lukk} className="flex min-w-0 flex-1" />
        <button
          type="button"
          onClick={lukk}
          className="-mr-2 ml-1 flex min-h-11 shrink-0 items-center px-2 text-body font-medium text-text-on-glow"
        >
          Avbryt
        </button>
      </>
    );
  }

  return (
    <>
      <Logo />
      <button
        ref={lupe}
        type="button"
        aria-label={SØK_I_OPPGAVER}
        onClick={() => {
          fokus.current = "felt";
          settÅpnet(true);
        }}
        className="ml-auto flex size-11 items-center justify-center rounded-full text-text-on-glow"
      >
        <LupeIkon className="size-6" />
      </button>
      {innstillinger}
    </>
  );
}

/**
 * Appens ramme rundt sidene. Under `md` (768 px): toppfelt med logo og ⚙ og
 * bunnmeny med fanene. Fra `md`: sidemeny på 200 px med fanene øverst og
 * Innstillinger og Personvern og data nederst. Hovedflaten har glød øverst
 * og er bred nok til at en side kan legge detaljpanelet (`w-panel`, 340 px)
 * ved siden av lista fra `lg`.
 */
export function Ramme({ children }: { children: ReactNode }) {
  const stinavn = usePathname();
  const innstillingerAktiv = erAktiv(stinavn, INNSTILLINGER.href);
  const personvernAktiv = stinavn === PERSONVERNERKLÆRING;
  const personvernDataAktiv = erAktiv(stinavn, PERSONVERN);
  // På mobil er Personvern og data en underside av Innstillinger, så tannhjulet er aktivt der også.
  const tannhjulAktiv = innstillingerAktiv || personvernDataAktiv;
  const tannhjul = (
    <Link
      href={INNSTILLINGER.href}
      aria-label={INNSTILLINGER.navn}
      aria-current={innstillingerAktiv ? "page" : personvernDataAktiv ? "true" : undefined}
      className={`-mr-2.5 flex size-11 items-center justify-center rounded-full ${
        tannhjulAktiv ? "text-accent-ink" : "text-text-on-glow"
      }`}
    >
      <InnstillingerIkon className="size-6" />
    </Link>
  );

  return (
    <>
      <div className="min-h-dvh md:flex">
        <nav
          aria-label="Hovedmeny"
          className="sticky top-0 hidden h-dvh w-sidebar shrink-0 flex-col border-r border-border-hairline bg-surface-raised px-3 py-5 md:flex"
        >
          <Logo className="px-3 pb-4" />
          <ul className="flex flex-col gap-1">
            {FANER.map((fane) => (
              <li key={fane.href}>
                <SidemenyLenke fane={fane} aktiv={erAktiv(stinavn, fane.href)} />
              </li>
            ))}
          </ul>
          <div className="mt-auto">
            <SidemenyLenke fane={INNSTILLINGER} aktiv={innstillingerAktiv} />
            <SidemenyLenke fane={PERSONVERN_FANE} aktiv={personvernDataAktiv} />
            <PersonvernLenke aktiv={personvernAktiv} className="px-3" />
          </div>
        </nav>

        <div className="glod flex min-h-dvh min-w-0 flex-1 flex-col">
          <header className="flex items-center px-margin-mobile pt-2 md:hidden">
            {stinavn === "/" ? (
              <Mobilsøk innstillinger={tannhjul} />
            ) : (
              <>
                <Logo />
                <div className="ml-auto">{tannhjul}</div>
              </>
            )}
          </header>
          <main tabIndex={-1} className="flex flex-1 focus-visible:outline-none flex-col px-margin-mobile pt-3 pb-24 md:px-margin-desktop md:pt-6 md:pb-8">
            <div className="mb-8 md:mb-0">{children}</div>
            {/* Nederst på siden (mt-auto), så den aldri står på gløden, også på korte sider. */}
            <PersonvernLenke aktiv={personvernAktiv} className="mt-auto self-center md:hidden" />
          </main>
          {/* Live-regionen står alltid her, rett etter `main` (2.2). */}
          <Snackbar />
        </div>
      </div>

      <nav
        aria-label="Hovedmeny"
        className="fixed inset-x-0 bottom-0 z-10 border-t border-border-hairline bg-surface-raised pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <ul className="flex">
          {FANER.map(({ href, navn, Ikon }) => {
            const aktiv = erAktiv(stinavn, href);
            return (
              <li key={href} className="flex-1">
                <Link
                  href={href}
                  aria-current={aktiv ? "page" : undefined}
                  className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-tag ${
                    aktiv ? "font-semibold text-accent-ink" : "text-text-muted"
                  }`}
                >
                  <Ikon className="size-5" />
                  {navn}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
