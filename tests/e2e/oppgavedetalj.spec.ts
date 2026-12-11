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

/** Fredag i samme uke, med alle felt fylt ut. */
const OBLIG = oppgave({
  id: "a",
  tekst: "Levere oblig",
  frist: "2026-11-06",
  prosjekt: "IBE160",
  etikett: "Skole",
  prioritet: "Høy",
  sammendrag: "Oblig 2 i IBE160",
  notater: "Husk forsiden",
  skjultForKi: true,
});
/** Bare tekst: alle valgfrie felt tomme. */
const HANDLE = oppgave({ id: "b", tekst: "Handle mat", createdAt: "2026-11-02T10:00:00.000Z" });

/** Legger dokumentet i lageret én gang og låser klokka før appen starter. */
async function start(page: Page, oppgaver: Oppgave[] = [OBLIG, HANDLE], sti = "/") {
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
  await page.goto(sti);
}

async function startPåLista(page: Page, oppgaver?: Oppgave[]) {
  await start(page, oppgaver);
  await expect(page.getByRole("heading", { level: 1, name: /^Hei/ })).toBeVisible();
}

const erMobil = (page: Page) => (page.viewportSize()?.width ?? 0) < 1024;

const kortlenke = (page: Page, tekst: string) => page.getByRole("link", { name: new RegExp(`^${tekst}`) });
/** Hele kortet (`li`) rundt lenken. */
const kort = (page: Page, tekst: string) => page.getByRole("listitem").filter({ has: kortlenke(page, tekst) });
const detalj = (page: Page) => page.getByRole("region", { name: "Oppgave", exact: true });
const detaljtittel = (page: Page) => detalj(page).getByRole("heading", { level: 1 });
const tekstfelt = (page: Page) => page.getByRole("textbox", { name: "Oppgave", exact: true });
const fristfelt = (page: Page) => detalj(page).getByLabel("Frist");
const lagreKnapp = (page: Page) => page.getByRole("button", { name: "Lagre" });
const endreKnapp = (page: Page) => page.getByRole("button", { name: "Endre", exact: true });
const tilbake = (page: Page) => page.getByRole("button", { name: "Tilbake" });
const forkastDialog = (page: Page) => page.getByRole("dialog", { name: "Forkaste endringene?" });

/** Trykker på kortet utenfor tittelen og ringen, så hele kortet er prøvd som trykkflate. */
async function åpne(page: Page, tekst: string) {
  // Nede til høyre: oppe til venstre står avkrysningsringen (2.2).
  const boks = await kort(page, tekst).boundingBox();
  await kort(page, tekst).click({ position: { x: boks!.width - 12, y: boks!.height - 6 } });
  await expect(page).toHaveURL(/\/\?oppgave=/);
  await expect(detaljtittel(page)).toHaveText(tekst);
  await expect(detaljtittel(page)).toBeFocused();
}

/** Verdien til et felt i detaljen (`<dt>` → `<dd>`). */
function verdi(page: Page, navn: string) {
  return detalj(page).locator("dt", { hasText: new RegExp(`^${navn}$`) }).locator("xpath=following-sibling::dd[1]");
}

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

test("mobil: trykk på kortet gir detaljen som egen side, og tilbakepil gir lista med fokus på kortet", async ({
  page,
}) => {
  test.skip(test.info().project.name !== "mobil", "Gjelder under lg");
  await startPåLista(page);
  await åpne(page, "Levere oblig");
  await expect(page).toHaveURL(/\/\?oppgave=a$/);
  await expect(page).toHaveTitle("Oppgave – dueNext");
  await expect(tilbake(page)).toBeVisible();
  await expect(page.getByRole("heading", { name: /^Hei/ })).toBeHidden();
  await expect(kortlenke(page, "Handle mat")).toBeHidden();
  await expect(page.getByRole("link", { name: "Ny oppgave" })).toHaveCount(0);

  await tilbake(page).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(detalj(page)).toHaveCount(0);
  await expect(kortlenke(page, "Levere oblig")).toBeFocused();
  await expect(page).toHaveTitle("Oppgaver – dueNext");

  // Lukking gikk tilbake i historikken: tilbake åpner ikke detaljen igjen.
  await page.goBack();
  await expect(page).not.toHaveURL(/\?oppgave=/);
  await expect(detalj(page)).toHaveCount(0);
});

