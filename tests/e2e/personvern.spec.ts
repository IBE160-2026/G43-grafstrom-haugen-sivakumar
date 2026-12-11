import AxeBuilder from "@axe-core/playwright";
import { SVART, expect, test, type Page } from "./fikstur";
import { nyttDokument, type Dokument } from "@/kjerne/skjema";
import { GJELDENDE_SAMTYKKEVERSJON } from "@/kjerne/samtykke";
import { DEMO_ADVARSEL, HVA_SENDES_TIL_KI, LAGRING, PERSONVERN_VALG, SAMTYKKETEKST } from "@/kjerne/tekster";

const NØKKEL = "duenext";
const G = GJELDENDE_SAMTYKKEVERSJON;
/** 9. november 2026 kl. 11 i Oslo. */
const NIENDE = "2026-11-09T10:00:00.000Z";

const erPc = (page: Page) => (page.viewportSize()?.width ?? 0) >= 1024;

/** Legger dokumentet i lageret én gang og åpner Personvern og data. */
async function åpne(page: Page, samtykke: NonNullable<Dokument["samtykke"]> = SVART) {
  await page.addInitScript(
    ([nøkkel, verdi]) => {
      if (sessionStorage.getItem("lagt-inn")) return;
      sessionStorage.setItem("lagt-inn", "1");
      localStorage.setItem(nøkkel, verdi);
    },
    [NØKKEL, JSON.stringify({ ...nyttDokument(), samtykke })] as const,
  );
  await page.goto("/personvern");
  await expect(page.getByRole("heading", { level: 1, name: "Personvern og data" })).toBeVisible();
}

async function lagret(page: Page): Promise<Dokument> {
  return JSON.parse((await page.evaluate((n) => localStorage.getItem(n), NØKKEL))!);
}

const kiBryter = (page: Page) => page.getByRole("switch", { name: "KI-forslag" });
const notatBryter = (page: Page) => page.getByRole("switch", { name: "Send aldri notater til KI" });
const spørsmål = (page: Page) => page.getByRole("heading", { level: 2, name: SAMTYKKETEKST.overskrift });

async function ingenAxeBrudd(page: Page) {
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations).toEqual([]);
}

test("innholdet står i fast rekkefølge, og demo-advarselen er nøytral også når KI er av", async ({ page }) => {
  await åpne(page);
  const main = page.locator("main");
  const tekst = (await main.innerText()).replace(/\s+/g, " ");
  const rekkefølge = [
    DEMO_ADVARSEL.tittel,
    "KI-forslag",
    "Send aldri notater til KI",
    PERSONVERN_VALG.sendHendelsestitler.etikett,
    HVA_SENDES_TIL_KI.sendes[0],
    LAGRING.tekst,
    "Eksporter",
    "Slett alle data",
  ];
  const plasser = rekkefølge.map((t) => tekst.indexOf(t));
  expect(plasser.every((p) => p >= 0)).toBe(true);
  expect([...plasser].sort((a, b) => a - b)).toEqual(plasser);
  // Lenken til erklæringen står sist på siden (DOM-rekkefølge).
  const lenker = main.getByRole("link", { name: "Personvernerklæring", exact: true });
  await expect(lenker.first()).toBeVisible();
  expect(tekst.lastIndexOf("Personvernerklæring")).toBeGreaterThan(tekst.indexOf(LAGRING.tekst));

  const advarsel = page.getByRole("note");
  await expect(advarsel).toHaveText(`${DEMO_ADVARSEL.tittel} ${DEMO_ADVARSEL.tekst}`);
  await expect(advarsel).not.toHaveClass(/warn/);
  for (const t of [
    ...HVA_SENDES_TIL_KI.sendes,
    ...HVA_SENDES_TIL_KI.sendesIkke,
    HVA_SENDES_TIL_KI.navnelinje,
    HVA_SENDES_TIL_KI.navnelinjeFR42,
  ]) {
    await expect(main.getByText(t, { exact: false }).first()).toBeVisible();
  }
  // Den gamle linja om telefonnummer står ikke der etter FR-42 (4.10).
  await expect(main.getByText("Skriv ikke navn, telefonnummer", { exact: false })).toHaveCount(0);
});

