import { readFile, writeFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "./fikstur";
import { nyttDokument, type Dokument, type Oppgave } from "@/kjerne/skjema";
import { GJELDENDE_SAMTYKKEVERSJON } from "@/kjerne/samtykke";
import { EKSPORT_ADVARSEL, IMPORT_DIALOG, SLETT_ALLE_DATA_DIALOG } from "@/kjerne/tekster";

const NØKKEL = "duenext";

function oppgave(felt: Partial<Oppgave> & { id: string; tekst: string }): Oppgave {
  return {
    frist: null,
    prosjekt: "IBE160",
    etikett: "Skole",
    prioritet: "Høy",
    sammendrag: null,
    notater: "Husk forsiden",
    skjultForKi: false,
    createdAt: "2026-11-01T10:00:00.000Z",
    fullført: null,
    forslag: null,
    ventendeKall: null,
    ...felt,
  };
}

/** Saras data på den gamle PC-en: oppgaver, navn, tema, KI på og et ventende kall. */
const SARA: Dokument = {
  ...nyttDokument(),
  oppgaver: [
    oppgave({ id: "a", tekst: "Levere oblig", ventendeKall: { id: "k1", type: "forslag" } }),
    oppgave({ id: "b", tekst: "Lese kapittel 4", skjultForKi: true }),
  ],
  innstillinger: { modus: "lys", tema: "grønn", sendAldriNotater: true, sendHendelsestitler: true },
  profil: { fornavn: "Sara" },
  samtykke: { svar: "ja", tidspunkt: "2026-11-09T10:00:00.000Z", tekstversjon: GJELDENDE_SAMTYKKEVERSJON },
};

async function leggInn(page: Page, dokument: Dokument) {
  await page.addInitScript(
    ([nøkkel, verdi]) => {
      if (sessionStorage.getItem("lagt-inn")) return;
      sessionStorage.setItem("lagt-inn", "1");
      localStorage.setItem(nøkkel, verdi);
    },
    [NØKKEL, JSON.stringify(dokument)] as const,
  );
}

async function åpnePersonvern(page: Page) {
  await page.goto("/personvern");
  await expect(page.getByRole("heading", { level: 1, name: "Personvern og data" })).toBeVisible();
}

async function lagret(page: Page): Promise<string | null> {
  return page.evaluate((n) => localStorage.getItem(n), NØKKEL);
}

const eksporter = (page: Page) => page.getByRole("button", { name: "Eksporter", exact: true });
const importer = (page: Page) => page.getByRole("button", { name: "Importer", exact: true });
const eksportDialog = (page: Page) => page.getByRole("dialog", { name: "Eksporter" });
const importDialog = (page: Page) => page.getByRole("dialog", { name: IMPORT_DIALOG.tittel });
const feil = (page: Page) => page.getByRole("status").filter({ hasText: IMPORT_DIALOG.feil });

/** Eksporterer og gir innholdet i fila og stien til den. */
async function eksporterFil(page: Page) {
  await eksporter(page).click();
  const nedlasting = page.waitForEvent("download");
  await eksportDialog(page).getByRole("button", { name: "Eksporter" }).click();
  const fil = await nedlasting;
  expect(fil.suggestedFilename()).toBe("duenext-data.json");
  const sti = (await fil.path())!;
  return { sti, innhold: await readFile(sti, "utf8") };
}

/** Velger fila med filvelgeren som *Importer* åpner. */
async function velgFil(page: Page, sti: string) {
  const velger = page.waitForEvent("filechooser");
  await importer(page).click();
  await (await velger).setFiles(sti);
  await expect(importDialog(page)).toBeVisible();
}

test("knappene står side om side over «Slett alle data», like store", async ({ page }) => {
  await leggInn(page, SARA);
  await åpnePersonvern(page);
  const [e, i, s] = [
    await eksporter(page).boundingBox(),
    await importer(page).boundingBox(),
    await page.getByRole("button", { name: "Slett alle data" }).boundingBox(),
  ];
  expect(e!.y).toBe(i!.y);
  expect(e!.width).toBeCloseTo(i!.width, 0);
  expect(i!.x).toBeGreaterThan(e!.x);
  expect(s!.y).toBeGreaterThan(e!.y);
});

test("eksport: advarselen vises først; Avbryt lagrer ingenting, Eksporter lagrer hele dokumentet", async ({
  page,
}) => {
  await leggInn(page, SARA);
  await åpnePersonvern(page);
  await eksporter(page).click();
  await expect(eksportDialog(page)).toHaveAccessibleDescription(EKSPORT_ADVARSEL.tekst);
  await expect(eksportDialog(page).getByRole("button", { name: "Avbryt" })).toBeFocused();
  let lastetNed = false;
  page.on("download", () => (lastetNed = true));
  await page.keyboard.press("Escape");
  await expect(eksportDialog(page)).toBeHidden();
  await expect(eksporter(page)).toBeFocused();
  expect(lastetNed).toBe(false);

  const { innhold } = await eksporterFil(page);
  // Oppstarten setter `ventendeKall` til `null` (AD-13, 4.5) uten å skrive, så
  // fila har dokumentet i minnet: alt fra lageret, men uten ventende kall.
  const iMinnet = { ...SARA, oppgaver: SARA.oppgaver.map((o) => ({ ...o, ventendeKall: null })) };
  expect(JSON.parse(innhold)).toEqual(iMinnet);
  expect(JSON.parse((await lagret(page))!)).toEqual(SARA);
});

test("import av gyldig fil: alt erstattes uten samtykke og ventende kall, og oppsettet sier «Importen er fullført.»", async ({
  page,
}, testInfo) => {
  const sti = testInfo.outputPath("sara.json");
  await writeFile(sti, JSON.stringify(SARA));
  await leggInn(page, { ...nyttDokument(), samtykke: { ...SARA.samtykke!, svar: "nei" } });
  await åpnePersonvern(page);
  await velgFil(page, sti);
  await expect(importDialog(page)).toHaveAccessibleDescription(IMPORT_DIALOG.tekst);
  await expect(importDialog(page).getByRole("button", { name: "Avbryt" })).toBeFocused();
  await importDialog(page).getByRole("button", { name: "Importer" }).click();

  await expect(page).toHaveURL(/\/oppstart$/);
  await expect(page.getByRole("status").filter({ hasText: IMPORT_DIALOG.suksess })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Fornavn" })).toHaveValue("Sara");
  await expect(page.locator("html")).toHaveAttribute("data-tema", "grønn");
  const dokument: Dokument = JSON.parse((await lagret(page))!);
  expect(dokument).toEqual({
    ...SARA,
    samtykke: null,
    oppgaver: SARA.oppgaver.map((o) => ({ ...o, ventendeKall: null })),
  });

  // Meldingen forsvinner når hun går videre.
  await page.getByRole("button", { name: "Fortsett" }).click();
  await expect(page).toHaveURL(/steg=2$/);
  await expect(page.getByText(IMPORT_DIALOG.suksess)).toHaveCount(0);
  await page.getByRole("button", { name: "Nei, uten KI" }).click();
  await expect(page.getByRole("link", { name: /^Levere oblig/ })).toBeVisible();
});

test("Hopp over etter import fjerner også meldingen", async ({ page }, testInfo) => {
  const sti = testInfo.outputPath("sara.json");
  await writeFile(sti, JSON.stringify(SARA));
  await åpnePersonvern(page);
  await velgFil(page, sti);
  await importDialog(page).getByRole("button", { name: "Importer" }).click();
  await expect(page.getByRole("status").filter({ hasText: IMPORT_DIALOG.suksess })).toBeVisible();
  await page.getByRole("button", { name: "Hopp over" }).click();
  await expect(page).toHaveURL(/steg=2$/);
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1, name: "Hei! Hva heter du?" })).toBeVisible();
  // Meldingen settes 50 ms etter montering; vent lenger enn det før sjekken.
  await page.waitForTimeout(300);
  await expect(page.getByText(IMPORT_DIALOG.suksess)).toHaveCount(0);
});

