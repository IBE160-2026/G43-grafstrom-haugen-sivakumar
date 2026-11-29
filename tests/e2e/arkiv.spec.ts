import AxeBuilder from "@axe-core/playwright";
import { besvart, expect, test, type Page } from "./fikstur";
import { nyttDokument, type Dokument, type Oppgave, type Økt } from "../../kjerne/skjema";

test.use({ timezoneId: "Europe/Oslo" });

const NØKKEL = "duenext";
// Onsdag 4. november 2026 kl. 12 i Oslo.
const ONSDAG = "2026-11-04T12:00:00+01:00";
const MIN = 60_000;
const TIME = 60 * MIN;
const DØGN = 24 * TIME;

/** `fullført` som ligger `ms` før ONSDAG. */
function før(ms: number): string {
  return new Date(Date.parse(ONSDAG) - ms).toISOString();
}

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

function økt(id: string, oppgaveId: string): Økt {
  return {
    id,
    oppgaveId,
    dato: "2026-10-28",
    start: "09:00",
    slutt: "10:00",
    kilde: "manuell",
    avhuket: null,
    createdAt: "2026-10-20T10:00:00.000Z",
  };
}

/** I dag, aktiv. */
const OBLIG = oppgave({ id: "a", tekst: "Levere oblig", frist: "2026-11-04", prioritet: "Høy" });
/** Fullført for 3 døgn og 1 time siden. */
const LESE = oppgave({ id: "b", tekst: "Lese kapittel 3", fullført: før(3 * DØGN + TIME) });
/** Siste døgn. */
const HANDLE = oppgave({ id: "c", tekst: "Handle mat", fullført: før(6 * DØGN + MIN) });

/** Legger dokumentet i lageret én gang og låser klokka før appen starter. */
async function start(page: Page, dokument: Partial<Dokument>, sti = "/arkiv") {
  await page.clock.install({ time: new Date(ONSDAG) });
  await page.addInitScript(
    ([nøkkel, verdi]) => {
      if (sessionStorage.getItem("lagt-inn")) return;
      sessionStorage.setItem("lagt-inn", "1");
      localStorage.setItem(nøkkel, verdi);
    },
    [NØKKEL, JSON.stringify(besvart({ ...nyttDokument(), ...dokument }))] as const,
  );
  await page.goto(sti);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
}

async function lagret(page: Page): Promise<Dokument> {
  return JSON.parse((await page.evaluate((n) => localStorage.getItem(n), NØKKEL))!);
}

const rader = (page: Page) => page.locator("[data-arkivrad]");
const rad = (page: Page, tekst: string) => rader(page).filter({ hasText: tekst });
const menyknapp = (page: Page, tekst: string) =>
  page.getByRole("button", { name: `Mer for ${tekst}`, exact: true });
const gjenopprettValg = (page: Page) => page.getByRole("menuitem", { name: "Gjenopprett" });
const overskrift = (page: Page) => page.getByRole("heading", { level: 1, name: "Arkiv" });
const TOMT = "Ingen fullførte oppgaver ennå – hold på! 💪";

test("Flyt 5: avhuk → Arkiv → «Slettes om 7 dager» → Gjenopprett → tilbake i I dag", async ({ page }) => {
  await start(page, { oppgaver: [OBLIG] }, "/");
  await page.getByRole("button", { name: "Huk av: Levere oblig", exact: true }).click();
  await expect(page.getByRole("link", { name: /^Levere oblig/ })).toHaveCount(0);

  await page.getByRole("link", { name: "Arkiv" }).click();
  await expect(overskrift(page)).toBeVisible();
  await expect(page.getByText("Fullførte oppgaver ligger her i 7 dager. Så slettes de automatisk.")).toBeVisible();
  await expect(rad(page, "Levere oblig")).toContainText("Slettes om 7 dager");
  await expect(rad(page, "Levere oblig").locator("p.line-through")).toHaveText("Levere oblig");

  const knapp = menyknapp(page, "Levere oblig");
  await expect(knapp).toHaveAttribute("aria-haspopup", "menu");
  await expect(knapp).toHaveAttribute("aria-expanded", "false");
  await knapp.click();
  await expect(knapp).toHaveAttribute("aria-expanded", "true");
  // Gjenopprett og Slett nå (2.4), i den rekkefølgen.
  await expect(page.getByRole("menuitem")).toHaveText(["Gjenopprett", "Slett nå"]);
  await gjenopprettValg(page).click();

  await expect(page.getByRole("status").filter({ hasText: "Gjenopprettet" })).toBeVisible();
  await expect(rader(page)).toHaveCount(0);
  await expect(page.getByText(TOMT)).toBeVisible();
  // Ingen rad igjen: fokus på overskriften.
  await expect(overskrift(page)).toBeFocused();
  expect((await lagret(page)).oppgaver[0].fullført).toBeNull();

  await page.getByRole("link", { name: "Oppgaver" }).click();
  const iDag = page.getByRole("heading", { level: 2, name: /^I dag/ }).locator("xpath=following-sibling::ul[1]");
  await expect(iDag.getByRole("link", { name: /^Levere oblig/ })).toBeVisible();
});