test("«Send hendelsestitler til KI»: på som standard med hjelpetekst, og av er lagret etter omlasting (5.3)", async ({
  page,
}) => {
  await åpne(page);
  const bryter = page.getByRole("switch", { name: PERSONVERN_VALG.sendHendelsestitler.etikett });
  await expect(bryter).toHaveAttribute("aria-checked", "true");
  await expect(bryter).toHaveAccessibleDescription(PERSONVERN_VALG.sendHendelsestitler.hjelpetekst);
  const høyde = (await bryter.boundingBox())!.height;
  expect(høyde).toBeGreaterThanOrEqual(44);
  await bryter.click();
  await expect(bryter).toHaveAttribute("aria-checked", "false");
  expect((await lagret(page)).innstillinger.sendHendelsestitler).toBe(false);
  await page.reload();
  await expect(bryter).toHaveAttribute("aria-checked", "false");
  expect((await lagret(page)).innstillinger.sendHendelsestitler).toBe(false);
  await bryter.click();
  await expect(bryter).toHaveAttribute("aria-checked", "true");
  expect((await lagret(page)).innstillinger.sendHendelsestitler).toBe(true);
});

test("to kolonner fra lg: «Hva sendes til KI» til høyre for bryterne", async ({ page }) => {
  await åpne(page);
  const brytere = await kiBryter(page).boundingBox();
  const hvaSendes = await page.getByRole("heading", { name: "Hva sendes til KI" }).boundingBox();
  if (erPc(page)) {
    expect(hvaSendes!.x).toBeGreaterThan(brytere!.x + brytere!.width);
    expect(hvaSendes!.y).toBeLessThan(brytere!.y);
  } else {
    expect(hvaSendes!.y).toBeGreaterThan(brytere!.y);
  }
});

test("KI på: bryteren på med «Godkjent 9.11.2026 (tekst vN)»", async ({ page }) => {
  await åpne(page, { svar: "ja", tidspunkt: NIENDE, tekstversjon: G });
  await expect(kiBryter(page)).toHaveAttribute("aria-checked", "true");
  await expect(kiBryter(page)).toHaveAccessibleDescription(`Godkjent 9.11.2026 (tekst v${G})`);
});

test("nei: «Avslått …»; ja til en annen tekstversjon: av, med «teksten er endret siden»", async ({ page }) => {
  await åpne(page, { svar: "nei", tidspunkt: NIENDE, tekstversjon: G });
  await expect(kiBryter(page)).toHaveAttribute("aria-checked", "false");
  await expect(kiBryter(page)).toHaveAccessibleDescription(`Avslått 9.11.2026 (tekst v${G})`);

  await page.evaluate(
    ([nøkkel, verdi]) => localStorage.setItem(nøkkel, verdi),
    [NØKKEL, JSON.stringify({ ...nyttDokument(), samtykke: { svar: "ja", tidspunkt: NIENDE, tekstversjon: G + 1 } })] as const,
  );
  await page.reload();
  await expect(kiBryter(page)).toHaveAttribute("aria-checked", "false");
  await expect(kiBryter(page)).toHaveAccessibleDescription(
    `Godkjent 9.11.2026 (tekst v${G + 1}) – teksten er endret siden`,
  );
});

test("slå av: «nei» lagres med en gang, uten spørsmål", async ({ page }) => {
  await åpne(page, { svar: "ja", tidspunkt: NIENDE, tekstversjon: G });
  await kiBryter(page).click();
  await expect(kiBryter(page)).toHaveAttribute("aria-checked", "false");
  await expect(spørsmål(page)).toHaveCount(0);
  const { samtykke } = await lagret(page);
  expect(samtykke!.svar).toBe("nei");
  expect(samtykke!.tidspunkt).not.toBe(NIENDE);
  await expect(kiBryter(page)).toHaveAccessibleDescription(/^Avslått /);
});

test("slå på etter nei: samtykketeksten først, og ingenting lagres før svar", async ({ page }) => {
  await åpne(page);
  await kiBryter(page).click();
  await expect(spørsmål(page)).toBeFocused();
  await expect(kiBryter(page)).toHaveAttribute("aria-checked", "false");
  await expect(page.getByText(SAMTYKKETEKST.innledning)).toBeVisible();
  const ja = page.getByRole("button", { name: SAMTYKKETEKST.knapper.ja });
  const nei = page.getByRole("button", { name: SAMTYKKETEKST.knapper.nei });
  const [jaBoks, neiBoks] = [await ja.boundingBox(), await nei.boundingBox()];
  expect(jaBoks!.width).toBeCloseTo(neiBoks!.width, 0);
  expect(jaBoks!.y).toBe(neiBoks!.y);
  expect((await lagret(page)).samtykke).toEqual(SVART);
  // Kortet står over bryterne.
  expect((await spørsmål(page).boundingBox())!.y).toBeLessThan((await kiBryter(page).boundingBox())!.y);
  await ingenAxeBrudd(page);
});

