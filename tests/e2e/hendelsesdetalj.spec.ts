import AxeBuilder from "@axe-core/playwright";
import { besvart, expect, loggNavigasjoner, navigasjoner, test, tømNavigasjoner, type Page } from "./fikstur";
import { nyttDokument, type Dokument, type Hendelse, type Oppgave } from "@/kjerne/skjema";

test.use({ timezoneId: "Europe/Oslo" });

const NØKKEL = "duenext";

function hendelse(felt: Partial<Hendelse> & { id: string; tittel: string }): Hendelse {
  return {
    dato: "2026-11-04",
    start: "13:00",
    slutt: "15:00",
    skjulTittelForKi: false,
    seriesId: null,
    gjentakelse: null,
    createdAt: "2026-11-01T10:00:00.000Z",
    ...felt,
  };
}

const HANDLE: Oppgave = {
  id: "o1",
  tekst: "Handle mat",
  frist: "2026-11-04",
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
const FORELESNING = hendelse({ id: "h1", tittel: "Forelesning" });
const KAMP = hendelse({ id: "h2", tittel: "Håndballkamp", start: "18:00", slutt: "20:00", skjulTittelForKi: true });

/**
 * Legger dokumentet i lageret én gang og låser klokka før appen starter.
 * Onsdag 4. november 2026 kl. 12 i Oslo.
 */
async function start(page: Page, hendelser: Hendelse[] = [FORELESNING, KAMP], sti = "/") {
  const dokument = besvart({ ...nyttDokument(), oppgaver: [HANDLE], hendelser });
  await page.clock.install({ time: new Date("2026-11-04T12:00:00+01:00") });
  await page.addInitScript(
    ([nøkkel, verdi]) => {
      if (sessionStorage.getItem("lagt-inn")) return;
      sessionStorage.setItem("lagt-inn", "1");
      localStorage.setItem(nøkkel, verdi);
    },
    [NØKKEL, JSON.stringify(dokument)] as const,
  );
  await page.goto(sti);
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible({ timeout: 15_000 });
}

async function lagret(page: Page): Promise<Dokument> {
  return JSON.parse((await page.evaluate((n) => localStorage.getItem(n), NØKKEL))!);
}

const erMobil = (page: Page) => (page.viewportSize()?.width ?? 0) < 1024;
const rad = (page: Page, tittel: string) => page.locator("[data-hendelse-id]").filter({ hasText: tittel });
const radlenke = (page: Page, tittel: string) => rad(page, tittel).getByRole("link");
const detalj = (page: Page) => page.getByRole("region", { name: "Hendelse", exact: true });
const detaljtittel = (page: Page) => detalj(page).getByRole("heading", { level: 1 });
const endreKnapp = (page: Page) => page.getByRole("button", { name: "Endre", exact: true });
const lagreKnapp = (page: Page) => page.getByRole("button", { name: "Lagre" });
const tilbake = (page: Page) => page.getByRole("button", { name: "Tilbake" });
const slettKnapp = (page: Page) => detalj(page).getByRole("button", { name: "Slett", exact: true });
const slettDialog = (page: Page) => page.getByRole("dialog", { name: "Er du sikker?" });
const forkastDialog = (page: Page) => page.getByRole("dialog", { name: "Forkaste endringene?" });
/** Feltet i skjemaet. Etiketten er «Tittel *» osv., og «🔒 Skjul tittel for KI» skal ikke treffes. */
const felt = (page: Page, navn: string) => detalj(page).getByLabel(new RegExp(`^${navn}`));

/** Verdien til et felt i detaljen (`<dt>` → `<dd>`). */
function verdi(page: Page, navn: string) {
  return detalj(page).locator("dt", { hasText: new RegExp(`^${navn}$`) }).locator("xpath=following-sibling::dd[1]");
}

/** Trykker på raden nede til høyre, utenfor tittelen, så hele raden er prøvd som trykkflate. */
async function åpne(page: Page, tittel: string) {
  const boks = await rad(page, tittel).boundingBox();
  await rad(page, tittel).click({ position: { x: boks!.width - 8, y: boks!.height - 6 } });
  await expect(page).toHaveURL(/\/\?hendelse=/);
  await expect(detaljtittel(page)).toHaveText(tittel);
  await expect(detaljtittel(page)).toBeFocused();
}

test("trykk på raden åpner detaljen med tittel, dato, tid, Endre og Slett; tilbakepil gir lista med fokus på raden", async ({
  page,
}) => {
  await loggNavigasjoner(page);
  await start(page);
  await åpne(page, "Forelesning");
  await expect(page).toHaveURL(/\/\?hendelse=h1$/);
  await expect(page).toHaveTitle("Hendelse – dueNext");
  await expect(verdi(page, "Dato")).toHaveText("Onsdag 4. nov");
  await expect(verdi(page, "Tid")).toHaveText("13:00 – 15:00");
  await expect(endreKnapp(page)).toBeVisible();
  await expect(slettKnapp(page)).toBeVisible();
  await expect(detalj(page).getByText("Skjult for KI")).toHaveCount(0);
  // 1c: pila har den synlige teksten «Tilbake».
  await expect(tilbake(page)).toHaveText("Tilbake");

  if (erMobil(page)) {
    await expect(page.getByRole("heading", { name: /^Hei/ })).toBeHidden();
  } else {
    // Panelet til høyre, lista står, og raden er merket.
    await expect(radlenke(page, "Forelesning")).toHaveAttribute("aria-current", "true");
    await expect(radlenke(page, "Håndballkamp")).not.toHaveAttribute("aria-current");
    const liste = await rad(page, "Håndballkamp").boundingBox();
    const panel = await detalj(page).boundingBox();
    expect(panel!.x).toBeGreaterThan(liste!.x + liste!.width);
  }

  const lengde = await page.evaluate(() => history.length);
  await tømNavigasjoner(page);
  await tilbake(page).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(detalj(page)).toHaveCount(0);
  await expect(radlenke(page, "Forelesning")).toBeFocused();
  await expect(page).toHaveTitle("Oppgaver – dueNext");
  // Raden åpnet detaljen: lukkingen er én `back()`, uten `replace` i tillegg.
  await expect.poll(() => navigasjoner(page)).toEqual(["back"]);
  expect(await page.evaluate(() => history.length)).toBe(lengde);

  // Sjekket på nytt når siden har satt seg, så en sen `replace` også blir fanget.
  expect(await navigasjoner(page)).toEqual(["back"]);

  // Lukking gikk tilbake i historikken: tilbake åpner ikke detaljen igjen.
  await page.goBack();
  await expect(page).not.toHaveURL(/\?hendelse=/);
  await expect(detalj(page)).toHaveCount(0);
});

test("🔒: låsikonet med «Skjult for KI» i detaljen, og nattevakt med «(+1 dag)»", async ({ page }) => {
  await start(page, [hendelse({ id: "h3", tittel: "Nattevakt", start: "21:00", slutt: "07:30", skjulTittelForKi: true })]);
  await åpne(page, "Nattevakt");
  await expect(detalj(page).getByText("Skjult for KI")).toBeVisible();
  await expect(verdi(page, "Tid")).toHaveText("21:00 – 07:30 (+1 dag)");
});

test("Esc lukker detaljen og gir fokus til raden", async ({ page }) => {
  await start(page);
  await åpne(page, "Håndballkamp");
  await page.keyboard.press("Escape");
  await expect(detalj(page)).toHaveCount(0);
  await expect(page).toHaveURL(/\/$/);
  await expect(radlenke(page, "Håndballkamp")).toBeFocused();
});

test("Endre: feltene utfylt uten velger, ny tid lagres, og raden i «I dag» er oppdatert", async ({ page }) => {
  await start(page);
  await åpne(page, "Forelesning");
  await endreKnapp(page).click();
  await expect(page.getByRole("heading", { level: 1, name: "Endre hendelse" })).toBeVisible();
  await expect(page.getByRole("group", { name: "Hva vil du legge inn?" })).toHaveCount(0);
  await expect(felt(page, "Tittel")).toHaveValue("Forelesning");
  await expect(felt(page, "Tittel")).toBeFocused();
  await expect(felt(page, "Dato")).toHaveValue("2026-11-04");
  await expect(felt(page, "Start")).toHaveValue("13:00");
  await expect(felt(page, "Slutt")).toHaveValue("15:00");

  await felt(page, "Start").fill("14:00");
  await felt(page, "Slutt").fill("16:00");
  await lagreKnapp(page).click();

  await expect(detaljtittel(page)).toHaveText("Forelesning");
  await expect(detaljtittel(page)).toBeFocused();
  await expect(verdi(page, "Tid")).toHaveText("14:00 – 16:00");
  const lagrede = (await lagret(page)).hendelser;
  expect(lagrede).toEqual([{ ...FORELESNING, start: "14:00", slutt: "16:00" }, KAMP]);

  await tilbake(page).click();
  await expect(rad(page, "Forelesning")).toHaveText("14:00 – 16:00Forelesning");
});

test("Endre ugyldig: slutt lik start gir feilen ved Slutt, og ingenting lagres", async ({ page }) => {
  await start(page);
  await åpne(page, "Forelesning");
  await endreKnapp(page).click();
  await felt(page, "Slutt").fill("13:00");
  await lagreKnapp(page).click();
  await expect(page.getByText("Slutt må være etter start")).toBeVisible();
  await expect(felt(page, "Slutt")).toHaveAttribute("aria-invalid", "true");
  await expect(felt(page, "Slutt")).toBeFocused();
  await expect(page.getByRole("heading", { level: 1, name: "Endre hendelse" })).toBeVisible();
  expect((await lagret(page)).hendelser).toEqual([FORELESNING, KAMP]);
});

test("uendret: Lagre gir detaljen uten skriving, og Esc lukker Endre uten spørsmål", async ({ page }) => {
  await start(page);
  await åpne(page, "Forelesning");
  const før = await page.evaluate((n) => localStorage.getItem(n), NØKKEL);
  await endreKnapp(page).click();
  await lagreKnapp(page).click();
  await expect(detaljtittel(page)).toHaveText("Forelesning");
  await expect(detaljtittel(page)).toBeFocused();
  expect(await page.evaluate((n) => localStorage.getItem(n), NØKKEL)).toBe(før);

  await endreKnapp(page).click();
  await page.keyboard.press("Escape");
  await expect(forkastDialog(page)).toHaveCount(0);
  await expect(detaljtittel(page)).toBeFocused();
  // Én Esc lukket bare Endre.
  await expect(detalj(page)).toBeVisible();
});

test("bare mellomrom foran eller bak tittelen: Esc og tilbakepil lukker Endre uten spørsmål og uten skriving", async ({
  page,
}) => {
  await start(page);
  await åpne(page, "Forelesning");
  const før = await page.evaluate((n) => localStorage.getItem(n), NØKKEL);

  await endreKnapp(page).click();
  await felt(page, "Tittel").fill("Forelesning ");
  await page.keyboard.press("Escape");
  await expect(forkastDialog(page)).toHaveCount(0);
  await expect(detaljtittel(page)).toHaveText("Forelesning");
  await expect(detaljtittel(page)).toBeFocused();

  await endreKnapp(page).click();
  await felt(page, "Tittel").fill(" Forelesning");
  await tilbake(page).click();
  await expect(forkastDialog(page)).toHaveCount(0);
  await expect(detaljtittel(page)).toHaveText("Forelesning");
  expect(await page.evaluate((n) => localStorage.getItem(n), NØKKEL)).toBe(før);
});

test("endret: Esc og tilbakepil spør «Forkaste endringene?», Forkast gir detaljen med gamle verdier", async ({
  page,
}) => {
  await start(page);
  await åpne(page, "Forelesning");
  await endreKnapp(page).click();
  await felt(page, "Tittel").fill("Noe annet");

  await page.keyboard.press("Escape");
  await expect(forkastDialog(page)).toBeVisible();
  await forkastDialog(page).getByRole("button", { name: "Avbryt" }).click();
  await expect(felt(page, "Tittel")).toHaveValue("Noe annet");

  await tilbake(page).click();
  await expect(forkastDialog(page)).toBeVisible();
  await forkastDialog(page).getByRole("button", { name: "Forkast" }).click();
  await expect(detaljtittel(page)).toHaveText("Forelesning");
  expect((await lagret(page)).hendelser).toEqual([FORELESNING, KAMP]);
});

test("Slett → Slett: hendelsen er borte, detaljen lukket og tilbake på lista", async ({ page }) => {
  await loggNavigasjoner(page);
  await start(page);
  await åpne(page, "Forelesning");
  await slettKnapp(page).click();
  await expect(slettDialog(page)).toBeVisible();
  await expect(slettDialog(page)).toContainText("Hendelsen kan ikke gjenopprettes.");
  await expect(slettDialog(page).getByRole("button", { name: "Avbryt" })).toBeFocused();
  const lengde = await page.evaluate(() => history.length);
  await tømNavigasjoner(page);
  await slettDialog(page).getByRole("button", { name: "Slett" }).click();

  await expect(slettDialog(page)).toBeHidden();
  await expect(detalj(page)).toHaveCount(0);
  await expect(page).toHaveURL(/\/$/);
  // Raden åpnet detaljen: lukkingen er én `back()`, uten `replace` i tillegg.
  await expect.poll(() => navigasjoner(page)).toEqual(["back"]);
  expect(await page.evaluate(() => history.length)).toBe(lengde);
  await expect(rad(page, "Forelesning")).toHaveCount(0);
  await expect(rad(page, "Håndballkamp")).toBeVisible();
  expect((await lagret(page)).hendelser).toEqual([KAMP]);
  if (erMobil(page)) await expect(page.getByRole("link", { name: "Ny oppgave" })).toBeFocused();
  else await expect(page.getByRole("textbox", { name: "Ny oppgave" })).toBeFocused();

  // Sjekket på nytt når siden har satt seg, så en sen `replace` også blir fanget.
  expect(await navigasjoner(page)).toEqual(["back"]);

  // Fram i historikken gir ikke detaljen tilbake.
  await page.goForward();
  await expect(page).not.toHaveURL(/\?hendelse=/);
  await expect(detalj(page)).toHaveCount(0);
});

test("Avbryt og Esc i slettedialogen sletter ingenting, og detaljen står", async ({ page }) => {
  await start(page);
  await åpne(page, "Forelesning");
  await slettKnapp(page).click();
  await slettDialog(page).getByRole("button", { name: "Avbryt" }).click();
  await expect(slettDialog(page)).toBeHidden();
  await expect(slettKnapp(page)).toBeFocused();

  await slettKnapp(page).click();
  await expect(slettDialog(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(slettDialog(page)).toBeHidden();
  await expect(detalj(page)).toBeVisible();
  await expect(page).toHaveURL(/\?hendelse=h1$/);
  expect((await lagret(page)).hendelser).toEqual([FORELESNING, KAMP]);
});

test("ukjent id gir lista uten detalj, adressen / og ingen feilmelding", async ({ page }) => {
  await start(page, undefined, "/?hendelse=finnes-ikke");
  await expect(page).toHaveURL(/\/$/, { timeout: 15_000 });
  await expect(page.getByRole("heading", { level: 1, name: /^Hei/ })).toBeVisible();
  await expect(detalj(page)).toHaveCount(0);
  await expect(rad(page, "Forelesning")).toBeVisible();
  // Ingen feilmelding (Next sin rutekunngjøring har også rollen alert, så den telles ikke).
  await expect(page.getByText(/finnes ikke|ikke funnet/i)).toHaveCount(0);
});

test("hendelsen slettes i en annen fane: lista uten detalj", async ({ page }) => {
  await start(page, undefined, "/?hendelse=h1");
  await expect(detaljtittel(page)).toHaveText("Forelesning");
  await page.evaluate((nøkkel) => {
    const dokument = JSON.parse(localStorage.getItem(nøkkel)!);
    dokument.hendelser = dokument.hendelser.filter((h: { id: string }) => h.id !== "h1");
    localStorage.setItem(nøkkel, JSON.stringify(dokument));
    window.dispatchEvent(new StorageEvent("storage", { key: nøkkel, storageArea: localStorage }));
  }, NØKKEL);
  await expect(detalj(page)).toHaveCount(0);
  await expect(page).toHaveURL(/\/$/);
});

test("?ny= vinner over ?hendelse=, og ?hendelse= over ?oppgave=", async ({ page }) => {
  await start(page, undefined, "/?hendelse=h1&oppgave=o1");
  await expect(detaljtittel(page)).toHaveText("Forelesning");
  await expect(page.getByRole("region", { name: "Oppgave", exact: true })).toHaveCount(0);
  await expect(page).toHaveTitle("Hendelse – dueNext");

  await page.goto("/?ny=oppgave&hendelse=h1");
  await expect(page.getByRole("heading", { level: 1, name: "Ny oppgave" })).toBeVisible({ timeout: 15_000 });
  await expect(detalj(page)).toHaveCount(0);
});

test("direkte lenke: tilbakepil erstatter adressen med /", async ({ page }) => {
  await start(page, undefined, "/?hendelse=h2");
  await expect(detaljtittel(page)).toHaveText("Håndballkamp");
  await tilbake(page).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(detalj(page)).toHaveCount(0);
});

test("sperret skriving: Endre lagrer ikke, og Slett sletter ikke", async ({ page }) => {
  await start(page);
  await åpne(page, "Forelesning");
  await page.evaluate((nøkkel) => {
    Storage.prototype.getItem = () => {
      throw new Error("SecurityError");
    };
    window.dispatchEvent(new StorageEvent("storage", { key: nøkkel, storageArea: localStorage }));
  }, NØKKEL);
  await expect(page.getByRole("alert").filter({ hasText: "Nettleseren lar ikke appen lagre." })).toBeVisible();
  const rå = async () =>
    JSON.parse(await page.evaluate((n) => (localStorage as unknown as Record<string, string>)[n], NØKKEL));

  await endreKnapp(page).click();
  await felt(page, "Start").fill("14:00");
  await lagreKnapp(page).click();
  await expect(page.getByRole("heading", { level: 1, name: "Endre hendelse" })).toBeVisible();
  expect((await rå()).hendelser).toEqual([FORELESNING, KAMP]);

  await page.keyboard.press("Escape");
  await forkastDialog(page).getByRole("button", { name: "Forkast" }).click();
  await slettKnapp(page).click();
  await slettDialog(page).getByRole("button", { name: "Slett" }).click();
  await expect(slettDialog(page)).toBeHidden();
  await expect(detalj(page)).toBeVisible();
  await expect(slettKnapp(page)).toBeFocused();
  expect((await rå()).hendelser).toEqual([FORELESNING, KAMP]);
});

test("PC: fra oppgavedetaljen til en hendelse og Esc gir lista, ikke oppgaven", async ({ page }) => {
  test.skip(test.info().project.name !== "pc", "Gjelder fra lg");
  await loggNavigasjoner(page);
  await start(page);
  await page.getByRole("link", { name: /^Handle mat/ }).click();
  await expect(page).toHaveURL(/\?oppgave=o1$/);
  await radlenke(page, "Forelesning").click();
  await expect(page).toHaveURL(/\?hendelse=h1$/);
  await expect(detaljtittel(page)).toBeFocused();
  const lengde = await page.evaluate(() => history.length);
  await tømNavigasjoner(page);
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/\/$/);
  await expect(detalj(page)).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Oppgave", exact: true })).toHaveCount(0);
  // Hendelsen erstattet oppgaven i panelet, men er fortsatt åpnet fra lista: Esc er én `back()`.
  await expect.poll(() => navigasjoner(page)).toEqual(["back"]);
  expect(await page.evaluate(() => history.length)).toBe(lengde);
  await expect(radlenke(page, "Forelesning")).toBeFocused();
  // Sjekket på nytt når siden har satt seg, så en sen `replace` også blir fanget.
  expect(await navigasjoner(page)).toEqual(["back"]);
});

test("PC: Enter i skrivefeltet fra hendelsesdetaljen, Lagre, så tilbake åpner ikke detaljen", async ({ page }) => {
  test.skip(test.info().project.name !== "pc", "Skrivefeltet finnes bare fra lg");
  await start(page);
  await åpne(page, "Forelesning");
  const skrivefelt = page.getByRole("textbox", { name: "Ny oppgave" });
  await skrivefelt.fill("Ny ting");
  await skrivefelt.press("Enter");
  await expect(page).toHaveURL(/\/\?ny=oppgave$/);
  await lagreKnapp(page).click();
  await expect(page).toHaveURL(/\/$/);

  await page.goBack();
  await expect(page).not.toHaveURL(/\?hendelse=/);
  await expect(detalj(page)).toHaveCount(0);
});

test("raden er minst 44 px høy", async ({ page }) => {
  await start(page);
  const boks = await rad(page, "Forelesning").boundingBox();
  expect(boks!.height).toBeGreaterThanOrEqual(44);
});

for (const modus of ["light", "dark"] as const) {
  test(`axe i ${modus === "light" ? "lys" : "mørk"} modus: detaljen og Endre`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: modus });
    await start(page);
    await åpne(page, "Håndballkamp");
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await endreKnapp(page).click();
    await expect(page.getByRole("heading", { level: 1, name: "Endre hendelse" })).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.keyboard.press("Escape");
    await slettKnapp(page).click();
    await expect(slettDialog(page)).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
}

// ---------------------------------------------------------------------------
// Gjentakende hendelser (5.7): serie S hver uke 4., 11., 18. og 25. nov, 18:00–20:00.
// ---------------------------------------------------------------------------

const S_REGEL = { hver: "uke" as const, sluttdato: "2026-11-25" };
const S = ["2026-11-04", "2026-11-11", "2026-11-18", "2026-11-25"].map((dato, i) =>
  hendelse({ id: `s${i + 1}`, tittel: "Trening", dato, start: "18:00", slutt: "20:00", seriesId: "S", gjentakelse: S_REGEL }),
);
const avsluttet = (h: Hendelse, sluttdato: string): Hendelse => ({ ...h, gjentakelse: { ...S_REGEL, sluttdato } });
const valgDialog = (page: Page) => page.getByRole("dialog", { name: "Endre gjentakende hendelse" });
const knapp = (dialog: ReturnType<Page["getByRole"]>, navn: string) => dialog.getByRole("button", { name: navn, exact: true });

/** Åpner detaljen til `id` i serien og så Endre. */
async function endreISerie(page: Page, id: string) {
  await start(page, [...S, KAMP], `/?hendelse=${id}`);
  await expect(detaljtittel(page)).toHaveText("Trening");
  await endreKnapp(page).click();
  await expect(page.getByRole("heading", { level: 1, name: "Endre hendelse" })).toBeVisible();
}

test("serie: detaljen viser «Gjentas», og Endre viser ikke Gjenta", async ({ page }) => {
  await start(page, [...S, KAMP], "/?hendelse=s2");
  await expect(verdi(page, "Gjentas")).toHaveText("Hver uke til og med onsdag 25. nov");
  await endreKnapp(page).click();
  await expect(page.getByRole("group", { name: "Gjenta" })).toHaveCount(0);
  await expect(page.getByLabel("Til og med")).toHaveCount(0);
  // En enkelthendelse har ikke «Gjentas».
  await page.goto("/?hendelse=h2");
  await expect(detaljtittel(page)).toHaveText("Håndballkamp");
  await expect(detalj(page).locator("dt", { hasText: "Gjentas" })).toHaveCount(0);
});

test("serie: ugyldige felt valideres før valget – ingen dialog, feilen ved feltet og ingenting lagret", async ({ page }) => {
  await endreISerie(page, "s2");
  await felt(page, "Slutt").fill("18:00");
  await lagreKnapp(page).click();
  await expect(page.getByText("Slutt må være etter start")).toBeVisible();
  await expect(felt(page, "Slutt")).toHaveAttribute("aria-invalid", "true");
  await expect(felt(page, "Slutt")).toBeFocused();
  await expect(valgDialog(page)).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1, name: "Endre hendelse" })).toBeVisible();
  expect((await lagret(page)).hendelser).toEqual([...S, KAMP]);
});

