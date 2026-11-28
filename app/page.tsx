import type { Metadata } from "next";
import { Oppgaver } from "@/components/oppgaver";

/** `?ny=oppgave` åpner skjemaet «Ny oppgave». En liste gir første verdi. */
async function lesNy(searchParams: PageProps<"/">["searchParams"]): Promise<boolean> {
  const { ny } = await searchParams;
  const verdi = Array.isArray(ny) ? ny[0] : ny;
  return verdi === "oppgave";
}

/**
 * Egen tittel når skjemaet er åpent, så skjermlesere får beskjed. Malen i
 * layouten gjelder ikke sider i samme segment, så tittelen er satt helt.
 */
export async function generateMetadata({ searchParams }: PageProps<"/">): Promise<Metadata> {
  return {
    title: { absolute: (await lesNy(searchParams)) ? "Ny oppgave – dueNext" : "Oppgaver – dueNext" },
  };
}

export default async function OppgaverSide({ searchParams }: PageProps<"/">) {
  return <Oppgaver ny={await lesNy(searchParams)} />;
}
