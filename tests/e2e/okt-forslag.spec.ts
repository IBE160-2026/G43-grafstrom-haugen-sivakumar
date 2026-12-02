import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "./fikstur";
import { nyttDokument, type Dokument, type Hendelse, type Oppgave } from "@/kjerne/skjema";
import { GJELDENDE_SAMTYKKEVERSJON } from "@/kjerne/samtykke";
import caser from "../ki-testsett/planleggingscaser.json";

/**
 * Story 6.6: øktforslag i KI-boksen under «✦ Foreslåtte økter» med *Godta*,
 * *Endre* og *Godta alle* (Flyt 1). Mock-KI `okter-gyldig` gir øktene fra
 * planleggingscase 1, som har faste datoer, så klokka låses til «nå» i casen
 * (mandag 2. november 2026 kl. 08:00 i Oslo) og kalenderen fra casen legges inn.
 */

test.use({ timezoneId: "Europe/Oslo" });

const NØKKEL = "duenext";
const CASE = caser.caser[0];
const NÅ = new Date(`${CASE.nå}:00+01:00`);

const KI_PÅ: NonNullable<Dokument["samtykke"]> = {
  svar: "ja",
  tidspunkt: "2026-11-01T10:00:00.000Z",
  tekstversjon: GJELDENDE_SAMTYKKEVERSJON,
};
const KI_AV: NonNullable<Dokument["samtykke"]> = { ...KI_PÅ, svar: "nei" };

const HENDELSER: Hendelse[] = CASE.hendelser.map((h, i) => ({
  ...h,
  id: `h${i}`,
  seriesId: null,
  gjentakelse: null,
  createdAt: "2026-11-01T10:00:00.000Z",
}));

/** Øktene i `okter-gyldig`, slik radene viser dem. */
const RADER = ["Man 2. nov 13:00–15:00", "Ons 4. nov 09:00–11:30", "Tor 5. nov 14:00–16:00"];

function oppgave(felt: Partial<Oppgave> = {}): Oppgave {
  return {
    id: "a",
    tekst: CASE.oppgave.tekst,
    frist: CASE.oppgave.frist,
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
    ...felt,
  };
}

/** Låser klokka, legger dokumentet i lageret én gang og åpner `sti`. */
async function start(page: Page, dokument: Partial<Dokument>, sti = "/") {
  const lagret: Dokument = {
    ...nyttDokument(),
    samtykke: KI_PÅ,
    hendelser: HENDELSER,
    ...dokument,
  };
  await page.clock.install({ time: NÅ });
  await page.addInitScript(
    ([nøkkel, verdi]) => {
      if (sessionStorage.getItem("lagt-inn")) return;
      sessionStorage.setItem("lagt-inn", "1");
      localStorage.setItem(nøkkel, verdi);
    },
    [NØKKEL, JSON.stringify(lagret)] as const,
  );
  await page.goto(sti);
}

async function lagret(page: Page): Promise<Dokument> {
  return JSON.parse((await page.evaluate((n) => localStorage.getItem(n), NØKKEL))!);
}

/** Første kall kompilerer `/api/ki` i `next dev`, så det kan ta noen sekunder. */
const VENT = { timeout: 20_000 };

const erMobil = (page: Page) => (page.viewportSize()?.width ?? 0) < 1024;
const tekstfelt = (page: Page) => page.getByRole("textbox", { name: "Oppgave", exact: true });
const detalj = (page: Page) => page.getByRole("region", { name: "Oppgave", exact: true });
const detaljtittel = (page: Page) => detalj(page).getByRole("heading", { level: 1 });
const kortlenke = (page: Page, tekst: string) => page.getByRole("link", { name: new RegExp(`^${tekst}`) });
const boks = (page: Page) => page.locator("[data-ki-boks]");
const øktrader = (page: Page) => boks(page).locator("[data-ki-okt-tid]");
const øktkort = (page: Page) => page.locator("div[data-okt-id]");
const knapp = (page: Page, navn: string) => page.getByRole("button", { name: navn, exact: true });
const leggTil = (page: Page) => detalj(page).getByRole("button", { name: "+ Legg til økt" });

