import AxeBuilder from "@axe-core/playwright";
import { besvart, expect, test, type Page } from "./fikstur";
import { nyttDokument, type Oppgave } from "../../kjerne/skjema";

test.use({ timezoneId: "Europe/Oslo" });

const NØKKEL = "duenext";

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

/** Legger dokumentet i lageret og låser klokka før appen starter. */
async function start(page: Page, oppgaver: Oppgave[], tid = FREDAG) {
  const dokument = besvart({ ...nyttDokument(), oppgaver });
  await page.clock.install({ time: new Date(tid) });
  await page.addInitScript(
    ([nøkkel, verdi]) => localStorage.setItem(nøkkel, verdi),
    [NØKKEL, JSON.stringify(dokument)] as const,
  );
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: /^Hei/ })).toBeVisible();
}

// Fredag 6. november 2026 kl. 12 i Oslo.
const FREDAG = "2026-11-06T12:00:00+01:00";

const OPPGAVER: Oppgave[] = [
  oppgave({ id: "a1", tekst: "Statistikk innlevering", etikett: "Skole", frist: "2026-11-10", prioritet: "Høy" }),
  oppgave({ id: "a2", tekst: "Statistikk kollokvie", etikett: "Skole", frist: "2026-11-07", prioritet: "Lav" }),
  oppgave({ id: "f1", tekst: "Statistikkprøve", etikett: "Skole", frist: "2026-11-04", fullført: "2026-11-05T10:00:00.000Z" }),
  oppgave({ id: "f2", tekst: "Statistikk oblig 1", fullført: "2026-11-06T08:00:00.000Z" }),
  // Fullført for mer enn 7 døgn siden, men ikke ryddet ennå: ingen treff.
  oppgave({ id: "u1", tekst: "Statistikk gammel", fullført: "2026-10-20T10:00:00.000Z" }),
  oppgave({ id: "l1", tekst: "Lese kapittel 4", notater: "Husk figurene", prosjekt: "IBE160", prioritet: "Lav" }),
  oppgave({ id: "l2", tekst: "Lese avisa", notater: "kap om valget" }),
  oppgave({ id: "k1", tekst: "Kjøpe gave", sammendrag: "Bursdag til mamma", etikett: "Privat" }),
];

const titler = (page: Page) => page.locator("p.text-task-title");
const felt = (page: Page) => page.getByRole("searchbox", { name: "Søk i oppgaver" });
const lupe = (page: Page) => page.getByRole("button", { name: "Søk i oppgaver" });
const avbryt = (page: Page) => page.getByRole("button", { name: "Avbryt", exact: true });
const kort = (page: Page, tekst: string) => page.locator("[data-kort]").filter({ hasText: tekst });
const filterKnapp = (page: Page) => page.getByRole("button", { name: "Filter", exact: true });

/** Åpner søket: lupen på mobil, feltet ved filterknappene på PC. */
async function søk(page: Page, mobil: boolean, tekst: string) {
  if (mobil && !(await felt(page).isVisible())) {
    await lupe(page).click();
    await expect(felt(page)).toBeFocused();
  }
  await felt(page).fill(tekst);
}

