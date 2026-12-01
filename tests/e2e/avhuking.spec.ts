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

/** I dag, med alle felt fylt ut. */
const OBLIG = oppgave({
  id: "a",
  tekst: "Levere oblig",
  frist: "2026-11-04",
  prosjekt: "IBE160",
  etikett: "Skole",
  prioritet: "Høy",
  sammendrag: "Oblig 2 i IBE160",
  notater: "Husk forsiden",
});
/** Fredag: Denne uken. */
const LESE = oppgave({ id: "b", tekst: "Lese kapittel 3", frist: "2026-11-06", prioritet: "Lav" });
/** Ingen frist. */
const HANDLE = oppgave({ id: "c", tekst: "Handle mat", createdAt: "2026-11-02T10:00:00.000Z" });
const ALLE = [OBLIG, LESE, HANDLE];

/** Legger dokumentet i lageret én gang og låser klokka før appen starter. */
async function start(page: Page, oppgaver: Oppgave[] = ALLE) {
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

/** Stopper klokka, så animasjonen og snackbaren bare går med `runFor`. */
async function stoppKlokka(page: Page) {
  await page.clock.pauseAt(new Date(Date.parse(ONSDAG) + 60_000));
}

const erMobil = (page: Page) => (page.viewportSize()?.width ?? 0) < 1024;

const ring = (page: Page, tekst: string) => page.getByRole("button", { name: `Huk av: ${tekst}`, exact: true });
const hake = (page: Page, tekst: string) => ring(page, tekst).locator("svg");
const kortlenke = (page: Page, tekst: string) => page.getByRole("link", { name: new RegExp(`^${tekst}`) });
const snackbar = (page: Page) => page.locator("[data-snackbar]");
const melding = (page: Page) => page.getByRole("status").filter({ hasText: "Flyttet til Arkiv" });
const angre = (page: Page) => page.getByRole("button", { name: "Angre", exact: true });
const detalj = (page: Page) => page.getByRole("region", { name: "Oppgave", exact: true });

async function lagrede(page: Page): Promise<Oppgave[]> {
  const rå = await page.evaluate((nøkkel) => localStorage.getItem(nøkkel), NØKKEL);
  return JSON.parse(rå!).oppgaver;
}

async function lagret(page: Page, id: string): Promise<Oppgave> {
  return (await lagrede(page)).find((o) => o.id === id)!;
}

/** Titlene på kortene under en gruppeoverskrift. */
function titler(page: Page, overskrift: string) {
  return page
    .getByRole("heading", { level: 2, name: overskrift })
    .locator("xpath=following-sibling::ul[1]")
    .locator("p.text-task-title");
}

/** Huker av og venter til kortet er borte og snackbaren står. */
async function hukAv(page: Page, tekst: string) {
  await ring(page, tekst).click();
  await expect(kortlenke(page, tekst)).toHaveCount(0);
  await expect(melding(page)).toBeVisible();
}

test("ringen er 20 px synlig, 44 px trykkflate, og heter «Huk av: <tekst>»", async ({ page }) => {
  await start(page);
  const knapp = ring(page, "Levere oblig");
  await expect(knapp).toBeVisible();
  await expect(knapp).not.toHaveAttribute("aria-pressed");
  const flate = await knapp.boundingBox();
  expect(Math.round(flate!.width)).toBe(44);
  expect(Math.round(flate!.height)).toBe(44);
  const synlig = await knapp.locator("[data-ring]").boundingBox();
  expect(Math.round(synlig!.width)).toBe(20);
  expect(Math.round(synlig!.height)).toBe(20);
  await expect(knapp.locator("[data-ring]")).toHaveCSS("border-top-width", "2px");
  // Ringen ligger over den strukne kortlenken: et trykk på den åpner ikke detaljen.
  await knapp.click();
  await expect(page).not.toHaveURL(/\?oppgave=/);
});

test("huk av: ringen fylles, kortet glir ut, bare fullført er satt, og snackbaren vises", async ({ page }) => {
  await start(page);
  await stoppKlokka(page);
  await ring(page, "Levere oblig").click();

  // Fylt med hake mens klokka står, kortet står ennå og dataene er urørt.
  await expect(hake(page, "Levere oblig")).toBeVisible();
  await expect(kortlenke(page, "Levere oblig")).toBeVisible();
  expect((await lagret(page, "a")).fullført).toBeNull();
  await expect(snackbar(page)).not.toContainText("Angre");

  await page.clock.runFor(300);
  await page.clock.runFor(200);
  await expect(kortlenke(page, "Levere oblig")).toHaveCount(0);
  await page.clock.runFor(100);
  await expect(melding(page)).toHaveText("Flyttet til Arkiv");
  await expect(angre(page)).toBeVisible();

  // Bare `fullført` er endret, med tidsstempel fra klokka.
  const a = await lagret(page, "a");
  expect(a).toEqual({ ...OBLIG, fullført: a.fullført });
  expect(Date.parse(a.fullført!)).toBe(Date.parse(ONSDAG) + 60_500);
  const dokument = JSON.parse((await page.evaluate((n) => localStorage.getItem(n), NØKKEL))!);
  expect(dokument.økter).toEqual([]);
  expect(await lagret(page, "b")).toEqual(LESE);

  // I ingen smart liste.
  await expect(page.getByRole("heading", { level: 2, name: /^I dag · 0$/ })).toBeVisible();
  await expect(page.getByText("Levere oblig")).toHaveCount(0);

  // Snackbaren står i innholdsflaten, over FAB-en under `lg` og ikke over sidemenyen.
  const pille = await snackbar(page).boundingBox();
  if (erMobil(page)) {
    const fab = await page.getByRole("link", { name: "Ny oppgave" }).boundingBox();
    expect(pille!.y + pille!.height).toBeLessThanOrEqual(fab!.y);
  } else {
    const meny = await page.getByRole("navigation", { name: "Hovedmeny" }).first().boundingBox();
    expect(pille!.x).toBeGreaterThan(meny!.x + meny!.width);
  }
});

test("redusert bevegelse: kortet forsvinner straks og snackbaren vises", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await start(page);
  await stoppKlokka(page);
  await ring(page, "Levere oblig").click();
  await expect(kortlenke(page, "Levere oblig")).toHaveCount(0);
  expect((await lagret(page, "a")).fullført).not.toBeNull();
  await expect(angre(page)).toBeVisible();
  await page.clock.runFor(100);
  await expect(melding(page)).toBeVisible();
});

