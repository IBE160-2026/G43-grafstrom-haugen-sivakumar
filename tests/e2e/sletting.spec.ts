import AxeBuilder from "@axe-core/playwright";
import { besvart, expect, test, type Page } from "./fikstur";
import { nyttDokument, type Dokument, type Oppgave, type Økt } from "../../kjerne/skjema";

test.use({ timezoneId: "Europe/Oslo" });

const NØKKEL = "duenext";
// Onsdag 4. november 2026 kl. 12 i Oslo.
const ONSDAG = "2026-11-04T12:00:00+01:00";
const TIME = 60 * 60_000;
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
    dato: "2026-11-05",
    start: "09:00",
    slutt: "10:00",
    kilde: "manuell",
    avhuket: null,
    createdAt: "2026-11-01T10:00:00.000Z",
  };
}

const OBLIG = oppgave({ id: "a", tekst: "Levere oblig", frist: "2026-11-04" });
const HANDLE = oppgave({ id: "b", tekst: "Handle mat", frist: "2026-11-06" });
/** Fullført for 1 døgn siden. */
const LESE = oppgave({ id: "c", tekst: "Lese kapittel 3", fullført: før(DØGN) });
/** Fullført for 2 døgn siden. */
const RYDDE = oppgave({ id: "d", tekst: "Rydde rommet", fullført: før(2 * DØGN) });

/** Legger dokumentet i lageret én gang og låser klokka før appen starter. */
async function start(page: Page, dokument: Partial<Dokument>, sti = "/") {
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
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible({ timeout: 15_000 });
}

async function lagret(page: Page): Promise<Dokument> {
  return JSON.parse((await page.evaluate((n) => localStorage.getItem(n), NØKKEL))!);
}

async function sperrSkriving(page: Page) {
  await page.evaluate((nøkkel) => {
    Storage.prototype.getItem = () => {
      throw new Error("SecurityError");
    };
    window.dispatchEvent(new StorageEvent("storage", { key: nøkkel, storageArea: localStorage }));
  }, NØKKEL);
  await expect(page.getByRole("alert").filter({ hasText: "Nettleseren lar ikke appen lagre." })).toBeVisible();
}

/** Fjerner oppgaven `id` fra lageret, slik en annen fane ville gjort. */
async function slettIAnnenFane(page: Page, id: string) {
  await page.evaluate(
    ([nøkkel, id]) => {
      const dokument = JSON.parse(localStorage.getItem(nøkkel)!);
      dokument.oppgaver = dokument.oppgaver.filter((o: { id: string }) => o.id !== id);
      localStorage.setItem(nøkkel, JSON.stringify(dokument));
      window.dispatchEvent(new StorageEvent("storage", { key: nøkkel, storageArea: localStorage }));
    },
    [NØKKEL, id] as const,
  );
}

type Logg = { __navigasjoner: string[] };

/**
 * Logger navigasjonene appen gjør: `history.back()`, `pushState` og
 * `replaceState` som endrer adressen. Next lagrer også egen tilstand med
 * `replaceState` på samme adresse; de kallene telles ikke.
 */
async function loggNavigasjoner(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as Logg;
    w.__navigasjoner = [];
    const h = window.history;
    const [replace, push, back] = [h.replaceState.bind(h), h.pushState.bind(h), h.back.bind(h)];
    const her = () => location.pathname + location.search;
    const til = (url: string | URL | null | undefined) => {
      if (url == null) return her();
      const u = new URL(String(url), location.href);
      return u.pathname + u.search;
    };
    h.replaceState = (data, tittel, url) => {
      if (til(url) !== her()) w.__navigasjoner.push(`replace ${her()} -> ${til(url)}`);
      return replace(data, tittel, url);
    };
    h.pushState = (data, tittel, url) => {
      w.__navigasjoner.push(`push ${her()} -> ${til(url)}`);
      return push(data, tittel, url);
    };
    h.back = () => {
      w.__navigasjoner.push("back");
      return back();
    };
  });
}