test("serie: uendret Lagre lukker Endre uten valg", async ({ page }) => {
  await endreISerie(page, "s2");
  await lagreKnapp(page).click();
  await expect(valgDialog(page)).toHaveCount(0);
  await expect(detaljtittel(page)).toBeFocused();
  expect((await lagret(page)).hendelser).toEqual([...S, KAMP]);
});

test("serie: bare et mellomrom bakerst i tittelen lukker Endre uten valg og uten skriving", async ({ page }) => {
  await endreISerie(page, "s2");
  await felt(page, "Tittel").fill("Trening ");
  await lagreKnapp(page).click();
  await expect(valgDialog(page)).toHaveCount(0);
  await expect(detaljtittel(page)).toBeFocused();
  expect((await lagret(page)).hendelser).toEqual([...S, KAMP]);
});

test("serie: Endre → Bare denne endrer og løsner bare raden, og detaljen står", async ({ page }) => {
  await endreISerie(page, "s2");
  await felt(page, "Start").fill("19:00");
  await lagreKnapp(page).click();
  await expect(valgDialog(page)).toBeVisible();
  await expect(valgDialog(page)).toContainText("Gjelder endringen bare denne hendelsen, eller også alle senere?");
  await expect(valgDialog(page).getByRole("button")).toHaveText(["Avbryt", "Bare denne", "Denne og alle senere"]);
  await expect(knapp(valgDialog(page), "Avbryt")).toBeFocused();
  await knapp(valgDialog(page), "Bare denne").click();

  await expect(valgDialog(page)).toBeHidden();
  await expect(detaljtittel(page)).toBeFocused();
  await expect(page).toHaveURL(/\?hendelse=s2$/);
  await expect(verdi(page, "Tid")).toHaveText("19:00 – 20:00");
  await expect(detalj(page).locator("dt", { hasText: "Gjentas" })).toHaveCount(0);
  expect((await lagret(page)).hendelser).toEqual([
    S[0],
    { ...S[1], start: "19:00", seriesId: null, gjentakelse: null },
    S[2],
    S[3],
    KAMP,
  ]);
});