test("PC: Enter på kortet gir panelet til høyre, lista står, og valgt kort har aria-current", async ({ page }) => {
  test.skip(test.info().project.name !== "pc", "Gjelder fra lg");
  await startPåLista(page);
  // Tab fra skrivefeltet når kortene, og fokusringen står på kortet.
  await page.getByRole("textbox", { name: "Ny oppgave" }).focus();
  const lenke = kortlenke(page, "Levere oblig");
  for (let i = 0; i < 20 && !(await lenke.evaluate((el) => el === document.activeElement)); i++) {
    await page.keyboard.press("Tab");
  }
  await expect(lenke).toBeFocused();
  await expect(kort(page, "Levere oblig").locator("[data-kort]")).toHaveCSS("outline-style", "solid");
  await page.keyboard.press("Enter");

  await expect(page).toHaveURL(/\/\?oppgave=a$/);
  await expect(detaljtittel(page)).toBeFocused();
  await expect(kortlenke(page, "Handle mat")).toBeVisible();
  await expect(lenke).toHaveAttribute("aria-current", "true");
  await expect(kortlenke(page, "Handle mat")).not.toHaveAttribute("aria-current");
  const liste = await kort(page, "Handle mat").boundingBox();
  const panel = await detalj(page).boundingBox();
  expect(panel!.x).toBeGreaterThan(liste!.x + liste!.width);
  expect(Math.round(panel!.width)).toBe(340);

  // Esc lukker detaljen, og fokus går tilbake til kortet.
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/\/$/);
  await expect(detalj(page)).toHaveCount(0);
  await expect(lenke).toBeFocused();

  await page.goBack();
  await expect(page).not.toHaveURL(/\?oppgave=/);
  await expect(detalj(page)).toHaveCount(0);
});

test("PC: Enter i skrivefeltet fra detaljen, Lagre, så tilbake åpner ikke den gamle detaljen", async ({ page }) => {
  test.skip(test.info().project.name !== "pc", "Skrivefeltet finnes bare fra lg");
  await startPåLista(page);
  await åpne(page, "Levere oblig");
  const skrivefelt = page.getByRole("textbox", { name: "Ny oppgave" });
  await skrivefelt.fill("Ny ting");
  await skrivefelt.press("Enter");
  await expect(page).toHaveURL(/\/\?ny=oppgave$/);
  await lagreKnapp(page).click();
  await expect(page).toHaveURL(/\/$/);

  await page.goBack();
  await expect(page).not.toHaveURL(/\?oppgave=/);
  await expect(detalj(page)).toHaveCount(0);
});

test("?ny=oppgave vinner over ?oppgave=", async ({ page }) => {
  await start(page, [OBLIG], "/?ny=oppgave&oppgave=a");
  await expect(page.getByRole("heading", { level: 1, name: "Ny oppgave" })).toBeVisible({ timeout: 15_000 });
  await expect(page).toHaveTitle("Ny oppgave – dueNext");
  await expect(tekstfelt(page)).toHaveValue("");
  await expect(detalj(page)).toHaveCount(0);
});