test("Flyt 1: tre øktforslag fra mock-KI; ikke i lister eller Kalender før godtak; Godta, Endre og Godta alle", async ({
  page,
}) => {
  await page.setExtraHTTPHeaders({ "x-ki-mock": "okter-gyldig" });
  // Kallet holdes til detaljen er åpen, så overgangen skeleton → boks skjer mens den vises.
  let slipp!: () => void;
  const port = new Promise<void>((r) => (slipp = r));
  await page.route("**/api/ki", async (route) => {
    await port;
    await route.continue();
  });
  await start(page, {});
  await expect(page.getByRole("heading", { level: 1, name: /^Hei/ })).toBeVisible();

  // Ny oppgave med frist: første lagring med frist ber om økter (6.5).
  if (erMobil(page)) await page.getByRole("link", { name: "Ny oppgave" }).click();
  else await page.getByRole("textbox", { name: "Ny oppgave" }).press("Enter");
  await expect(tekstfelt(page)).toBeFocused();
  await tekstfelt(page).fill(CASE.oppgave.tekst);
  await page.getByLabel("Frist").fill(CASE.oppgave.frist);
  await knapp(page, "Lagre").click();
  await kortlenke(page, CASE.oppgave.tekst).click();
  await expect(detaljtittel(page)).toHaveText(CASE.oppgave.tekst);
  await expect(page.locator("[data-ki-skeleton]")).toBeVisible();
  slipp();
  await expect(boks(page)).toBeVisible(VENT);
  // 3 feltforslag og 3 øktforslag.
  await expect(detalj(page).locator("[aria-live=polite]")).toHaveText("6 KI-forslag klare");
  await expect.poll(async () => (await lagret(page)).oppgaver[0]?.forslag?.økter.length ?? 0, VENT).toBe(3);
  if (erMobil(page)) await knapp(page, "Tilbake").click();

  // Ubesvarte forslag står ikke i listene eller i Kalender (FR-50).
  await expect(kortlenke(page, CASE.oppgave.tekst)).toBeVisible();
  await expect(øktkort(page)).toHaveCount(0);
  await page.goto("/kalender?dag=2026-11-04");
  await expect(page.locator("[data-dagsliste]")).toBeVisible();
  await expect(øktkort(page)).toHaveCount(0);
  await expect(page.locator('[data-dag="2026-11-04"]')).not.toHaveAccessibleName(/økt/);
  await page.goto("/");

  await kortlenke(page, CASE.oppgave.tekst).click();
  await expect(detaljtittel(page)).toHaveText(CASE.oppgave.tekst);
  await expect(boks(page)).toBeVisible();
  await expect(boks(page).getByRole("heading", { name: "✦ Foreslåtte økter" })).toBeVisible();
  await expect(øktrader(page)).toHaveText(RADER);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  // Godta den første: økta lagres med kilde ki, og fokus går til neste Godta.
  await knapp(page, `Godta foreslått økt: ${RADER[0]}`).click();
  await expect(øktrader(page)).toHaveText(RADER.slice(1));
  await expect(knapp(page, `Godta foreslått økt: ${RADER[1]}`)).toBeFocused();
  expect((await lagret(page)).økter).toMatchObject([
    { dato: "2026-11-02", start: "13:00", slutt: "15:00", kilde: "ki" },
  ]);

  // Endre, Avbryt: ingenting endres, og fokus går tilbake til Endre.
  await knapp(page, `Endre foreslått økt: ${RADER[1]}`).click();
  const skjema = page.getByRole("form", { name: "Endre foreslått økt" });
  await expect(skjema.getByLabel("Start")).toHaveValue("09:00");
  await skjema.getByRole("button", { name: "Avbryt" }).click();
  await expect(skjema).toHaveCount(0);
  await expect(knapp(page, `Endre foreslått økt: ${RADER[1]}`)).toBeFocused();
  expect((await lagret(page)).økter).toHaveLength(1);

  // Endre, Lagre: økta får tiden fra skjemaet, og forslaget er borte.
  await knapp(page, `Endre foreslått økt: ${RADER[1]}`).click();
  await skjema.getByLabel("Start").fill("10:00");
  await skjema.getByLabel("Slutt").fill("12:00");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await skjema.getByRole("button", { name: "Lagre" }).click();
  await expect(øktrader(page)).toHaveText([RADER[2]]);
  await expect(knapp(page, `Godta foreslått økt: ${RADER[2]}`)).toBeFocused();
  expect((await lagret(page)).økter[1]).toMatchObject({
    dato: "2026-11-04",
    start: "10:00",
    slutt: "12:00",
    kilde: "ki",
  });

  // Godta alle: feltene og den siste økta i én skriving, og boksen er borte.
  await knapp(page, "Godta alle").click();
  await expect(boks(page)).toHaveCount(0);
  await expect(detaljtittel(page)).toBeFocused();
  const etter = await lagret(page);
  expect(etter.oppgaver[0]).toMatchObject({
    etikett: "Skole",
    prioritet: "Høy",
    forslag: null,
  });
  expect(etter.økter.map((ø) => [ø.dato, ø.start, ø.kilde])).toEqual([
    ["2026-11-02", "13:00", "ki"],
    ["2026-11-04", "10:00", "ki"],
    ["2026-11-05", "14:00", "ki"],
  ]);
  await expect(leggTil(page)).toBeVisible();

  // Øktene står nå i lista.
  if (erMobil(page)) await knapp(page, "Tilbake").click();
  await expect(øktkort(page)).toHaveCount(3);
});