test("serie: Endre → Denne og alle senere deler serien, beholder id-ene, og detaljen står", async ({ page }) => {
  await endreISerie(page, "s3");
  await felt(page, "Start").fill("19:00");
  await lagreKnapp(page).click();
  await knapp(valgDialog(page), "Denne og alle senere").click();

  await expect(detaljtittel(page)).toBeFocused();
  await expect(page).toHaveURL(/\?hendelse=s3$/);
  await expect(verdi(page, "Tid")).toHaveText("19:00 – 20:00");
  await expect(verdi(page, "Gjentas")).toHaveText("Hver uke til og med onsdag 25. nov");
  const lagrede = (await lagret(page)).hendelser;
  const nySerie = lagrede[2].seriesId;
  expect(nySerie).not.toBe("S");
  expect(lagrede).toEqual([
    avsluttet(S[0], "2026-11-17"),
    avsluttet(S[1], "2026-11-17"),
    { ...S[2], start: "19:00", seriesId: nySerie },
    { ...S[3], start: "19:00", seriesId: nySerie },
    KAMP,
  ]);
});

test("serie: ny dato gir bare Avbryt og Bare denne", async ({ page }) => {
  await endreISerie(page, "s2");
  await felt(page, "Dato").fill("2026-11-12");
  await lagreKnapp(page).click();
  await expect(valgDialog(page)).toContainText("En ny dato gjelder bare denne hendelsen.");
  await expect(valgDialog(page).getByRole("button")).toHaveText(["Avbryt", "Bare denne"]);
  await knapp(valgDialog(page), "Bare denne").click();
  await expect(verdi(page, "Dato")).toHaveText("Torsdag 12. nov");
  expect((await lagret(page)).hendelser).toEqual([
    S[0],
    { ...S[1], dato: "2026-11-12", seriesId: null, gjentakelse: null },
    S[2],
    S[3],
    KAMP,
  ]);
});