test("detaljen viser alle feltene, låsen og «✦» ved sammendraget", async ({ page }) => {
  await startPåLista(page);
  // Låsen er en del av lenkenavnet på kortet.
  await expect(page.getByRole("link", { name: "Levere oblig Skjult for KI" })).toHaveCount(1);
  await åpne(page, "Levere oblig");
  await expect(verdi(page, "Frist")).toHaveText("Fredag 6. nov");
  await expect(verdi(page, "Prosjekt")).toHaveText("IBE160");
  await expect(verdi(page, "Etikett")).toHaveText("Skole");
  await expect(verdi(page, "Prioritet")).toHaveText("Høy");
  await expect(verdi(page, "Sammendrag")).toHaveText("✦ Oblig 2 i IBE160");
  await expect(verdi(page, "Notater")).toHaveText("Husk forsiden");
  await expect(detalj(page).getByText("Skjult for KI")).toBeVisible();
  // Fullfør (2.2), Slett (2.4) og «+ Legg til økt» (6.1), men ingen KI-boks.
  await expect(detalj(page).getByRole("button")).toHaveText(["Tilbake", "Endre", "Fullfør", "Slett", "+ Legg til økt"]);
  // 1c: «Tilbake» står som synlig tekst, og Fullfør er en sekundærknapp som Endre, ikke primær.
  await expect(detalj(page).getByRole("button", { name: "Tilbake", exact: true })).toHaveText("Tilbake");
  await expect(detalj(page).getByRole("button", { name: "Tilbake", exact: true })).toBeVisible();
  const fullførKnapp = detalj(page).getByRole("button", { name: "Fullfør", exact: true });
  await expect(fullførKnapp).not.toContainClass("bg-accent");
  await expect(fullførKnapp).toContainClass("border-border-input bg-surface-raised");
});

test("1c: en fullført oppgave har «Tilbake», men ingen Fullfør", async ({ page }) => {
  const ferdig = oppgave({ id: "f", tekst: "Statistikkprøve", fullført: "2026-11-03T10:00:00.000Z" });
  await start(page, [ferdig], "/?oppgave=f");
  await expect(detaljtittel(page)).toHaveText("Statistikkprøve");
  await expect(tilbake(page)).toHaveText("Tilbake");
  await expect(tilbake(page)).toBeVisible();
  await expect(detalj(page).getByRole("button", { name: "Fullfør", exact: true })).toHaveCount(0);
});

test("1c: lang tittel brytes, og «Tilbake» og Endre står innenfor skjermen", async ({ page }) => {
  const lang = oppgave({
    id: "l",
    tekst: "Lese kapittel fire og fem i statistikkboka og lage sammendrag før kollokviet på torsdag",
  });
  await start(page, [lang], "/?oppgave=l");
  await expect(detaljtittel(page)).toHaveText(lang.tekst);
  // Innenfor detaljen: på PC er den et panel, ikke hele skjermen.
  const flate = (await detalj(page).boundingBox())!;
  for (const knapp of [tilbake(page), endreKnapp(page)]) {
    await expect(knapp).toBeVisible();
    const boks = (await knapp.boundingBox())!;
    expect(boks.x).toBeGreaterThanOrEqual(flate.x);
    expect(boks.x + boks.width).toBeLessThanOrEqual(flate.x + flate.width);
  }
  await expect(tilbake(page)).toHaveText("Tilbake");
  // Tittelen brytes over flere linjer i stedet for å skyve knappene ut.
  const tittel = (await detaljtittel(page).boundingBox())!;
  const knapphøyde = (await tilbake(page).boundingBox())!.height;
  // Trykkflaten er minst 44 px (felles klasse TILBAKE).
  expect(knapphøyde).toBeGreaterThanOrEqual(44);
  expect(tittel.height).toBeGreaterThan(knapphøyde);
});

test("tomme felt vises som «–» med «ingen» for skjermlesere", async ({ page }) => {
  await startPåLista(page);
  await åpne(page, "Handle mat");
  for (const navn of ["Frist", "Prosjekt", "Etikett", "Sammendrag", "Notater"]) {
    await expect(verdi(page, navn)).toHaveText("–ingen");
    await expect(verdi(page, navn).locator(".sr-only")).toHaveText("ingen");
  }
  await expect(verdi(page, "Prioritet")).toHaveText("Middels");
  await expect(detalj(page).getByText("Skjult for KI")).toHaveCount(0);
});