test("rekkefølge og nedtelling: sist fullført øverst, «Slettes i morgen» i warn", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await start(page, { oppgaver: [OBLIG, HANDLE, LESE] });
  await expect(rader(page)).toHaveCount(2);
  await expect(rader(page).nth(0)).toContainText("Lese kapittel 3");
  await expect(rader(page).nth(1)).toContainText("Handle mat");
  // Aktive oppgaver står ikke i Arkiv.
  await expect(rad(page, "Levere oblig")).toHaveCount(0);

  const fire = rad(page, "Lese kapittel 3").getByText("Slettes om 4 dager");
  await expect(fire).toBeVisible();
  await expect(fire).not.toHaveCSS("color", "rgb(194, 65, 59)");
  const imorgen = rad(page, "Handle mat").getByText("Slettes i morgen");
  await expect(imorgen).toBeVisible();
  await expect(imorgen).toHaveCSS("color", "rgb(194, 65, 59)");
});

test("ved oppstart: utløpte slettes med øktene, like før grensen står igjen", async ({ page }) => {
  const utløpt = oppgave({ id: "x", tekst: "Gammel", fullført: før(7 * DØGN) });
  // Klokka går litt før appen starter; 1 ms-grensen er dekket i Vitest.
  const likeFør = oppgave({ id: "y", tekst: "Nesten", fullført: før(7 * DØGN - MIN) });
  await start(page, { oppgaver: [utløpt, likeFør], økter: [økt("ø1", "x"), økt("ø2", "y")] });
  await expect(rad(page, "Gammel")).toHaveCount(0);
  await expect(rad(page, "Nesten")).toContainText("Slettes i morgen");
  await expect.poll(async () => (await lagret(page)).oppgaver.map((o) => o.id)).toEqual(["y"]);
  expect((await lagret(page)).økter.map((ø) => ø.id)).toEqual(["ø2"]);
});

test("timetakten sletter uten omlasting", async ({ page }) => {
  const snart = oppgave({ id: "x", tekst: "Snart borte", fullført: før(7 * DØGN - 30 * MIN) });
  await start(page, { oppgaver: [snart, OBLIG], økter: [økt("ø1", "x"), økt("ø2", "a")] });
  await expect(rad(page, "Snart borte")).toContainText("Slettes i morgen");
  expect((await lagret(page)).oppgaver).toHaveLength(2);

  await page.clock.fastForward("01:00:00");
  await expect(rad(page, "Snart borte")).toHaveCount(0);
  await expect.poll(async () => (await lagret(page)).oppgaver.map((o) => o.id)).toEqual(["a"]);
  expect((await lagret(page)).økter.map((ø) => ø.id)).toEqual(["ø2"]);
  await expect(page.getByText(TOMT)).toBeVisible();
});

test("menyen med tastatur: Enter, Space og ↓ åpner, piltaster flytter, Esc og Tab lukker", async ({ page }) => {
  await start(page, { oppgaver: [LESE, HANDLE] });
  const knapp = menyknapp(page, "Lese kapittel 3");
  await knapp.focus();

  const slettValg = page.getByRole("menuitem", { name: "Slett nå" });
  await page.keyboard.press("Enter");
  await expect(gjenopprettValg(page)).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(slettValg).toBeFocused();
  // Rundt: ↓ fra siste gir første, ↑ fra første gir siste.
  await page.keyboard.press("ArrowDown");
  await expect(gjenopprettValg(page)).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(slettValg).toBeFocused();
  await page.keyboard.press("Home");
  await expect(gjenopprettValg(page)).toBeFocused();
  await page.keyboard.press("End");
  await expect(slettValg).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(knapp).toBeFocused();
  await expect(knapp).toHaveAttribute("aria-expanded", "false");

  await page.keyboard.press("Space");
  await expect(gjenopprettValg(page)).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("menu")).toHaveCount(0);

  await knapp.focus();
  await page.keyboard.press("ArrowDown");
  await expect(gjenopprettValg(page)).toBeFocused();
  // Klikk utenfor lukker.
  await overskrift(page).click();
  await expect(page.getByRole("menu")).toHaveCount(0);

  // Gjenopprett øverste rad: fokus til neste rads menyknapp.
  await knapp.focus();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(rad(page, "Lese kapittel 3")).toHaveCount(0);
  await expect(menyknapp(page, "Handle mat")).toBeFocused();
  expect((await lagret(page)).oppgaver.find((o) => o.id === "b")!.fullført).toBeNull();
});