test("Flyt 6: finner aktiv og fullført oppgave med status og frist", async ({ page }, info) => {
  const mobil = info.project.name === "mobil";
  await start(page, OPPGAVER);
  const før = await page.evaluate((n) => localStorage.getItem(n), NØKKEL);

  await søk(page, mobil, "statistikk");
  // På PC står feltet igjen med fokus når filterknappene forsvinner.
  if (!mobil) await expect(felt(page)).toBeFocused();
  // Aktive i Frist-rekkefølge, så fullførte med sist fullført først. Den utløpte er ikke med.
  await expect(titler(page)).toHaveText([
    "Statistikk kollokvie",
    "Statistikk innlevering",
    "Statistikk oblig 1",
    "Statistikkprøve",
  ]);
  await expect(kort(page, "Statistikkprøve")).toContainText("Fullført");
  await expect(kort(page, "Statistikkprøve")).toContainText("4. nov");
  await expect(kort(page, "Statistikk innlevering")).toContainText("Aktiv");
  await expect(kort(page, "Statistikk innlevering")).toContainText("10. nov");
  await expect(kort(page, "Statistikk kollokvie")).toContainText("i morgen");

  // Fullført kort: tittelen gjennomstreket, ringen bare pynt.
  await expect(titler(page).filter({ hasText: "Statistikkprøve" })).toHaveCSS("text-decoration-line", "line-through");
  await expect(page.getByRole("button", { name: "Huk av: Statistikkprøve" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Huk av: Statistikk innlevering" })).toBeVisible();

  // Søket er visning: ingenting skrives.
  expect(await page.evaluate((n) => localStorage.getItem(n), NØKKEL)).toBe(før);
});

test("treff i notater, prosjekt og sammendrag, store bokstaver og flere ord", async ({ page }, info) => {
  const mobil = info.project.name === "mobil";
  await start(page, OPPGAVER);

  // Begge uten frist: Middels før Lav (Frist-rekkefølgen).
  await søk(page, mobil, "kap");
  await expect(titler(page)).toHaveText(["Lese avisa", "Lese kapittel 4"]);
  await felt(page).fill("IBE160");
  await expect(titler(page)).toHaveText(["Lese kapittel 4"]);
  await felt(page).fill("mamma");
  await expect(titler(page)).toHaveText(["Kjøpe gave"]);
  await felt(page).fill("  STATISTIKK  ");
  await expect(titler(page)).toHaveCount(4);
  await felt(page).fill("lese kap");
  await expect(titler(page)).toHaveText(["Lese avisa", "Lese kapittel 4"]);
  await felt(page).fill("lese figurene");
  await expect(titler(page)).toHaveText(["Lese kapittel 4"]);
});

test("ingen treff gir teksten i en live-region, og tomt søk gir vanlig liste", async ({ page }, info) => {
  const mobil = info.project.name === "mobil";
  await start(page, OPPGAVER);

  await søk(page, mobil, "xyz");
  const tekst = page.getByText('Fant ingenting på "xyz". Sjekk stavingen eller prøv et annet ord.', { exact: true });
  await expect(tekst).toBeVisible();
  await expect(page.locator("[aria-live=polite]").filter({ has: tekst })).toHaveCount(1);
  await expect(titler(page)).toHaveCount(0);

  await felt(page).fill("   ");
  await expect(tekst).toHaveCount(0);
  // Vanlig liste med filterknappene: de fem aktive oppgavene.
  await expect(page.getByRole("button", { name: "Alle", exact: true })).toBeVisible();
  await expect(titler(page)).toHaveCount(5);
});

test("Esc lukker og tømmer søket, med fokus på feltet (PC) eller lupen (mobil)", async ({ page }, info) => {
  const mobil = info.project.name === "mobil";
  await start(page, OPPGAVER);

  await søk(page, mobil, "statistikk");
  await expect(titler(page)).toHaveCount(4);
  await page.keyboard.press("Escape");
  await expect(titler(page)).toHaveCount(5);
  await expect(page.getByRole("button", { name: "Alle", exact: true })).toBeVisible();
  if (mobil) {
    await expect(felt(page)).toHaveCount(0);
    await expect(lupe(page)).toBeFocused();
  } else {
    await expect(felt(page)).toHaveValue("");
    await expect(felt(page)).toBeFocused();
  }
});

test("Avbryt på mobil lukker søket og gir fokus til lupen", async ({ page }, info) => {
  test.skip(info.project.name !== "mobil", "Avbryt finnes bare på mobil");
  await start(page, OPPGAVER);

  // Lupen står til venstre for ⚙.
  const innstillinger = page.getByRole("link", { name: "Innstillinger" });
  expect((await lupe(page).boundingBox())!.x).toBeLessThan((await innstillinger.boundingBox())!.x);

  await lupe(page).click();
  await expect(felt(page)).toBeFocused();
  await expect(avbryt(page)).toBeVisible();
  // Feltet fyller toppen: logoen og ⚙ er borte mens det står åpent.
  await expect(innstillinger).toHaveCount(0);

  await felt(page).fill("statistikk");
  await expect(titler(page)).toHaveCount(4);
  await avbryt(page).click();
  await expect(felt(page)).toHaveCount(0);
  await expect(lupe(page)).toBeFocused();
  await expect(titler(page)).toHaveCount(5);
});

test("lupen finnes bare på Oppgaver", async ({ page }, info) => {
  test.skip(info.project.name !== "mobil", "Lupen finnes bare på mobil");
  await start(page, OPPGAVER);
  await expect(lupe(page)).toBeVisible();
  await page.getByRole("navigation", { name: "Hovedmeny" }).getByRole("link", { name: "Arkiv" }).click();
  await expect(page).toHaveURL(/\/arkiv$/);
  await expect(lupe(page)).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Innstillinger" })).toBeVisible();
});

test("trykk på et fullført treff åpner detaljen", async ({ page }, info) => {
  const mobil = info.project.name === "mobil";
  await start(page, OPPGAVER);
  await søk(page, mobil, "statistikkprøve");
  await page.getByRole("link", { name: "Statistikkprøve" }).click();
  await expect(page).toHaveURL(/\/\?oppgave=f1$/);
  await expect(page.getByRole("region", { name: "Oppgave", exact: true })).toContainText("Statistikkprøve");
});

test("søket ser bort fra filteret og skjuler filterknappene; filteret står igjen etter Esc", async ({ page }, info) => {
  const mobil = info.project.name === "mobil";
  await start(page, OPPGAVER);

  await filterKnapp(page).click();
  await page.getByRole("dialog", { name: "Filter" }).getByRole("button", { name: "Høy", exact: true }).click();
  await page.keyboard.press("Escape");
  await expect(titler(page)).toHaveText(["Statistikk innlevering"]);

  await søk(page, mobil, "statistikk");
  await expect(titler(page)).toHaveCount(4);
  await expect(page.getByRole("button", { name: "Alle", exact: true })).toHaveCount(0);
  await expect(filterKnapp(page)).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Fjern filter: Høy" })).toBeHidden();
  await expect(page.getByRole("button", { name: /^Sortering:/ })).toBeHidden();

  await felt(page).press("Escape");
  await expect(page.getByRole("button", { name: "Fjern filter: Høy" })).toBeVisible();
  await expect(titler(page)).toHaveText(["Statistikk innlevering"]);
});

test("søket virker også uten aktive oppgaver", async ({ page }, info) => {
  const mobil = info.project.name === "mobil";
  await start(page, OPPGAVER.filter((o) => o.fullført !== null));
  await søk(page, mobil, "statistikk");
  await expect(titler(page)).toHaveText(["Statistikk oblig 1", "Statistikkprøve"]);
  await expect(felt(page)).toBeFocused();
});

test("forfalt aktivt treff har varselkant, fullført treff ikke", async ({ page }, info) => {
  const mobil = info.project.name === "mobil";
  await start(page, [...OPPGAVER, oppgave({ id: "a3", tekst: "Statistikk forfalt", frist: "2026-11-04" })]);
  await søk(page, mobil, "statistikk");
  await expect(titler(page)).toHaveCount(5);
  await expect(kort(page, "Statistikk forfalt")).toHaveCSS("border-left-width", "4px");
  // Samme frist, men fullført: ingen varselkant.
  await expect(kort(page, "Statistikkprøve")).toHaveCSS("border-left-width", "1px");
});

test("et aktivt treff som hukes av, står igjen som fullført treff", async ({ page }, info) => {
  const mobil = info.project.name === "mobil";
  await start(page, OPPGAVER);
  await søk(page, mobil, "innlevering");
  await expect(titler(page)).toHaveText(["Statistikk innlevering"]);
  await page.getByRole("button", { name: "Huk av: Statistikk innlevering" }).click();
  await expect(kort(page, "Statistikk innlevering")).toContainText("Fullført");
  await expect(kort(page, "Statistikk innlevering")).toBeVisible();
  await expect(page.getByRole("button", { name: "Huk av: Statistikk innlevering" })).toHaveCount(0);
});

test("toppfeltet på mobil står åpent etter navigering, også når teksten slettes", async ({ page }, info) => {
  test.skip(info.project.name !== "mobil", "Toppfeltet finnes bare på mobil");
  await start(page, OPPGAVER);
  await søk(page, true, "statistikk");
  await expect(titler(page)).toHaveCount(4);
  const meny = page.getByRole("navigation", { name: "Hovedmeny" });
  await meny.getByRole("link", { name: "Arkiv" }).click();
  await expect(page).toHaveURL(/\/arkiv$/);
  await meny.getByRole("link", { name: "Oppgaver" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(felt(page)).toBeVisible();
  await expect(felt(page)).toHaveValue("statistikk");
  await expect(titler(page)).toHaveCount(4);

  await felt(page).fill("");
  await expect(felt(page)).toBeVisible();
  await expect(felt(page)).toBeFocused();
});

for (const modus of ["light", "dark"] as const) {
  test(`axe med søket åpent i ${modus === "light" ? "lys" : "mørk"} modus`, async ({ page }, info) => {
    const mobil = info.project.name === "mobil";
    await page.emulateMedia({ colorScheme: modus });
    await start(page, OPPGAVER);
    await søk(page, mobil, "statistikk");
    await expect(titler(page)).toHaveCount(4);
    let axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations).toEqual([]);

    await felt(page).fill("xyz");
    await expect(page.getByText(/^Fant ingenting/)).toBeVisible();
    axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations).toEqual([]);
  });
}