test("ukjent id gir lista uten detalj og uten feilmelding", async ({ page }) => {
  await start(page, [OBLIG], "/?oppgave=finnes-ikke");
  await expect(page).toHaveURL(/\/$/, { timeout: 15_000 });
  await expect(page.getByRole("heading", { level: 1, name: /^Hei/ })).toBeVisible();
  await expect(kortlenke(page, "Levere oblig")).toBeVisible();
  await expect(detalj(page)).toHaveCount(0);
});

test("oppgaven slettes i en annen fane: lista uten detalj", async ({ page }) => {
  await startPåLista(page);
  await åpne(page, "Levere oblig");
  await page.evaluate((nøkkel) => {
    const dokument = JSON.parse(localStorage.getItem(nøkkel)!);
    dokument.oppgaver = dokument.oppgaver.filter((o: { id: string }) => o.id !== "a");
    localStorage.setItem(nøkkel, JSON.stringify(dokument));
    window.dispatchEvent(new StorageEvent("storage", { key: nøkkel, storageArea: localStorage }));
  }, NØKKEL);
  await expect(page).toHaveURL(/\/$/);
  await expect(detalj(page)).toHaveCount(0);
  await expect(kortlenke(page, "Handle mat")).toBeVisible();
});

test("direkte lenke: tilbakepil gir lista", async ({ page }) => {
  await start(page, [OBLIG], "/?oppgave=a");
  // Første lasting av adressen kan ta tid mens dev-serveren kompilerer.
  await expect(detaljtittel(page)).toHaveText("Levere oblig", { timeout: 15_000 });
  await expect(page).toHaveTitle("Oppgave – dueNext");
  await tilbake(page).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(detalj(page)).toHaveCount(0);
  await expect(kortlenke(page, "Levere oblig")).toBeFocused();
});

