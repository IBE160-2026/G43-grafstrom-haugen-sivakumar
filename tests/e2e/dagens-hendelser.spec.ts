import AxeBuilder from "@axe-core/playwright";
import { besvart, expect, test, type Page } from "./fikstur";
import { nyttDokument, type Hendelse, type Oppgave } from "@/kjerne/skjema";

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

function hendelse(felt: Partial<Hendelse> & { id: string; tittel: string }): Hendelse {
  return {
    dato: "2026-11-04",
    start: "08:00",
    slutt: "10:00",
    skjulTittelForKi: false,
    seriesId: null,
    gjentakelse: null,
    createdAt: "2026-11-01T10:00:00.000Z",
    ...felt,
  };
}

/** Legger dokumentet i lageret og låser klokka før appen starter. Onsdag 4. november 2026. */
async function start(page: Page, oppgaver: Oppgave[], hendelser: Hendelse[], klokka = "12:00") {
  const dokument = besvart({ ...nyttDokument(), oppgaver, hendelser });
  await page.clock.install({ time: new Date(`2026-11-04T${klokka}:00+01:00`) });
  await page.addInitScript(
    ([nøkkel, verdi]) => localStorage.setItem(nøkkel, verdi),
    [NØKKEL, JSON.stringify(dokument)] as const,
  );
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: /^Hei/ })).toBeVisible();
}

const overskrifter = (page: Page) => page.getByRole("heading", { level: 2 });
const rader = (page: Page) => page.locator("[data-hendelse-id]");
const heiing = (page: Page) => page.getByText("Alt unna i dag 🎉 Nyt kvelden!");

/** Radene (`li`) under en gruppeoverskrift. */
function elementer(page: Page, overskrift: string) {
  return page
    .getByRole("heading", { level: 2, name: overskrift })
    .locator("xpath=following-sibling::ul[1]")
    .locator(":scope > li");
}

const IDAG_TO = [
  oppgave({ id: "o1", tekst: "Lese kapittel 4", frist: "2026-11-04" }),
  oppgave({ id: "o2", tekst: "Svare veileder", frist: "2026-11-04", prioritet: "Høy" }),
];

test("dagens hendelser står øverst i I dag etter start, uten ring og uten å telle", async ({ page }) => {
  await start(
    page,
    IDAG_TO,
    [
      hendelse({ id: "h-kveld", tittel: "Fotballkamp", start: "18:00", slutt: "20:00" }),
      hendelse({ id: "h-morgen", tittel: "Forelesning STAT100", start: "08:00", slutt: "10:00" }),
      hendelse({ id: "h-imorgen", tittel: "Vakt i morgen", dato: "2026-11-05" }),
    ],
    "07:00",
  );

  await expect(overskrifter(page)).toHaveText(["I dag · 2"]);
  const li = elementer(page, "I dag · 2");
  await expect(li).toHaveCount(4);
  await expect(li.nth(0)).toHaveText("08:00 – 10:00Forelesning STAT100");
  await expect(li.nth(1)).toHaveText("18:00 – 20:00Fotballkamp");
  await expect(li.nth(2)).toContainText("Svare veileder");
  await expect(li.nth(3)).toContainText("Lese kapittel 4");

  // Ingen ring. Raden er én lenke til hendelsesdetaljen (5.5).
  await expect(li.nth(0).getByRole("button")).toHaveCount(0);
  await expect(li.nth(0).getByRole("link")).toHaveCount(1);

  // Hendelser på andre dager vises ikke i Oppgaver.
  await expect(page.getByText("Vakt i morgen")).toHaveCount(0);

  // Kortflate med kant i border-subtle, ulik oppgavekortets.
  const rad = rader(page).first();
  const flate = await page.locator("[data-kort]").first().evaluate((el) => getComputedStyle(el).backgroundColor);
  await expect(rad).toHaveCSS("background-color", flate);
  const subtil = await rad.evaluate((el) => {
    const prøve = document.createElement("div");
    prøve.style.borderColor = "var(--border-subtle)";
    el.append(prøve);
    const farge = getComputedStyle(prøve).borderTopColor;
    prøve.remove();
    return farge;
  });
  await expect(rad).toHaveCSS("border-top-color", subtil);
});