const navigasjoner = (page: Page) => page.evaluate(() => (window as unknown as Logg).__navigasjoner);
const tømNavigasjoner = (page: Page) => page.evaluate(() => ((window as unknown as Logg).__navigasjoner = []));

const erMobil = (page: Page) => (page.viewportSize()?.width ?? 0) < 1024;

const kortlenke = (page: Page, tekst: string) => page.getByRole("link", { name: new RegExp(`^${tekst}`) });
const detalj = (page: Page) => page.getByRole("region", { name: "Oppgave", exact: true });
const slettKnapp = (page: Page) => detalj(page).getByRole("button", { name: "Slett", exact: true });
const dialog = (page: Page) => page.getByRole("dialog", { name: "Er du sikker?" });
const avbryt = (page: Page) => dialog(page).getByRole("button", { name: "Avbryt" });
const bekreft = (page: Page) => dialog(page).getByRole("button", { name: "Slett", exact: true });
const rad = (page: Page, tekst: string) => page.locator("[data-arkivrad]").filter({ hasText: tekst });
const menyknapp = (page: Page, tekst: string) =>
  page.getByRole("button", { name: `Mer for ${tekst}`, exact: true });
const slettNå = (page: Page) => page.getByRole("menuitem", { name: "Slett nå" });

async function åpneDetalj(page: Page, tekst: string) {
  await kortlenke(page, tekst).click();
  await expect(detalj(page).getByRole("heading", { level: 1 })).toHaveText(tekst);
}

/** Åpner slettedialogen fra detaljen og sjekker tittel, tekst og standardfokus. */
async function åpneDialogFraDetalj(page: Page, tekst: string) {
  await slettKnapp(page).click();
  await expect(dialog(page)).toBeVisible();
  await expect(dialog(page)).toHaveAccessibleDescription(tekst);
  await expect(avbryt(page)).toBeFocused();
}

async function åpneDialogFraArkiv(page: Page, tekst: string) {
  await menyknapp(page, tekst).click();
  await slettNå(page).click();
  await expect(dialog(page)).toBeVisible();
  await expect(avbryt(page)).toBeFocused();
}

test("fra detaljen: Slett → Slett sletter, lukker detaljen og gir fokus til skrivefeltet eller knappen", async ({
  page,
}) => {
  await loggNavigasjoner(page);
  await start(page, { oppgaver: [OBLIG, HANDLE] });
  await åpneDetalj(page, "Levere oblig");
  // Slett står i samme rad som Fullfør.
  const fullfør = detalj(page).getByRole("button", { name: "Fullfør" });
  const [a, b] = [await fullfør.boundingBox(), await slettKnapp(page).boundingBox()];
  expect(Math.abs(a!.y - b!.y)).toBeLessThan(2);

  await åpneDialogFraDetalj(page, "Oppgaven kan ikke gjenopprettes.");
  const lengde = await page.evaluate(() => history.length);
  await tømNavigasjoner(page);
  await bekreft(page).click();
  await expect(dialog(page)).toBeHidden();
  await expect(detalj(page)).toHaveCount(0);
  await expect(page).not.toHaveURL(/\?oppgave=/);
  // Kortet åpnet detaljen: lukkingen er én `back()`, uten `replace` i tillegg.
  await expect.poll(() => navigasjoner(page)).toEqual(["back"]);
  expect(await page.evaluate(() => history.length)).toBe(lengde);
  await expect(kortlenke(page, "Levere oblig")).toHaveCount(0);
  await expect(kortlenke(page, "Handle mat")).toBeVisible();
  // Ingen snackbar og ingen angre.
  await expect(page.getByRole("button", { name: "Angre" })).toHaveCount(0);
  if (erMobil(page)) await expect(page.getByRole("link", { name: "Ny oppgave" })).toBeFocused();
  else await expect(page.getByRole("textbox", { name: "Ny oppgave" })).toBeFocused();
  expect((await lagret(page)).oppgaver.map((o) => o.id)).toEqual(["b"]);

  // Fram i historikken gir ikke detaljen tilbake: oppgaven finnes ikke.
  await page.goForward();
  await expect(page).not.toHaveURL(/\?oppgave=/);
  await expect(detalj(page)).toHaveCount(0);

  await page.reload();
  await expect(kortlenke(page, "Handle mat")).toBeVisible();
  await expect(kortlenke(page, "Levere oblig")).toHaveCount(0);
});

