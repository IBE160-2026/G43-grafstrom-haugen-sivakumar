import type { Metadata } from "next";
import { Kalender } from "@/components/kalender";
import { første, lesÅpent, åpentTittel } from "@/components/nymodus";

/**
 * Kalender (5.6) på `/kalender?dag=YYYY-MM-DD`. Skjemaet og detaljene åpnes
 * over Kalender med `?ny=`, `?hendelse=` og `?oppgave=`, med samme forrang
 * som på Oppgaver (`lesÅpent`, beslutning 1B). Egen tittel når noe er åpent.
 * `&endreOkt=<øktId>` åpner *Endre tid* på økta i oppgavedetaljen (6.8), og
 * `&nyTid=<øktId>` sender *Foreslå ny tid* på økta (6.9).
 */
export async function generateMetadata({ searchParams }: PageProps<"/kalender">): Promise<Metadata> {
  return { title: åpentTittel(lesÅpent(await searchParams), "Kalender") };
}

export default async function KalenderSide({ searchParams }: PageProps<"/kalender">) {
  const parametre = await searchParams;
  const { ny, oppgave, hendelse, endreOkt, nyTid } = lesÅpent(parametre);
  return (
    <Kalender
      dag={første(parametre.dag) ?? null}
      ny={ny}
      oppgaveId={oppgave}
      hendelseId={hendelse}
      endreOkt={endreOkt}
      nyTid={nyTid}
    />
  );
}
