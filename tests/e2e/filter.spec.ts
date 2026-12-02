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
async function start(page: Page, oppgaver: Oppgave[], tid: string) {
  const dokument = besvart({ ...nyttDokument(), oppgaver });
  await page.clock.install({ time: new Date(tid) });
  await page.addInitScript(
    ([nøkkel, verdi]) => localStorage.setItem(nøkkel, verdi),
    [NØKKEL, JSON.stringify(dokument)] as const,
  );
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: /^Hei/ })).toBeVisible();
}

// Onsdag 4. november 2026 kl. 12 i Oslo.
const ONSDAG = "2026-11-04T12:00:00+01:00";

const OPPGAVER: Oppgave[] = [
  oppgave({ id: "s1", tekst: "Lese kapittel 4", etikett: "Skole", frist: "2026-11-04", prosjekt: "IBE160", prioritet: "Lav", createdAt: "2026-11-01T10:00:00.000Z" }),
  oppgave({ id: "s2", tekst: "Statistikkprøve", etikett: "Skole", frist: "2026-11-06", prioritet: "Høy", createdAt: "2026-11-02T10:00:00.000Z" }),
  oppgave({ id: "j1", tekst: "Svare sjefen", etikett: "Jobb", frist: "2026-11-03", prioritet: "Middels", createdAt: "2026-11-03T10:00:00.000Z" }),
  oppgave({ id: "j2", tekst: "Skrive vaktliste", etikett: "Jobb", prioritet: "Høy", createdAt: "2026-11-04T09:00:00.000Z" }),
  oppgave({ id: "p1", tekst: "Kjøpe gave", etikett: "Privat", frist: "2026-11-20", prioritet: "Lav" }),
  oppgave({ id: "n1", tekst: "Ringe banken", prioritet: "Middels" }),
];

const titler = (page: Page) => page.locator("p.text-task-title");
const overskrifter = (page: Page) => page.getByRole("heading", { level: 2 });
const filterKnapp = (page: Page) => page.getByRole("button", { name: "Filter", exact: true });
const ark = (page: Page) => page.getByRole("dialog", { name: "Filter" });

test("etikett: én om gangen med aria-pressed, hake og kant", async ({ page }) => {
  await start(page, OPPGAVER, ONSDAG);
  const alle = page.getByRole("button", { name: "Alle", exact: true });
  const jobb = page.getByRole("button", { name: "Jobb", exact: true });
  await expect(alle).toHaveAttribute("aria-pressed", "true");
  await expect(titler(page)).toHaveCount(6);

  await jobb.click();
  await expect(titler(page)).toHaveText(["Svare sjefen", "Skrive vaktliste"]);
  for (const navn of ["Alle", "Skole", "Privat"]) {
    await expect(page.getByRole("button", { name: navn, exact: true })).toHaveAttribute("aria-pressed", "false");
  }
  await expect(jobb).toHaveAttribute("aria-pressed", "true");
  await expect(jobb.locator("svg")).toHaveCount(1);
  await expect(jobb).toHaveCSS("border-top-width", "2px");
  await expect(alle.locator("svg")).toHaveCount(0);
  await expect(alle).toHaveCSS("border-top-width", "1px");

  // Oppgaven uten etikett vises bare under Alle.
  await expect(page.getByText("Ringe banken")).toHaveCount(0);
  await alle.click();
  await expect(page.getByText("Ringe banken")).toBeVisible();
});

test("Høy i arket gir en aktiv filterknapp som kan fjernes", async ({ page }) => {
  await start(page, OPPGAVER, ONSDAG);
  await filterKnapp(page).click();
  await expect(ark(page)).toBeVisible();
  await ark(page).getByRole("button", { name: "Høy", exact: true }).click();
  await expect(ark(page).getByRole("button", { name: "Høy", exact: true })).toHaveAttribute("aria-pressed", "true");

  // Esc lukker, og fokus går tilbake til knappen.
  await page.keyboard.press("Escape");
  await expect(ark(page)).toBeHidden();
  await expect(filterKnapp(page)).toBeFocused();

  await expect(titler(page)).toHaveText(["Statistikkprøve", "Skrive vaktliste"]);
  const fjern = page.getByRole("button", { name: "Fjern filter: Høy" });
  await expect(fjern).toBeVisible();
  await expect(fjern).toContainText("×");

  // Kombinert med etikett: OG.
  await page.getByRole("button", { name: "Skole", exact: true }).click();
  await expect(titler(page)).toHaveText(["Statistikkprøve"]);

  await fjern.click();
  await expect(fjern).toHaveCount(0);
  // Knappen forsvinner, så fokus går til «☰ Filter».
  await expect(filterKnapp(page)).toBeFocused();
  await expect(titler(page)).toHaveText(["Lese kapittel 4", "Statistikkprøve"]);
});

