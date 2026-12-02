import { z } from "zod";
import { ÅRSAKER, type Feltnavn } from "./reserve";
import {
  etikettSkjema,
  hendelseSkjema,
  oppgaveSkjema,
  prioritetSkjema,
  øktForslagSkjema,
} from "./skjema";

/**
 * KI-kontrakten (AD-6, AD-9): zod-skjema for forespørselen til `/api/ki`,
 * modellsvaret fra Claude eller mock og API-svaret tilbake til nettleseren.
 *
 * - `utdragSkjema` og `forespørselSkjema`: nettleser → server
 * - `modellsvarSkjema`: Claude/mock → server. Bevisst løst, så 4.2 kan
 *   forkaste ugyldige felt ett og ett (FR-14)
 * - `kiSvarSkjema`: server → nettleser. Strengt, inneholder bare verdier som
 *   har bestått kontrollen
 *
 * Ren TypeScript: importerer bare fra `kjerne/` og `zod`.
 */

/** Feltene et forslagskall kan be om. Samme liste som `Feltnavn` i `reserve.ts`. */
export const FELTNAVN = [
  "etikett",
  "prioritet",
  "sammendrag",
] as const satisfies readonly Feltnavn[];

// Typesjekk begge veier: `FELTNAVN` og `Feltnavn` har nøyaktig de samme navnene.
type Lik<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
const feltnavnStemmer: Lik<(typeof FELTNAVN)[number], Feltnavn> = true;
void feltnavnStemmer;

const dato = hendelseSkjema.shape.dato;
const klokkeslett = hendelseSkjema.shape.start;

/** «Nå» som `YYYY-MM-DDTHH:mm` i lokal tid, uten sekunder og tidssone. */
const lokaltTidspunkt = z.iso
  .datetime({ local: true, precision: -1 })
  .regex(/T\d{2}:\d{2}$/);

const tidsrom = { dato, start: klokkeslett, slutt: klokkeslett };

export const feltnavnSkjema = z.enum(FELTNAVN);

/** Det eneste som sendes til KI om en oppgave og kalenderen (FR-15, AD-9). */
export const utdragSkjema = z.strictObject({
  oppgave: z.strictObject({
    tekst: oppgaveSkjema.shape.tekst,
    frist: oppgaveSkjema.shape.frist,
    notater: z.string().min(1).optional(),
  }),
  nå: lokaltTidspunkt,
  periode: z.strictObject({ fra: dato, til: dato }).optional(),
  hendelser: z
    .array(z.strictObject({ ...tidsrom, tittel: z.string().min(1).optional() }))
    .optional(),
  opptatt: z.array(z.strictObject(tidsrom)).optional(),
});

const forslagForespørsel = z.strictObject({
  type: z.literal("forslag"),
  ønsker: z.strictObject({
    felt: z.array(feltnavnSkjema),
    økter: z.boolean(),
  }),
  utdrag: utdragSkjema,
});

/**
 * *Foreslå ny tid* på én økt (6.9). `varighet` er øktas lengde i hele
 * minutter (beslutning 3). Valgfritt, så en forespørsel uten feltet er
 * fortsatt gyldig. Serveren krever ikke at den nye tiden har samme lengde.
 */
const nyTidForespørsel = z.strictObject({
  type: z.literal("nyTid"),
  øktId: øktForslagSkjema.shape.id,
  varighet: z.number().int().min(1).max(1440).optional(),
  utdrag: utdragSkjema,
});

/**
 * Forespørselen til `/api/ki`. Håndhever AD-9: et forslagskall uten
 * `ønsker.økter` kan ikke ha periode, hendelser eller opptatt. Et forslagskall
 * må ønske minst ett felt eller økter, og hvert felt høyst én gang.
 */
export const forespørselSkjema = z
  .discriminatedUnion("type", [forslagForespørsel, nyTidForespørsel])
  .superRefine((f, ctx) => {
    if (f.type !== "forslag") return;
    const { felt, økter } = f.ønsker;
    if (felt.length === 0 && !økter) {
      ctx.addIssue({
        code: "custom",
        path: ["ønsker"],
        message: "Forslagskall må ønske minst ett felt eller økter",
      });
    }
    if (new Set(felt).size !== felt.length) {
      ctx.addIssue({
        code: "custom",
        path: ["ønsker", "felt"],
        message: "Hvert felt kan bare ønskes én gang",
      });
    }
    if (!økter) {
      for (const nøkkel of ["periode", "hendelser", "opptatt"] as const) {
        if (f.utdrag[nøkkel] !== undefined) {
          ctx.addIssue({
            code: "custom",
            path: ["utdrag", nøkkel],
            message: "Uten ønske om økter sendes ikke kalenderen (AD-9)",
          });
        }
      }
    }
  });

/**
 * Svaret fra Claude eller mock (formen til `tests/ki-testsett/mock/`). Løst:
 * verdiene er bare strenger, så 4.2 kan forkaste hvert ugyldig felt for seg.
 */
export const modellsvarSkjema = z.object({
  felt: z.object({
    etikett: z.string().optional(),
    prioritet: z.string().optional(),
    sammendrag: z.string().optional(),
  }),
  økter: z.array(
    z.object({ dato: z.string(), start: z.string(), slutt: z.string() }),
  ),
});

/** Svaret fra `/api/ki` til nettleseren. Strengt. */
export const kiSvarSkjema = z.discriminatedUnion("type", [
  z.strictObject({
    type: z.literal("ok"),
    felt: z.strictObject({
      etikett: etikettSkjema.optional(),
      prioritet: prioritetSkjema.optional(),
      sammendrag: z.string().min(1).optional(),
    }),
    økter: z.array(øktForslagSkjema.omit({ id: true })),
    forkastet: z.array(feltnavnSkjema),
  }),
  z.strictObject({
    type: z.literal("reserve"),
    årsak: z.enum(ÅRSAKER),
  }),
]);

export type Utdrag = z.infer<typeof utdragSkjema>;
export type Forespørsel = z.infer<typeof forespørselSkjema>;
export type Modellsvar = z.infer<typeof modellsvarSkjema>;
export type KiSvar = z.infer<typeof kiSvarSkjema>;

/**
 * Om svaret passer forespørselen. Et `reserve`-svar passer alltid. Et
 * `ok`-svar på et forslagskall passer når hvert felt i `ønsker.felt` står
 * nøyaktig ett sted, i `felt` eller i `forkastet`, ingen andre felt står der,
 * og `økter` er tom uten `ønsker.økter`. Da får hvert ønsket felt enten en
 * verdi eller et reserveforslag. Et `ok`-svar på `nyTid` har tomme `felt` og
 * `forkastet` og høyst én økt. 4.2 gir `reserve: ugyldig` når funksjonen er
 * usann.
 */
export function passerForespørsel(
  forespørsel: Forespørsel,
  svar: KiSvar,
): boolean {
  if (svar.type === "reserve") return true;

  const felt = FELTNAVN.filter((navn) => svar.felt[navn] !== undefined);

  if (forespørsel.type === "nyTid") {
    return felt.length === 0 && svar.forkastet.length === 0 && svar.økter.length <= 1;
  }

  const ønsket: readonly Feltnavn[] = forespørsel.ønsker.felt;
  const brukt = [...felt, ...svar.forkastet];
  return (
    brukt.length === ønsket.length &&
    new Set(brukt).size === brukt.length &&
    brukt.every((navn) => ønsket.includes(navn)) &&
    (forespørsel.ønsker.økter || svar.økter.length === 0)
  );
}
