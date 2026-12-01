import AxeBuilder from "@axe-core/playwright";
import { besvart, expect, test, type Page } from "./fikstur";
import { nyttDokument, type Dokument, type Hendelse, type Oppgave, type Økt } from "@/kjerne/skjema";

/**
 * Story 6.8: merkene «⚠ Kolliderer med <tittel>» og «⚠ Etter fristen» på
 * manuelle økter, med *Endre tid* i lista og i detaljen (Flyt 4).
 */

test.use({ timezoneId: "Europe/Oslo" });

const NØKKEL = "duenext";
// Fredag 4. desember 2026 kl. 08 i Oslo.
const FREDAG = "2026-12-04T08:00:00+01:00";

function oppgave(felt: Partial<Oppgave> & { id: string; tekst: string }): Oppgave {
  return {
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
    ...felt,
  };
}

function økt(felt: Partial<Økt> & { id: string; oppgaveId: string; dato: string }): Økt {
  return {
    start: "10:00",
    slutt: "12:00",
    kilde: "manuell",
    avhuket: null,
    createdAt: "2026-11-01T10:00:00.000Z",
    ...felt,
  };
}

const INNLEVERING = oppgave({ id: "a", tekst: "Innlevering", frist: "2026-12-10" });
/** Onsdag 9. des 10:00–12:00, før fristen. */
const ØKT = økt({ id: "x1", oppgaveId: "a", dato: "2026-12-09" });