test("med økter: teksten sier «2 økter», og bare den andre oppgavens økt står igjen etter omlasting", async ({
  page,
}) => {
  await start(page, { oppgaver: [OBLIG, HANDLE], økter: [økt("ø1", "a"), økt("ø2", "b"), økt("ø3", "a")] });
  await åpneDetalj(page, "Levere oblig");
  await åpneDialogFraDetalj(page, "Oppgaven og 2 økter slettes. Det kan ikke angres.");
  await bekreft(page).click();
  await expect(detalj(page)).toHaveCount(0);
  await page.reload();
  await expect(kortlenke(page, "Handle mat")).toBeVisible();
  const etter = await lagret(page);
  expect(etter.oppgaver.map((o) => o.id)).toEqual(["b"]);
  expect(etter.økter.map((ø) => ø.id)).toEqual(["ø2"]);
});

test("én økt: «Oppgaven og 1 økt slettes. Det kan ikke angres.»", async ({ page }) => {
  await start(page, { oppgaver: [OBLIG], økter: [økt("ø1", "a")] });
  await åpneDetalj(page, "Levere oblig");
  await åpneDialogFraDetalj(page, "Oppgaven og 1 økt slettes. Det kan ikke angres.");
});

test("Avbryt og Esc sletter ingenting, gir fokus tilbake til Slett, og Esc lukker ikke detaljen", async ({ page }) => {
  await start(page, { oppgaver: [OBLIG] });
  await åpneDetalj(page, "Levere oblig");

  await åpneDialogFraDetalj(page, "Oppgaven kan ikke gjenopprettes.");
  await avbryt(page).click();
  await expect(dialog(page)).toBeHidden();
  await expect(slettKnapp(page)).toBeFocused();

  await åpneDialogFraDetalj(page, "Oppgaven kan ikke gjenopprettes.");
  await page.keyboard.press("Escape");
  await expect(dialog(page)).toBeHidden();
  await expect(detalj(page)).toBeVisible();
  await expect(page).toHaveURL(/\?oppgave=a$/);
  await expect(slettKnapp(page)).toBeFocused();
  expect((await lagret(page)).oppgaver).toHaveLength(1);

  // Neste Esc lukker detaljen som før.
  await page.keyboard.press("Escape");
  await expect(detalj(page)).toHaveCount(0);
});

test("fokusfelle: Tab og Shift+Tab blir inne i dialogen", async ({ page }) => {
  await start(page, { oppgaver: [OBLIG] });
  await åpneDetalj(page, "Levere oblig");
  await åpneDialogFraDetalj(page, "Oppgaven kan ikke gjenopprettes.");
  const iDialogen = () => page.evaluate(() => !!document.activeElement?.closest("dialog[open]"));
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press("Tab");
    expect(await iDialogen()).toBe(true);
  }
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press("Shift+Tab");
    expect(await iDialogen()).toBe(true);
  }
});

