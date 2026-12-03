import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "./fikstur";
import { nyttDokument, type Dokument, type Hendelse, type Oppgave, type Økt } from "@/kjerne/skjema";
import { GJELDENDE_SAMTYKKEVERSJON } from "@/kjerne/samtykke";
import caser from "../ki-testsett/planleggingscaser.json";

/**
 * Story 6.9: *Foreslå ny tid* på en økt med merke (Flyt 2). Mock-KI `ny-tid`
 * gir én økt, mandag 2. november 13:00–15:00, i planleggingscase 1. Klokka
 * låses derfor til «nå» i casen (mandag 2. november 2026 kl. 08:00 i Oslo),
 * og kalenderen fra casen legges inn.
 */

test.use({ timezoneId: "Europe/Oslo" });

const NØKKEL = "duenext";
const CASE = caser.caser[0];
const NÅ = new Date(`${CASE.nå}:00+01:00`);
const T = "2026-11-01T10:00:00.000Z";

const KI_PÅ: NonNullable<Dokument["samtykke"]> = { svar: "ja", tidspunkt: T, tekstversjon: GJELDENDE_SAMTYKKEVERSJON };
const KI_AV: NonNullable<Dokument["samtykke"]> = { ...KI_PÅ, svar: "nei" };

const HENDELSER: Hendelse[] = CASE.hendelser.map((h, i) => ({
  ...h,
  id: `h${i}`,
  seriesId: null,
  gjentakelse: null,
  createdAt: T,
}));

/** Legetime onsdag 4. nov 09:30–10:00, over den godtatte økta. */
const LEGETIME: Hendelse = {
  id: "lege",
  tittel: "Legetime",
  dato: "2026-11-04",
  start: "09:30",
  slutt: "10:00",
  skjulTittelForKi: false,
  seriesId: null,
  gjentakelse: null,
  createdAt: T,
};

const OPPGAVE: Oppgave = {
  id: "a",
  tekst: CASE.oppgave.tekst,
  frist: CASE.oppgave.frist,
  prosjekt: null,
  etikett: null,
  prioritet: "Middels",
  sammendrag: null,
  notater: null,
  skjultForKi: false,
  createdAt: T,
  fullført: null,
  forslag: null,
  ventendeKall: null,
};

/** En godtatt økt onsdag 4. nov 09:00–11:00, ledig i case 1. */
const ØKT: Økt = {
  id: "x1",
  oppgaveId: "a",
  dato: "2026-11-04",
  start: "09:00",
  slutt: "11:00",
  kilde: "ki",
  avhuket: null,
  createdAt: T,
};

/** Tiden i `ny-tid.json`, slik raden viser den. */
const RAD = "Ny tid: Man 2. nov 13:00–15:00";
const MELDING = "KI svarte ikke. Flytt økta selv med Endre tid.";