test("to mislykkede importer på rad: feilmeldingen står begge gangene, og eksport fjerner den", async ({
  page,
}, testInfo) => {
  const sti = testInfo.outputPath("fil.json");
  await writeFile(sti, "{ikke json");
  await åpnePersonvern(page);
  for (let i = 0; i < 2; i++) {
    await velgFil(page, sti);
    await expect(feil(page)).toHaveCount(0);
    await importDialog(page).getByRole("button", { name: "Importer" }).click();
    await expect(feil(page)).toBeVisible();
  }
  await eksporter(page).click();
  await expect(feil(page)).toHaveCount(0);
});

test("Avbryt og Esc i importdialogen endrer ingenting, og fokus går tilbake til Importer", async ({
  page,
}, testInfo) => {
  const sti = testInfo.outputPath("sara.json");
  await writeFile(sti, JSON.stringify(SARA));
  await åpnePersonvern(page);
  const før = await lagret(page);
  await velgFil(page, sti);
  await importDialog(page).getByRole("button", { name: "Avbryt" }).click();
  await expect(importDialog(page)).toBeHidden();
  await expect(importer(page)).toBeFocused();
  await velgFil(page, sti);
  await page.keyboard.press("Escape");
  await expect(importDialog(page)).toBeHidden();
  await expect(importer(page)).toBeFocused();
  expect(await lagret(page)).toBe(før);
  await expect(page).toHaveURL(/\/personvern$/);
});

