import AxeBuilder from "@axe-core/playwright";
import { SVART, expect, test, type Page } from "./fikstur";
import { nyttDokument, type Dokument, type Oppgave } from "@/kjerne/skjema";
import { GJELDENDE_SAMTYKKEVERSJON } from "@/kjerne/samtykke";
import { KI_PÅMINNELSER, LÅS_VALG, oppgavePåminnelse } from "@/kjerne/tekster";

test.use({ timezoneId: "Europe/Oslo" });

const NØKKEL = "duenext";
const ONSDAG = "2026-11-04T12:00:00+01:00";
const JA: NonNullable<Dokument["samtykke"]> = {
  svar: "ja",
  tidspunkt: "2026-11-01T10:00:00.000Z",
  tekstversjon: GJELDENDE_SAMTYKKEVERSJON,
};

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

const LÅST = oppgave({ id: "l", tekst: "Legetime", skjultForKi: true });

/** Legger dokumentet i lageret én gang og låser klokka før appen starter. */
async function start(page: Page, dokument: Partial<Dokument> = {}, sti = "/") {
  await page.clock.install({ time: new Date(ONSDAG) });
  await page.addInitScript(
    ([nøkkel, verdi]) => {
      if (sessionStorage.getItem("lagt-inn")) return;
      sessionStorage.setItem("lagt-inn", "1");
      localStorage.setItem(nøkkel, verdi);
    },
    [NØKKEL, JSON.stringify({ ...nyttDokument(), samtykke: SVART, ...dokument })] as const,
  );
  await page.goto(sti);
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
}

async function lagret(page: Page): Promise<Dokument> {
  return JSON.parse((await page.evaluate((n) => localStorage.getItem(n), NØKKEL))!);
}

const erPc = (page: Page) => (page.viewportSize()?.width ?? 0) >= 1024;
const tekstfelt = (page: Page) => page.getByRole("textbox", { name: "Oppgave", exact: true });
const lås = (page: Page) => page.getByRole("switch", { name: LÅS_VALG.oppgave });
const påminnelse = (page: Page) => page.locator("form [data-ki-paminnelse]");
const skrivefeltPåminnelse = (page: Page) => page.locator("[data-skrivefelt-paminnelse]");
const MED_NOTATER = oppgavePåminnelse(false);

async function nyttSkjema(page: Page) {
  await page.goto("/?ny=oppgave");
  await expect(tekstfelt(page)).toBeFocused();
}

test("lås ny oppgave: 🔒 lagres, og låsikonet med «Skjult for KI» står på kortet og i detaljen", async ({ page }) => {
  await start(page);
  await nyttSkjema(page);
  await tekstfelt(page).fill("Legetime");
  await expect(lås(page)).toHaveAttribute("aria-checked", "false");
  await lås(page).click();
  await expect(lås(page)).toHaveAttribute("aria-checked", "true");
  await page.getByRole("button", { name: "Lagre" }).click();
  await expect(page).toHaveURL(/\/$/);

  const lagretOppgave = (await lagret(page)).oppgaver.find((o) => o.tekst === "Legetime")!;
  expect(lagretOppgave.skjultForKi).toBe(true);
  const kortlenke = page.getByRole("link", { name: /^Legetime/ });
  await expect(kortlenke).toHaveAccessibleName(/Skjult for KI/);
  await kortlenke.click();
  await expect(page.getByRole("region", { name: "Oppgave", exact: true }).getByText("Skjult for KI")).toBeVisible();
});

test("lås opp: Endre → 🔒 av → Lagre fjerner ikonet", async ({ page }) => {
  await start(page, { oppgaver: [LÅST] }, `/?oppgave=${LÅST.id}`);
  await page.getByRole("button", { name: "Endre", exact: true }).click();
  await expect(lås(page)).toHaveAttribute("aria-checked", "true");
  await lås(page).click();
  await page.getByRole("button", { name: "Lagre" }).click();
  await expect(page.getByRole("button", { name: "Endre", exact: true })).toBeVisible();
  await expect(page.getByText("Skjult for KI")).toHaveCount(0);
  expect((await lagret(page)).oppgaver[0].skjultForKi).toBe(false);
});

