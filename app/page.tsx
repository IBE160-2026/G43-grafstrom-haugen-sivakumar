import type { Metadata } from "next";
import { Oppgaver } from "@/components/oppgaver";
import { nyOverskrift, type Nymodus } from "@/components/nymodus";

type Søkeparametre = PageProps<"/">["searchParams"];

/** Første verdi når parameteren står flere ganger. */
function første(verdi: string | string[] | undefined): string | undefined {
  return Array.isArray(verdi) ? verdi[0] : verdi;
}

/**
 * Hva som er åpent: `?ny=oppgave` åpner skjemaet «Ny oppgave» (1.6),
 * `?ny=hendelse` «Ny hendelse» (5.3), og `?oppgave=<id>` detaljen (1.7).
 * `?ny=` vinner over `?oppgave=`.
 */
async function lesÅpent(
  searchParams: Søkeparametre,
): Promise<{ ny: Nymodus | null; oppgave: string | null }> {
  const parametre = await searchParams;
  const verdi = første(parametre.ny);
  const ny = verdi === "oppgave" || verdi === "hendelse" ? verdi : null;
  const oppgave = første(parametre.oppgave);
  return { ny, oppgave: ny === null && oppgave ? oppgave : null };
}

/**
 * Egen tittel når skjemaet eller detaljen er åpen, så skjermlesere får
 * beskjed. Serveren kjenner ikke oppgaveteksten, så detaljen heter «Oppgave».
 * Malen i layouten gjelder ikke sider i samme segment, så tittelen er satt helt.
 */
export async function generateMetadata({ searchParams }: PageProps<"/">): Promise<Metadata> {
  const { ny, oppgave } = await lesÅpent(searchParams);
  const navn = ny ? nyOverskrift(ny) : oppgave ? "Oppgave" : "Oppgaver";
  return { title: { absolute: `${navn} – dueNext` } };
}

export default async function OppgaverSide({ searchParams }: PageProps<"/">) {
  const { ny, oppgave } = await lesÅpent(searchParams);
  return <Oppgaver ny={ny} oppgaveId={oppgave} />;
}
