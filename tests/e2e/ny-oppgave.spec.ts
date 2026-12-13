import AxeBuilder from "@axe-core/playwright";
import { besvart, expect, test, type Page } from "./fikstur";
import { nyttDokument, type Oppgave } from "../../kjerne/skjema";

test.use({ timezoneId: "Europe/Oslo" });

const NØKKEL = "duenext";
// Onsdag 4. november 2026 kl. 12 i Oslo.
const ONSDAG = "2026-11-04T12:00:00+01:00";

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

/** Legger dokumentet i lageret én gang og låser klokka før appen starter. */
async function start(page: Page, oppgaver: Oppgave[] = []) {
  const dokument = besvart({ ...nyttDokument(), oppgaver });
  await page.clock.install({ time: new Date(ONSDAG) });
  await page.addInitScript(
    ([nøkkel, verdi]) => {
      if (sessionStorage.getItem("lagt-inn")) return;
      sessionStorage.setItem("lagt-inn", "1");
      localStorage.setItem(nøkkel, verdi);
    },
    [NØKKEL, JSON.stringify(dokument)] as const,
  );
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: /^Hei/ })).toBeVisible();
}

const erMobil = (page: Page) => (page.viewportSize()?.width ?? 0) < 1024;

/** Åpner skjemaet slik studenten gjør det: den flytende knappen eller skrivefeltet. */
async function åpne(page: Page) {
  if (erMobil(page)) {
    await page.getByRole("link", { name: "Ny oppgave" }).click();
  } else {
    await page.getByRole("textbox", { name: "Ny oppgave" }).press("Enter");
  }
  await expect(page).toHaveURL(/\/\?ny=oppgave$/);
  await expect(tekstfelt(page)).toBeFocused();
}

const tekstfelt = (page: Page) => page.getByRole("textbox", { name: "Oppgave", exact: true });
const lagreKnapp = (page: Page) => page.getByRole("button", { name: "Lagre" });
const forkastDialog = (page: Page) => page.getByRole("dialog", { name: "Forkaste endringene?" });

async function lagrede(page: Page): Promise<Oppgave[]> {
  const rå = await page.evaluate((nøkkel) => localStorage.getItem(nøkkel), NØKKEL);
  return JSON.parse(rå!).oppgaver;
}

/** Titlene på kortene under en gruppeoverskrift. */
function titler(page: Page, overskrift: string) {
  return page
    .getByRole("heading", { level: 2, name: overskrift })
    .locator("xpath=following-sibling::ul[1]")
    .locator("p.text-task-title");
}

