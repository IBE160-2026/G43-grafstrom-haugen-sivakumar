import AxeBuilder from "@axe-core/playwright";
import { besvart, expect, test, type Page } from "./fikstur";
import { nyttDokument, type Dokument, type Oppgave, type Økt } from "@/kjerne/skjema";
import { GJELDENDE_SAMTYKKEVERSJON } from "@/kjerne/samtykke";

test.use({ timezoneId: "Europe/Oslo" });

const NØKKEL = "duenext";
// Fredag 4. desember 2026 kl. 08 i Oslo.
const FREDAG = "2026-12-04T08:00:00+01:00";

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

function økt(felt: Partial<Økt> & { id: string; oppgaveId: string; dato: string }): Økt {
  return {
    start: "10:00",
    slutt: "12:00",
    kilde: "manuell",
    avhuket: null,
    createdAt: "2026-11-01T10:00:00.000Z",
    ...felt,
  };
}

const INNLEVERING = oppgave({ id: "a", tekst: "Innlevering", frist: "2026-12-10", etikett: "Skole" });

/** Legger dokumentet i lageret én gang og låser klokka før appen starter. */
async function start(page: Page, dokument: Partial<Dokument>, sti = "/") {
  const lagret = besvart({ ...nyttDokument(), oppgaver: [INNLEVERING], ...dokument });
  await page.clock.install({ time: new Date(FREDAG) });
  await page.addInitScript(
    ([nøkkel, verdi]) => {
      if (sessionStorage.getItem("lagt-inn")) return;
      sessionStorage.setItem("lagt-inn", "1");
      localStorage.setItem(nøkkel, verdi);
    },
    [NØKKEL, JSON.stringify(lagret)] as const,
  );
  await page.goto(sti);
}

const erMobil = (page: Page) => (page.viewportSize()?.width ?? 0) < 1024;
const detalj = (page: Page) => page.getByRole("region", { name: "Oppgave", exact: true });
const leggTil = (page: Page) => page.getByRole("button", { name: "+ Legg til økt" });
const skjema = (page: Page) => page.getByRole("form", { name: "Ny økt" });
const dato = (page: Page) => skjema(page).getByLabel("Dato");
const startfelt = (page: Page) => skjema(page).getByLabel("Start");
const sluttfelt = (page: Page) => skjema(page).getByLabel("Slutt");
const øktkort = (page: Page) => page.locator("[data-okt-id]").filter({ has: page.getByRole("link") });
const detaljøkter = (page: Page) =>
  detalj(page).getByRole("region", { name: "Økter" }).getByRole("listitem");
/** Dato og tid på øktene i detaljen, uten «…»-knappen. */
const detaljtider = (page: Page) => detaljøkter(page).locator("[data-okt-tid]");

async function lagrede(page: Page): Promise<Økt[]> {
  return page.evaluate((nøkkel) => JSON.parse(localStorage.getItem(nøkkel)!).økter, NØKKEL);
}

/** Radene (`li`) under en gruppeoverskrift. */
function elementer(page: Page, overskrift: string) {
  return page
    .getByRole("heading", { level: 2, name: overskrift })
    .locator("xpath=following-sibling::ul[1]")
    .locator(":scope > li");
}

async function fyllUt(page: Page, felt: { dato: string; start: string; slutt: string }) {
  await dato(page).fill(felt.dato);
  await startfelt(page).fill(felt.start);
  await sluttfelt(page).fill(felt.slutt);
}

/** Går fra detaljen tilbake til lista på mobil. På PC står lista ved siden av. */
async function tilLista(page: Page) {
  if (erMobil(page)) await page.getByRole("button", { name: "Tilbake" }).click();
  await expect(page.getByRole("heading", { level: 1, name: /^Hei/ })).toBeVisible();
}