test("direkte lenke til fullført oppgave: Slett står alene, og sletting erstatter adressen med /", async ({ page }) => {
  await loggNavigasjoner(page);
  await start(page, { oppgaver: [LESE, HANDLE] }, "/?oppgave=c");
  await expect(detalj(page).getByRole("heading", { level: 1 })).toHaveText("Lese kapittel 3", { timeout: 15_000 });
  await expect(detalj(page).getByRole("button", { name: "Fullfør" })).toHaveCount(0);
  await expect(slettKnapp(page)).toBeVisible();

  await åpneDialogFraDetalj(page, "Oppgaven kan ikke gjenopprettes.");
  const lengde = await page.evaluate(() => history.length);
  await tømNavigasjoner(page);
  await bekreft(page).click();
  await expect(detalj(page)).toHaveCount(0);
  await expect(page).not.toHaveURL(/\?oppgave=/);
  // Ikke åpnet fra lista: lukkingen er én `replace` (`lukkDetalj`), ingen `back()`.
  await expect.poll(() => navigasjoner(page)).toEqual(["replace /?oppgave=c -> /"]);
  expect(await page.evaluate(() => history.length)).toBe(lengde);
  expect((await lagret(page)).oppgaver.map((o) => o.id)).toEqual(["b"]);
  if (erMobil(page)) await expect(page.getByRole("link", { name: "Ny oppgave" })).toBeFocused();
  else await expect(page.getByRole("textbox", { name: "Ny oppgave" })).toBeFocused();
});

test("sperret skriving i detaljen: ingenting slettes, dialogen lukkes og fokus står på Slett", async ({ page }) => {
  await start(page, { oppgaver: [OBLIG] });
  await åpneDetalj(page, "Levere oblig");
  await sperrSkriving(page);
  await åpneDialogFraDetalj(page, "Oppgaven kan ikke gjenopprettes.");
  await bekreft(page).click();
  await expect(dialog(page)).toBeHidden();
  await expect(detalj(page)).toBeVisible();
  await expect(slettKnapp(page)).toBeFocused();
});

test("oppgaven forsvinner i en annen fane mens dialogen er åpen: dialogen lukkes", async ({ page }) => {
  await start(page, { oppgaver: [OBLIG, HANDLE] });
  await åpneDetalj(page, "Levere oblig");
  await åpneDialogFraDetalj(page, "Oppgaven kan ikke gjenopprettes.");
  await slettIAnnenFane(page, "a");
  await expect(dialog(page)).toHaveCount(0);
  await expect(detalj(page)).toHaveCount(0);
  await expect(kortlenke(page, "Handle mat")).toBeVisible();
});

test("Arkiv: Slett nå → Slett fjerner raden, annonserer «Slettet» og gir fokus til neste rad", async ({ page }) => {
  await start(page, { oppgaver: [LESE, RYDDE, HANDLE], økter: [økt("ø1", "c"), økt("ø2", "b")] }, "/arkiv");
  await åpneDialogFraArkiv(page, "Lese kapittel 3");
  await expect(dialog(page)).toHaveAccessibleDescription("Oppgaven og 1 økt slettes. Det kan ikke angres.");
  await bekreft(page).click();
  await expect(rad(page, "Lese kapittel 3")).toHaveCount(0);
  await expect(page.getByRole("status").filter({ hasText: "Slettet" })).toBeVisible();
  await expect(menyknapp(page, "Rydde rommet")).toBeFocused();
  const etter = await lagret(page);
  expect(etter.oppgaver.map((o) => o.id)).toEqual(["d", "b"]);
  expect(etter.økter.map((ø) => ø.id)).toEqual(["ø2"]);

  // Siste rad: fokus på overskriften.
  await åpneDialogFraArkiv(page, "Rydde rommet");
  await bekreft(page).click();
  await expect(rad(page, "Rydde rommet")).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1, name: "Arkiv" })).toBeFocused();
});

test("Arkiv: Avbryt og Esc gir fokus tilbake til radens «…»-knapp", async ({ page }) => {
  await start(page, { oppgaver: [LESE, RYDDE] }, "/arkiv");
  await åpneDialogFraArkiv(page, "Rydde rommet");
  await expect(dialog(page)).toHaveAccessibleDescription("Oppgaven kan ikke gjenopprettes.");
  await avbryt(page).click();
  await expect(dialog(page)).toBeHidden();
  await expect(menyknapp(page, "Rydde rommet")).toBeFocused();

  await åpneDialogFraArkiv(page, "Rydde rommet");
  await page.keyboard.press("Escape");
  await expect(dialog(page)).toBeHidden();
  await expect(menyknapp(page, "Rydde rommet")).toBeFocused();
  expect((await lagret(page)).oppgaver).toHaveLength(2);
});