test("mobil: «+ Ny oppgave» gir egen side med tilbakepil, uten lista", async ({ page }) => {
  test.skip(test.info().project.name !== "mobil", "Gjelder under lg");
  await start(page, [oppgave({ id: "a", tekst: "Eksisterende" })]);
  await page.getByRole("link", { name: "Ny oppgave" }).click();
  await expect(page).toHaveURL(/\/\?ny=oppgave$/);
  await expect(page).toHaveTitle("Ny oppgave – dueNext");
  await expect(page.getByRole("heading", { level: 1, name: "Ny oppgave" })).toBeVisible();
  // 1c: pila har den synlige teksten «Tilbake», og Lagre står fortsatt innenfor skjermen.
  await expect(page.getByRole("button", { name: "Tilbake" })).toHaveText("Tilbake");
  const lagre = (await page.getByRole("button", { name: "Lagre" }).boundingBox())!;
  expect(lagre.x + lagre.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  await expect(page.getByText("Bare oppgaveteksten er påkrevd. Resten kan stå tomt.")).toBeVisible();
  await expect(page.getByText("Eksisterende")).toBeHidden();
  await expect(page.getByRole("heading", { name: /^Hei/ })).toBeHidden();
  await expect(page.getByRole("link", { name: "Ny oppgave" })).toHaveCount(0);
});

test("PC: «N», tekst og Enter åpner panelet til høyre med teksten utfylt", async ({ page }) => {
  test.skip(test.info().project.name !== "pc", "Gjelder fra lg");
  await start(page, [oppgave({ id: "a", tekst: "Eksisterende" })]);
  await expect(page.getByRole("link", { name: "Ny oppgave" })).toBeHidden();
  const skrivefelt = page.getByRole("textbox", { name: "Ny oppgave" });
  await expect(skrivefelt).toHaveAttribute("placeholder", "+ Ny oppgave … skriv med egne ord");

  await page.keyboard.press("n");
  await expect(skrivefelt).toBeFocused();
  await expect(skrivefelt).toHaveValue("");
  await page.keyboard.type("Statistikkprøve");
  await page.keyboard.press("Enter");

  await expect(page).toHaveURL(/\/\?ny=oppgave$/);
  await expect(tekstfelt(page)).toHaveValue("Statistikkprøve");
  await expect(tekstfelt(page)).toBeFocused();
  await expect(skrivefelt).toHaveValue("");
  const liste = await page.getByText("Eksisterende").boundingBox();
  const panel = await page.getByRole("region", { name: "Ny oppgave" }).boundingBox();
  expect(panel!.x).toBeGreaterThan(liste!.x + liste!.width);
  expect(Math.round(panel!.width)).toBe(340);
});

test("«N» i et felt eller med modifikatortast gjør ingenting", async ({ page }) => {
  test.skip(test.info().project.name !== "pc", "Skrivefeltet finnes bare fra lg");
  await start(page);
  await page.keyboard.press("Control+n").catch(() => {});
  await expect(page.getByRole("textbox", { name: "Ny oppgave" })).not.toBeFocused();
  await åpne(page);
  await tekstfelt(page).press("n");
  await expect(tekstfelt(page)).toHaveValue("n");
  await expect(tekstfelt(page)).toBeFocused();
});

test("prioritetsvelgeren: Middels er standard, og piltaster flytter valg og fokus", async ({ page }) => {
  await start(page);
  await åpne(page);
  const knapp = (navn: string) => page.getByRole("group", { name: "Prioritet" }).getByRole("button", { name: navn });
  await expect(knapp("Middels")).toHaveAttribute("aria-pressed", "true");
  await knapp("Middels").focus();
  await page.keyboard.press("ArrowRight");
  await expect(knapp("Høy")).toHaveAttribute("aria-pressed", "true");
  await expect(knapp("Høy")).toBeFocused();
  await expect(knapp("Høy")).toHaveCSS("border-top-width", "2px");
  await expect(knapp("Middels")).toHaveAttribute("aria-pressed", "false");
  await expect(knapp("Middels")).toHaveCSS("border-top-width", "1px");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await expect(knapp("Lav")).toHaveAttribute("aria-pressed", "true");
  await expect(knapp("Lav")).toBeFocused();
  // Valget går rundt, og opp/ned virker som venstre/høyre.
  await page.keyboard.press("ArrowLeft");
  await expect(knapp("Høy")).toHaveAttribute("aria-pressed", "true");
  await expect(knapp("Høy")).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(knapp("Lav")).toHaveAttribute("aria-pressed", "true");
  await expect(knapp("Lav")).toBeFocused();
  // Med Alt/Ctrl/Meta tilhører piltasten nettleseren.
  await page.keyboard.press("Alt+ArrowRight");
  await page.keyboard.press("Control+ArrowRight");
  await expect(knapp("Lav")).toHaveAttribute("aria-pressed", "true");
});

test("fristfeltet har min 2000-01-01 og max 9999-12-31",async ({ page }) => {
  await start(page);
  await åpne(page);
  await expect(page.getByLabel("Frist")).toHaveAttribute("min", "2000-01-01");
  await expect(page.getByLabel("Frist")).toHaveAttribute("max", "9999-12-31");
});

for (const [navn, fyll] of [
  ["halvt utfylt dato", { taster: "01" }],
  ["skrivefeil i året, 0001", { verdi: "0001-11-06" }],
] as const) {
  test(`ugyldig frist (${navn}): feilteksten vises ved fristen, og ingenting lagres`, async ({ page }) => {
    await start(page);
    await åpne(page);
    await tekstfelt(page).fill("Lese kap. 4");
    const frist = page.getByLabel("Frist");
    if ("taster" in fyll) {
      await frist.focus();
      await page.keyboard.type(fyll.taster);
    } else {
      await frist.fill(fyll.verdi);
      await expect(frist).toHaveValue(fyll.verdi);
    }
    await lagreKnapp(page).click();

    await expect(page.getByText("Skriv inn en gyldig dato")).toBeVisible();
    await expect(frist).toHaveAttribute("aria-invalid", "true");
    await expect(frist).toBeFocused();
    await expect(frist).toHaveAccessibleDescription(/Skriv inn en gyldig dato/);
    await expect(page.getByText("Skriv inn hva du skal gjøre")).toBeHidden();
    await expect(page).toHaveURL(/\/\?ny=oppgave$/);
    expect(await lagrede(page)).toEqual([]);
  });
}

test("bare tekst: Middels, resten null, i «Ingen frist», og der etter omlasting", async ({ page }) => {
  await start(page);
  await expect(page.locator("[data-pil]")).toBeVisible();
  await åpne(page);
  await tekstfelt(page).fill("Lese kap. 4");
  await lagreKnapp(page).click();

  await expect(page).toHaveURL(/\/$/);
  await expect(titler(page, "Ingen frist · 1")).toHaveText(["Lese kap. 4"]);
  const [lagret] = await lagrede(page);
  expect(lagret).toMatchObject({
    tekst: "Lese kap. 4",
    frist: null,
    prosjekt: null,
    etikett: null,
    prioritet: "Middels",
    notater: null,
    sammendrag: null,
    skjultForKi: false,
    fullført: null,
  });
  // `createdAt` kommer fra `nå` i butikken (klokka går fra 12:00 i Oslo).
  expect(lagret.createdAt).toMatch(/^2026-11-04T11:0\d:\d\d\.\d{3}Z$/);
  expect(lagret.id).toMatch(/^[0-9a-f-]{36}$/);
  // Fokus tilbake til «+ Ny oppgave».
  if (erMobil(page)) await expect(page.getByRole("link", { name: "Ny oppgave" })).toBeFocused();
  else await expect(page.getByRole("textbox", { name: "Ny oppgave" })).toBeFocused();

  // Tilbakeknappen åpner ikke skjemaet igjen.
  await page.goBack();
  await expect(tekstfelt(page)).toHaveCount(0);

  await page.reload();
  await expect(titler(page, "Ingen frist · 1")).toHaveText(["Lese kap. 4"]);
});

test("alle felt: verdiene lagres trimmet, og oppgaven står i «I dag»", async ({ page }) => {
  await start(page, [oppgave({ id: "a", tekst: "Gammel", prosjekt: "IBE160", fullført: "2026-11-02T10:00:00.000Z" })]);
  await åpne(page);
  await tekstfelt(page).fill("  Levere oblig  ");
  await page.getByLabel("Frist").fill("2026-11-04");
  const prosjekt = page.getByRole("combobox", { name: "Prosjekt" });
  await expect(page.locator(`datalist#${await prosjekt.getAttribute("list")} option`)).toHaveAttribute("value", "IBE160");
  await prosjekt.fill(" IBE160 ");
  const etikett = (navn: string) => page.getByRole("group", { name: "Etikett" }).getByRole("button", { name: navn });
  await etikett("Jobb").click();
  await etikett("Skole").click();
  await expect(etikett("Skole")).toHaveAttribute("aria-pressed", "true");
  await expect(etikett("Jobb")).toHaveAttribute("aria-pressed", "false");
  await page.getByRole("group", { name: "Prioritet" }).getByRole("button", { name: "Høy" }).click();
  await page.getByLabel("Notater").fill("  Husk forsiden  ");
  await lagreKnapp(page).click();

  await expect(page).toHaveURL(/\/$/);
  await expect(titler(page, "I dag · 1")).toHaveText(["Levere oblig"]);
  const lagret = (await lagrede(page)).find((o) => o.id !== "a");
  expect(lagret).toMatchObject({
    tekst: "Levere oblig",
    frist: "2026-11-04",
    prosjekt: "IBE160",
    etikett: "Skole",
    prioritet: "Høy",
    notater: "Husk forsiden",
  });
});

test("etikett: trykk på valgt fjerner den, og tomme valgfrie felt blir null", async ({ page }) => {
  await start(page);
  await åpne(page);
  await tekstfelt(page).fill("Handle");
  const privat = page.getByRole("group", { name: "Etikett" }).getByRole("button", { name: "Privat" });
  await privat.click();
  await expect(privat).toHaveAttribute("aria-pressed", "true");
  await privat.click();
  await expect(privat).toHaveAttribute("aria-pressed", "false");
  await page.getByRole("combobox", { name: "Prosjekt" }).fill("   ");
  await lagreKnapp(page).click();
  await expect(page).toHaveURL(/\/$/);
  expect((await lagrede(page))[0]).toMatchObject({ etikett: null, prosjekt: null, notater: null });
});

test("tom tekst: feilteksten vises, fokus til feltet, og fristen står igjen", async ({ page }) => {
  await start(page);
  await åpne(page);
  await tekstfelt(page).fill("   ");
  await page.getByLabel("Frist").fill("2026-11-06");
  await lagreKnapp(page).click();

  const feil = page.getByText("Skriv inn hva du skal gjøre");
  await expect(feil).toBeVisible();
  await expect(tekstfelt(page)).toHaveAttribute("aria-invalid", "true");
  await expect(tekstfelt(page)).toBeFocused();
  await expect(tekstfelt(page)).toHaveAccessibleDescription(/Skriv inn hva du skal gjøre/);
  await expect(page.getByLabel("Frist")).toHaveValue("2026-11-06");
  await expect(page).toHaveURL(/\/\?ny=oppgave$/);
  expect(await lagrede(page)).toEqual([]);

  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations).toEqual([]);

  await tekstfelt(page).fill("Lese kap. 4");
  await expect(feil).toBeHidden();
  await expect(tekstfelt(page)).not.toHaveAttribute("aria-invalid");
});