test("forkast: bare 🔒 snudd gir «Forkaste endringene?», og Forkast lar 🔒 stå", async ({ page }) => {
  await start(page, { oppgaver: [LÅST] }, `/?oppgave=${LÅST.id}`);
  await page.getByRole("button", { name: "Endre", exact: true }).click();
  await lås(page).click();
  await page.getByRole("button", { name: "Tilbake" }).click();
  const dialog = page.getByRole("dialog", { name: "Forkaste endringene?" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Forkast" }).click();
  // Det studenten ser: detaljen er fortsatt låst, og Endre viser 🔒 på.
  await expect(page.getByRole("region", { name: "Oppgave", exact: true }).getByText("Skjult for KI")).toBeVisible();
  await page.getByRole("button", { name: "Endre", exact: true }).click();
  await expect(lås(page)).toHaveAttribute("aria-checked", "true");
  expect((await lagret(page)).oppgaver[0].skjultForKi).toBe(true);
});

test("KI på: påminnelsen under oppgavefeltet, og den beskriver feltet", async ({ page }) => {
  await start(page, { samtykke: JA });
  await nyttSkjema(page);
  await expect(påminnelse(page)).toHaveText(MED_NOTATER);
  await expect(tekstfelt(page)).toHaveAccessibleDescription(new RegExp(MED_NOTATER.replace(/[()]/g, "\\$&")));
  // Under oppgavefeltet, over Frist.
  const feltBoks = (await tekstfelt(page).boundingBox())!;
  const påmBoks = (await påminnelse(page).boundingBox())!;
  expect(påmBoks.y).toBeGreaterThan(feltBoks.y);
  expect(påmBoks.y).toBeLessThan((await page.getByLabel("Frist").boundingBox())!.y);
});

test("notater av: påminnelsen uten «og notatene»", async ({ page }) => {
  await start(page, {
    samtykke: JA,
    innstillinger: { ...nyttDokument().innstillinger, sendAldriNotater: true },
  });
  await nyttSkjema(page);
  await expect(påminnelse(page)).toHaveText(oppgavePåminnelse(true));
  await expect(påminnelse(page)).not.toContainText("og notatene");
});

test("🔒 på: «Sendes ikke til KI.», og tilbake når 🔒 slås av", async ({ page }) => {
  await start(page, { samtykke: JA });
  await nyttSkjema(page);
  await lås(page).click();
  await expect(påminnelse(page)).toHaveText(KI_PÅMINNELSER.oppgaveLåst);
  await expect(tekstfelt(page)).toHaveAccessibleDescription(/Sendes ikke til KI\./);
  await lås(page).click();
  await expect(påminnelse(page)).toHaveText(MED_NOTATER);
});

test("Endre en låst oppgave med KI på: «Sendes ikke til KI.» straks, og teksten om sending når den låses opp", async ({ page }) => {
  await start(page, { samtykke: JA, oppgaver: [LÅST] }, `/?oppgave=${LÅST.id}`);
  await page.getByRole("button", { name: "Endre", exact: true }).click();
  await expect(påminnelse(page)).toHaveText(KI_PÅMINNELSER.oppgaveLåst);
  await lås(page).click();
  await expect(påminnelse(page)).toHaveText(MED_NOTATER);
});

test("panelet «Ny oppgave» har ingen egen beskrivelse; påminnelsen står bare på feltene", async ({ page }) => {
  await start(page, { samtykke: JA });
  await nyttSkjema(page);
  await lås(page).click();
  await expect(page.getByRole("region", { name: "Ny oppgave" })).not.toHaveAttribute("aria-describedby", /.+/);
});

test("KI av: ingen påminnelse i skjemaet eller under skrivefeltet, men bryteren vises", async ({ page }) => {
  await start(page);
  await expect(page.locator("[data-ki-paminnelse]")).toHaveCount(0);
  await nyttSkjema(page);
  await expect(lås(page)).toBeVisible();
  await expect(page.locator("[data-ki-paminnelse]")).toHaveCount(0);
  await expect(tekstfelt(page)).not.toHaveAccessibleDescription(/KI/);
});

test("skrivefelt på PC: påminnelsen i text-on-glow under feltet; ingen på mobil", async ({ page }) => {
  await start(page, { samtykke: JA });
  const skrivefelt = page.getByRole("textbox", { name: "Ny oppgave" });
  if (erPc(page)) {
    await expect(skrivefeltPåminnelse(page)).toBeVisible();
    await expect(skrivefeltPåminnelse(page)).toHaveText(MED_NOTATER);
    await expect(skrivefelt).toHaveAccessibleDescription(MED_NOTATER);
    const farge = await skrivefeltPåminnelse(page).evaluate((e) => getComputedStyle(e).color);
    const glød = await page.evaluate(() => {
      const p = document.createElement("p");
      p.className = "text-text-on-glow";
      document.body.append(p);
      const c = getComputedStyle(p).color;
      p.remove();
      return c;
    });
    expect(farge).toBe(glød);
  } else {
    await expect(page.locator("[data-ki-paminnelse]:visible")).toHaveCount(0);
  }
});

for (const modus of ["light", "dark"] as const) {
  test(`axe i ${modus === "light" ? "lys" : "mørk"} modus, med påminnelse og 🔒`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: modus });
    await start(page, { samtykke: JA });
    const axeForside = await new AxeBuilder({ page }).analyze();
    expect(axeForside.violations).toEqual([]);
    await nyttSkjema(page);
    await lås(page).click();
    const axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations).toEqual([]);
  });
}
