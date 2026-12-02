import type { Metadata } from "next";
import { Oppgaver } from "@/components/oppgaver";
import { lesÅpent, åpentTittel } from "@/components/nymodus";

/**
 * Hva som er åpent: `?ny=oppgave` åpner skjemaet «Ny oppgave» (1.6),
 * `?ny=hendelse` «Ny hendelse» (5.3), `?oppgave=<id>` oppgavedetaljen (1.7)
 * og `?hendelse=<id>` hendelsesdetaljen (5.5). `?ny=` vinner over
 * `?hendelse=`, og `?hendelse=` over `?oppgave=` (`lesÅpent`).
 * `?oppgave=<id>&endreOkt=<øktId>` åpner detaljen med *Endre tid* åpent på
 * økta (6.8, beslutning 2A), og `&nyTid=<øktId>` sender *Foreslå ny tid* på
 * økta én gang (6.9, beslutning 1A).
 */

/**
 * Egen tittel når skjemaet eller detaljen er åpen, så skjermlesere får
 * beskjed. Serveren kjenner ikke teksten, så detaljen heter «Oppgave» eller «Hendelse».
 * Malen i layouten gjelder ikke sider i samme segment, så tittelen er satt helt.
 */
export async function generateMetadata({ searchParams }: PageProps<"/">): Promise<Metadata> {
  const åpent = lesÅpent(await searchParams);
  return { title: { absolute: `${åpentTittel(åpent, "Oppgaver")} – dueNext` } };
}

export default async function OppgaverSide({ searchParams }: PageProps<"/">) {
  const { ny, oppgave, hendelse, endreOkt, nyTid } = lesÅpent(await searchParams);
  return <Oppgaver ny={ny} oppgaveId={oppgave} hendelseId={hendelse} endreOkt={endreOkt} nyTid={nyTid} />;
}
