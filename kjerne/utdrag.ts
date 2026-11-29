import { slutterNesteDag } from "./hendelser";
import type { Utdrag } from "./ki-kontrakt";
import { masker } from "./maskering";
import { kanSendes } from "./samtykke";
import type { Dokument, Hendelse, Oppgave } from "./skjema";
import { dagnummer, lokalDato, lokaltKlokkeslett } from "./tid";

/**
 * Utdraget til KI (FR-15, FR-38, FR-39, FR-58, FR-59, AD-9). Eneste kilde til
 * det som sendes til `/api/ki`. 🔒 og samtykke avgjøres bare av `kanSendes`.
 *
 * Telefonnumre og e-post i tekst, notater og hendelsestitler byttes med
 * plassholdere (FR-42). Oppgaven og dokumentet endres ikke.
 *
 * Ren TypeScript uten klokke: «nå» kommer inn som parameter.
 */

/** Kallet utdraget lages for. */
export type Utdragskall =
  | { type: "forslag"; økter: boolean }
  | { type: "nyTid"; øktId: string };

type DokumentForUtdrag = Pick<
  Dokument,
  "samtykke" | "hendelser" | "økter" | "innstillinger"
>;

/** Antall kalenderdager i perioden, i dag medregnet (AD-9). */
const PERIODEDAGER = 14;

/** `YYYY-MM-DD` for et dagnummer fra `dagnummer`. Regner i UTC som `dagnummer`. */
function fraDagnummer(dag: number): string {
  return new Date(dag * 86_400_000).toISOString().slice(0, 10);
}

type DatertTidsrom = Pick<Hendelse, "dato" | "start" | "slutt">;

/**
 * Om tidsrommet hører til perioden: starter en dag i perioden, eller starter
 * dagen før og slutter i periodens første dag (nattevakt fra i går).
 */
function iPerioden(t: DatertTidsrom, fra: number, til: number): boolean {
  const dag = dagnummer(t.dato);
  return (dag >= fra && dag <= til) || (dag === fra - 1 && slutterNesteDag(t));
}

function etterTid(a: DatertTidsrom, b: DatertTidsrom): number {
  const ka = `${a.dato}T${a.start}`;
  const kb = `${b.dato}T${b.start}`;
  return ka < kb ? -1 : ka > kb ? 1 : 0;
}

/**
 * Lager utdraget for oppgaven, eller `null` når ingenting kan sendes.
 *
 * Inneholder alltid oppgavetekst, frist og «nå», og notater bare når de finnes
 * og «Send aldri notater til KI» er av. Ved `forslag` med økter og ved `nyTid`
 * kommer perioden (i dag til og med i dag + 13, aldri etter fristdagen),
 * hendelsene og de godtatte øktene i den. Er fristen passert, er perioden tom:
 * da utelates `periode`, og `hendelser` og `opptatt` er tomme lister.
 */
export function lagUtdrag(
  oppgave: Pick<Oppgave, "tekst" | "frist" | "notater"> &
    Parameters<typeof kanSendes>[0],
  dokument: DokumentForUtdrag,
  nå: Date,
  kall: Utdragskall,
): Utdrag | null {
  if (!kanSendes(oppgave, dokument)) return null;

  const { innstillinger } = dokument;
  const idag = lokalDato(nå);

  const utdrag: Utdrag = {
    oppgave: {
      tekst: masker(oppgave.tekst),
      frist: oppgave.frist,
      ...(oppgave.notater !== null && !innstillinger.sendAldriNotater
        ? { notater: masker(oppgave.notater) }
        : {}),
    },
    nå: `${idag}T${lokaltKlokkeslett(nå)}`,
  };

  const medKalender = kall.type === "nyTid" || kall.økter;
  if (!medKalender) return utdrag;

  const fra = dagnummer(idag);
  const til = Math.min(
    fra + PERIODEDAGER - 1,
    oppgave.frist === null ? Infinity : dagnummer(oppgave.frist),
  );

  if (til < fra) {
    return { ...utdrag, hendelser: [], opptatt: [] };
  }

  const hendelser = dokument.hendelser
    .filter((h) => iPerioden(h, fra, til))
    .sort(etterTid)
    .map((h) => ({
      dato: h.dato,
      start: h.start,
      slutt: h.slutt,
      ...(innstillinger.sendHendelsestitler && !h.skjulTittelForKi
        ? { tittel: masker(h.tittel) }
        : {}),
    }));

  const opptatt = dokument.økter
    .filter((ø) => !(kall.type === "nyTid" && ø.id === kall.øktId))
    .filter((ø) => iPerioden(ø, fra, til))
    .sort(etterTid)
    .map((ø) => ({ dato: ø.dato, start: ø.start, slutt: ø.slutt }));

  return {
    ...utdrag,
    periode: { fra: idag, til: fraDagnummer(til) },
    hendelser,
    opptatt,
  };
}
