import { expect, test, type Page } from "./fikstur";
import { nyttDokument, type Dokument, type Oppgave } from "../../kjerne/skjema";
import { GJELDENDE_SAMTYKKEVERSJON } from "../../kjerne/samtykke";
import gyldig from "../ki-testsett/mock/gyldig.json";

/**
 * Når KI spørres (4.5), hele veien i appen: lagring med KI på → `lib/ki/` →
 * `/api/ki` med mock-KI (`KI_MOCK=1` i `playwright.config.ts`, svaret
 * `gyldig`) → `mottaKiSvar` → lagret forslag. Butikktestene bytter ut
 * `spørKi`, så bare denne testen viser at standardkoblingen virker.
 */

const NØKKEL = "duenext";

const KI_PÅ: NonNullable<Dokument["samtykke"]> = {
  svar: "ja",
  tidspunkt: "2026-11-01T10:00:00.000Z",
  tekstversjon: GJELDENDE_SAMTYKKEVERSJON,
};

const LES: Oppgave = {
  id: "a",
  tekst: "Les kapittel 3",
  frist: null,
  prosjekt: null,
  etikett: null,
  prioritet: "Middels",
  sammendrag: null,
  notater: null,
  skjultForKi: false,
  createdAt: "2026-11-01T10:00:00.000Z",
  fullført: null,
  forslag: null,
  ventendeKall: null,
};

/** Forslagene `gyldig` skal gi, med `kilde: "ki"`. */
const FORVENTET = {
  etikett: { verdi: gyldig.svar.felt.etikett, kilde: "ki" },
  prioritet: { verdi: gyldig.svar.felt.prioritet, kilde: "ki" },
  sammendrag: { verdi: gyldig.svar.felt.sammendrag, kilde: "ki" },
};

/** Legger dokumentet med KI på i lageret og teller kallene til `/api/ki`. */
async function start(page: Page, oppgaver: Oppgave[] = []) {
  const dokument: Dokument = { ...nyttDokument(), samtykke: KI_PÅ, oppgaver };
  await page.addInitScript(
    ([nøkkel, verdi]) => {
      if (sessionStorage.getItem("lagt-inn")) return;
      sessionStorage.setItem("lagt-inn", "1");
      localStorage.setItem(nøkkel, verdi);
    },
    [NØKKEL, JSON.stringify(dokument)] as const,
  );
  const kall: string[] = [];
  page.on("request", (r) => {
    if (new URL(r.url()).pathname === "/api/ki") kall.push(r.postData() ?? "");
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: /^Hei/ })).toBeVisible();
  return kall;
}

async function lagrede(page: Page): Promise<Oppgave[]> {
  const rå = await page.evaluate((nøkkel) => localStorage.getItem(nøkkel), NØKKEL);
  return JSON.parse(rå!).oppgaver;
}

/** Første kall kompilerer `/api/ki` i `next dev`, så det kan ta noen sekunder. */
const VENT = { timeout: 20_000 };

const erMobil = (page: Page) => (page.viewportSize()?.width ?? 0) < 1024;
const tekstfelt = (page: Page) => page.getByRole("textbox", { name: "Oppgave", exact: true });
const lagreKnapp = (page: Page) => page.getByRole("button", { name: "Lagre" });
const detalj = (page: Page) => page.getByRole("region", { name: "Oppgave", exact: true });

async function åpneEndre(page: Page, tekst: string) {
  await page.getByRole("link", { name: new RegExp(`^${tekst}`) }).click();
  await expect(detalj(page).getByRole("heading", { level: 1 })).toHaveText(tekst);
  await page.getByRole("button", { name: "Endre", exact: true }).click();
  await expect(tekstfelt(page)).toHaveValue(tekst);
}

test("ny oppgave med KI på: lagres straks, ett kall til /api/ki, og svaret lagres som KI-forslag", async ({
  page,
}) => {
  const kall = await start(page);
  if (erMobil(page)) {
    await page.getByRole("link", { name: "Ny oppgave" }).click();
  } else {
    await page.getByRole("textbox", { name: "Ny oppgave" }).press("Enter");
  }
  await tekstfelt(page).fill("Les kapittel 3");
  await lagreKnapp(page).click();

  await expect.poll(async () => (await lagrede(page))[0]?.ventendeKall ?? null, VENT).toBeNull();
  const [oppgave] = await lagrede(page);
  expect(oppgave.forslag).toEqual({ felt: FORVENTET, økter: [] });
  // Den gamle verdien gjelder til hun godtar (FR-12, FR-13).
  expect(oppgave).toMatchObject({ etikett: null, prioritet: "Middels", sammendrag: null });
  expect(kall).toHaveLength(1);
  expect(JSON.parse(kall[0])).toMatchObject({
    type: "forslag",
    ønsker: { felt: ["etikett", "prioritet", "sammendrag"], økter: false },
  });
});

test("endret oppgave med KI på: frist lagt til gir ett kall med bare økter, endret tekst gir ett kall og lagret forslag", async ({
  page,
}) => {
  // Fast «nå», så fristen alltid ligger fram i tid (6.5: frist lagt til ber om økter).
  await page.clock.setFixedTime(new Date(2026, 11, 1, 9, 0));
  const kall = await start(page, [LES]);

  await åpneEndre(page, "Les kapittel 3");
  await detalj(page).getByLabel("Frist").fill("2026-12-20");
  await lagreKnapp(page).click();
  await expect.poll(() => kall.length, VENT).toBe(1);
  expect(JSON.parse(kall[0])).toMatchObject({ type: "forslag", ønsker: { felt: [], økter: true } });
  // Mocken `gyldig` har ingen økter, så svaret blir `reserve: tomt` og ingen forslag.
  await expect.poll(async () => (await lagrede(page))[0].ventendeKall, VENT).toBeNull();
  expect((await lagrede(page))[0]).toMatchObject({ frist: "2026-12-20", forslag: null });

  // Etter Lagre står detaljen åpen igjen.
  await page.getByRole("button", { name: "Endre", exact: true }).click();
  await expect(tekstfelt(page)).toHaveValue("Les kapittel 3");
  await tekstfelt(page).fill("Les kapittel 4");
  await lagreKnapp(page).click();

  await expect.poll(async () => (await lagrede(page))[0].forslag, VENT).toEqual({ felt: FORVENTET, økter: [] });
  expect((await lagrede(page))[0]).toMatchObject({ tekst: "Les kapittel 4", ventendeKall: null });
  expect(kall).toHaveLength(2);
  expect(JSON.parse(kall[1])).toMatchObject({
    ønsker: { felt: ["etikett", "prioritet", "sammendrag"], økter: true },
  });
});
