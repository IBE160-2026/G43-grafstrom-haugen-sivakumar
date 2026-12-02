"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { Feilside } from "@/components/feilside";
import { Lagringsbanner } from "@/components/lagringsbanner";
import { Ramme } from "@/components/ramme";
import { TemaSynk } from "@/components/tema-synk";
import { startKlokke, startVedlikehold } from "@/lib/klokke";
import { OPPSTART, PERSONVERNERKLÆRING } from "@/lib/ruter";
import { lagring } from "@/lib/storage";
import { butikk, useButikk } from "@/lib/store";

/**
 * Hvor appen må sende studenten før siden kan vises (AD-15): til `/oppstart`
 * så lenge KI-valget ikke er besvart, unntatt fra personvernerklæringen, og
 * bort fra `/oppstart` når det er besvart. `null` betyr at siden kan vises.
 * Er fornavnet alt lagret, går den rett til KI-valget (`?steg=2`), f.eks. når
 * hun går videre fra erklæringen via menyen; ikke rett etter import, der
 * steg 1 viser at importen gikk bra (3.7).
 */
function omdirigering(stinavn: string, harSvart: boolean, tilSteg2: boolean): string | null {
  if (!harSvart && stinavn !== OPPSTART && stinavn !== PERSONVERNERKLÆRING) {
    return tilSteg2 ? `${OPPSTART}?steg=2` : OPPSTART;
  }
  if (harSvart && stinavn === OPPSTART) return "/";
  return null;
}

function Skjelett() {
  return (
    <div role="status" aria-busy="true" className="p-6">
      <span className="sr-only">Laster …</span>
      <div className="h-8 w-40 animate-pulse rounded-sm bg-border-hairline" />
      <div className="mt-4 h-4 w-64 max-w-full animate-pulse rounded-sm bg-border-hairline" />
    </div>
  );
}

/**
 * Laster dokumentet, starter klokka og arkivryddingen, og lytter etter andre faner. Viser
 * skjelett under innlasting og mens appen omdirigerer, feilside når dataene
 * ikke kan leses (men erklæringen kan fortsatt leses, i rammen), og
 * lagringsbanneret øverst når lagringen feiler (AD-3,
 * AD-5, AD-10, AD-15). Rammen med menyene ligger rundt sidene, under
 * banneret; førstegangsoppsettet er en helside uten ramme.
 */
export function AppTilstand({ children }: { children: ReactNode }) {
  const status = useButikk((s) => s.status);
  const rå = useButikk((s) => s.rå);
  const harNå = useButikk((s) => s.nå !== null);
  const lagringFeilet = useButikk((s) => s.lagringFeilet);
  const harSvart = useButikk((s) => s.dokument !== null && s.dokument.samtykke !== null);
  const tilSteg2 = useButikk((s) => (s.dokument?.profil?.fornavn ?? "") !== "" && !s.visning.importert);
  const stinavn = usePathname();
  const router = useRouter();

  useEffect(() => {
    const { lastInn, settNå, lastPåNytt, vedlikehold } = butikk.getState();
    lastInn();
    const stoppKlokke = startKlokke(settNå);
    // Etter `lastInn`, så Arkiv ryddes ved oppstart. Dobbelt kjøring under
    // StrictMode er ufarlig: andre gang er ingenting utløpt.
    const stoppVedlikehold = startVedlikehold(vedlikehold);
    const stoppLytter = lagring.lyttEtterEndringer(lastPåNytt);
    return () => {
      stoppKlokke();
      stoppVedlikehold();
      stoppLytter();
    };
  }, []);

  const laster = status === "laster" || (status === "klar" && !harNå);
  const mål = status === "klar" && !laster ? omdirigering(stinavn, harSvart, tilSteg2) : null;

  useEffect(() => {
    // Også når stien endres med samme mål (f.eks. tilbake midt i en omdirigering).
    if (mål !== null) router.replace(mål);
  }, [mål, stinavn, router]);

  return (
    <>
      <TemaSynk />
      {laster || mål !== null ? (
        <Skjelett />
      ) : (
        <>
          {lagringFeilet && <Lagringsbanner />}
          {/* Erklæringen kan leses også når dataene ikke kan det (lenken står på feilsiden). */}
          {status !== "klar" && stinavn !== PERSONVERNERKLÆRING ? (
            <Feilside type={status} rå={rå ?? ""} />
          ) : stinavn === OPPSTART ? (
            children
          ) : (
            <Ramme>{children}</Ramme>
          )}
        </>
      )}
    </>
  );
}