test("Endre: alle felt utfylt, endret prosjekt lagres, createdAt står, og endringen er der etter omlasting", async ({
  page,
}) => {
  await startPåLista(page);
  await åpne(page, "Levere oblig");
  await endreKnapp(page).click();

  await expect(page.getByRole("heading", { level: 1, name: "Endre oppgave" })).toBeVisible();
  await expect(tekstfelt(page)).toBeFocused();
  await expect(tekstfelt(page)).toHaveValue("Levere oblig");
  await expect(fristfelt(page)).toHaveValue("2026-11-06");
  await expect(page.getByRole("combobox", { name: "Prosjekt" })).toHaveValue("IBE160");
  const etikett = page.getByRole("group", { name: "Etikett" });
  await expect(etikett.getByRole("button", { name: "Skole" })).toHaveAttribute("aria-pressed", "true");
  const prioritet = page.getByRole("group", { name: "Prioritet" });
  await expect(prioritet.getByRole("button", { name: "Høy" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("textbox", { name: "Sammendrag" })).toHaveValue("Oblig 2 i IBE160");
  await expect(page.getByLabel("Notater")).toHaveValue("Husk forsiden");
  await expect(page.getByText("Bare oppgaveteksten er påkrevd. Resten kan stå tomt.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Hendelse" })).toHaveCount(0);
  await expect(page).toHaveURL(/\/\?oppgave=a$/);

  await page.getByRole("combobox", { name: "Prosjekt" }).fill(" Statistikk ");
  await page.getByRole("textbox", { name: "Sammendrag" }).fill("Eget sammendrag");
  await lagreKnapp(page).click();

  await expect(detaljtittel(page)).toHaveText("Levere oblig");
  await expect(verdi(page, "Prosjekt")).toHaveText("Statistikk");
  await expect(verdi(page, "Sammendrag")).toHaveText("✦ Eget sammendrag");
  const lagret = (await lagrede(page)).find((o) => o.id === "a");
  expect(lagret).toEqual({ ...OBLIG, prosjekt: "Statistikk", sammendrag: "Eget sammendrag" });

  await page.reload();
  await expect(detaljtittel(page)).toHaveText("Levere oblig");
  await expect(verdi(page, "Prosjekt")).toHaveText("Statistikk");
});

test("ny frist: fra fredag til i dag, og oppgaven står straks i «I dag»", async ({ page }) => {
  await startPåLista(page);
  await expect(titler(page, "Denne uken · 1")).toHaveText(["Levere oblig Skjult for KI"]);
  await åpne(page, "Levere oblig");
  await endreKnapp(page).click();
  await fristfelt(page).fill("2026-11-04");
  await lagreKnapp(page).click();
  await expect(verdi(page, "Frist")).toHaveText("Onsdag 4. nov");
  if (erMobil(page)) await tilbake(page).click();
  await expect(titler(page, "I dag · 1")).toHaveText(["Levere oblig Skjult for KI"]);

  // Omlasting: endringen står, og oppgaven er i riktig liste.
  await page.goto("/");
  await expect(titler(page, "I dag · 1")).toHaveText(["Levere oblig Skjult for KI"]);
});

test("fjern frist: frist null, og oppgaven i «Ingen frist»", async ({ page }) => {
  await startPåLista(page);
  await åpne(page, "Levere oblig");
  await endreKnapp(page).click();
  await fristfelt(page).fill("");
  await lagreKnapp(page).click();
  await expect(verdi(page, "Frist")).toHaveText("–ingen");
  expect((await lagrede(page)).find((o) => o.id === "a")!.frist).toBeNull();
  if (erMobil(page)) await tilbake(page).click();
  await expect(titler(page, "Ingen frist · 2")).toHaveText(["Levere oblig Skjult for KI", "Handle mat"]);
});

test("tom tekst: feilteksten vises, og ingenting lagres", async ({ page }) => {
  await startPåLista(page);
  await åpne(page, "Levere oblig");
  await endreKnapp(page).click();
  await tekstfelt(page).fill("  ");
  await lagreKnapp(page).click();
  await expect(page.getByText("Skriv inn hva du skal gjøre")).toBeVisible();
  await expect(tekstfelt(page)).toHaveAttribute("aria-invalid", "true");
  await expect(tekstfelt(page)).toBeFocused();
  expect(await lagrede(page)).toEqual([OBLIG, HANDLE]);
});

test("ugyldig frist: «Skriv inn en gyldig dato», og ingenting lagres", async ({ page }) => {
  await startPåLista(page);
  await åpne(page, "Handle mat");
  await endreKnapp(page).click();
  await fristfelt(page).focus();
  await page.keyboard.type("01");
  await lagreKnapp(page).click();
  await expect(page.getByText("Skriv inn en gyldig dato")).toBeVisible();
  expect(await lagrede(page)).toEqual([OBLIG, HANDLE]);
});

test("lagret frist før 2000-01-01: står i Forfalt, Lagre uten endring gir feilen, og tømt frist lagres", async ({ page }) => {
  const GAMMEL = oppgave({ id: "c", tekst: "Gammel frist", frist: "0001-11-06" });
  await startPåLista(page, [OBLIG, HANDLE, GAMMEL]);
  await expect(titler(page, "Forfalt · 1")).toHaveText(["Gammel frist"]);
  await åpne(page, "Gammel frist");
  await endreKnapp(page).click();
  await expect(fristfelt(page)).toHaveValue("0001-11-06");
  await lagreKnapp(page).click();
  await expect(page.getByText("Skriv inn en gyldig dato")).toBeVisible();
  await expect(fristfelt(page)).toHaveAttribute("aria-invalid", "true");
  await expect(fristfelt(page)).toBeFocused();
  expect(await lagrede(page)).toEqual([OBLIG, HANDLE, GAMMEL]);

  // Studenten tømmer fristen: nå lagres oppgaven, i «Ingen frist».
  await fristfelt(page).fill("");
  await lagreKnapp(page).click();
  await expect(verdi(page, "Frist")).toHaveText("–ingen");
  expect((await lagrede(page)).find((o) => o.id === "c")!.frist).toBeNull();
  if (erMobil(page)) await tilbake(page).click();
  await expect(page.getByRole("heading", { level: 2, name: /^Forfalt/ })).toHaveCount(0);
  await expect(titler(page, "Ingen frist · 2")).toContainText(["Gammel frist"]);
});

test("uendret: Esc og tilbakepil gir detaljen uten spørsmål, og én Esc lukker ikke detaljen", async ({ page }) => {
  await startPåLista(page);
  await åpne(page, "Levere oblig");
  await endreKnapp(page).click();
  await page.keyboard.press("Escape");
  await expect(forkastDialog(page)).toBeHidden();
  await expect(detaljtittel(page)).toHaveText("Levere oblig");
  await expect(detaljtittel(page)).toBeFocused();
  await expect(page).toHaveURL(/\/\?oppgave=a$/);

  await endreKnapp(page).click();
  await tilbake(page).click();
  await expect(forkastDialog(page)).toBeHidden();
  await expect(detaljtittel(page)).toHaveText("Levere oblig");
  await expect(page).toHaveURL(/\/\?oppgave=a$/);
});

test("endret: Esc og tilbakepil spør, Avbryt beholder, Forkast gir detaljen med gamle verdier", async ({ page }) => {
  await startPåLista(page);
  await åpne(page, "Levere oblig");
  await endreKnapp(page).click();
  await page.getByRole("combobox", { name: "Prosjekt" }).fill("Annet");

  await page.keyboard.press("Escape");
  await expect(forkastDialog(page)).toBeVisible();
  await expect(forkastDialog(page).getByRole("button", { name: "Avbryt" })).toBeFocused();
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations).toEqual([]);
  // Esc i dialogen er Avbryt, og lukker verken Endre eller detaljen.
  await page.keyboard.press("Escape");
  await expect(forkastDialog(page)).toBeHidden();
  await expect(page.getByRole("combobox", { name: "Prosjekt" })).toHaveValue("Annet");
  await expect(page).toHaveURL(/\/\?oppgave=a$/);

  await tilbake(page).click();
  await forkastDialog(page).getByRole("button", { name: "Forkast" }).click();
  await expect(detaljtittel(page)).toHaveText("Levere oblig");
  await expect(verdi(page, "Prosjekt")).toHaveText("IBE160");
  await expect(page).toHaveURL(/\/\?oppgave=a$/);
  expect(await lagrede(page)).toEqual([OBLIG, HANDLE]);

  // Endre åpnes igjen med oppgavens verdier.
  await endreKnapp(page).click();
  await expect(page.getByRole("combobox", { name: "Prosjekt" })).toHaveValue("IBE160");
});