for (const [navn, innhold] of [
  ["ikke JSON", "{ikke json"],
  ["tom fil", ""],
  ["feil form", JSON.stringify({ schemaVersion: 1, oppgaver: "nei" })],
  ["nyere versjon", JSON.stringify({ ...SARA, schemaVersion: 99 })],
] as const) {
  test(`ugyldig fil (${navn}): ingenting endres, og feilmeldingen vises`, async ({ page }, testInfo) => {
    const sti = testInfo.outputPath("fil.json");
    await writeFile(sti, innhold);
    await leggInn(page, SARA);
    await åpnePersonvern(page);
    const før = await lagret(page);
    await velgFil(page, sti);
    await importDialog(page).getByRole("button", { name: "Importer" }).click();
    await expect(feil(page)).toBeVisible();
    await expect(page).toHaveURL(/\/personvern$/);
    expect(await lagret(page)).toBe(før);
    await expect(importer(page)).toBeFocused();
  });
}

test.describe("sperret skriving", () => {
  test.use({ medSamtykke: false });

  test("importen endrer ingenting, og banneret står", async ({ page }, testInfo) => {
    const sti = testInfo.outputPath("sara.json");
    await writeFile(sti, JSON.stringify(SARA));
    await page.addInitScript(() => {
      Storage.prototype.getItem = () => {
        throw new DOMException("Blokkert", "SecurityError");
      };
    });
    await page.goto("/");
    await page.getByRole("button", { name: "Hopp over" }).click();
    await page.getByRole("button", { name: "Nei, uten KI" }).click();
    await page.getByRole("link", { name: "Innstillinger" }).first().click();
    await page.getByRole("main").getByRole("link", { name: "Personvern og data" }).click();
    await velgFil(page, sti);
    await importDialog(page).getByRole("button", { name: "Importer" }).click();
    await expect(page).toHaveURL(/\/personvern$/);
    await expect(
      page.getByRole("alert").filter({ hasText: "Nettleseren lar ikke appen lagre." }),
    ).toBeVisible();
    await expect(page.getByText("Levere oblig")).toHaveCount(0);
  });
});

test("Flyt 7: eksport på den gamle PC-en, import på den nye, og «Slett alle data» på den gamle", async ({
  page,
  browser,
}) => {
  // Gammel PC.
  await leggInn(page, SARA);
  await åpnePersonvern(page);
  const { sti, innhold } = await eksporterFil(page);

  // Ny PC: tom nettleser, går gjennom oppsettet først.
  const ny = await browser.newContext({ baseURL: test.info().project.use.baseURL });
  try {
    const nySide = await ny.newPage();
    await nySide.goto("/");
    await nySide.getByRole("button", { name: "Hopp over" }).click();
    await nySide.getByRole("button", { name: "Nei, uten KI" }).click();
    await nySide.getByRole("link", { name: "Innstillinger" }).first().click();
    await nySide.getByRole("main").getByRole("link", { name: "Personvern og data" }).click();
    await velgFil(nySide, sti);
    await importDialog(nySide).getByRole("button", { name: "Importer" }).click();
    await expect(nySide.getByRole("status").filter({ hasText: IMPORT_DIALOG.suksess })).toBeVisible();
    await nySide.getByRole("button", { name: "Fortsett" }).click();
    await nySide.getByRole("button", { name: "Nei, uten KI" }).click();
    await expect(nySide.getByRole("heading", { level: 1, name: /Sara/ })).toBeVisible();
    await expect(nySide.getByRole("link", { name: /^Levere oblig/ })).toBeVisible();
    // Det importerte er likt det eksporterte, bortsett fra samtykke og ventende kall.
    const eksportert: Dokument = JSON.parse(innhold);
    const importertDok: Dokument = JSON.parse((await lagret(nySide))!);
    expect({ ...importertDok, samtykke: null }).toEqual({
      ...eksportert,
      samtykke: null,
      oppgaver: eksportert.oppgaver.map((o) => ({ ...o, ventendeKall: null })),
    });

    // Gammel PC: Slett alle data.
    await page.getByRole("button", { name: "Slett alle data" }).click();
    await page
      .getByRole("dialog", { name: SLETT_ALLE_DATA_DIALOG.tittel })
      .getByRole("button", { name: SLETT_ALLE_DATA_DIALOG.knapper.slettAlt })
      .click();
    await expect(page).toHaveURL(/\/oppstart$/);
    expect(JSON.parse((await lagret(page))!)).toEqual(nyttDokument());
    await expect(page.getByRole("textbox", { name: "Fornavn" })).toHaveValue("");
  } finally {
    await ny.close();
  }
});

for (const modus of ["light", "dark"] as const) {
  test(`axe i ${modus === "light" ? "lys" : "mørk"} modus med eksport- og importdialogen og feilmeldingen`, async ({
    page,
  }, testInfo) => {
    await page.emulateMedia({ colorScheme: modus });
    const sti = testInfo.outputPath("fil.json");
    await writeFile(sti, "{ikke json");
    await åpnePersonvern(page);
    await eksporter(page).click();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.keyboard.press("Escape");
    await velgFil(page, sti);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await importDialog(page).getByRole("button", { name: "Importer" }).click();
    await expect(feil(page)).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
}