test("ett valg per kategori i arket, og trykk på valgt fjerner det", async ({ page }) => {
  // En fullført oppgave med prosjekt skal ikke gi et prosjektvalg.
  const gammel = oppgave({ id: "x1", tekst: "Gammel oppgave", prosjekt: "Gammelt", fullført: "2026-11-02T10:00:00.000Z" });
  await start(page, [...OPPGAVER, gammel], ONSDAG);
  await filterKnapp(page).click();
  const høy = ark(page).getByRole("button", { name: "Høy", exact: true });
  const lav = ark(page).getByRole("button", { name: "Lav", exact: true });
  await høy.click();
  await lav.click();
  await expect(høy).toHaveAttribute("aria-pressed", "false");
  await expect(lav).toHaveAttribute("aria-pressed", "true");
  await lav.click();
  await expect(lav).toHaveAttribute("aria-pressed", "false");

  // Prosjektvalgene er prosjektnavnene på de aktive oppgavene.
  await expect(ark(page).getByRole("group", { name: "Prosjekt" }).getByRole("button")).toHaveText(["IBE160"]);
  await ark(page).getByRole("button", { name: "I dag", exact: true }).click();
  await ark(page).getByRole("button", { name: "Ferdig" }).click();
  await expect(titler(page)).toHaveText(["Lese kapittel 4"]);
  await expect(page.getByRole("button", { name: "Fjern filter: I dag" })).toBeVisible();
});

test("tomt filter viser tomteksten, og Fjern filter nullstiller alt", async ({ page }) => {
  await start(page, OPPGAVER, ONSDAG);
  await page.getByRole("button", { name: "Privat", exact: true }).click();
  await filterKnapp(page).click();
  await ark(page).getByRole("button", { name: "Høy", exact: true }).click();
  await page.keyboard.press("Escape");

  await expect(page.getByText("Ingen oppgaver med dette filteret.")).toBeVisible();
  await expect(overskrifter(page)).toHaveCount(0);
  await expect(titler(page)).toHaveCount(0);

  await page.getByRole("button", { name: "Fjern filter", exact: true }).click();
  await expect(page.getByText("Ingen oppgaver med dette filteret.")).toHaveCount(0);
  await expect(filterKnapp(page)).toBeFocused();
  await expect(page.getByRole("button", { name: "Alle", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: /^Fjern filter:/ })).toHaveCount(0);
  await expect(titler(page)).toHaveCount(6);
});

test("uten aktive oppgaver vises dagens tomtekst og ingen filterlinje", async ({ page }) => {
  await start(page, [oppgave({ id: "x", tekst: "Gjort", fullført: "2026-11-01T10:00:00.000Z" })], ONSDAG);
  await expect(page.getByText("Skriv inn det første du må huske.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Alle", exact: true })).toHaveCount(0);
  await expect(filterKnapp(page)).toHaveCount(0);
});