test("legg til en økt: lagret som manuell, i detaljen og i lista for sin dato, og raden åpner oppgaven", async ({
  page,
}) => {
  await start(page, {}, "/?oppgave=a");
  await expect(detalj(page)).toBeVisible();
  await leggTil(page).click();
  await expect(dato(page)).toBeFocused();
  await fyllUt(page, { dato: "2026-12-04", start: "10:00", slutt: "12:00" });
  await skjema(page).getByRole("button", { name: "Lagre" }).click();

  await expect(skjema(page)).toHaveCount(0);
  await expect(leggTil(page)).toBeFocused();
  await expect(detaljtider(page)).toHaveText(["Fredag 4. des 10:00 – 12:00"]);
  expect(await lagrede(page)).toEqual([
    {
      id: expect.any(String),
      oppgaveId: "a",
      dato: "2026-12-04",
      start: "10:00",
      slutt: "12:00",
      kilde: "manuell",
      avhuket: null,
      // Klokka går fra FREDAG, så millisekundene varierer.
      createdAt: expect.stringMatching(/^2026-12-04T07:0/),
    },
  ]);

  await tilLista(page);
  const idag = elementer(page, "I dag · 1");
  await expect(idag).toHaveCount(1);
  await expect(idag.nth(0).getByRole("link")).toHaveText("Økt 1/1 – Innlevering");
  await expect(idag.nth(0)).toContainText("10:00 – 12:00");
  // Avkrysningsringen (6.2).
  await expect(idag.nth(0).getByRole("button")).toHaveAccessibleName("Huk av: Økt 1/1 – Innlevering");

  await idag.nth(0).getByRole("link").click();
  await expect(page).toHaveURL(/\?oppgave=a$/);
  await expect(detalj(page).getByRole("heading", { level: 1 })).toHaveText("Innlevering");
});

test("n/N: tre økter 6.12, 4.12 og 5.12 nummereres etter dato", async ({ page }) => {
  await start(page, {
    økter: [
      økt({ id: "c", oppgaveId: "a", dato: "2026-12-06" }),
      økt({ id: "a1", oppgaveId: "a", dato: "2026-12-04", start: "09:00", slutt: "10:00" }),
      økt({ id: "b", oppgaveId: "a", dato: "2026-12-05" }),
    ],
  });
  await expect(elementer(page, "I dag · 1").getByRole("link")).toHaveText(["Økt 1/3 – Innlevering"]);
  await expect(elementer(page, "Denne uken · 2").getByRole("link")).toHaveText([
    "Økt 2/3 – Innlevering",
    "Økt 3/3 – Innlevering",
  ]);
  await expect(elementer(page, "Senere · 1").getByRole("link")).toHaveText(["Innlevering"]);
});

test("økt i går som ikke er huket av, står i Forfalt", async ({ page }) => {
  await start(page, { økter: [økt({ id: "x", oppgaveId: "a", dato: "2026-12-03" })] });
  const forfalt = elementer(page, "Forfalt · 1");
  // «(Forfalt)» står bare for skjermlesere.
  await expect(forfalt.getByRole("link")).toHaveText(["Økt 1/1 – Innlevering (Forfalt)"]);
  await expect(forfalt.nth(0)).toContainText("i går 10:00 – 12:00");
});

test("Prioritet: øktene står rett etter oppgaven sin med dag og tid, og den forfalte er merket", async ({ page }) => {
  await start(page, {
    oppgaver: [
      // Fristen er fristdagen til økta l1, så den ikke får «⚠ Etter fristen» (6.8).
      oppgave({ id: "lav", tekst: "Vakt", prioritet: "Lav", frist: "2026-12-07" }),
      { ...INNLEVERING, prioritet: "Høy" },
    ],
    økter: [
      økt({ id: "a2", oppgaveId: "a", dato: "2026-12-05" }),
      økt({ id: "a1", oppgaveId: "a", dato: "2026-12-03" }),
      økt({ id: "l1", oppgaveId: "lav", dato: "2026-12-07", start: "14:00", slutt: "15:30" }),
    ],
  });
  await page.getByRole("button", { name: /^Sortering:/ }).click();
  await page.getByRole("menuitemradio", { name: "Prioritet" }).click();

  const li = page.getByRole("list", { name: "Oppgaver sortert etter prioritet" }).locator(":scope > li");
  await expect(li.getByRole("link")).toHaveText([
    "Innlevering",
    "Økt 1/2 – Innlevering (Forfalt)",
    "Økt 2/2 – Innlevering",
    "Vakt",
    "Økt 1/1 – Vakt",
  ]);
  await expect(li.nth(1)).toContainText("i går 10:00 – 12:00");
  await expect(li.nth(2)).toContainText("i morgen 10:00 – 12:00");
  await expect(li.nth(4)).toContainText("7. des 14:00 – 15:30");
  // Forfalt: stripe i varselfarge og «Forfalt» for skjermlesere.
  await expect(li.nth(1).locator("[data-okt-id]")).toHaveClass(/border-l-warn/);
  await expect(li.nth(2).locator("[data-okt-id]")).not.toHaveClass(/border-l-warn/);
  await expect(li.nth(2).getByText("(Forfalt)")).toHaveCount(0);
});