test("hendelsen forsvinner når klokka går forbi slutten, uten omlasting", async ({ page }) => {
  await start(page, IDAG_TO, [hendelse({ id: "h", tittel: "Forelesning", start: "08:00", slutt: "10:00" })], "09:59");
  await expect(rader(page)).toHaveText(["08:00 – 10:00Forelesning"]);
  await page.clock.runFor(120_000);
  await expect(rader(page)).toHaveCount(0);
  await expect(overskrifter(page)).toHaveText(["I dag · 2"]);
});

test("hendelse som er over, vises ikke", async ({ page }) => {
  await start(page, IDAG_TO, [hendelse({ id: "h", tittel: "Forelesning", start: "08:00", slutt: "10:00" })], "10:00");
  await expect(overskrifter(page)).toHaveText(["I dag · 2"]);
  await expect(rader(page)).toHaveCount(0);
});

test("nattevakt fra i går vises med (+1 dag), og 🔒 gir låsikon med skjermlesertekst", async ({ page }) => {
  await start(
    page,
    IDAG_TO,
    [hendelse({ id: "natt", tittel: "Nattevakt", dato: "2026-11-03", start: "21:00", slutt: "07:30", skjulTittelForKi: true })],
    "06:00",
  );
  const rad = rader(page);
  await expect(rad).toHaveCount(1);
  await expect(rad).toContainText("21:00 – 07:30 (+1 dag)");
  await expect(rad).toContainText("Nattevakt");
  await expect(rad.locator("svg")).toHaveCount(1);
  await expect(rad.locator(".sr-only")).toHaveText("Skjult for KI");
});

test("filteret gjelder ikke hendelser: I dag vises med hendelsen og antall 0", async ({ page }) => {
  await start(
    page,
    [
      oppgave({ id: "j", tekst: "Svare sjefen", etikett: "Jobb", frist: "2026-11-04" }),
      oppgave({ id: "s", tekst: "Statistikkprøve", etikett: "Skole", frist: "2026-11-06" }),
    ],
    [hendelse({ id: "h", tittel: "Forelesning", start: "13:00", slutt: "15:00" })],
  );
  await page.getByRole("button", { name: "Skole", exact: true }).click();
  await expect(overskrifter(page)).toHaveText(["I dag · 0", "Denne uken · 1"]);
  await expect(elementer(page, "I dag · 0")).toHaveText(["13:00 – 15:00Forelesning"]);
  await expect(heiing(page)).toHaveCount(0);

  // Ingen oppgaver passerer: I dag med hendelsen står over teksten om tomt filter.
  await page.getByRole("button", { name: "Privat", exact: true }).click();
  await expect(overskrifter(page)).toHaveText(["I dag · 0"]);
  await expect(rader(page)).toHaveCount(1);
  await expect(page.getByText("Ingen oppgaver med dette filteret.")).toBeVisible();
});

test("bare hendelser i dag gir I DAG · 0 uten heiing", async ({ page }) => {
  await start(
    page,
    [oppgave({ id: "s", tekst: "Langt frem", frist: "2026-12-01" })],
    [hendelse({ id: "h", tittel: "Forelesning", start: "13:00", slutt: "15:00" })],
  );
  await expect(overskrifter(page)).toHaveText(["I dag · 0", "Senere · 1"]);
  await expect(elementer(page, "I dag · 0")).toHaveText(["13:00 – 15:00Forelesning"]);
  await expect(heiing(page)).toHaveCount(0);
});

/**
 * Hendelser for grenene som henter dagens hendelser selv (flat liste og uten
 * aktive oppgaver): to i dag i omvendt rekkefølge, én som er over kl. 12:00
 * og én i morgen. Bare de to første skal vises, sortert etter start.
 */
const BLANDET = [
  hendelse({ id: "h-kveld", tittel: "Fotballkamp", start: "18:00", slutt: "20:00" }),
  hendelse({ id: "h-over", tittel: "Forelesning før lunsj", start: "08:00", slutt: "10:00" }),
  hendelse({ id: "h-imorgen", tittel: "Vakt i morgen", dato: "2026-11-05", start: "09:00", slutt: "17:00" }),
  hendelse({ id: "h-ettermiddag", tittel: "Forelesning", start: "13:00", slutt: "15:00" }),
];
const BLANDET_VISES = ["13:00 – 15:00Forelesning", "18:00 – 20:00Fotballkamp"];