test("serie: Avbryt og Esc i valget endrer ingenting, og Endre står åpent med endringene", async ({ page }) => {
  await endreISerie(page, "s2");
  await felt(page, "Start").fill("19:00");
  await lagreKnapp(page).click();
  await knapp(valgDialog(page), "Avbryt").click();
  await expect(valgDialog(page)).toBeHidden();
  await expect(lagreKnapp(page)).toBeFocused();
  await expect(felt(page, "Start")).toHaveValue("19:00");

  await lagreKnapp(page).click();
  await expect(valgDialog(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(valgDialog(page)).toBeHidden();
  await expect(forkastDialog(page)).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1, name: "Endre hendelse" })).toBeVisible();
  await expect(felt(page, "Start")).toHaveValue("19:00");
  expect((await lagret(page)).hendelser).toEqual([...S, KAMP]);
});

test("serie: Slett viser Avbryt / Bare denne / Denne og alle senere, og Bare denne sletter bare raden", async ({ page }) => {
  await start(page, [...S, KAMP], "/?hendelse=s2");
  await slettKnapp(page).click();
  await expect(slettDialog(page)).toContainText("Hendelsen kan ikke gjenopprettes.");
  await expect(slettDialog(page).getByRole("button")).toHaveText(["Avbryt", "Bare denne", "Denne og alle senere"]);
  await expect(knapp(slettDialog(page), "Avbryt")).toBeFocused();
  await knapp(slettDialog(page), "Bare denne").click();
  await expect(detalj(page)).toHaveCount(0);
  expect((await lagret(page)).hendelser).toEqual([S[0], S[2], S[3], KAMP]);
});