test("bare øktforslag: prikk på kortet, boks uten fristlinje; Godta på siste fjerner boks og prikk", async ({
  page,
}) => {
  test.skip(erMobil(page), "Kortet og detaljen står side om side bare på PC");
  const forslag: NonNullable<Oppgave["forslag"]> = {
    felt: {},
    økter: [{ id: "f1", dato: "2026-11-04", start: "09:00", slutt: "11:30" }],
  };
  await start(page, { oppgaver: [oppgave({ forslag })] }, "/?oppgave=a");
  await expect(detaljtittel(page)).toHaveText(CASE.oppgave.tekst);
  await expect(page.locator("[data-unanswered-dot]")).toHaveCount(1);
  await expect(boks(page)).toBeVisible();
  await expect(boks(page).getByRole("heading", { name: "✦ Foreslåtte økter" })).toBeVisible();
  await expect(boks(page).getByText(/Frist: ingen foreslått/)).toHaveCount(0);
  await expect(øktrader(page)).toHaveText([RADER[1]]);

  await knapp(page, `Godta foreslått økt: ${RADER[1]}`).click();
  await expect(boks(page)).toHaveCount(0);
  await expect(page.locator("[data-unanswered-dot]")).toHaveCount(0);
  await expect(detaljtittel(page)).toBeFocused();
  expect((await lagret(page)).oppgaver[0].forslag).toBeNull();
});

test.describe("ingen øktforslag", () => {
  const FORSLAG: NonNullable<Oppgave["forslag"]> = {
    felt: {},
    økter: [{ id: "f1", dato: "2026-11-04", start: "09:00", slutt: "11:30" }],
  };

  const tilfeller: [string, Partial<Dokument>][] = [
    ["KI av", { samtykke: KI_AV, oppgaver: [oppgave({ forslag: FORSLAG })] }],
    ["🔒", { oppgaver: [oppgave({ forslag: FORSLAG, skjultForKi: true })] }],
    [
      "passert forslag",
      {
        oppgaver: [
          oppgave({
            forslag: {
              felt: {},
              økter: [{ id: "p", dato: "2026-11-02", start: "07:00", slutt: "07:45" }],
            },
          }),
        ],
      },
    ],
  ];
  for (const [navn, dokument] of tilfeller) {
    test(`${navn}: ingen boks og ingen prikk, bare «+ Legg til økt»`, async ({ page }) => {
      await start(page, dokument, "/?oppgave=a");
      await expect(detaljtittel(page)).toHaveText(CASE.oppgave.tekst);
      await expect(leggTil(page)).toBeVisible();
      await expect(boks(page)).toHaveCount(0);
      await expect(page.getByText("✦ Foreslåtte økter")).toHaveCount(0);
      if (!erMobil(page)) await expect(page.locator("[data-unanswered-dot]")).toHaveCount(0);
    });
  }
});