/** Låser klokka, legger dokumentet i lageret én gang og åpner `sti`. */
async function start(page: Page, dokument: Partial<Dokument>, sti = "/?oppgave=a") {
  const lagret: Dokument = {
    ...nyttDokument(),
    samtykke: KI_PÅ,
    oppgaver: [OPPGAVE],
    økter: [ØKT],
    hendelser: [...HENDELSER, LEGETIME],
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

/** Teller kallene til `/api/ki`. */
function tellKall(page: Page): { forespørsler: unknown[] } {
  const logg = { forespørsler: [] as unknown[] };
  page.on("request", (r) => {
    if (r.url().includes("/api/ki")) logg.forespørsler.push(r.postDataJSON());
  });
  return logg;
}

/** Første kall kompilerer `/api/ki` i `next dev`, så det kan ta noen sekunder. */
const VENT = { timeout: 20_000 };

const erMobil = (page: Page) => (page.viewportSize()?.width ?? 0) < 1024;
const detalj = (page: Page) => page.getByRole("region", { name: "Oppgave", exact: true });
const detaljøkt = (page: Page) => detalj(page).locator('li[data-okt-id="x1"]');
const øktkort = (page: Page) => page.locator('div[data-okt-id="x1"]');
const merke = (rot: ReturnType<Page["locator"]>) => rot.locator("[data-okt-merke]");
const foreslå = (rot: ReturnType<Page["locator"]>) => merke(rot).getByText("Foreslå ny tid", { exact: true });
const endreTid = (rot: ReturnType<Page["locator"]>) => merke(rot).getByText("Endre tid", { exact: true });
const rad = (page: Page) => page.locator('[data-ny-tid="x1"]');
const melding = (page: Page) => detaljøkt(page).getByRole("status").filter({ hasText: MELDING });

test("Flyt 2: Legetime over en godtatt økt gir merke i Kalender; Foreslå ny tid på kortet, svaret i detaljen, Godta fjerner merket", async ({
  page,
}) => {
  await page.setExtraHTTPHeaders({ "x-ki-mock": "ny-tid" });
  const logg = tellKall(page);
  await start(page, { hendelser: HENDELSER }, "/?ny=hendelse");

  // Legetime legges inn over økta onsdag.
  await page.getByRole("textbox", { name: "Tittel" }).fill("Legetime");
  await page.getByLabel("Dato").fill("2026-11-04");
  await page.getByLabel("Start").fill("09:30");
  await page.getByLabel("Slutt").fill("10:00");
  await page.getByRole("button", { name: "Lagre" }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.goto("/kalender?dag=2026-11-04");
  const kort = øktkort(page);
  await expect(merke(kort)).toContainText("⚠ Kolliderer med Legetime");
  const lenke = kort.getByRole("link", { name: "Foreslå ny tid" });
  await expect(lenke).toHaveAccessibleDescription("⚠ Kolliderer med Legetime");
  expect((await lenke.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await lenke.click();

  await expect(detalj(page)).toBeVisible();
  await expect(rad(page)).toContainText(RAD, VENT);
  // Bestillingen er lest, og `nyTid` er fjernet fra adressen.
  await expect(page).toHaveURL(/\/kalender\?dag=2026-11-04&oppgave=a$/);
  expect(logg.forespørsler).toHaveLength(1);
  expect(logg.forespørsler[0]).toMatchObject({ type: "nyTid", øktId: "x1", varighet: 120 });
  // Økta selv står ikke som opptatt (AD-9).
  expect((logg.forespørsler[0] as { utdrag: { opptatt: unknown[] } }).utdrag.opptatt).toEqual([]);
  // Appen flytter aldri økta selv.
  expect((await lagret(page)).økter).toEqual([ØKT]);

  await rad(page).getByRole("button", { name: /^Godta/ }).click();
  await expect(rad(page)).toHaveCount(0);
  await expect(merke(detaljøkt(page))).toHaveCount(0);
  await expect(page.locator('[data-okt-meny="x1"]')).toBeFocused();
  expect((await lagret(page)).økter).toEqual([{ ...ØKT, dato: "2026-11-02", start: "13:00", slutt: "15:00" }]);
  expect(logg.forespørsler).toHaveLength(1);
});

test("i detaljen: Lager forslag mens kallet venter, så raden med Godta og Endre; Endre, Avbryt lar forslaget stå; Endre, Lagre flytter økta", async ({
  page,
}) => {
  await page.setExtraHTTPHeaders({ "x-ki-mock": "ny-tid" });
  let slipp!: () => void;
  const port = new Promise<void>((r) => (slipp = r));
  await page.route("**/api/ki", async (route) => {
    await port;
    await route.continue();
  });
  const logg = tellKall(page);
  await start(page, {});

  const knapp = foreslå(detaljøkt(page));
  await expect(endreTid(detaljøkt(page))).toBeVisible();
  await expect(knapp).toHaveAccessibleDescription("⚠ Kolliderer med Legetime");
  expect((await knapp.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await knapp.click();
  const venter = detaljøkt(page).getByText("✦ Lager forslag …");
  await expect(venter).toBeVisible();
  await expect(venter).toBeFocused();
  await expect(knapp).toHaveCount(0);
  slipp();

  await expect(rad(page)).toContainText(RAD, VENT);
  await expect(rad(page).getByRole("button", { name: /^Godta/ })).toBeFocused();
  expect(logg.forespørsler).toHaveLength(1);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  // Endre, Avbryt: forslaget står.
  await rad(page).getByRole("button", { name: /^Endre/ }).click();
  const skjema = page.getByRole("form", { name: "Endre foreslått tid" });
  await expect(skjema.getByLabel("Dato")).toHaveValue("2026-11-02");
  await expect(skjema.getByLabel("Start")).toHaveValue("13:00");
  await expect(skjema.getByLabel("Slutt")).toHaveValue("15:00");
  await skjema.getByRole("button", { name: "Avbryt" }).click();
  await expect(skjema).toHaveCount(0);
  await expect(rad(page)).toContainText(RAD);
  await expect(rad(page).getByRole("button", { name: /^Endre/ })).toBeFocused();

  // Endre, Lagre: økta får tiden i skjemaet.
  await rad(page).getByRole("button", { name: /^Endre/ }).click();
  await skjema.getByLabel("Start").fill("14:00");
  await skjema.getByLabel("Slutt").fill("16:00");
  await skjema.getByRole("button", { name: "Lagre" }).click();
  await expect(skjema).toHaveCount(0);
  await expect(rad(page)).toHaveCount(0);
  expect((await lagret(page)).økter).toEqual([{ ...ØKT, dato: "2026-11-02", start: "14:00", slutt: "16:00" }]);
  expect(logg.forespørsler).toHaveLength(1);
});

for (const mock of ["tomt", "tidsavbrudd"] as const) {
  test(`reserve (${mock}): «KI svarte ikke. Flytt økta selv med Endre tid.», og Endre tid glemmer meldingen`, async ({
    page,
  }) => {
    await page.setExtraHTTPHeaders({ "x-ki-mock": mock });
    await start(page, {});
    await foreslå(detaljøkt(page)).click();
    await expect(melding(page)).toBeVisible(VENT);
    await expect(melding(page)).toHaveText(MELDING);
    await expect(endreTid(detaljøkt(page))).toBeFocused();
    await expect(rad(page)).toHaveCount(0);
    expect((await lagret(page)).økter).toEqual([ØKT]);

    await endreTid(detaljøkt(page)).click();
    await expect(page.getByRole("form", { name: "Endre økt" })).toBeVisible();
    await page.getByRole("form", { name: "Endre økt" }).getByRole("button", { name: "Avbryt" }).click();
    await expect(melding(page)).toHaveCount(0);
    await expect(foreslå(detaljøkt(page))).toBeVisible();
  });
}

test("ubesvarte forslag på oppgaven står urørt etter svaret", async ({ page }) => {
  await page.setExtraHTTPHeaders({ "x-ki-mock": "ny-tid" });
  const forslag: Oppgave["forslag"] = {
    felt: { etikett: { verdi: "Skole", kilde: "ki" } },
    økter: [{ id: "f1", dato: "2026-11-05", start: "14:00", slutt: "16:00" }],
  };
  await start(page, { oppgaver: [{ ...OPPGAVE, forslag }] });
  await foreslå(detaljøkt(page)).click();
  await expect(rad(page)).toContainText(RAD, VENT);
  expect((await lagret(page)).oppgaver[0].forslag).toEqual(forslag);
  await expect(page.locator("[data-ki-boks]")).toBeVisible();
});

test.describe("bare Endre tid", () => {
  const tilfeller: [string, Partial<Dokument>][] = [
    ["KI av", { samtykke: KI_AV }],
    ["🔒", { oppgaver: [{ ...OPPGAVE, skjultForKi: true }] }],
    ["uten frist", { oppgaver: [{ ...OPPGAVE, frist: null }] }],
    // Økta onsdag ligger etter fristen søndag 1. nov: «⚠ Etter fristen».
    ["frist passert", { oppgaver: [{ ...OPPGAVE, frist: "2026-11-01" }] }],
  ];
  for (const [navn, dokument] of tilfeller) {
    test(`${navn}: merket har bare Endre tid, i detaljen og på kortet`, async ({ page }) => {
      const logg = tellKall(page);
      await start(page, dokument);
      await expect(merke(detaljøkt(page))).toBeVisible();
      await expect(endreTid(detaljøkt(page))).toBeVisible();
      await expect(foreslå(detaljøkt(page))).toHaveCount(0);

      await page.goto("/kalender?dag=2026-11-04");
      await expect(merke(øktkort(page))).toBeVisible();
      await expect(øktkort(page).getByRole("link", { name: "Endre tid" })).toBeVisible();
      await expect(øktkort(page).getByRole("link", { name: "Foreslå ny tid" })).toHaveCount(0);
      expect(logg.forespørsler).toHaveLength(0);
    });
  }

  test("uten merke: ingen knapp", async ({ page }) => {
    await start(page, { hendelser: HENDELSER });
    await expect(detaljøkt(page)).toBeVisible();
    await expect(merke(detaljøkt(page))).toHaveCount(0);
    await expect(detalj(page).getByText("Foreslå ny tid")).toHaveCount(0);
  });
});

test("?nyTid= på en ukjent, avhuket eller umerket økt: detaljen åpnes uten kall, og adressen ryddes", async ({ page }) => {
  const logg = tellKall(page);
  const umerket: Økt = { ...ØKT, id: "x2", dato: "2026-11-05", start: "09:00", slutt: "11:00" };
  const avhuket: Økt = { ...ØKT, id: "x3", avhuket: "2026-11-02T06:00:00.000Z" };
  await start(page, { økter: [ØKT, umerket, avhuket] }, "/?oppgave=a&nyTid=finnes-ikke");
  await expect(detalj(page)).toBeVisible();
  await expect(page).toHaveURL(/\/\?oppgave=a$/);
  for (const id of ["x2", "x3"]) {
    await page.goto(`/?oppgave=a&nyTid=${id}`);
    await expect(detalj(page)).toBeVisible();
    await expect(page).toHaveURL(/\/\?oppgave=a$/);
  }
  await expect(foreslå(detaljøkt(page))).toBeVisible();
  expect(logg.forespørsler).toHaveLength(0);
});

test("fra kortet i Oppgaver: detaljen åpnes, kallet sendes én gang, og adressen ryddes", async ({ page }) => {
  await page.setExtraHTTPHeaders({ "x-ki-mock": "ny-tid" });
  const logg = tellKall(page);
  await start(page, {}, "/");
  await øktkort(page).getByRole("link", { name: "Foreslå ny tid" }).click();
  await expect(detalj(page)).toBeVisible();
  await expect(rad(page)).toContainText(RAD, VENT);
  await expect(page).toHaveURL(/\/\?oppgave=a$/);
  expect(logg.forespørsler).toHaveLength(1);
});

test("PC med detaljen åpen: Foreslå ny tid på kortet sender kallet hver gang, og svaret leses opp", async ({ page }) => {
  test.skip(erMobil(page), "lista står bare ved siden av detaljen fra lg");
  await page.setExtraHTTPHeaders({ "x-ki-mock": "ny-tid" });
  const logg = tellKall(page);
  await start(page, {}, "/?oppgave=a");
  await expect(detaljøkt(page)).toBeVisible();
  const lenke = øktkort(page).getByRole("link", { name: "Foreslå ny tid" });

  await lenke.click();
  await expect(rad(page)).toContainText(RAD, VENT);
  // Fokus står på lenken på kortet, så statusområdet melder forslaget.
  await expect(detaljøkt(page).getByRole("status").filter({ hasText: RAD })).toHaveCount(1);
  await expect(page).toHaveURL(/\/\?oppgave=a$/);
  expect(logg.forespørsler).toHaveLength(1);

  // Endre tid glemmer forslaget; samme lenke en gang til sender et nytt kall.
  await endreTid(detaljøkt(page)).click();
  await page.getByRole("form", { name: "Endre økt" }).getByRole("button", { name: "Avbryt" }).click();
  await expect(rad(page)).toHaveCount(0);
  await lenke.click();
  await expect(rad(page)).toContainText(RAD, VENT);
  expect(logg.forespørsler).toHaveLength(2);
});

test("detaljen åpnes igjen mens kallet venter: fokus på overskriften, og svaret vises ikke", async ({ page }) => {
  await page.setExtraHTTPHeaders({ "x-ki-mock": "ny-tid" });
  let slipp!: () => void;
  const port = new Promise<void>((r) => (slipp = r));
  let ferdig!: () => void;
  const besvart = new Promise<void>((r) => (ferdig = r));
  await page.route("**/api/ki", async (route) => {
    await port;
    await route.continue();
    ferdig();
  });
  await start(page, {});
  await foreslå(detaljøkt(page)).click();
  await expect(detaljøkt(page).getByText("✦ Lager forslag …")).toBeVisible();

  await page.getByRole("button", { name: "Tilbake" }).click();
  await expect(detalj(page)).toHaveCount(0);
  await page.getByRole("link", { name: new RegExp(`^${OPPGAVE.tekst}`) }).first().click();
  const overskrift = detalj(page).getByRole("heading", { level: 1 });
  await expect(overskrift).toBeFocused();
  await expect(endreTid(detaljøkt(page))).not.toBeFocused();

  slipp();
  await besvart;
  await expect(foreslå(detaljøkt(page))).toBeVisible();
  await expect(rad(page)).toHaveCount(0);
  await expect(overskrift).toBeFocused();
});

test("omlasting: forslaget er borte og knappen står; lukket detalj glemmer forslaget", async ({ page }) => {
  await page.setExtraHTTPHeaders({ "x-ki-mock": "ny-tid" });
  const logg = tellKall(page);
  await start(page, {});
  await foreslå(detaljøkt(page)).click();
  await expect(rad(page)).toContainText(RAD, VENT);

  await page.reload();
  await expect(detalj(page)).toBeVisible();
  await expect(foreslå(detaljøkt(page))).toBeVisible();
  await expect(rad(page)).toHaveCount(0);
  expect(logg.forespørsler).toHaveLength(1);

  // Lukke og åpne detaljen igjen: forslaget er glemt.
  await foreslå(detaljøkt(page)).click();
  await expect(rad(page)).toContainText(RAD, VENT);
  await page.getByRole("button", { name: "Tilbake" }).click();
  await expect(detalj(page)).toHaveCount(0);
  // Åpnes igjen i appen (ingen omlasting), så det er detaljen som glemmer forslaget.
  await page.getByRole("link", { name: new RegExp(`^${OPPGAVE.tekst}`) }).first().click();
  await expect(detalj(page)).toBeVisible();
  await expect(foreslå(detaljøkt(page))).toBeVisible();
  await expect(rad(page)).toHaveCount(0);
});

for (const modus of ["light", "dark"] as const) {
  test(`axe i ${modus === "light" ? "lys" : "mørk"} modus: merket med knappene, forslaget og meldingen`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: modus });
    await page.setExtraHTTPHeaders({ "x-ki-mock": "ny-tid" });
    await start(page, {}, "/kalender?dag=2026-11-04");
    await expect(øktkort(page).getByRole("link", { name: "Foreslå ny tid" })).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    await page.goto("/?oppgave=a");
    await foreslå(detaljøkt(page)).click();
    await expect(rad(page)).toContainText(RAD, VENT);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    await page.setExtraHTTPHeaders({ "x-ki-mock": "tomt" });
    await foreslå(detaljøkt(page)).click();
    await expect(melding(page)).toBeVisible(VENT);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
}