test("sortering: Prioritet gir flat liste, Nyeste sist opprettet først, og Frist igjen etter navigasjon", async ({ page }) => {
  await start(page, OPPGAVER, ONSDAG);
  const sorter = page.getByRole("button", { name: /^Sortering:/ });
  await expect(sorter).toHaveAccessibleName("Sortering: Frist");

  await sorter.click();
  await expect(page.getByRole("menuitemradio", { name: "Frist" })).toHaveAttribute("aria-checked", "true");
  await page.getByRole("menuitemradio", { name: "Prioritet" }).click();
  await expect(sorter).toHaveAccessibleName("Sortering: Prioritet");
  await expect(overskrifter(page)).toHaveCount(0);
  await expect(titler(page)).toHaveText([
    "Statistikkprøve",
    "Skrive vaktliste",
    "Svare sjefen",
    "Ringe banken",
    "Lese kapittel 4",
    "Kjøpe gave",
  ]);
  // Fristmerkelapp og forfalt-markering i den flate lista.
  const kort = page.locator("li").filter({ has: page.getByText("Svare sjefen", { exact: true }) });
  await expect(kort).toContainText("Frist: i går");
  await expect(kort.locator("[data-kort]")).toHaveCSS("border-left-width", "4px");
  const iDag = page.locator("li").filter({ has: page.getByText("Lese kapittel 4", { exact: true }) });
  await expect(iDag).toContainText("Frist: i dag");

  // Tastatur: piltast og Enter.
  await sorter.click();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(sorter).toHaveAccessibleName("Sortering: Nyeste");
  await expect(sorter).toBeFocused();
  await expect(titler(page).first()).toHaveText("Skrive vaktliste");
  await expect(titler(page).nth(1)).toHaveText("Svare sjefen");

  // Filteret beholdes i økta, sorteringen starter på Frist igjen.
  await page.getByRole("button", { name: "Jobb", exact: true }).click();
  await page.getByRole("link", { name: "Arkiv" }).first().click();
  await expect(page.getByRole("heading", { level: 1, name: "Arkiv" })).toBeVisible();
  await page.getByRole("link", { name: "Oppgaver" }).first().click();
  await expect(page.getByRole("button", { name: /^Sortering:/ })).toHaveAccessibleName("Sortering: Frist");
  await expect(page.getByRole("button", { name: "Jobb", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(overskrifter(page)).toHaveText(["Forfalt · 1", "Ingen frist · 1"]);
});

test("valgt prosjekt som forsvinner blir stående som aktiv filterknapp og kan fjernes", async ({ page }) => {
  await start(page, OPPGAVER, ONSDAG);
  await filterKnapp(page).click();
  await ark(page).getByRole("button", { name: "IBE160", exact: true }).click();
  await page.keyboard.press("Escape");
  await expect(titler(page)).toHaveText(["Lese kapittel 4"]);

  // Prosjektet slettes i Innstillinger, og filteret beholdes i økta.
  await page.getByRole("link", { name: "Innstillinger" }).first().click();
  await expect(page.getByRole("heading", { level: 1, name: "Innstillinger" })).toBeVisible();
  await page.getByRole("button", { name: "Slett IBE160" }).click();
  await page.getByRole("dialog", { name: "Er du sikker?" }).getByRole("button", { name: "Slett" }).click();
  await page.getByRole("link", { name: "Oppgaver" }).first().click();

  const fjern = page.getByRole("button", { name: "Fjern filter: IBE160" });
  await expect(fjern).toBeVisible();
  await expect(page.getByText("Ingen oppgaver med dette filteret.")).toBeVisible();
  await filterKnapp(page).click();
  await expect(ark(page).getByText("Ingen aktive oppgaver har prosjekt.")).toBeVisible();
  await page.keyboard.press("Escape");

  await fjern.click();
  await expect(fjern).toHaveCount(0);
  await expect(titler(page)).toHaveCount(6);
});

test("filteret nullstilles ved omlasting og lagres ikke", async ({ page }) => {
  await start(page, OPPGAVER, ONSDAG);
  const før = await page.evaluate((n) => localStorage.getItem(n), NØKKEL);
  await page.getByRole("button", { name: "Skole", exact: true }).click();
  await expect(titler(page)).toHaveCount(2);
  expect(await page.evaluate((n) => localStorage.getItem(n), NØKKEL)).toBe(før);
  await page.reload();
  await expect(page.getByRole("button", { name: "Alle", exact: true })).toHaveAttribute("aria-pressed", "true");
});

test("arket ligger nederst på mobil og under knappen på PC, uten axe-brudd", async ({ page }, info) => {
  const mobil = info.project.name === "mobil";
  await page.setViewportSize(mobil ? { width: 390, height: 844 } : { width: 1280, height: 800 });
  await start(page, OPPGAVER, ONSDAG);
  await filterKnapp(page).click();
  await expect(ark(page)).toBeVisible();
  await expect(ark(page).getByRole("button", { name: "Høy", exact: true })).toBeFocused();

  const boks = (await ark(page).boundingBox())!;
  const knapp = (await filterKnapp(page).boundingBox())!;
  if (mobil) {
    expect(Math.round(boks.y + boks.height)).toBe(844);
    expect(Math.round(boks.width)).toBe(390);
  } else {
    expect(boks.y).toBeGreaterThan(knapp.y + knapp.height - 1);
    expect(boks.y).toBeLessThan(knapp.y + knapp.height + 20);
    expect(Math.abs(boks.x - knapp.x)).toBeLessThan(2);
  }

  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations).toEqual([]);

  // Alle trykkflater i arket er minst 44 px høye.
  for (const k of await ark(page).getByRole("button").all()) {
    expect((await k.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
});

test("axe på lista med aktive filter og åpen sorteringsmeny", async ({ page }) => {
  await start(page, OPPGAVER, ONSDAG);
  await filterKnapp(page).click();
  await ark(page).getByRole("button", { name: "Høy", exact: true }).click();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /^Sortering:/ }).click();
  await expect(page.getByRole("menu", { name: "Sortering" })).toBeVisible();
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Sortering:/ })).toBeFocused();
});