test("uendret skjema: Esc lukker uten dialog", async ({ page }) => {
  await start(page);
  await åpne(page);
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/\/$/);
  await expect(forkastDialog(page)).toBeHidden();
  await expect(tekstfelt(page)).toHaveCount(0);
});

test("endret skjema: tilbakepil spør, Avbryt beholder og Forkast lukker", async ({ page }) => {
  await start(page);
  await åpne(page);
  await tekstfelt(page).fill("Noe");
  await page.getByRole("button", { name: "Tilbake" }).click();

  await expect(forkastDialog(page)).toBeVisible();
  await expect(forkastDialog(page).getByRole("button", { name: "Avbryt" })).toBeFocused();
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations).toEqual([]);

  await forkastDialog(page).getByRole("button", { name: "Avbryt" }).click();
  await expect(forkastDialog(page)).toBeHidden();
  await expect(tekstfelt(page)).toHaveValue("Noe");

  // Fokus går tilbake når dialogen har meldt fra at den er lukket. Før det gjør Esc ingenting.
  await expect(page.getByRole("button", { name: "Tilbake" })).toBeFocused();
  // Esc i skjemaet spør også, og Esc i dialogen er Avbryt.
  await tekstfelt(page).press("Escape");
  await expect(forkastDialog(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(forkastDialog(page)).toBeHidden();
  await expect(tekstfelt(page)).toHaveValue("Noe");
  await expect(page).toHaveURL(/\/\?ny=oppgave$/);
  await expect(tekstfelt(page)).toBeFocused();

  await page.getByRole("button", { name: "Tilbake" }).click();
  await forkastDialog(page).getByRole("button", { name: "Forkast" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(tekstfelt(page)).toHaveCount(0);
  expect(await lagrede(page)).toEqual([]);

  // Forkast tømmer utkastet.
  await åpne(page);
  await expect(tekstfelt(page)).toHaveValue("");
});

test("nettleserens tilbake lukker uten dialog, og utkastet står der neste gang", async ({ page }) => {
  await start(page);
  await åpne(page);
  await tekstfelt(page).fill("Halvferdig");
  await page.getByRole("group", { name: "Prioritet" }).getByRole("button", { name: "Lav" }).click();
  await page.goBack();

  await expect(page).toHaveURL(/\/$/);
  await expect(forkastDialog(page)).toBeHidden();
  await expect(tekstfelt(page)).toHaveCount(0);
  expect(await lagrede(page)).toEqual([]);

  await åpne(page);
  await expect(tekstfelt(page)).toHaveValue("Halvferdig");
  await expect(page.getByRole("group", { name: "Prioritet" }).getByRole("button", { name: "Lav" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  // Omlasting tømmer utkastet.
  await page.reload();
  await expect(tekstfelt(page)).toHaveValue("");
});

test("Enter i skrivefeltet starter et nytt utkast med bare teksten", async ({ page }) => {
  test.skip(test.info().project.name !== "pc", "Skrivefeltet finnes bare fra lg");
  await start(page);
  await åpne(page);
  await tekstfelt(page).fill("Gammelt");
  await page.getByLabel("Notater").fill("Notat");
  const skrivefelt = page.getByRole("textbox", { name: "Ny oppgave" });
  await skrivefelt.fill("Nytt");
  await skrivefelt.press("Enter");
  await expect(tekstfelt(page)).toHaveValue("Nytt");
  await expect(tekstfelt(page)).toBeFocused();
  await expect(page.getByLabel("Notater")).toHaveValue("");
});

test("sperret skriving: ingen oppgave, og skjemaet står åpent med innholdet", async ({ page }) => {
  await start(page);
  await åpne(page);
  await tekstfelt(page).fill("Kan ikke lagres");
  // Lesingen feiler når en annen fane skriver: skrivingen sperres resten av økta.
  await page.evaluate((nøkkel) => {
    Storage.prototype.getItem = () => {
      throw new Error("SecurityError");
    };
    window.dispatchEvent(new StorageEvent("storage", { key: nøkkel, storageArea: localStorage }));
  }, NØKKEL);
  await expect(page.getByRole("alert").filter({ hasText: "Nettleseren lar ikke appen lagre." })).toBeVisible();

  await lagreKnapp(page).click();
  await expect(page).toHaveURL(/\/\?ny=oppgave$/);
  await expect(tekstfelt(page)).toHaveValue("Kan ikke lagres");
  // Navngitt oppslag går utenom den overstyrte `getItem`.
  const rå = await page.evaluate((nøkkel) => (localStorage as unknown as Record<string, string>)[nøkkel], NØKKEL);
  expect(JSON.parse(rå).oppgaver).toEqual([]);
});

test("axe: skjemaet åpent", async ({ page }) => {
  await start(page, [oppgave({ id: "a", tekst: "Eksisterende", frist: "2026-11-04" })]);
  await åpne(page);
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations).toEqual([]);
});

test("tom app: pila peker mot «+ Ny oppgave» og er skjult for skjermlesere", async ({ page }) => {
  await start(page);
  const pil = page.locator("[data-pil]");
  await expect(pil).toBeVisible();
  await expect(pil).toHaveAttribute("aria-hidden", "true");
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations).toEqual([]);
});
