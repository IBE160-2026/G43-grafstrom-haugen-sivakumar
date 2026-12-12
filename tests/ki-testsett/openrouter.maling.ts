import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";
import { type Forespørsel, forespørselSkjema } from "@/kjerne/ki-kontrakt";
import { kontrollerModellsvar } from "@/kjerne/ki-kontroll";
import { masker } from "@/kjerne/maskering";
import { hentOpenRouterSvar, STANDARDMODELL } from "@/server/openrouter";
import { PROMPTVERSJON } from "@/server/systemprompt";
import testsett from "./testsett.json";

/**
 * Måler KI-forslagene fra OpenRouter mot de 20 tekstene i `testsett.json`:
 *
 *   npx vitest run --config vitest.maling.config.mts
 *
 * Samme vei som `/api/ki`: samme prompt, samme tidsfrist og samme kontroll i
 * kjernen. Reglene er satt før første måling:
 * - ett kall per oppgave, ingen nye forsøk
 * - en oppgave uten gyldig KI-svar teller som bom, og føres med årsak
 * - resultatfila overskrives aldri, så en dårlig måling ikke kan byttes ut
 *
 * Hver kjøring bruker 20 av 50 gratiskall per døgn.
 */

/** Gratisgrensen er 20 kall i minuttet. */
const PAUSE_MS = Number(process.env.MALING_PAUSE_MS ?? 4_000);
const MAPPE =
  process.env.MALING_MAPPE ?? path.join("tests", "ki-testsett", "resultater");

it("måler KI-forslagene mot de 20 testtekstene", async () => {
  // `loadEnvConfig` fra Next hopper over `.env.local` når NODE_ENV er `test`.
  if (existsSync(".env.local")) process.loadEnvFile(".env.local");
  if (!process.env.OPENROUTER_API_KEY?.trim()) {
    throw new Error("OPENROUTER_API_KEY mangler i .env.local. Ingen kall er gjort.");
  }
  const modell = process.env.OPENROUTER_MODEL?.trim() || STANDARDMODELL;
  const dato = new Date().toLocaleDateString("sv-SE");
  const fil = path.join(MAPPE, `${dato}-${modell.replace(/[^\w.-]+/g, "_")}.json`);
  if (existsSync(fil)) {
    throw new Error(`${fil} finnes fra før og overskrives ikke. Ingen kall er gjort.`);
  }

  const svar = [];
  for (const [i, oppgave] of testsett.oppgaver.entries()) {
    if (i > 0) await new Promise((ferdig) => setTimeout(ferdig, PAUSE_MS));
    const forespørsel: Forespørsel = forespørselSkjema.parse({
      type: "forslag",
      ønsker: { felt: ["etikett", "prioritet", "sammendrag"], økter: false },
      utdrag: {
        oppgave: { tekst: masker(oppgave.tekst), frist: oppgave.forfallsdato },
        nå: `${testsett.referansedato}T08:00`,
      },
    });
    const resultat = await hentOpenRouterSvar(
      forespørsel,
      new AbortController().signal,
    );
    const kontrollert =
      resultat.type === "svar"
        ? kontrollerModellsvar(forespørsel, resultat.svar)
        : resultat;
    const felt = kontrollert.type === "ok" ? kontrollert.felt : {};
    svar.push({
      id: oppgave.id,
      tekst: oppgave.tekst,
      årsak: kontrollert.type === "reserve" ? kontrollert.årsak : null,
      etikett: felt.etikett ?? null,
      forventetEtikett: oppgave.forventet.etikett,
      prioritet: felt.prioritet ?? null,
      forventetPrioritet: oppgave.forventet.prioritet,
      sammendrag: felt.sammendrag ?? null,
    });
  }

  const resultat = {
    dato,
    modell,
    promptversjon: PROMPTVERSJON,
    antall: svar.length,
    medKiSvar: svar.filter((s) => s.årsak === null).length,
    riktigeEtiketter: svar.filter((s) => s.etikett === s.forventetEtikett).length,
    riktigePrioriteringer: svar.filter((s) => s.prioritet === s.forventetPrioritet)
      .length,
    svar,
  };
  mkdirSync(MAPPE, { recursive: true });
  writeFileSync(fil, `${JSON.stringify(resultat, null, 2)}\n`, { flag: "wx" });

  console.table(
    svar.map((s) => ({
      id: s.id,
      etikett: `${s.etikett ?? s.årsak ?? "mangler"} / ${s.forventetEtikett}`,
      prioritet: `${s.prioritet ?? s.årsak ?? "mangler"} / ${s.forventetPrioritet}`,
    })),
  );
  console.log(
    `${modell}: ${resultat.medKiSvar} av 20 med KI-svar, ` +
      `${resultat.riktigeEtiketter} av 20 etiketter (mål 16), ` +
      `${resultat.riktigePrioriteringer} av 20 prioriteringer (mål 14). Lagret i ${fil}`,
  );
  expect(svar).toHaveLength(20);
});