test("detaljen viser øktene sortert etter dato", async ({ page }) => {
  await start(
    page,
    {
      økter: [
        økt({ id: "c", oppgaveId: "a", dato: "2026-12-06" }),
        økt({ id: "a1", oppgaveId: "a", dato: "2026-12-04" }),
        økt({ id: "b", oppgaveId: "a", dato: "2026-12-05" }),
      ],
    },
    "/?oppgave=a",
  );
  await expect(detaljtider(page)).toHaveText([
    "Fredag 4. des 10:00 – 12:00",
    "Lørdag 5. des 10:00 – 12:00",
    "Søndag 6. des 10:00 – 12:00",
  ]);
});

test("PC: øktkortet er valgt når oppgaven står i detaljen", async ({ page }) => {
  test.skip(test.info().project.name !== "pc", "Lista og detaljen står side om side fra lg");
  await start(page, { økter: [økt({ id: "x", oppgaveId: "a", dato: "2026-12-04" })] }, "/?oppgave=a");
  await expect(detalj(page)).toBeVisible();
  const lenke = øktkort(page).getByRole("link");
  await expect(lenke).toHaveAttribute("aria-current", "true");
  await expect(øktkort(page)).toHaveClass(/border-accent-ink/);
});

test("filter Jobb skjuler økta på en Skole-oppgave", async ({ page }) => {
  await start(page, {
    oppgaver: [INNLEVERING, oppgave({ id: "j", tekst: "Vakt", etikett: "Jobb", frist: "2026-12-04" })],
    økter: [økt({ id: "x", oppgaveId: "a", dato: "2026-12-04" })],
  });
  await expect(elementer(page, "I dag · 2").getByRole("link")).toHaveText(["Økt 1/1 – Innlevering", "Vakt"]);
  await page.getByRole("button", { name: "Jobb", exact: true }).click();
  await expect(elementer(page, "I dag · 1").getByRole("link")).toHaveText(["Vakt"]);
  await expect(øktkort(page)).toHaveCount(0);
});

test("slutt før start: feilen står ved feltet, innholdet beholdes og ingenting lagres; Avbryt lukker", async ({
  page,
}) => {
  await start(page, {}, "/?oppgave=a");
  await leggTil(page).click();
  await fyllUt(page, { dato: "2026-12-04", start: "12:00", slutt: "10:00" });
  await skjema(page).getByRole("button", { name: "Lagre" }).click();

  await expect(skjema(page).getByText("Slutt må være etter start")).toBeVisible();
  await expect(sluttfelt(page)).toHaveAttribute("aria-invalid", "true");
  await expect(sluttfelt(page)).toBeFocused();
  await expect(sluttfelt(page)).toHaveAccessibleDescription("Slutt må være etter start");
  await expect(startfelt(page)).toHaveValue("12:00");
  await expect(sluttfelt(page)).toHaveValue("10:00");
  await expect(dato(page)).toHaveValue("2026-12-04");
  expect(await lagrede(page)).toEqual([]);

  await skjema(page).getByRole("button", { name: "Avbryt" }).click();
  await expect(skjema(page)).toHaveCount(0);
  await expect(leggTil(page)).toBeFocused();
  expect(await lagrede(page)).toEqual([]);
});

test("Esc i skjemaet er Avbryt og lukker ikke detaljen", async ({ page }) => {
  await start(page, {}, "/?oppgave=a");
  await leggTil(page).click();
  await dato(page).fill("2026-12-04");
  await page.keyboard.press("Escape");
  await expect(skjema(page)).toHaveCount(0);
  await expect(detalj(page)).toBeVisible();
  await expect(leggTil(page)).toBeFocused();
});