test("serie: Slett → Denne og alle senere sletter fra datoen, og de før får sluttdato dagen før", async ({ page }) => {
  await start(page, [...S, KAMP], "/?hendelse=s3");
  await slettKnapp(page).click();
  await knapp(slettDialog(page), "Denne og alle senere").click();
  await expect(detalj(page)).toHaveCount(0);
  expect((await lagret(page)).hendelser).toEqual([avsluttet(S[0], "2026-11-17"), avsluttet(S[1], "2026-11-17"), KAMP]);
});

test("serie: Slett → Denne og alle senere på andre rad lar første stå som enkelthendelse uten «Gjentas»", async ({
  page,
}) => {
  await start(page, [...S, KAMP], "/?hendelse=s2");
  await slettKnapp(page).click();
  await knapp(slettDialog(page), "Denne og alle senere").click();
  await expect(detalj(page)).toHaveCount(0);
  expect((await lagret(page)).hendelser).toEqual([{ ...S[0], seriesId: null, gjentakelse: null }, KAMP]);

  await page.goto("/?hendelse=s1");
  await expect(detaljtittel(page)).toHaveText("Trening");
  await expect(detalj(page).locator("dt", { hasText: "Gjentas" })).toHaveCount(0);
  await slettKnapp(page).click();
  await expect(slettDialog(page)).toBeVisible();
  await expect(knapp(slettDialog(page), "Bare denne")).toHaveCount(0);
  await expect(knapp(slettDialog(page), "Denne og alle senere")).toHaveCount(0);
  await expect(knapp(slettDialog(page), "Slett")).toBeVisible();
});