test("nedtrekket på PC lukkes av Esc fra knappen og når fokus går ut med Tab", async ({ page }, info) => {
  test.skip(info.project.name !== "pc", "Nedtrekket finnes bare på PC");
  await start(page, OPPGAVER, ONSDAG);
  await expect(filterKnapp(page)).toHaveAttribute("aria-controls", /.+/);

  // Esc mens fokus står på «☰ Filter».
  await filterKnapp(page).click();
  await filterKnapp(page).focus();
  await page.keyboard.press("Escape");
  await expect(ark(page)).toBeHidden();
  await expect(filterKnapp(page)).toBeFocused();

  // Shift+Tab fra knappen flytter fokus ut, og nedtrekket lukkes.
  await filterKnapp(page).click();
  await filterKnapp(page).focus();
  await page.keyboard.press("Shift+Tab");
  await expect(ark(page)).toBeHidden();
  await expect(page.getByRole("button", { name: "Privat", exact: true })).toBeFocused();
});

test("nedtrekket på PC lukkes av klikk utenfor, og bytte til mobilbredde lukker arket", async ({ page }, info) => {
  test.skip(info.project.name !== "pc", "Nedtrekket finnes bare på PC");
  await start(page, OPPGAVER, ONSDAG);

  // Klikk utenfor lukker uten å flytte fokus tilbake.
  await filterKnapp(page).click();
  await expect(ark(page)).toBeVisible();
  await page.getByRole("heading", { level: 1, name: /^Hei/ }).click();
  await expect(ark(page)).toBeHidden();

  // Over brytepunktet: fokus sto i arket, så det går tilbake til «☰ Filter».
  await filterKnapp(page).click();
  await expect(ark(page).getByRole("button", { name: "Høy", exact: true })).toBeFocused();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(ark(page)).toBeHidden();
  await expect(filterKnapp(page)).toBeFocused();
});

test("arket på mobil lukkes av trykk på bakteppet, og fokus går til «☰ Filter»", async ({ page }, info) => {
  test.skip(info.project.name !== "mobil", "Bakteppet finnes bare på mobil");
  await start(page, OPPGAVER, ONSDAG);
  await filterKnapp(page).click();
  await expect(ark(page)).toBeVisible();

  // Øverst på skjermen ligger bare bakteppet; arket står nederst.
  const boks = (await ark(page).boundingBox())!;
  expect(boks.y).toBeGreaterThan(100);
  await page.mouse.click(20, 20);
  await expect(ark(page)).toBeHidden();
  await expect(filterKnapp(page)).toBeFocused();
});

test("sorteringsmenyen lukkes av klikk utenfor", async ({ page }) => {
  await start(page, OPPGAVER, ONSDAG);
  await page.getByRole("button", { name: /^Sortering:/ }).click();
  await expect(page.getByRole("menu", { name: "Sortering" })).toBeVisible();
  await page.getByRole("heading", { level: 1, name: /^Hei/ }).click();
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Sortering:/ })).toHaveAccessibleName("Sortering: Frist");
});