test("sortering Prioritet: dagens hendelser står øverst i den flate lista, sortert etter start", async ({ page }) => {
  await start(page, IDAG_TO, BLANDET);
  await page.getByRole("button", { name: /^Sortering:/ }).click();
  await page.getByRole("menuitemradio", { name: "Prioritet" }).click();
  await expect(overskrifter(page)).toHaveCount(0);
  const li = page.getByRole("list", { name: "Oppgaver sortert etter prioritet" }).locator(":scope > li");
  await expect(li).toHaveCount(4);
  await expect(rader(page)).toHaveText(BLANDET_VISES);
  await expect(li.nth(0)).toHaveText(BLANDET_VISES[0]);
  await expect(li.nth(1)).toHaveText(BLANDET_VISES[1]);
  await expect(li.nth(2)).toContainText("Svare veileder");
});

for (const medHendelse of [true, false]) {
  test(`sortering Prioritet med filter uten treff ${medHendelse ? "viser bare hendelsen" : "og uten hendelser gir ingen liste"}`, async ({ page }) => {
    await start(page, IDAG_TO, medHendelse ? [hendelse({ id: "h", tittel: "Forelesning", start: "13:00", slutt: "15:00" })] : []);
    await page.getByRole("button", { name: /^Sortering:/ }).click();
    await page.getByRole("menuitemradio", { name: "Prioritet" }).click();
    await page.getByRole("button", { name: "Privat", exact: true }).click();
    await expect(page.getByText("Ingen oppgaver med dette filteret.")).toBeVisible();
    const liste = page.getByRole("list", { name: "Oppgaver sortert etter prioritet" });
    if (medHendelse) {
      await expect(liste.locator(":scope > li")).toHaveText(["13:00 – 15:00Forelesning"]);
    } else {
      await expect(liste).toHaveCount(0);
    }
  });
}

test("uten aktive oppgaver står dagens hendelser over velkomstteksten, sortert etter start", async ({ page }) => {
  await start(page, [], BLANDET);
  const velkomst = page.getByText("Skriv inn det første du må huske.");
  await expect(velkomst).toBeVisible();
  await expect(rader(page)).toHaveText(BLANDET_VISES);
  const rad = (await rader(page).last().boundingBox())!;
  const tekst = (await velkomst.boundingBox())!;
  expect(rad.y + rad.height).toBeLessThanOrEqual(tekst.y);
});

test("hendelser vises ikke i søketreffene", async ({ page }, info) => {
  await start(page, IDAG_TO, [hendelse({ id: "h", tittel: "Forelesning", start: "13:00", slutt: "15:00" })]);
  const felt = page.getByRole("searchbox", { name: "Søk i oppgaver" });
  if (info.project.name === "mobil" && !(await felt.isVisible())) {
    await page.getByRole("button", { name: "Søk i oppgaver" }).click();
  }
  await felt.fill("Forelesning");
  await expect(page.getByText('Fant ingenting på "Forelesning".', { exact: false })).toBeVisible();
  await expect(rader(page)).toHaveCount(0);
});

for (const modus of ["light", "dark"] as const) {
  test(`axe i ${modus === "light" ? "lys" : "mørk"} modus med hendelser i I dag`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: modus });
    await start(
      page,
      IDAG_TO,
      [
        hendelse({ id: "natt", tittel: "Nattevakt", dato: "2026-11-03", start: "21:00", slutt: "07:30", skjulTittelForKi: true }),
        hendelse({ id: "h", tittel: "Forelesning", start: "13:00", slutt: "15:00" }),
      ],
      "06:00",
    );
    await expect(rader(page)).toHaveCount(2);
    const axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations).toEqual([]);
  });

  test(`axe i ${modus === "light" ? "lys" : "mørk"} modus med hendelse over velkomstteksten`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: modus });
    await start(page, [], [hendelse({ id: "h", tittel: "Forelesning", start: "13:00", slutt: "15:00" })]);
    await expect(rader(page)).toHaveCount(1);
    const axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations).toEqual([]);
  });
}