test("serie: Slett → Denne og alle senere på første sletter hele serien", async ({ page }) => {
  await start(page, [...S, KAMP]);
  await åpne(page, "Trening");
  await slettKnapp(page).click();
  await knapp(slettDialog(page), "Denne og alle senere").click();
  await expect(detalj(page)).toHaveCount(0);
  await expect(rad(page, "Trening")).toHaveCount(0);
  expect((await lagret(page)).hendelser).toEqual([KAMP]);
});

test("serie: Esc i slettevalget sletter ingenting", async ({ page }) => {
  await start(page, [...S, KAMP], "/?hendelse=s2");
  await slettKnapp(page).click();
  await expect(slettDialog(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(slettDialog(page)).toBeHidden();
  await expect(slettKnapp(page)).toBeFocused();
  await expect(detalj(page)).toBeVisible();
  expect((await lagret(page)).hendelser).toEqual([...S, KAMP]);
});

test("serie: sperret skriving – valget lagrer ingenting, dialogen lukkes og Endre står", async ({ page }) => {
  await endreISerie(page, "s2");
  await page.evaluate((nøkkel) => {
    Storage.prototype.getItem = () => {
      throw new Error("SecurityError");
    };
    window.dispatchEvent(new StorageEvent("storage", { key: nøkkel, storageArea: localStorage }));
  }, NØKKEL);
  await expect(page.getByRole("alert").filter({ hasText: "Nettleseren lar ikke appen lagre." })).toBeVisible();
  const rå = async () =>
    JSON.parse(await page.evaluate((n) => (localStorage as unknown as Record<string, string>)[n], NØKKEL));

  await felt(page, "Start").fill("19:00");
  await lagreKnapp(page).click();
  await knapp(valgDialog(page), "Denne og alle senere").click();
  await expect(valgDialog(page)).toBeHidden();
  await expect(page.getByRole("heading", { level: 1, name: "Endre hendelse" })).toBeVisible();
  await expect(felt(page, "Start")).toHaveValue("19:00");
  expect((await rå()).hendelser).toEqual([...S, KAMP]);
});

for (const modus of ["light", "dark"] as const) {
  test(`axe i ${modus === "light" ? "lys" : "mørk"} modus: serie med «Gjentas» og valgene`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: modus });
    await endreISerie(page, "s2");
    await felt(page, "Start").fill("19:00");
    await lagreKnapp(page).click();
    await expect(valgDialog(page)).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    await forkastDialog(page).getByRole("button", { name: "Forkast" }).click();
    await expect(verdi(page, "Gjentas")).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await slettKnapp(page).click();
    await expect(slettDialog(page)).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
}