test("KI av og 🔒: knappen vises og virker", async ({ page }) => {
  await start(
    page,
    {
      oppgaver: [{ ...INNLEVERING, skjultForKi: true }],
      samtykke: { svar: "ja", tidspunkt: "2026-11-01T10:00:00.000Z", tekstversjon: GJELDENDE_SAMTYKKEVERSJON },
    },
    "/?oppgave=a",
  );
  await expect(detalj(page).getByText("Skjult for KI")).toBeVisible();
  await leggTil(page).click();
  await fyllUt(page, { dato: "2026-12-05", start: "02:00", slutt: "02:15" });
  await skjema(page).getByRole("button", { name: "Lagre" }).click();
  await expect(detaljtider(page)).toHaveText(["Lørdag 5. des 02:00 – 02:15"]);
});

test("KI av (svar nei): knappen vises og virker", async ({ page }) => {
  // `besvart` gir svaret «nei».
  await start(page, {}, "/?oppgave=a");
  await leggTil(page).click();
  await fyllUt(page, { dato: "2026-12-20", start: "10:00", slutt: "11:00" });
  await skjema(page).getByRole("button", { name: "Lagre" }).click();
  await expect(detaljtider(page)).toHaveText(["Søndag 20. des 10:00 – 11:00"]);
  expect(await lagrede(page)).toHaveLength(1);
});

test("fullført oppgave har ingen «+ Legg til økt»", async ({ page }) => {
  await start(page, { oppgaver: [{ ...INNLEVERING, fullført: "2026-12-03T10:00:00.000Z" }] }, "/?oppgave=a");
  await expect(detalj(page).getByRole("heading", { level: 1 })).toHaveText("Innlevering");
  await expect(leggTil(page)).toHaveCount(0);
});