test("Arkiv: menyen har Gjenopprett og Slett nå, ↑/↓ rundt og Home/End", async ({ page }) => {
  await start(page, { oppgaver: [LESE] }, "/arkiv");
  await menyknapp(page, "Lese kapittel 3").focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitem")).toHaveText(["Gjenopprett", "Slett nå"]);
  const gjenopprett = page.getByRole("menuitem", { name: "Gjenopprett" });
  await expect(gjenopprett).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(slettNå(page)).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(gjenopprett).toBeFocused();
  await page.keyboard.press("End");
  await expect(slettNå(page)).toBeFocused();
  await page.keyboard.press("Home");
  await expect(gjenopprett).toBeFocused();
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  await expect(dialog(page)).toBeVisible();
  await expect(avbryt(page)).toBeFocused();
});

test("snackbar: avhuket nå og slettet fra Arkiv før snackbaren er borte lukker snackbaren", async ({ page }) => {
  await start(page, { oppgaver: [OBLIG] });
  // Klokka stoppes, så snackbaren bare går ut med `runFor`.
  await page.clock.pauseAt(new Date(Date.parse(ONSDAG) + 60_000));
  await page.getByRole("button", { name: "Huk av: Levere oblig", exact: true }).click();
  await page.clock.runFor(600);
  const snackbar = page.getByRole("button", { name: "Angre", exact: true });
  await expect(snackbar).toBeVisible();
  await page.getByRole("link", { name: "Arkiv" }).click();
  await expect(rad(page, "Levere oblig")).toBeVisible();
  await expect(snackbar).toBeVisible();
  await åpneDialogFraArkiv(page, "Levere oblig");
  await bekreft(page).click();
  await expect(rad(page, "Levere oblig")).toHaveCount(0);
  await expect(snackbar).toHaveCount(0);
});

test("Arkiv med sperret skriving: ingenting slettes, og fokus står på «…»-knappen", async ({ page }) => {
  await start(page, { oppgaver: [LESE] }, "/arkiv");
  await sperrSkriving(page);
  await åpneDialogFraArkiv(page, "Lese kapittel 3");
  await bekreft(page).click();
  await expect(dialog(page)).toBeHidden();
  await expect(rad(page, "Lese kapittel 3")).toBeVisible();
  await expect(menyknapp(page, "Lese kapittel 3")).toBeFocused();
});

test("Arkiv: raden forsvinner i en annen fane mens dialogen er åpen: dialogen lukkes", async ({ page }) => {
  await start(page, { oppgaver: [LESE, RYDDE] }, "/arkiv");
  await åpneDialogFraArkiv(page, "Lese kapittel 3");
  await slettIAnnenFane(page, "c");
  await expect(dialog(page)).toBeHidden();
  await expect(rad(page, "Lese kapittel 3")).toHaveCount(0);
});

for (const modus of ["light", "dark"] as const) {
  test(`axe med åpen slettedialog i ${modus === "light" ? "lys" : "mørk"} modus`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: modus });
    await start(page, { oppgaver: [LESE, RYDDE], økter: [økt("ø1", "c"), økt("ø2", "c")] }, "/arkiv");
    await åpneDialogFraArkiv(page, "Lese kapittel 3");
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    await avbryt(page).click();
    await page.goto("/?oppgave=c");
    await expect(slettKnapp(page)).toBeVisible({ timeout: 15_000 });
    await åpneDialogFraDetalj(page, "Oppgaven og 2 økter slettes. Det kan ikke angres.");
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
}