async function start(page: Page, dokument: Partial<Dokument>, sti = "/") {
  const lagret = besvart({ ...nyttDokument(), oppgaver: [INNLEVERING], økter: [ØKT], ...dokument });
  await page.clock.install({ time: new Date(FREDAG) });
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

const erMobil = (page: Page) => (page.viewportSize()?.width ?? 0) < 1024;
const detalj = (page: Page) => page.getByRole("region", { name: "Oppgave", exact: true });
const detaljøkt = (page: Page, id: string) => detalj(page).locator(`li[data-okt-id="${id}"]`);
const øktkort = (page: Page, id: string) => page.locator(`div[data-okt-id="${id}"]`);
const merke = (rot: ReturnType<Page["locator"]>) => rot.locator("[data-okt-merke]");
const endreTid = (rot: ReturnType<Page["locator"]>) => merke(rot).getByText("Endre tid", { exact: true });
const endreSkjema = (page: Page) => page.getByRole("form", { name: "Endre økt" });
const meny = (page: Page, id: string) => page.locator(`[data-okt-meny="${id}"]`);

test("Flyt 4: tidligere frist gir «⚠ Etter fristen»; Endre tid flytter økta, merket forsvinner og ingenting annet endres", async ({
  page,
}) => {
  await start(page, {}, "/?oppgave=a");
  await expect(detalj(page)).toBeVisible();
  await expect(merke(detaljøkt(page, "x1"))).toHaveCount(0);

  // Ny, tidligere frist (tirsdag 8. des): økta onsdag ligger etter fristen.
  await page.getByRole("button", { name: "Endre", exact: true }).click();
  await detalj(page).getByLabel("Frist").fill("2026-12-08");
  await page.getByRole("button", { name: "Lagre" }).click();
  await expect(merke(detaljøkt(page, "x1"))).toContainText("⚠ Etter fristen");
  // Appen flytter aldri økta selv.
  expect((await lagret(page)).økter).toEqual([ØKT]);

  const knapp = endreTid(detaljøkt(page, "x1"));
  await expect(knapp).toHaveAccessibleDescription("⚠ Etter fristen");
  expect((await knapp.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await knapp.click();
  await expect(endreSkjema(page)).toBeVisible();
  await expect(endreSkjema(page).getByLabel("Dato")).toBeFocused();
  await endreSkjema(page).getByLabel("Dato").fill("2026-12-07");
  await endreSkjema(page).getByRole("button", { name: "Lagre" }).click();

  await expect(endreSkjema(page)).toHaveCount(0);
  await expect(merke(detaljøkt(page, "x1"))).toHaveCount(0);
  await expect(meny(page, "x1")).toBeFocused();
  expect((await lagret(page)).økter).toEqual([{ ...ØKT, dato: "2026-12-07" }]);
});

test("Endre tid fra kortet i lista åpner detaljen med skjemaet åpent på økta, og adressen blir ?oppgave=<id>; Avbryt blir i detaljen", async ({ page }) => {
  await start(page, { oppgaver: [{ ...INNLEVERING, frist: "2026-12-08" }] });
  const kort = øktkort(page, "x1");
  await expect(merke(kort)).toContainText("⚠ Etter fristen");
  // Kortet har kant i `warn` når det har merke.
  await expect(kort).toHaveClass(/(^|\s)border-warn(\s|$)/);

  await kort.getByRole("link", { name: "Endre tid" }).click();
  await expect(detalj(page)).toBeVisible();
  await expect(endreSkjema(page)).toBeVisible();
  // Bestillingen er lest, og `endreOkt` er fjernet fra adressen uten å lukke skjemaet.
  await expect(page).toHaveURL(/\/\?oppgave=a$/);
  await expect(endreSkjema(page)).toBeVisible();
  await expect(endreSkjema(page).getByLabel("Dato")).toBeFocused();
  await expect(endreSkjema(page).getByLabel("Dato")).toHaveValue("2026-12-09");

  await endreSkjema(page).getByRole("button", { name: "Avbryt" }).click();
  await expect(endreSkjema(page)).toHaveCount(0);
  await expect(detalj(page)).toBeVisible();
  await expect(meny(page, "x1")).toBeFocused();
  await expect(merke(detaljøkt(page, "x1"))).toContainText("⚠ Etter fristen");

  // Endre på oppgaven og tilbake: skjemaet for økta åpnes ikke igjen.
  await page.getByRole("button", { name: "Endre", exact: true }).click();
  await page.keyboard.press("Escape");
  await expect(detalj(page).getByRole("heading", { level: 1 })).toBeFocused();
  await expect(endreSkjema(page)).toHaveCount(0);

  // Lukk detaljen: tilbake til lista, og nettleserens tilbake åpner den ikke igjen.
  await detalj(page).getByRole("button", { name: "Tilbake" }).click();
  await expect(detalj(page)).toHaveCount(0);
  await expect(page).toHaveURL(/\/$/);
  await page.goBack();
  await expect(page).not.toHaveURL(/oppgave=a/);
  await expect(detalj(page)).toHaveCount(0);
});

test("PC med detaljen åpen: Endre tid på kortet åpner skjemaet hver gang, og korttittelen lukker ikke Endre på oppgaven", async ({
  page,
}) => {
  test.skip(erMobil(page), "lista står bare ved siden av detaljen fra lg");
  await start(page, { oppgaver: [{ ...INNLEVERING, frist: "2026-12-08" }] }, "/?oppgave=a");
  await expect(detalj(page).getByRole("heading", { level: 1 })).toBeFocused();
  const lenke = øktkort(page, "x1").getByRole("link", { name: "Endre tid" });

  await lenke.click();
  await expect(endreSkjema(page)).toBeVisible();
  await expect(page).toHaveURL(/\/\?oppgave=a$/);
  await expect(endreSkjema(page)).toBeVisible();
  await expect(endreSkjema(page).getByLabel("Dato")).toBeFocused();

  await endreSkjema(page).getByRole("button", { name: "Avbryt" }).click();
  await expect(endreSkjema(page)).toHaveCount(0);
  await expect(meny(page, "x1")).toBeFocused();

  // Samme lenke en gang til: adressen endres igjen, og skjemaet åpnes.
  await lenke.click();
  await expect(endreSkjema(page)).toBeVisible();
  await expect(page).toHaveURL(/\/\?oppgave=a$/);
  await expect(endreSkjema(page).getByLabel("Dato")).toBeFocused();
  await endreSkjema(page).getByRole("button", { name: "Avbryt" }).click();
  await expect(endreSkjema(page)).toHaveCount(0);

  // Omlasting etter Avbryt åpner ikke skjemaet.
  await page.reload();
  await expect(detalj(page).getByRole("heading", { level: 1 })).toBeFocused();
  await expect(endreSkjema(page)).toHaveCount(0);

  // Endre på oppgaven står åpent: et klikk på korttittelen laster ikke detaljen på nytt.
  await page.getByRole("button", { name: "Endre", exact: true }).click();
  await detalj(page).getByLabel("Notater").fill("Utkast");
  await øktkort(page, "x1").getByRole("link", { name: /^Økt 1\/1 – Innlevering/ }).click();
  await expect(page).toHaveURL(/\/\?oppgave=a$/);
  await expect(detalj(page).getByLabel("Notater")).toHaveValue("Utkast");

  // Endre tid på kortet mens Endre står åpent: utkastet beholdes, og
  // skjemaet for økta åpnes ikke når Endre lukkes.
  await lenke.click();
  await expect(page).toHaveURL(/\/\?oppgave=a$/);
  await expect(detalj(page).getByLabel("Notater")).toHaveValue("Utkast");
  await detalj(page).getByLabel("Notater").focus();
  await page.keyboard.press("Escape");
  // Utkastet er endret, så Esc spør først «Forkaste endringene?».
  await page.getByRole("button", { name: "Forkast", exact: true }).click();
  await expect(detalj(page).getByRole("heading", { level: 1 })).toBeFocused();
  await expect(endreSkjema(page)).toHaveCount(0);
});

test("PC med detaljen åpen: Endre tid på en annen oppgaves kort åpner den detaljen med skjemaet på økta", async ({
  page,
}) => {
  test.skip(erMobil(page), "lista står bare ved siden av detaljen fra lg");
  await start(
    page,
    {
      oppgaver: [INNLEVERING, oppgave({ id: "b", tekst: "Rapport", frist: "2026-12-05" })],
      økter: [ØKT, økt({ id: "y1", oppgaveId: "b", dato: "2026-12-07" })],
    },
    "/?oppgave=a",
  );
  await expect(detalj(page).getByRole("heading", { level: 1 })).toHaveText("Innlevering");

  await øktkort(page, "y1").getByRole("link", { name: "Endre tid" }).click();
  await expect(detalj(page).getByRole("heading", { level: 1 })).toHaveText("Rapport");
  await expect(page).toHaveURL(/\/\?oppgave=b$/);
  await expect(detaljøkt(page, "y1").getByRole("form", { name: "Endre økt" })).toBeVisible();
  await expect(endreSkjema(page).getByLabel("Dato")).toBeFocused();
  await expect(endreSkjema(page).getByLabel("Dato")).toHaveValue("2026-12-07");
});

test("direkte lenke med gyldig endreOkt åpner skjemaet med fokus i Dato, og adressen ryddes", async ({ page }) => {
  await start(page, {}, "/?oppgave=a&endreOkt=x1");
  await expect(endreSkjema(page)).toBeVisible();
  await expect(page).toHaveURL(/\/\?oppgave=a$/);
  await expect(endreSkjema(page).getByLabel("Dato")).toBeFocused();

  await page.reload();
  await expect(detalj(page).getByRole("heading", { level: 1 })).toBeFocused();
  await expect(endreSkjema(page)).toHaveCount(0);
});

test("ukjent eller avhuket endreOkt ignoreres stille, og detaljen åpnes som vanlig", async ({ page }) => {
  await start(
    page,
    {
      oppgaver: [
        INNLEVERING,
        oppgave({ id: "b", tekst: "Rapport", frist: "2026-12-10" }),
        oppgave({ id: "c", tekst: "Ferdig", frist: "2026-12-10", fullført: "2026-12-03T10:00:00.000Z" }),
      ],
      økter: [
        ØKT,
        økt({ id: "x2", oppgaveId: "a", dato: "2026-12-04", avhuket: "2026-12-04T07:00:00.000Z" }),
        økt({ id: "y1", oppgaveId: "b", dato: "2026-12-08" }),
        økt({ id: "z1", oppgaveId: "c", dato: "2026-12-08" }),
      ],
    },
    "/?oppgave=a&endreOkt=finnes-ikke",
  );
  await expect(detalj(page).getByRole("heading", { level: 1 })).toBeFocused();
  await expect(endreSkjema(page)).toHaveCount(0);

  await page.goto("/?oppgave=a&endreOkt=x2");
  await expect(detalj(page).getByRole("heading", { level: 1 })).toBeFocused();
  await expect(endreSkjema(page)).toHaveCount(0);

  // Økta til en annen oppgave.
  await page.goto("/?oppgave=a&endreOkt=y1");
  await expect(detalj(page).getByRole("heading", { level: 1 })).toBeFocused();
  await expect(endreSkjema(page)).toHaveCount(0);

  // Økt på en fullført oppgave.
  await page.goto("/?oppgave=c&endreOkt=z1");
  await expect(detalj(page).getByRole("heading", { level: 1 })).toBeFocused();
  await expect(endreSkjema(page)).toHaveCount(0);
});

test("Kalender: Endre tid på øktkortet i dagslista åpner detaljen over Kalender med skjemaet åpent, og adressen ryddes", async ({
  page,
}) => {
  await start(page, { oppgaver: [{ ...INNLEVERING, frist: "2026-12-08" }] }, "/kalender?dag=2026-12-09");
  const kort = øktkort(page, "x1");
  await expect(merke(kort)).toContainText("⚠ Etter fristen");

  await kort.getByRole("link", { name: "Endre tid" }).click();
  await expect(detalj(page)).toBeVisible();
  await expect(endreSkjema(page)).toBeVisible();
  await expect(endreSkjema(page).getByLabel("Dato")).toBeFocused();
  await expect(page).toHaveURL(/\/kalender\?dag=2026-12-09&oppgave=a$/);
});

test("ny hendelse gir «⚠ Kolliderer med Legetime» i lista og detaljen; sletting fjerner merket", async ({ page }) => {
  await start(page, {});
  await expect(merke(øktkort(page, "x1"))).toHaveCount(0);

  await page.goto("/?ny=hendelse");
  await page.getByRole("textbox", { name: "Tittel" }).fill("Legetime");
  await page.getByLabel("Dato").fill("2026-12-09");
  await page.getByLabel("Start").fill("10:00");
  await page.getByLabel("Slutt").fill("10:30");
  await page.getByRole("button", { name: "Lagre" }).click();
  await expect(page).toHaveURL(/\/$/);

  const kort = øktkort(page, "x1");
  await expect(merke(kort)).toHaveText(/⚠ Kolliderer med Legetime/);
  await expect(kort.getByRole("link", { name: "Endre tid" })).toHaveAccessibleDescription("⚠ Kolliderer med Legetime");

  await page.goto("/?oppgave=a");
  await expect(merke(detaljøkt(page, "x1"))).toContainText("⚠ Kolliderer med Legetime");
  expect((await lagret(page)).økter).toEqual([ØKT]);

  const [hendelse] = (await lagret(page)).hendelser;
  await page.goto(`/?hendelse=${hendelse.id}`);
  const hendelsesdetalj = page.getByRole("region", { name: "Hendelse", exact: true });
  await hendelsesdetalj.getByRole("button", { name: "Slett", exact: true }).click();
  await page.getByRole("dialog", { name: "Er du sikker?" }).getByRole("button", { name: "Slett" }).click();
  await expect(hendelsesdetalj).toHaveCount(0);

  await expect(merke(øktkort(page, "x1"))).toHaveCount(0);
  await page.goto("/?oppgave=a");
  await expect(detaljøkt(page, "x1")).toBeVisible();
  await expect(merke(detaljøkt(page, "x1"))).toHaveCount(0);
});

test("begge merkene, kollisjon først; ingen merke på avhuket økt eller fullført oppgave", async ({ page }) => {
  const legetime: Hendelse = {
    id: "h1",
    tittel: "Legetime",
    dato: "2026-12-09",
    start: "10:00",
    slutt: "10:30",
    skjulTittelForKi: true,
    seriesId: null,
    gjentakelse: null,
    createdAt: "2026-11-01T10:00:00.000Z",
  };
  await start(
    page,
    {
      oppgaver: [{ ...INNLEVERING, frist: "2026-12-08" }],
      hendelser: [legetime],
      økter: [ØKT, økt({ id: "x2", oppgaveId: "a", dato: "2026-12-09", avhuket: "2026-12-04T07:00:00.000Z" })],
    },
    "/?oppgave=a",
  );
  // 🔒 gjelder bare KI: tittelen vises lokalt.
  await expect(merke(detaljøkt(page, "x1")).locator("p > span")).toHaveText([
    "⚠ Kolliderer med Legetime",
    "⚠ Etter fristen",
  ]);
  await expect(merke(detaljøkt(page, "x2"))).toHaveCount(0);
  // Beskrivelsen skiller merkene, de skrives ikke sammen.
  await expect(endreTid(detaljøkt(page, "x1"))).toHaveAccessibleDescription(
    "⚠ Kolliderer med Legetime ⚠ Etter fristen",
  );
});

for (const modus of ["light", "dark"] as const) {
  test(`axe i ${modus === "light" ? "lys" : "mørk"} modus: merket i lista og i detaljen`, async ({ page }) => {
    const legetime: Hendelse = {
      id: "h1",
      tittel: "Legetime",
      dato: "2026-12-09",
      start: "10:00",
      slutt: "10:30",
      skjulTittelForKi: false,
      seriesId: null,
      gjentakelse: null,
      createdAt: "2026-11-01T10:00:00.000Z",
    };
    await page.emulateMedia({ colorScheme: modus });
    await start(page, { oppgaver: [{ ...INNLEVERING, frist: "2026-12-08" }], hendelser: [legetime] });
    const kort = øktkort(page, "x1");
    await expect(merke(kort)).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    const lenke = kort.getByRole("link", { name: "Endre tid" });
    expect((await lenke.boundingBox())!.height).toBeGreaterThanOrEqual(44);

    await page.goto("/?oppgave=a");
    await expect(merke(detaljøkt(page, "x1"))).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
}