test("gjenopprett nederste rad: fokus til forrige rads menyknapp", async ({ page }) => {
  await start(page, { oppgaver: [LESE, HANDLE] });
  await menyknapp(page, "Handle mat").click();
  await gjenopprettValg(page).click();
  await expect(rad(page, "Handle mat")).toHaveCount(0);
  await expect(menyknapp(page, "Lese kapittel 3")).toBeFocused();
});

test("«Gjenopprettet» annonseres på nytt ved to gjenopprettinger på rad", async ({ page }) => {
  await start(page, { oppgaver: [LESE, HANDLE] });
  await expect(rader(page)).toHaveCount(2);
  await page.evaluate(() => {
    const logg: string[] = [];
    (window as unknown as { __meldinger: string[] }).__meldinger = logg;
    for (const region of document.querySelectorAll("[role=status]")) {
      new MutationObserver(() => logg.push(region.textContent ?? "")).observe(region, {
        childList: true,
        characterData: true,
        subtree: true,
      });
    }
  });
  const meldinger = () => page.evaluate(() => (window as unknown as { __meldinger: string[] }).__meldinger);

  await menyknapp(page, "Lese kapittel 3").click();
  await gjenopprettValg(page).click();
  await expect.poll(meldinger).toEqual(["Gjenopprettet"]);
  await menyknapp(page, "Handle mat").click();
  await gjenopprettValg(page).click();
  await expect.poll(meldinger).toEqual(["Gjenopprettet", "", "Gjenopprettet"]);
});

test("tomt arkiv: tomteksten og ingen liste", async ({ page }) => {
  await start(page, { oppgaver: [OBLIG] });
  await expect(page.getByText(TOMT)).toBeVisible();
  await expect(page.getByRole("list", { name: "Fullførte oppgaver" })).toHaveCount(0);
});

test("sperret skriving: Gjenopprett og vedlikehold endrer ingenting", async ({ page }) => {
  const snart = oppgave({ id: "x", tekst: "Snart borte", fullført: før(7 * DØGN - 30 * MIN) });
  await start(page, { oppgaver: [LESE, snart] });
  const lagretFør = JSON.stringify(await lagret(page));
  await page.evaluate((nøkkel) => {
    Storage.prototype.getItem = () => {
      throw new Error("SecurityError");
    };
    window.dispatchEvent(new StorageEvent("storage", { key: nøkkel, storageArea: localStorage }));
  }, NØKKEL);
  await expect(page.getByRole("alert").filter({ hasText: "Nettleseren lar ikke appen lagre." })).toBeVisible();

  await menyknapp(page, "Lese kapittel 3").click();
  await gjenopprettValg(page).click();
  await expect(rad(page, "Lese kapittel 3")).toBeVisible();
  await expect(menyknapp(page, "Lese kapittel 3")).toBeFocused();

  await page.clock.fastForward("01:00:00");
  // Utløpt: skjult av `arkivet` selv om slettingen er sperret.
  await expect(rad(page, "Snart borte")).toHaveCount(0);
  // `getItem` kaster nå, men lageret kan leses som egenskap.
  const etter = await page.evaluate((n) => (localStorage as unknown as Record<string, string>)[n], NØKKEL);
  expect(etter).toBe(lagretFør);
});

for (const modus of ["light", "dark"] as const) {
  test(`axe på Arkiv med rader i ${modus === "light" ? "lys" : "mørk"} modus`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: modus });
    await start(page, { oppgaver: [LESE, HANDLE] });
    await expect(rad(page, "Handle mat")).toContainText("Slettes i morgen");
    await menyknapp(page, "Lese kapittel 3").click();
    await expect(gjenopprettValg(page)).toBeFocused();
    const axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations).toEqual([]);
  });
}

test("axe på tomt arkiv", async ({ page }) => {
  await start(page, { oppgaver: [] });
  await expect(page.getByText(TOMT)).toBeVisible();
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations).toEqual([]);
});