for (const modus of ["light", "dark"] as const) {
  test(`axe i ${modus === "light" ? "lys" : "mørk"} modus: øktkort, øktene i detaljen og skjemaet`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: modus });
    await start(page, {
      økter: [
        økt({ id: "x", oppgaveId: "a", dato: "2026-12-03" }),
        økt({ id: "y", oppgaveId: "a", dato: "2026-12-04" }),
      ],
    });
    await expect(øktkort(page)).toHaveCount(2);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    await øktkort(page).first().getByRole("link").click();
    await expect(detaljøkter(page)).toHaveCount(2);
    await leggTil(page).click();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    await fyllUt(page, { dato: "2026-12-04", start: "12:00", slutt: "10:00" });
    await skjema(page).getByRole("button", { name: "Lagre" }).click();
    await expect(skjema(page).getByText("Slutt må være etter start")).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    // Trykkflatene er minst 44 px høye.
    for (const knapp of [skjema(page).getByRole("button", { name: "Lagre" }), skjema(page).getByRole("button", { name: "Avbryt" })]) {
      expect((await knapp.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
    for (const kort of await øktkort(page).all()) {
      if (await kort.isVisible()) expect((await kort.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
  });
}

// ---------------------------------------------------------------------------
// 6.2: Endre tid, Slett og avhuking
// ---------------------------------------------------------------------------

const TRE = [
  økt({ id: "x1", oppgaveId: "a", dato: "2026-12-04" }),
  økt({ id: "x2", oppgaveId: "a", dato: "2026-12-05" }),
  økt({ id: "x3", oppgaveId: "a", dato: "2026-12-06" }),
];
const meny = (page: Page, id: string) => page.locator(`[data-okt-meny="${id}"]`);
const endreSkjema = (page: Page) => page.getByRole("form", { name: "Endre økt" });
const slettedialog = (page: Page) => page.getByRole("dialog", { name: "Slette økta?" });
const ring = (page: Page, id: string) => page.locator(`[data-okt-ring="${id}"]`);

async function velg(page: Page, id: string, valg: "Endre tid" | "Slett") {
  await meny(page, id).click();
  await page.getByRole("menuitem", { name: valg }).click();
}

test("Endre tid: skjemaet er fylt ut, bare den ene økta endres, og n/N og lista følger ny dato", async ({ page }) => {
  const avhuket = { ...TRE[0], kilde: "ki" as const, avhuket: "2026-12-04T07:00:00.000Z" };
  await start(page, { økter: [avhuket, TRE[1], TRE[2]] }, "/?oppgave=a");
  await expect(meny(page, "x1")).toHaveAccessibleName("Mer for Økt 1/3 – Innlevering");
  await velg(page, "x1", "Endre tid");

  const f = endreSkjema(page);
  await expect(f.getByLabel("Dato")).toBeFocused();
  await expect(f.getByLabel("Dato")).toHaveValue("2026-12-04");
  await expect(f.getByLabel("Start")).toHaveValue("10:00");
  await expect(f.getByLabel("Slutt")).toHaveValue("12:00");
  await f.getByLabel("Dato").fill("2026-12-07");
  await f.getByLabel("Start").fill("14:00");
  await f.getByLabel("Slutt").fill("15:00");
  await f.getByRole("button", { name: "Lagre" }).click();

  await expect(endreSkjema(page)).toHaveCount(0);
  await expect(meny(page, "x1")).toBeFocused();
  await expect(meny(page, "x1")).toHaveAccessibleName("Mer for Økt 3/3 – Innlevering");
  await expect(detaljtider(page)).toHaveText([
    "Lørdag 5. des 10:00 – 12:00",
    "Søndag 6. des 10:00 – 12:00",
    "Mandag 7. des 14:00 – 15:00 (huket av)",
  ]);
  expect(await lagrede(page)).toEqual([
    { ...avhuket, dato: "2026-12-07", start: "14:00", slutt: "15:00" },
    TRE[1],
    TRE[2],
  ]);

  await tilLista(page);
  await expect(elementer(page, "Denne uken · 2").getByRole("link")).toHaveText([
    "Økt 1/3 – Innlevering",
    "Økt 2/3 – Innlevering",
  ]);
  await expect(page.locator('[data-okt-id="x1"]').getByRole("link")).toHaveText("Økt 3/3 – Innlevering (huket av)");
});

test("Endre tid med slutt før start: feilen står ved feltet og ingenting lagres; Avbryt gir fokus til «…»", async ({
  page,
}) => {
  await start(page, { økter: TRE }, "/?oppgave=a");
  await velg(page, "x2", "Endre tid");
  const f = endreSkjema(page);
  await f.getByLabel("Slutt").fill("09:00");
  await f.getByRole("button", { name: "Lagre" }).click();
  await expect(f.getByText("Slutt må være etter start")).toBeVisible();
  await expect(f.getByLabel("Slutt")).toHaveValue("09:00");
  expect(await lagrede(page)).toEqual(TRE);

  await f.getByRole("button", { name: "Avbryt" }).click();
  await expect(endreSkjema(page)).toHaveCount(0);
  await expect(meny(page, "x2")).toBeFocused();
  expect(await lagrede(page)).toEqual(TRE);
});

test("Slett: dialogen med Avbryt først, så er økta borte, n/N regnes på nytt og fokus går videre", async ({ page }) => {
  await start(page, { økter: TRE }, "/?oppgave=a");
  await velg(page, "x2", "Slett");
  await expect(slettedialog(page)).toBeVisible();
  await expect(slettedialog(page)).toHaveAccessibleDescription("Det kan ikke angres.");
  await expect(slettedialog(page).getByRole("button", { name: "Avbryt" })).toBeFocused();

  // Avbryt endrer ingenting.
  await slettedialog(page).getByRole("button", { name: "Avbryt" }).click();
  await expect(slettedialog(page)).toHaveCount(0);
  await expect(meny(page, "x2")).toBeFocused();
  expect(await lagrede(page)).toEqual(TRE);

  await velg(page, "x2", "Slett");
  await slettedialog(page).getByRole("button", { name: "Slett" }).click();
  await expect(slettedialog(page)).toHaveCount(0);
  await expect(detaljtider(page)).toHaveText(["Fredag 4. des 10:00 – 12:00", "Søndag 6. des 10:00 – 12:00"]);
  await expect(meny(page, "x3")).toBeFocused();
  await expect(meny(page, "x3")).toHaveAccessibleName("Mer for Økt 2/2 – Innlevering");
  expect(await lagrede(page)).toEqual([TRE[0], TRE[2]]);

  // Siste økt: fokus til «+ Legg til økt».
  await velg(page, "x3", "Slett");
  await slettedialog(page).getByRole("button", { name: "Slett" }).click();
  await expect(leggTil(page)).toBeFocused();

  await tilLista(page);
  await expect(elementer(page, "I dag · 1").getByRole("link")).toHaveText(["Økt 1/1 – Innlevering"]);
});

test("tastatur i «…»-menyen, slettedialogen og Endre tid", async ({ page }) => {
  await start(page, { økter: TRE }, "/?oppgave=a");
  await meny(page, "x1").focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitem", { name: "Endre tid" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("menuitem", { name: "Slett" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(meny(page, "x1")).toBeFocused();
  await expect(detalj(page)).toBeVisible();

  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  await expect(slettedialog(page).getByRole("button", { name: "Avbryt" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(slettedialog(page)).toHaveCount(0);
  await expect(meny(page, "x1")).toBeFocused();
  await expect(detalj(page)).toBeVisible();
  expect(await lagrede(page)).toEqual(TRE);

  // Endre tid med tastaturet, og Esc i skjemaet er Avbryt.
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await expect(endreSkjema(page).getByLabel("Dato")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(endreSkjema(page)).toHaveCount(0);
  await expect(meny(page, "x1")).toBeFocused();
  await expect(detalj(page)).toBeVisible();
});

test("ringen: huk av en økt i dag, den står med strek over i «I dag», og trykk igjen angrer", async ({ page }) => {
  await start(page, { økter: [TRE[0]] });
  const r = ring(page, "x1");
  await expect(r).toHaveAccessibleName("Huk av: Økt 1/1 – Innlevering");
  const boks = (await r.boundingBox())!;
  expect(boks.width).toBeGreaterThanOrEqual(44);
  expect(boks.height).toBeGreaterThanOrEqual(44);

  await r.click();
  await expect(r).toHaveAccessibleName("Angre avhuking: Økt 1/1 – Innlevering");
  await expect(r.locator("[data-ring]")).toHaveClass(/bg-accent/);
  const idag = elementer(page, "I dag · 1");
  // «(huket av)» står bare for skjermlesere.
  await expect(idag.getByRole("link")).toHaveText(["Økt 1/1 – Innlevering (huket av)"]);
  await expect(idag.locator("p.text-task-title")).toHaveClass(/line-through/);
  const [lagret] = await lagrede(page);
  expect(lagret.avhuket).toMatch(/^2026-12-04T07:0/);
  const oppgaver = await page.evaluate((n) => JSON.parse(localStorage.getItem(n)!).oppgaver, NØKKEL);
  expect(oppgaver[0].fullført).toBeNull();
  await expect(page.getByText("Flyttet til Arkiv")).toHaveCount(0);

  await r.click();
  await expect(r).toHaveAccessibleName("Huk av: Økt 1/1 – Innlevering");
  await expect(idag.locator("p.text-task-title")).not.toHaveClass(/line-through/);
  await expect(idag.getByRole("link")).toHaveText(["Økt 1/1 – Innlevering"]);
  expect((await lagrede(page))[0].avhuket).toBeNull();
});

test("fokus: når oppgaven i «I dag» hukes av med tastaturet, går fokus til ringen på økta under", async ({ page }) => {
  // Økter står først på samme dato, så økta ligger i morgen, rett under oppgaven. Den hører til
  // en annen oppgave, fordi øktene til en fullført oppgave forsvinner fra lista.
  await start(page, {
    oppgaver: [oppgave({ id: "v", tekst: "Vakt", frist: "2026-12-04" }), INNLEVERING],
    økter: [økt({ id: "x2", oppgaveId: "a", dato: "2026-12-05" })],
  });
  const oppgavering = page.getByRole("button", { name: "Huk av: Vakt" });
  await oppgavering.focus();
  await page.keyboard.press("Enter");
  await expect(ring(page, "x2")).toBeFocused();
});

test("fokus: hukes den eneste synlige ringen av og kortet forsvinner, går fokus til skrivefeltet eller FAB-en", async ({
  page,
}) => {
  // Oppgaven uten frist står i «Ingen frist», som felles sammen, så den forfalte økta har eneste synlige ring.
  await start(page, {
    oppgaver: [{ ...INNLEVERING, frist: null }],
    økter: [økt({ id: "g", oppgaveId: "a", dato: "2026-12-03" })],
  });
  await page.getByRole("button", { name: "Ingen frist · 1" }).click();
  await ring(page, "g").focus();
  await page.keyboard.press("Enter");
  await expect(ring(page, "g")).toHaveCount(0);
  if (erMobil(page)) await expect(page.getByRole("link", { name: "Ny oppgave" })).toBeFocused();
  else await expect(page.getByRole("textbox", { name: "Ny oppgave" })).toBeFocused();
});

test("ett skjema om gangen: Endre tid lukker «Ny økt»", async ({ page }) => {
  await start(page, { økter: TRE }, "/?oppgave=a");
  await leggTil(page).click();
  await expect(skjema(page)).toBeVisible();
  await velg(page, "x2", "Endre tid");
  await expect(skjema(page)).toHaveCount(0);
  await expect(endreSkjema(page)).toBeVisible();
});

test("ringen: en forfalt økt som hukes av, forsvinner fra lista og står med strek over i detaljen", async ({
  page,
}) => {
  await start(page, { økter: [økt({ id: "g", oppgaveId: "a", dato: "2026-12-03" }), TRE[0]] });
  await expect(elementer(page, "Forfalt · 1").getByRole("link")).toHaveText(["Økt 1/2 – Innlevering (Forfalt)"]);
  await ring(page, "g").focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 2, name: /^Forfalt/ })).toHaveCount(0);
  await expect(ring(page, "g")).toHaveCount(0);
  // Fokus går til neste ring.
  await expect(ring(page, "x1")).toBeFocused();
  // N teller fortsatt begge.
  await expect(elementer(page, "I dag · 1").getByRole("link")).toHaveText(["Økt 2/2 – Innlevering"]);

  await page.locator('[data-okt-id="x1"]').getByRole("link").click();
  await expect(detaljtider(page).first()).toHaveText("Torsdag 3. des 10:00 – 12:00 (huket av)");
  await expect(detaljtider(page).first()).toHaveClass(/line-through/);
  await expect(detaljtider(page).nth(1)).not.toHaveClass(/line-through/);
});

test("fullført oppgave: øktene står i detaljen uten «…»-meny", async ({ page }) => {
  await start(
    page,
    { oppgaver: [{ ...INNLEVERING, fullført: "2026-12-03T10:00:00.000Z" }], økter: TRE },
    "/?oppgave=a",
  );
  await expect(detaljtider(page)).toHaveCount(3);
  await expect(page.getByRole("button", { name: /^Mer for Økt/ })).toHaveCount(0);
});

for (const modus of ["light", "dark"] as const) {
  test(`axe i ${modus === "light" ? "lys" : "mørk"} modus: ringen, «…»-menyen, Endre tid og slettedialogen`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: modus });
    await start(page, {
      økter: [
        { ...TRE[0], avhuket: "2026-12-04T07:00:00.000Z" },
        TRE[1],
        økt({ id: "g", oppgaveId: "a", dato: "2026-12-03" }),
      ],
    });
    await expect(ring(page, "x1")).toHaveAccessibleName(/^Angre avhuking/);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    await page.locator('[data-okt-id="x1"]').getByRole("link").click();
    await meny(page, "x1").click();
    await expect(page.getByRole("menu")).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    await page.getByRole("menuitem", { name: "Endre tid" }).click();
    await expect(endreSkjema(page)).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await endreSkjema(page).getByRole("button", { name: "Avbryt" }).click();

    await velg(page, "x2", "Slett");
    await expect(slettedialog(page)).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    expect((await slettedialog(page).getByRole("button", { name: "Slett" }).boundingBox())!.height).toBeGreaterThanOrEqual(44);
  });
}