test("uendret lagring: detaljen vises, og oppgaven står som før", async ({ page }) => {
  await startPåLista(page);
  await åpne(page, "Levere oblig");
  await endreKnapp(page).click();
  await lagreKnapp(page).click();
  await expect(detaljtittel(page)).toHaveText("Levere oblig");
  expect(await lagrede(page)).toEqual([OBLIG, HANDLE]);
});

test("sperret skriving: ingenting endret, og Endre står åpent", async ({ page }) => {
  await startPåLista(page);
  await åpne(page, "Levere oblig");
  await endreKnapp(page).click();
  await tekstfelt(page).fill("Kan ikke lagres");
  await page.evaluate((nøkkel) => {
    Storage.prototype.getItem = () => {
      throw new Error("SecurityError");
    };
    window.dispatchEvent(new StorageEvent("storage", { key: nøkkel, storageArea: localStorage }));
  }, NØKKEL);
  await expect(page.getByRole("alert").filter({ hasText: "Nettleseren lar ikke appen lagre." })).toBeVisible();

  await lagreKnapp(page).click();
  await expect(page.getByRole("heading", { level: 1, name: "Endre oppgave" })).toBeVisible();
  await expect(tekstfelt(page)).toHaveValue("Kan ikke lagres");
  const rå = await page.evaluate((nøkkel) => (localStorage as unknown as Record<string, string>)[nøkkel], NØKKEL);
  expect(JSON.parse(rå).oppgaver).toEqual([OBLIG, HANDLE]);
});