test("svar ja: KI på med gjeldende versjon, kortet borte, fokus på bryteren", async ({ page }) => {
  await åpne(page);
  await kiBryter(page).click();
  await page.getByRole("button", { name: SAMTYKKETEKST.knapper.ja }).click();
  await expect(kiBryter(page)).toHaveAttribute("aria-checked", "true");
  await expect(kiBryter(page)).toBeFocused();
  await expect(spørsmål(page)).toHaveCount(0);
  const { samtykke } = await lagret(page);
  expect(samtykke).toMatchObject({ svar: "ja", tekstversjon: G });
  await expect(kiBryter(page)).toHaveAccessibleDescription(/^Godkjent \d{1,2}\.\d{1,2}\.\d{4} \(tekst v\d+\)$/);
});

test("svar nei: kortet borte, bryteren av, fokus på bryteren", async ({ page }) => {
  await åpne(page);
  await kiBryter(page).click();
  await page.getByRole("button", { name: SAMTYKKETEKST.knapper.nei }).click();
  await expect(spørsmål(page)).toHaveCount(0);
  await expect(kiBryter(page)).toHaveAttribute("aria-checked", "false");
  await expect(kiBryter(page)).toBeFocused();
});

test("svar nei etter en eldre «ja»: «nei» lagres, og statusen blir «Avslått …»", async ({ page }) => {
  await åpne(page, { svar: "ja", tidspunkt: NIENDE, tekstversjon: G + 1 });
  await kiBryter(page).click();
  await page.getByRole("button", { name: SAMTYKKETEKST.knapper.nei }).click();
  await expect(kiBryter(page)).toHaveAttribute("aria-checked", "false");
  await expect(kiBryter(page)).toHaveAccessibleDescription(/^Avslått \d{1,2}\.\d{1,2}\.\d{4} \(tekst v\d+\)$/);
  expect((await lagret(page)).samtykke).toMatchObject({ svar: "nei", tekstversjon: G });
});

test("notater: bryteren snus og lagres i innstillinger", async ({ page }) => {
  await åpne(page);
  await expect(notatBryter(page)).toHaveAttribute("aria-checked", "false");
  await notatBryter(page).click();
  await expect(notatBryter(page)).toHaveAttribute("aria-checked", "true");
  expect((await lagret(page)).innstillinger.sendAldriNotater).toBe(true);
  await page.reload();
  await expect(notatBryter(page)).toHaveAttribute("aria-checked", "true");
});

test("tastatur: Tab til bryteren og Space snur den", async ({ page }) => {
  await åpne(page);
  await kiBryter(page).focus();
  await page.keyboard.press("Tab");
  await expect(notatBryter(page)).toBeFocused();
  await page.keyboard.press("Space");
  await expect(notatBryter(page)).toHaveAttribute("aria-checked", "true");
  // Trykkflaten er minst 44 px høy.
  expect((await notatBryter(page).boundingBox())!.height).toBeGreaterThanOrEqual(44);
});

