import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "./fikstur";
import { nyttDokument, type Dokument, type Oppgave } from "@/kjerne/skjema";
import { GJELDENDE_SAMTYKKEVERSJON } from "@/kjerne/samtykke";
import { LAGRING, SLETT_ALLE_DATA_DIALOG } from "@/kjerne/tekster";

const NØKKEL = "duenext";

function oppgave(felt: Partial<Oppgave> & { id: string; tekst: string }): Oppgave {
  return {
    frist: null,
    prosjekt: "IBE160",
    etikett: "Skole",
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

/** Et dokument med noe i alle delene som skal slettes. */
const FULLT: Dokument = {
  ...nyttDokument(),
  oppgaver: [oppgave({ id: "a", tekst: "Levere oblig" }), oppgave({ id: "b", tekst: "Handle mat" })],
  innstillinger: { modus: "mørk", tema: "rosa", sendAldriNotater: true, sendHendelsestitler: true },
  profil: { fornavn: "Ida" },
  samtykke: { svar: "ja", tidspunkt: "2026-11-01T10:00:00.000Z", tekstversjon: GJELDENDE_SAMTYKKEVERSJON },
};

async function leggInn(page: Page, rå: string) {
  await page.addInitScript(
    ([nøkkel, verdi]) => {
      if (sessionStorage.getItem("lagt-inn")) return;
      sessionStorage.setItem("lagt-inn", "1");
      localStorage.setItem(nøkkel, verdi);
    },
    [NØKKEL, rå] as const,
  );
}

async function åpnePersonvern(page: Page, dokument: Dokument = FULLT) {
  await leggInn(page, JSON.stringify(dokument));
  await page.goto("/personvern");
  await expect(page.getByRole("heading", { level: 1, name: "Personvern og data" })).toBeVisible();
}

async function lagret(page: Page): Promise<string | null> {
  return page.evaluate((n) => localStorage.getItem(n), NØKKEL);
}

const knapp = (page: Page) => page.getByRole("button", { name: "Slett alle data" });
const dialog = (page: Page) => page.getByRole("dialog", { name: SLETT_ALLE_DATA_DIALOG.tittel });
const slettAlt = (page: Page) => dialog(page).getByRole("button", { name: SLETT_ALLE_DATA_DIALOG.knapper.slettAlt });
const avbryt = (page: Page) => dialog(page).getByRole("button", { name: SLETT_ALLE_DATA_DIALOG.knapper.avbryt });

/** Går gjennom oppsettet med Hopp over og Nei, til Oppgaver. */
async function gjennomOppsettet(page: Page) {
  await page.getByRole("button", { name: "Hopp over" }).click();
  await page.getByRole("button", { name: "Nei, uten KI" }).click();
  await expect(page).toHaveURL(/\/$/);
}

test("knappen står i varselfarge etter Lagring og før lenken, og dialogen har den fastsatte teksten", async ({
  page,
}) => {
  await åpnePersonvern(page);
  const tekst = (await page.locator("main").innerText()).replace(/\s+/g, " ");
  const lagring = tekst.indexOf(LAGRING.tekst);
  const slett = tekst.indexOf("Slett alle data");
  expect(lagring).toBeGreaterThanOrEqual(0);
  expect(slett).toBeGreaterThan(lagring);
  expect(tekst.lastIndexOf("Personvernerklæring")).toBeGreaterThan(slett);
  await expect(knapp(page)).toHaveClass(/bg-warn/);

  await knapp(page).click();
  await expect(dialog(page)).toBeVisible();
  await expect(dialog(page)).toHaveAccessibleDescription(SLETT_ALLE_DATA_DIALOG.tekst);
  await expect(avbryt(page)).toBeFocused();
  await expect(slettAlt(page)).toHaveClass(/bg-warn/);
});

test("Avbryt og Esc endrer ingenting, og fokus går tilbake til knappen", async ({ page }) => {
  await åpnePersonvern(page);
  const før = await lagret(page);
  await knapp(page).click();
  await avbryt(page).click();
  await expect(dialog(page)).toBeHidden();
  await expect(knapp(page)).toBeFocused();
  await knapp(page).click();
  await page.keyboard.press("Escape");
  await expect(dialog(page)).toBeHidden();
  await expect(knapp(page)).toBeFocused();
  expect(await lagret(page)).toBe(før);
});

test("Slett alt: alt er slettet, appen starter på oppsettet, og temaet er blått igjen", async ({ page }) => {
  await åpnePersonvern(page);
  await expect(page.locator("html")).toHaveAttribute("data-tema", "rosa");
  await knapp(page).click();
  await slettAlt(page).click();
  await expect(page).toHaveURL(/\/oppstart$/);
  await expect(page.getByRole("heading", { level: 1, name: "Hei! Hva heter du?" })).toBeVisible();
  expect(JSON.parse((await lagret(page))!)).toEqual(nyttDokument());
  await expect(page.locator("html")).toHaveAttribute("data-tema", "blå");
  await expect(page.locator("html")).toHaveAttribute("data-modus", "system");

  await gjennomOppsettet(page);
  await expect(page.getByRole("heading", { level: 1, name: "Hei 👋", exact: true })).toBeVisible();
  await expect(page.getByText("Levere oblig")).toHaveCount(0);
});

/** Fra Oppgaver til Personvern og data uten å laste siden på nytt, så minnet står. */
async function tilPersonvernIAppen(page: Page) {
  await page.getByRole("link", { name: "Innstillinger" }).first().click();
  await page.getByRole("main").getByRole("link", { name: "Personvern og data" }).click();
  await expect(page).toHaveURL(/\/personvern$/);
}

/** Åpner Ny oppgave slik studenten gjør: den flytende knappen, eller Enter i tomt skrivefelt på PC. */
async function åpneNy(page: Page) {
  if ((page.viewportSize()?.width ?? 0) >= 1024) {
    await page.getByRole("textbox", { name: "Ny oppgave" }).press("Enter");
  } else {
    await page.getByRole("link", { name: "Ny oppgave" }).click();
  }
  await expect(page).toHaveURL(/\?ny=oppgave$/);
}

test("et ulagret utkast forsvinner også", async ({ page }) => {
  await leggInn(page, JSON.stringify(FULLT));
  await page.goto("/");
  await åpneNy(page);
  await page.getByRole("textbox", { name: "Oppgave", exact: true }).fill("Hemmelig utkast");
  await tilPersonvernIAppen(page);
  await knapp(page).click();
  await slettAlt(page).click();
  await expect(page).toHaveURL(/\/oppstart$/);
  await gjennomOppsettet(page);
  await åpneNy(page);
  await expect(page.getByRole("textbox", { name: "Oppgave", exact: true })).toHaveValue("");
});

test("snackbaren etter avhuking forsvinner også", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await leggInn(page, JSON.stringify(FULLT));
  await page.goto("/");
  await page.getByRole("button", { name: "Huk av: Levere oblig" }).click();
  await expect(page.getByText("Flyttet til Arkiv")).toBeVisible();
  await tilPersonvernIAppen(page);
  await knapp(page).click();
  await slettAlt(page).click();
  await gjennomOppsettet(page);
  await expect(page.getByRole("button", { name: "Angre" })).toHaveCount(0);
});

test("feilsiden: samme knapp og dialog, og Slett alt starter på oppsettet", async ({ page }) => {
  await leggInn(page, "{ikke json");
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Appen kan ikke lese dataene dine" })).toBeVisible();
  // Sekundær knappestil på feilsiden, ikke varselfarge.
  await expect(knapp(page)).toHaveClass(/border-border-input/);
  await expect(knapp(page)).not.toHaveClass(/bg-warn/);
  // Esc er Avbryt: ingenting endres, og fokus går tilbake til knappen.
  await knapp(page).click();
  await page.keyboard.press("Escape");
  await expect(dialog(page)).toBeHidden();
  await expect(knapp(page)).toBeFocused();
  expect(await lagret(page)).toBe("{ikke json");
  await knapp(page).click();
  await expect(dialog(page)).toHaveAccessibleDescription(SLETT_ALLE_DATA_DIALOG.tekst);
  await expect(avbryt(page)).toBeFocused();
  await slettAlt(page).click();
  await expect(page).toHaveURL(/\/oppstart$/);
  expect(JSON.parse((await lagret(page))!)).toEqual(nyttDokument());
});

test("slettingen feiler: ingenting endres, dialogen lukkes og banneret vises", async ({ page }) => {
  await åpnePersonvern(page);
  const før = await lagret(page);
  await page.evaluate(() => {
    Storage.prototype.removeItem = () => {
      throw new DOMException("Blokkert", "SecurityError");
    };
  });
  await knapp(page).click();
  await slettAlt(page).click();
  await expect(dialog(page)).toBeHidden();
  await expect(page.getByRole("alert").filter({ hasText: "Nettleseren lar ikke appen lagre." })).toBeVisible();
  await expect(page).toHaveURL(/\/personvern$/);
  expect(await lagret(page)).toBe(før);
});

for (const modus of ["light", "dark"] as const) {
  test(`axe i ${modus === "light" ? "lys" : "mørk"} modus med dialogen åpen`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: modus });
    await åpnePersonvern(page, { ...FULLT, innstillinger: { ...FULLT.innstillinger, modus: "system" } });
    await knapp(page).click();
    await expect(dialog(page)).toBeVisible();
    const axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations).toEqual([]);
  });
}

test.describe("sperret skriving", () => {
  test.use({ medSamtykke: false });

  test("Slett alt endrer ingenting, og fokus står på knappen", async ({ page }) => {
    await page.addInitScript(() => {
      Storage.prototype.getItem = () => {
        throw new DOMException("Blokkert", "SecurityError");
      };
    });
    // Lageret kan ikke leses, så appen starter i oppsettet; svaret gjelder i økta (3.3).
    await page.goto("/");
    await gjennomOppsettet(page);
    await tilPersonvernIAppen(page);
    await knapp(page).click();
    await slettAlt(page).click();
    await expect(dialog(page)).toBeHidden();
    await expect(page).toHaveURL(/\/personvern$/);
    await expect(knapp(page)).toBeFocused();
    await expect(page.getByRole("alert").filter({ hasText: "Nettleseren lar ikke appen lagre." })).toBeVisible();
  });
});