test("Ny-utkastet står igjen etter Endre og Forkast", async ({ page }) => {
  await startPåLista(page);
  if (erMobil(page)) await page.getByRole("link", { name: "Ny oppgave" }).click();
  else await page.getByRole("textbox", { name: "Ny oppgave" }).press("Enter");
  await expect(page).toHaveURL(/\/\?ny=oppgave$/);
  // Ny-skjemaet har ikke Sammendrag.
  await expect(page.getByRole("textbox", { name: "Sammendrag" })).toHaveCount(0);
  await tekstfelt(page).fill("Halvferdig");
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);

  await åpne(page, "Levere oblig");
  await endreKnapp(page).click();
  await tekstfelt(page).fill("Endret tekst");
  await tilbake(page).click();
  await forkastDialog(page).getByRole("button", { name: "Forkast" }).click();
  await expect(detaljtittel(page)).toHaveText("Levere oblig");
  await tilbake(page).click();
  await expect(page).toHaveURL(/\/$/);

  if (erMobil(page)) await page.getByRole("link", { name: "Ny oppgave" }).click();
  else await page.getByRole("textbox", { name: "Ny oppgave" }).press("Enter");
  await expect(tekstfelt(page)).toHaveValue("Halvferdig");
});

test("PC: bort fra Endre med et annet kort eller Enter i skrivefeltet forkaster uten spørsmål", async ({ page }) => {
  test.skip(test.info().project.name !== "pc", "Gjelder fra lg");
  await startPåLista(page);
  await åpne(page, "Levere oblig");
  await endreKnapp(page).click();
  await page.getByRole("combobox", { name: "Prosjekt" }).fill("Annet");

  await kortlenke(page, "Handle mat").click();
  await expect(forkastDialog(page)).toBeHidden();
  await expect(detaljtittel(page)).toHaveText("Handle mat");
  await expect(page).toHaveURL(/\/\?oppgave=b$/);

  await kortlenke(page, "Levere oblig").click();
  await expect(verdi(page, "Prosjekt")).toHaveText("IBE160");
  await endreKnapp(page).click();
  await page.getByRole("combobox", { name: "Prosjekt" }).fill("Annet");
  const skrivefelt = page.getByRole("textbox", { name: "Ny oppgave" });
  await skrivefelt.fill("Ny ting");
  await skrivefelt.press("Enter");
  await expect(page).toHaveURL(/\/\?ny=oppgave$/);
  await expect(page.getByRole("heading", { level: 1, name: "Ny oppgave" })).toBeVisible();
  await expect(tekstfelt(page)).toHaveValue("Ny ting");
  expect(await lagrede(page)).toEqual([OBLIG, HANDLE]);
});

test("PC: A → B → Esc gir lista uten detalj, ikke A", async ({ page }) => {
  test.skip(test.info().project.name !== "pc", "Gjelder fra lg");
  await startPåLista(page);
  await åpne(page, "Levere oblig");
  await kortlenke(page, "Handle mat").click();
  await expect(detaljtittel(page)).toHaveText("Handle mat");
  await expect(kortlenke(page, "Handle mat")).toHaveAttribute("aria-current", "true");
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/\/$/);
  await expect(detalj(page)).toHaveCount(0);
  await expect(kortlenke(page, "Handle mat")).toBeFocused();
});

test("axe: detaljen og Endre", async ({ page }) => {
  await startPåLista(page);
  await åpne(page, "Levere oblig");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await endreKnapp(page).click();
  await expect(page.getByRole("heading", { level: 1, name: "Endre oppgave" })).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});