test.describe("sperret skriving", () => {
  test.use({ medSamtykke: false });

  test("notatbryteren endrer ingenting, og banneret står", async ({ page }) => {
    await page.addInitScript(() => {
      Storage.prototype.getItem = () => {
        throw new DOMException("Blokkert", "SecurityError");
      };
    });
    // Lageret kan ikke leses, så appen starter i oppsettet; svaret gjelder i økta (3.3).
    // Ny lasting ville gitt oppsettet igjen, så vi går videre uten å laste på nytt.
    await page.goto("/personvern");
    await page.getByRole("button", { name: "Hopp over" }).click();
    await page.getByRole("button", { name: SAMTYKKETEKST.knapper.nei }).click();
    await expect(page).toHaveURL(/\/$/);
    await page.getByRole("link", { name: "Innstillinger" }).first().click();
    await page.getByRole("main").getByRole("link", { name: "Personvern og data" }).click();
    await expect(page).toHaveURL(/\/personvern$/);
    const banner = page.getByRole("alert").filter({ hasText: "Nettleseren lar ikke appen lagre." });
    await expect(banner).toBeVisible();

    await notatBryter(page).click();
    await expect(notatBryter(page)).toHaveAttribute("aria-checked", "false");
    await expect(banner).toBeVisible();
  });

  test("KI-bryteren gjelder bare i økta: på via samtykket og av igjen, banneret står og ingenting lagres", async ({ page }) => {
    await page.addInitScript(() => {
      // Den ekte `getItem` tas vare på, så testen kan se at ingenting er skrevet.
      const ekte = Storage.prototype.getItem;
      (window as unknown as { lesEkte: (n: string) => string | null }).lesEkte = (n) =>
        ekte.call(localStorage, n);
      Storage.prototype.getItem = () => {
        throw new DOMException("Blokkert", "SecurityError");
      };
    });
    // Som over: oppsettet først, så Personvern og data uten ny lasting.
    await page.goto("/personvern");
    await page.getByRole("button", { name: "Hopp over" }).click();
    await page.getByRole("button", { name: SAMTYKKETEKST.knapper.nei }).click();
    await expect(page).toHaveURL(/\/$/);
    await page.getByRole("link", { name: "Innstillinger" }).first().click();
    await page.getByRole("main").getByRole("link", { name: "Personvern og data" }).click();
    await expect(page).toHaveURL(/\/personvern$/);
    const banner = page.getByRole("alert").filter({ hasText: "Nettleseren lar ikke appen lagre." });
    await expect(banner).toBeVisible();
    await expect(kiBryter(page)).toHaveAttribute("aria-checked", "false");

    // På: samtykketeksten først, og «ja» slår KI på i økta (3.3, `settSamtykke`).
    await kiBryter(page).click();
    await expect(spørsmål(page)).toBeVisible();
    await page.getByRole("button", { name: SAMTYKKETEKST.knapper.ja }).click();
    await expect(spørsmål(page)).toHaveCount(0);
    await expect(kiBryter(page)).toHaveAttribute("aria-checked", "true");
    await expect(kiBryter(page)).toBeFocused();
    await expect(banner).toBeVisible();

    // Av: «nei» med en gang, uten spørsmål.
    await kiBryter(page).click();
    await expect(spørsmål(page)).toHaveCount(0);
    await expect(kiBryter(page)).toHaveAttribute("aria-checked", "false");
    await expect(banner).toBeVisible();

    // Ingenting er skrevet til lageret i økta.
    expect(await page.evaluate((n) => (window as unknown as { lesEkte: (n: string) => string | null }).lesEkte(n), NØKKEL)).toBeNull();
  });
});

test("navigasjon: fra Innstillinger, tilbakepil og sidemenyen på PC", async ({ page }) => {
  await page.goto("/innstillinger");
  await page.getByRole("main").getByRole("link", { name: "Personvern og data" }).click();
  await expect(page).toHaveURL(/\/personvern$/);
  await expect(page.getByRole("heading", { level: 1, name: "Personvern og data" })).toBeVisible();
  // 1c: synlig «Tilbake», og navnet begynner med den synlige teksten.
  await expect(page.getByRole("link", { name: "Tilbake til Innstillinger" })).toHaveText("Tilbake");
  await page.getByRole("link", { name: "Tilbake til Innstillinger" }).click();
  await expect(page).toHaveURL(/\/innstillinger$/);

  if (erPc(page)) {
    const meny = page.getByRole("navigation", { name: "Hovedmeny" });
    await meny.getByRole("link", { name: "Personvern og data" }).click();
    await expect(page).toHaveURL(/\/personvern$/);
    await expect(meny.getByRole("link", { name: "Personvern og data" })).toHaveAttribute("aria-current", "page");
    await expect(meny.getByRole("link", { name: "Innstillinger" })).not.toHaveAttribute("aria-current", "page");
  } else {
    await page.goto("/personvern");
    await expect(page.getByRole("banner").getByRole("link", { name: "Innstillinger" })).toHaveAttribute(
      "aria-current",
      "true",
    );
  }
});

for (const modus of ["light", "dark"] as const) {
  test(`axe i ${modus === "light" ? "lys" : "mørk"} modus, med KI på`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: modus });
    await åpne(page, { svar: "ja", tidspunkt: NIENDE, tekstversjon: G });
    await ingenAxeBrudd(page);
  });
}

for (const modus of ["light", "dark"] as const) {
  test(`axe i ${modus === "light" ? "lys" : "mørk"} modus, med samtykketeksten åpen`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: modus });
    await åpne(page);
    await kiBryter(page).click();
    await expect(spørsmål(page)).toBeVisible();
    await ingenAxeBrudd(page);
  });
}