test("angre: fullført: null, tilbake i riktig liste, snackbaren borte og fokus på kortet", async ({ page }) => {
  await start(page);
  await hukAv(page, "Levere oblig");
  await angre(page).click();
  await expect(snackbar(page)).not.toBeVisible();
  await expect(melding(page)).toHaveCount(0);
  expect(await lagret(page, "a")).toEqual(OBLIG);
  await expect(titler(page, "I dag · 1")).toHaveText(["Levere oblig"]);
  await expect(kortlenke(page, "Levere oblig")).toBeFocused();
});

test("angre med tastatur: Angre nås med Tab, og Enter angrer", async ({ page }) => {
  await start(page);
  await ring(page, "Levere oblig").focus();
  await page.keyboard.press("Enter");
  await expect(melding(page)).toBeVisible();
  await expect(ring(page, "Lese kapittel 3")).toBeFocused();
  for (let i = 0; i < 30 && !(await angre(page).evaluate((el) => el === document.activeElement)); i++) {
    await page.keyboard.press("Tab");
  }
  await expect(angre(page)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(kortlenke(page, "Levere oblig")).toBeFocused();
  expect((await lagret(page, "a")).fullført).toBeNull();
});

test("tiden går: snackbaren forsvinner etter 5 s, og oppgaven er fortsatt fullført", async ({ page }) => {
  await start(page);
  await stoppKlokka(page);
  await ring(page, "Levere oblig").click();
  await page.clock.runFor(600);
  await expect(melding(page)).toBeVisible();
  await page.clock.runFor(4_500);
  await expect(angre(page)).toBeVisible();
  await page.clock.runFor(600);
  await expect(angre(page)).toHaveCount(0);
  await expect(melding(page)).toHaveCount(0);
  expect((await lagret(page, "a")).fullført).not.toBeNull();
  await expect(kortlenke(page, "Levere oblig")).toHaveCount(0);
});

test("pause: fokus på Angre holder snackbaren til fokus går bort", async ({ page }) => {
  await start(page);
  await stoppKlokka(page);
  await ring(page, "Levere oblig").click();
  await page.clock.runFor(600);
  await angre(page).focus();
  await page.clock.runFor(20_000);
  await expect(angre(page)).toBeVisible();
  await ring(page, "Handle mat").focus();
  await page.clock.runFor(5_200);
  await expect(angre(page)).toHaveCount(0);
});

test("pause: pekeren over Angre holder snackbaren til den går bort", async ({ page }) => {
  test.skip(erMobil(page), "Peker over gjelder PC");
  await start(page);
  await stoppKlokka(page);
  await ring(page, "Levere oblig").click();
  await page.clock.runFor(600);
  await angre(page).hover();
  await page.clock.runFor(20_000);
  await expect(angre(page)).toBeVisible();
  await page.mouse.move(5, 5);
  await page.clock.runFor(5_200);
  await expect(angre(page)).toHaveCount(0);
});

test("to på rad: snackbaren gjelder B, teksten annonseres på nytt, og Angre gjenoppretter bare B", async ({
  page,
}) => {
  await start(page);
  // Live-regionen står alltid rett etter `main`, også uten snackbar.
  const region = page.locator("main + div [role=status]");
  await expect(region).toHaveCount(1);
  await expect(region).toHaveText("");

  await stoppKlokka(page);
  await ring(page, "Levere oblig").click();
  await page.clock.runFor(600);
  await expect(region).toHaveText("Flyttet til Arkiv");
  // *Angre* ligger utenfor regionen.
  await expect(region.getByRole("button")).toHaveCount(0);

  await ring(page, "Handle mat").click();
  await page.clock.runFor(500);
  // Tømt før den nye teksten settes.
  await expect(region).toHaveText("");
  await page.clock.runFor(100);
  await expect(region).toHaveText("Flyttet til Arkiv");
  await expect(angre(page)).toHaveCount(1);

  // Ny snackbar starter tiden på nytt.
  await page.clock.runFor(4_600);
  await expect(angre(page)).toBeVisible();

  await angre(page).click();
  expect((await lagret(page, "c")).fullført).toBeNull();
  expect((await lagret(page, "a")).fullført).not.toBeNull();
  await expect(kortlenke(page, "Handle mat")).toBeFocused();
  await expect(kortlenke(page, "Levere oblig")).toHaveCount(0);
});

test("fra detaljen: Fullfør lukker detaljen, huker av og viser snackbaren", async ({ page }) => {
  await start(page);
  await kortlenke(page, "Levere oblig").click();
  await expect(detalj(page)).toBeVisible();
  await detalj(page).getByRole("button", { name: "Fullfør" }).click();
  await expect(detalj(page)).toHaveCount(0);
  await expect(page).not.toHaveURL(/\?oppgave=/);
  await expect(melding(page)).toBeVisible();
  expect((await lagret(page, "a")).fullført).not.toBeNull();
  await expect(kortlenke(page, "Levere oblig")).toHaveCount(0);
  // Kortet finnes ikke lenger: fokus på skrivefeltet (PC) eller FAB-en (mobil).
  if (erMobil(page)) await expect(page.getByRole("link", { name: "Ny oppgave" })).toBeFocused();
  else await expect(page.getByRole("textbox", { name: "Ny oppgave" })).toBeFocused();

  // Angre fra snackbaren etter detaljen.
  await angre(page).click();
  await expect(kortlenke(page, "Levere oblig")).toBeFocused();
});

test("PC: oppgaven i detaljpanelet huket av i lista lukker detaljen", async ({ page }) => {
  test.skip(erMobil(page), "Panelet finnes fra lg");
  await start(page);
  await kortlenke(page, "Levere oblig").click();
  await expect(detalj(page)).toBeVisible();
  await ring(page, "Levere oblig").click();
  await expect(detalj(page)).toHaveCount(0);
  await expect(page).not.toHaveURL(/\?oppgave=/);
  expect((await lagret(page, "a")).fullført).not.toBeNull();
  await expect(melding(page)).toBeVisible();
  // Fokus på neste ring, ikke tilbake til skrivefeltet når detaljen lukkes.
  await expect(ring(page, "Lese kapittel 3")).toBeFocused();
});

test("fokus etter avhuking: neste kort, ellers forrige, ellers skrivefelt eller FAB", async ({ page }) => {
  await start(page);
  await ring(page, "Levere oblig").focus();
  await page.keyboard.press("Enter");
  await expect(ring(page, "Lese kapittel 3")).toBeFocused();

  // Siste kort: forrige.
  await ring(page, "Handle mat").focus();
  await page.keyboard.press("Space");
  await expect(kortlenke(page, "Handle mat")).toHaveCount(0);
  await expect(ring(page, "Lese kapittel 3")).toBeFocused();

  // Eneste kort: skrivefeltet (fra lg) eller FAB-en.
  await page.keyboard.press("Enter");
  await expect(kortlenke(page, "Lese kapittel 3")).toHaveCount(0);
  if (erMobil(page)) await expect(page.getByRole("link", { name: "Ny oppgave" })).toBeFocused();
  else await expect(page.getByRole("textbox", { name: "Ny oppgave" })).toBeFocused();
});

test("fokus etter avhuking hopper over en ring som fortsatt animeres (to avhukinger innen 500 ms)", async ({
  page,
}) => {
  await start(page);
  await stoppKlokka(page);
  // A med tastaturet: fokus står på ringen til A mens den animeres.
  await ring(page, "Levere oblig").focus();
  await page.keyboard.press("Enter");
  await page.clock.runFor(100);
  // B mens A animeres, uten å flytte fokus (et klikk med musen ville flyttet det).
  await ring(page, "Lese kapittel 3").dispatchEvent("click");
  await expect(ring(page, "Levere oblig")).toBeFocused();

  // A er ferdig (300 + 200 ms) mens B fortsatt animeres: fokus hopper over B til C.
  await page.clock.runFor(450);
  await expect(kortlenke(page, "Levere oblig")).toHaveCount(0);
  await expect(kortlenke(page, "Lese kapittel 3")).toHaveCount(1);
  await expect(ring(page, "Handle mat")).toBeFocused();

  // B blir også ferdig, og fokus blir stående på C.
  await page.clock.runFor(200);
  await expect(kortlenke(page, "Lese kapittel 3")).toHaveCount(0);
  await expect(ring(page, "Handle mat")).toBeFocused();
  expect((await lagret(page, "a")).fullført).not.toBeNull();
  expect((await lagret(page, "b")).fullført).not.toBeNull();
});

test("ny sortering under animasjon: ringen blinker ikke tom, og fullfør kjører én gang", async ({ page }) => {
  await start(page);
  await stoppKlokka(page);
  await ring(page, "Levere oblig").click();
  await expect(hake(page, "Levere oblig")).toBeVisible();
  const sorter = page.getByRole("button", { name: /^Sortering:/ });
  await sorter.click();
  await page.getByRole("menuitemradio", { name: "Prioritet" }).click();
  await expect(sorter).toHaveAccessibleName("Sortering: Prioritet");
  // Kortet er montert på nytt i den flate lista, og ringen står fortsatt fylt.
  await expect(hake(page, "Levere oblig")).toBeVisible();

  await page.clock.runFor(600);
  await expect(kortlenke(page, "Levere oblig")).toHaveCount(0);
  await expect(melding(page)).toBeVisible();
  const stempel = (await lagret(page, "a")).fullført;
  expect(stempel).not.toBeNull();
  await page.clock.runFor(1_000);
  expect((await lagret(page, "a")).fullført).toBe(stempel);
});

test("dobbeltklikk: to trykk på samme ring under animasjonen gir én avhuking", async ({ page }) => {
  await start(page);
  await page.evaluate((nøkkel) => {
    const vindu = window as unknown as { __skrivinger: number };
    vindu.__skrivinger = 0;
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (this: Storage, ...args: [string, string]) {
      if (this === localStorage && args[0] === nøkkel) vindu.__skrivinger++;
      return original.apply(this, args);
    };
  }, NØKKEL);
  await stoppKlokka(page);
  await ring(page, "Levere oblig").click();
  await page.clock.runFor(150);
  await ring(page, "Levere oblig").click();
  await page.clock.runFor(1_000);
  await expect(kortlenke(page, "Levere oblig")).toHaveCount(0);
  expect(await page.evaluate(() => (window as unknown as { __skrivinger: number }).__skrivinger)).toBe(1);
  await expect(angre(page)).toHaveCount(1);
});

test("bort under animasjon: fullfør kjører likevel, og snackbaren følger med", async ({ page }) => {
  await start(page);
  await stoppKlokka(page);
  await ring(page, "Levere oblig").click();
  await page.getByRole("link", { name: "Arkiv" }).click();
  await expect(page).toHaveURL(/\/arkiv$/);
  await page.clock.runFor(600);
  await expect.poll(async () => (await lagret(page, "a")).fullført).not.toBeNull();
  await expect(melding(page)).toBeVisible();
  // Angre på en annen side gjenoppretter uten kort å fokusere: fokus på `main`.
  await angre(page).click();
  expect((await lagret(page, "a")).fullført).toBeNull();
  await expect(page.locator("main")).toBeFocused();
});

/** Lesingen feiler etter en skriving i en annen fane: skrivingen sperres. */
async function sperrSkriving(page: Page) {
  await page.evaluate((nøkkel) => {
    Storage.prototype.getItem = () => {
      throw new Error("SecurityError");
    };
    window.dispatchEvent(new StorageEvent("storage", { key: nøkkel, storageArea: localStorage }));
  }, NØKKEL);
  await expect(page.getByRole("alert").filter({ hasText: "Nettleseren lar ikke appen lagre." })).toBeVisible();
}

test("sperret under animasjonen: kortet og lenken står igjen, ingen snackbar", async ({ page }) => {
  await start(page);
  await stoppKlokka(page);
  await ring(page, "Levere oblig").click();
  await expect(hake(page, "Levere oblig")).toBeVisible();
  await sperrSkriving(page);
  await page.clock.runFor(600);
  await expect(kortlenke(page, "Levere oblig")).toBeVisible();
  await expect(ring(page, "Levere oblig")).toBeVisible();
  await expect(hake(page, "Levere oblig")).toHaveCount(0);
  await expect(angre(page)).toHaveCount(0);
  // Fokus er ikke flyttet, siden ingenting ble huket av.
  await expect(ring(page, "Lese kapittel 3")).not.toBeFocused();
});

test("sperret skriving: Fullfør i detaljen lar detaljen stå, uten snackbar", async ({ page }) => {
  await start(page);
  await kortlenke(page, "Levere oblig").click();
  await expect(detalj(page)).toBeVisible();
  await sperrSkriving(page);
  await detalj(page).getByRole("button", { name: "Fullfør" }).click();
  await expect(detalj(page)).toBeVisible();
  await expect(page).toHaveURL(/\?oppgave=a$/);
  await expect(angre(page)).toHaveCount(0);
});

test("detaljen for en alt fullført oppgave står åpen, uten Fullfør", async ({ page }) => {
  await start(page, [{ ...OBLIG, fullført: "2026-11-03T10:00:00.000Z" }, LESE]);
  await page.goto("/?oppgave=a");
  await expect(detalj(page).getByRole("heading", { level: 1 })).toHaveText("Levere oblig");
  await expect(page).toHaveURL(/\?oppgave=a$/);
  await expect(detalj(page).getByRole("button", { name: "Fullfør" })).toHaveCount(0);
  await expect(detalj(page).getByRole("button", { name: "Endre" })).toBeVisible();
});

test("PC: Angre med mus, så ny avhuking: den nye snackbaren går ut på tid", async ({ page }) => {
  test.skip(erMobil(page), "Peker gjelder PC");
  await start(page);
  await stoppKlokka(page);
  await ring(page, "Levere oblig").click();
  await page.clock.runFor(600);
  await angre(page).click();
  await expect(angre(page)).toHaveCount(0);
  await ring(page, "Handle mat").click();
  await page.clock.runFor(600);
  await expect(angre(page)).toBeVisible();
  // Pausen fra pekeren over den forrige *Angre* er nullstilt.
  await page.clock.runFor(5_700);
  await expect(angre(page)).toHaveCount(0);
});

test("sperret skriving: ingen animasjon, ingenting endres og ingen snackbar", async ({ page }) => {
  await start(page);
  await page.evaluate((nøkkel) => {
    Storage.prototype.getItem = () => {
      throw new Error("SecurityError");
    };
    window.dispatchEvent(new StorageEvent("storage", { key: nøkkel, storageArea: localStorage }));
  }, NØKKEL);
  await expect(page.getByRole("alert").filter({ hasText: "Nettleseren lar ikke appen lagre." })).toBeVisible();

  await ring(page, "Levere oblig").click();
  await expect(hake(page, "Levere oblig")).toHaveCount(0);
  await page.clock.runFor(1_000);
  await expect(kortlenke(page, "Levere oblig")).toBeVisible();
  await expect(angre(page)).toHaveCount(0);
  const rå = await page.evaluate((nøkkel) => (localStorage as unknown as Record<string, string>)[nøkkel], NØKKEL);
  expect(JSON.parse(rå).oppgaver).toEqual(ALLE);
});

test("etter omlasting: den avhukede oppgaven er fortsatt borte fra lista", async ({ page }) => {
  await start(page);
  await hukAv(page, "Levere oblig");
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: /^Hei/ })).toBeVisible();
  await expect(kortlenke(page, "Handle mat")).toBeVisible();
  await expect(kortlenke(page, "Levere oblig")).toHaveCount(0);
  await expect(angre(page)).toHaveCount(0);
});

for (const modus of ["light", "dark"] as const) {
  test(`axe med snackbaren synlig i ${modus === "light" ? "lys" : "mørk"} modus`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: modus });
    await start(page);
    // Klokka står, så snackbaren (5 s) ikke rekker å forsvinne før fokus
    // settes på Angre når maskinen er travel (hel e2e-kjøring).
    await stoppKlokka(page);
    await ring(page, "Levere oblig").click();
    await page.clock.runFor(600);
    await expect(kortlenke(page, "Levere oblig")).toHaveCount(0);
    await expect(melding(page)).toBeVisible();
    // Fokus på Angre holder snackbaren mens axe kjører. Axe bruker tidtakere,
    // så klokka må gå igjen før analysen.
    await angre(page).focus();
    await page.clock.resume();
    const axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations).toEqual([]);
  });
}
