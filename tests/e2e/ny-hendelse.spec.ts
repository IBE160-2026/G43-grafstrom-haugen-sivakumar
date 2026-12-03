import AxeBuilder from "@axe-core/playwright";
import { SVART, expect, test, type Page } from "./fikstur";
import { nyttDokument, type Dokument, type Oppgave } from "@/kjerne/skjema";
import { GJELDENDE_SAMTYKKEVERSJON } from "@/kjerne/samtykke";
import { GJENTAKELSE, KI_PÅMINNELSER, LÅS_VALG, SKJEMAFEIL } from "@/kjerne/tekster";

test.use({ timezoneId: "Europe/Oslo" });

const NØKKEL = "duenext";
// Onsdag 4. november 2026 kl. 12 i Oslo.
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

const erMobil = (page: Page) => (page.viewportSize()?.width ?? 0) < 1024;
const velger = (page: Page) => page.getByRole("group", { name: "Hva vil du legge inn?" });
const modusknapp = (page: Page, navn: "Oppgave" | "Hendelse") => velger(page).getByRole("button", { name: navn });
const tekstfelt = (page: Page) => page.getByRole("textbox", { name: "Oppgave", exact: true });
const tittel = (page: Page) => page.getByRole("textbox", { name: "Tittel" });
const dato = (page: Page) => page.getByLabel("Dato");
const startfelt = (page: Page) => page.getByLabel("Start");
const sluttfelt = (page: Page) => page.getByLabel("Slutt");
const lås = (page: Page) => page.getByRole("switch", { name: LÅS_VALG.hendelse });
const lagreKnapp = (page: Page) => page.getByRole("button", { name: "Lagre" });
const påminnelse = (page: Page) => page.locator("form [data-ki-paminnelse]");
const forkastDialog = (page: Page) => page.getByRole("dialog", { name: "Forkaste endringene?" });
const gjenta = (page: Page, navn: string) =>
  page.getByRole("group", { name: GJENTAKELSE.gjenta }).getByRole("button", { name: navn, exact: true });
const tilOgMed = (page: Page) => page.getByLabel(GJENTAKELSE.tilOgMed);

/** Åpner «Ny hendelse» direkte på adressen. */
async function nyHendelse(page: Page) {
  await page.goto("/?ny=hendelse");
  await expect(tittel(page)).toBeFocused();
}

/** Åpner Ny slik studenten gjør det (flytende knapp eller skrivefelt) og velger Hendelse. Ingen omlasting. */
async function åpneIApp(page: Page) {
  if (erMobil(page)) await page.getByRole("link", { name: "Ny oppgave" }).click();
  else await page.getByRole("textbox", { name: "Ny oppgave" }).press("Enter");
  await expect(page).toHaveURL(/\/\?ny=oppgave$/);
  await modusknapp(page, "Hendelse").click();
  await expect(page).toHaveURL(/\/\?ny=hendelse$/);
}

async function fyllUt(page: Page, felt: { tittel?: string; dato?: string; start?: string; slutt?: string }) {
  if (felt.tittel !== undefined) await tittel(page).fill(felt.tittel);
  if (felt.dato !== undefined) await dato(page).fill(felt.dato);
  if (felt.start !== undefined) await startfelt(page).fill(felt.start);
  if (felt.slutt !== undefined) await sluttfelt(page).fill(felt.slutt);
}

test("velgeren: Hendelse gir /?ny=hendelse med tittel, dato, start og slutt, og aria-pressed på valgt modus", async ({
  page,
}) => {
  await start(page);
  if (erMobil(page)) await page.getByRole("link", { name: "Ny oppgave" }).click();
  else await page.getByRole("textbox", { name: "Ny oppgave" }).press("Enter");
  await expect(page).toHaveURL(/\/\?ny=oppgave$/);
  await expect(modusknapp(page, "Oppgave")).toHaveAttribute("aria-pressed", "true");
  await expect(modusknapp(page, "Hendelse")).toHaveAttribute("aria-pressed", "false");

  await modusknapp(page, "Hendelse").click();
  await expect(page).toHaveURL(/\/\?ny=hendelse$/);
  await expect(page).toHaveTitle("Ny hendelse – dueNext");
  await expect(page.getByRole("heading", { level: 1, name: "Ny hendelse" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Ny hendelse" })).toBeVisible();
  await expect(modusknapp(page, "Hendelse")).toHaveAttribute("aria-pressed", "true");
  await expect(modusknapp(page, "Oppgave")).toHaveAttribute("aria-pressed", "false");
  await expect(modusknapp(page, "Hendelse")).toBeFocused();
  for (const felt of [tittel(page), dato(page), startfelt(page), sluttfelt(page)]) {
    await expect(felt).toBeVisible();
    await expect(felt).toHaveAttribute("aria-required", "true");
  }
  await expect(dato(page)).toHaveAttribute("type", "date");
  await expect(startfelt(page)).toHaveAttribute("type", "time");
  await expect(sluttfelt(page)).toHaveAttribute("type", "time");
  await expect(tekstfelt(page)).toHaveCount(0);

  // Trykkflatene er minst 44 px.
  for (const knapp of [modusknapp(page, "Oppgave"), modusknapp(page, "Hendelse"), lås(page)]) {
    expect((await knapp.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }

  await modusknapp(page, "Oppgave").click();
  await expect(page).toHaveURL(/\/\?ny=oppgave$/);
  await expect(page).toHaveTitle("Ny oppgave – dueNext");
  await expect(tekstfelt(page)).toBeVisible();
});

test("/?ny=hendelse direkte gir hendelsesskjemaet med fokus i tittelen", async ({ page }) => {
  await start(page, {}, "/?ny=hendelse");
  await expect(page.getByRole("heading", { level: 1, name: "Ny hendelse" })).toBeVisible();
  await expect(tittel(page)).toBeFocused();
  await expect(modusknapp(page, "Hendelse")).toHaveAttribute("aria-pressed", "true");
});

test("gyldig: tittelen lagres trimmet, uten serie og uten 🔒, og appen går til /", async ({ page }) => {
  await start(page);
  await nyHendelse(page);
  await fyllUt(page, { tittel: "  Håndballkamp ", dato: "2026-11-04", start: "18:00", slutt: "20:00" });
  await lagreKnapp(page).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(tittel(page)).toHaveCount(0);

  const [hendelse] = (await lagret(page)).hendelser;
  expect(hendelse).toMatchObject({
    tittel: "Håndballkamp",
    dato: "2026-11-04",
    start: "18:00",
    slutt: "20:00",
    skjulTittelForKi: false,
    seriesId: null,
    gjentakelse: null,
  });
  expect(hendelse.id).toMatch(/^[0-9a-f-]{36}$/);
  expect(hendelse.createdAt).toMatch(/^2026-11-04T11:0\d:\d\d\.\d{3}Z$/);

  // Tilbakeknappen åpner ikke skjemaet igjen.
  await page.goBack();
  await expect(tittel(page)).toHaveCount(0);
});

test("Lagre tømmer utkastet (uten omlasting)", async ({ page }) => {
  await start(page);
  await åpneIApp(page);
  await fyllUt(page, { tittel: "Kamp", dato: "2026-11-04", start: "18:00", slutt: "20:00" });
  await lås(page).click();
  await expect(lås(page)).toHaveAttribute("aria-checked", "true");
  await lagreKnapp(page).click();
  await expect(page).toHaveURL(/\/$/);
  await åpneIApp(page);
  await expect(tittel(page)).toHaveValue("");
  await expect(dato(page)).toHaveValue("");
  await expect(startfelt(page)).toHaveValue("");
  await expect(sluttfelt(page)).toHaveValue("");
  await expect(lås(page)).toHaveAttribute("aria-checked", "false");
});

test("Forkast tømmer utkastet i begge modusene", async ({ page }) => {
  await start(page);
  if (erMobil(page)) await page.getByRole("link", { name: "Ny oppgave" }).click();
  else await page.getByRole("textbox", { name: "Ny oppgave" }).press("Enter");
  await expect(tekstfelt(page)).toBeFocused();
  await tekstfelt(page).fill("Vakt");
  await page.getByLabel("Notater").fill("Ta med nøkkel");
  await modusknapp(page, "Hendelse").click();
  await expect(tittel(page)).toHaveValue("Vakt");
  await dato(page).fill("2026-11-05");
  await page.keyboard.press("Escape");
  await forkastDialog(page).getByRole("button", { name: "Forkast" }).click();
  await expect(page).toHaveURL(/\/$/);

  await åpneIApp(page);
  await expect(dato(page)).toHaveValue("");
  await modusknapp(page, "Oppgave").click();
  await expect(page).toHaveURL(/\/\?ny=oppgave$/);
  await expect(page.getByLabel("Notater")).toHaveValue("");
});

test("nattevakt 21:00–07:30 lagres som gyldig hendelse", async ({ page }) => {
  await start(page);
  await nyHendelse(page);
  await fyllUt(page, { tittel: "Nattevakt", dato: "2026-11-04", start: "21:00", slutt: "07:30" });
  await lagreKnapp(page).click();
  await expect(page).toHaveURL(/\/$/);
  expect((await lagret(page)).hendelser).toEqual([
    expect.objectContaining({ tittel: "Nattevakt", start: "21:00", slutt: "07:30" }),
  ]);
});

test("lik start og slutt: «Slutt må være etter start» ved Slutt, og ingenting lagres", async ({ page }) => {
  await start(page);
  await nyHendelse(page);
  await fyllUt(page, { tittel: "Møte", dato: "2026-11-04", start: "14:00", slutt: "14:00" });
  await lagreKnapp(page).click();
  await expect(page).toHaveURL(/\/\?ny=hendelse$/);
  await expect(sluttfelt(page)).toHaveAttribute("aria-invalid", "true");
  await expect(sluttfelt(page)).toHaveAccessibleDescription(SKJEMAFEIL.likStart);
  await expect(sluttfelt(page)).toBeFocused();
  await expect(startfelt(page)).not.toHaveAttribute("aria-invalid", "true");
  await expect(tittel(page)).toHaveValue("Møte");
  expect((await lagret(page)).hendelser).toEqual([]);

  // En endret start fjerner også feilen ved Slutt.
  await startfelt(page).fill("13:00");
  await expect(sluttfelt(page)).not.toHaveAttribute("aria-invalid", "true");

  // Rettet: feilen forsvinner, og hendelsen lagres.
  await startfelt(page).fill("14:00");
  await sluttfelt(page).fill("15:00");
  await expect(sluttfelt(page)).not.toHaveAttribute("aria-invalid", "true");
  await lagreKnapp(page).click();
  await expect(page).toHaveURL(/\/$/);
  expect((await lagret(page)).hendelser).toHaveLength(1);
});

test("mangler felt: feil ved hvert felt som mangler, fokus i første, og datoen beholdes", async ({ page }) => {
  await start(page);
  await nyHendelse(page);
  await fyllUt(page, { tittel: "   ", dato: "2026-11-04" });
  await lagreKnapp(page).click();
  await expect(page).toHaveURL(/\/\?ny=hendelse$/);
  await expect(tittel(page)).toHaveAttribute("aria-invalid", "true");
  await expect(tittel(page)).toHaveAccessibleDescription(SKJEMAFEIL.tomTekst);
  await expect(tittel(page)).toBeFocused();
  for (const felt of [startfelt(page), sluttfelt(page)]) {
    await expect(felt).toHaveAttribute("aria-invalid", "true");
    await expect(felt).toHaveAccessibleDescription(SKJEMAFEIL.klokkeslett);
  }
  await expect(dato(page)).not.toHaveAttribute("aria-invalid", "true");
  await expect(dato(page)).toHaveValue("2026-11-04");
  expect((await lagret(page)).hendelser).toEqual([]);

  // Uten dato: «Skriv inn en gyldig dato».
  await dato(page).fill("");
  await lagreKnapp(page).click();
  await expect(dato(page)).toHaveAccessibleDescription(SKJEMAFEIL.dato);
});

test("bytte modus: teksten følger med som tittel og tilbake, og hver modus beholder feltene sine", async ({ page }) => {
  await start(page);
  await page.goto("/?ny=oppgave");
  await expect(tekstfelt(page)).toBeFocused();
  await tekstfelt(page).fill("Vakt");
  await page.getByLabel("Notater").fill("Ta med nøkkel");

  await modusknapp(page, "Hendelse").click();
  await expect(tittel(page)).toHaveValue("Vakt");
  await dato(page).fill("2026-11-05");

  await modusknapp(page, "Oppgave").click();
  await expect(tekstfelt(page)).toHaveValue("Vakt");
  await expect(page.getByLabel("Notater")).toHaveValue("Ta med nøkkel");
  await tekstfelt(page).fill("Vakt kveld");

  await modusknapp(page, "Hendelse").click();
  await expect(tittel(page)).toHaveValue("Vakt kveld");
  await expect(dato(page)).toHaveValue("2026-11-05");
  // Notatene følger ikke med over.
  await expect(page.getByLabel("Notater")).toHaveCount(0);
});

test("bytte modus med tomt felt: tittelen og teksten i den andre modusen beholdes", async ({ page }) => {
  await start(page);
  await åpneIApp(page);
  await tittel(page).fill("Vakt");
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);

  // «+ Ny» starter i Oppgave med tomt tekstfelt. Hendelse beholder «Vakt».
  await åpneIApp(page);
  await expect(tittel(page)).toHaveValue("Vakt");

  // Motsatt vei: et tomt hendelsesfelt overskriver ikke oppgaveteksten.
  await tittel(page).fill("");
  await modusknapp(page, "Oppgave").click();
  await tekstfelt(page).fill("Lese");
  await modusknapp(page, "Hendelse").click();
  await expect(tittel(page)).toHaveValue("Lese");
  await tittel(page).fill("");
  await modusknapp(page, "Oppgave").click();
  await expect(tekstfelt(page)).toHaveValue("Lese");
});

test("🔒 på: hjelpeteksten viser klokkeslettene når begge er gyldige, og skjulTittelForKi lagres", async ({ page }) => {
  await start(page);
  await nyHendelse(page);
  await expect(lås(page)).toHaveAttribute("aria-checked", "false");
  await lås(page).click();
  await expect(lås(page)).toHaveAttribute("aria-checked", "true");
  // Ingen hjelpetekst før start og slutt er gyldige.
  await expect(page.getByText(/KI får bare vite/)).toHaveCount(0);
  await fyllUt(page, { tittel: "Legetime", dato: "2026-11-04", start: "16:00" });
  await expect(page.getByText(/KI får bare vite/)).toHaveCount(0);
  // Like tider er ikke et gyldig tidsrom: ingen hjelpetekst.
  await sluttfelt(page).fill("16:00");
  await expect(page.getByText(/KI får bare vite/)).toHaveCount(0);
  await sluttfelt(page).fill("22:00");
  await expect(lås(page)).toHaveAccessibleDescription(
    "KI får bare vite at du er opptatt kl. 16:00–22:00, ikke hva du skal.",
  );
  await lagreKnapp(page).click();
  await expect(page).toHaveURL(/\/$/);
  expect((await lagret(page)).hendelser[0].skjulTittelForKi).toBe(true);
});

test("påminnelse med KI på: tekst og advarsel, «KI ser bare at du er opptatt.» med 🔒", async ({ page }) => {
  await start(page, { samtykke: JA });
  await nyHendelse(page);
  await expect(påminnelse(page)).toHaveText(KI_PÅMINNELSER.hendelse.tekst + KI_PÅMINNELSER.hendelse.advarsel);
  await expect(tittel(page)).toHaveAccessibleDescription(
    `${KI_PÅMINNELSER.hendelse.tekst} ${KI_PÅMINNELSER.hendelse.advarsel}`,
  );
  await lås(page).click();
  await expect(påminnelse(page)).toHaveText(KI_PÅMINNELSER.hendelseLåst);
});

test("påminnelse med KI på og hendelsestitler av: «KI ser bare at du er opptatt.»", async ({ page }) => {
  await start(page, {
    samtykke: JA,
    innstillinger: { ...nyttDokument().innstillinger, sendHendelsestitler: false },
  });
  await nyHendelse(page);
  await expect(påminnelse(page)).toHaveText(KI_PÅMINNELSER.hendelseLåst);
});

test("KI av: ingen påminnelse", async ({ page }) => {
  await start(page);
  await nyHendelse(page);
  await expect(påminnelse(page)).toHaveCount(0);
});

test("Esc med endringer spør «Forkaste endringene?», og Forkast tømmer utkastet", async ({ page }) => {
  await start(page);
  await åpneIApp(page);
  await fyllUt(page, { tittel: "Kamp", dato: "2026-11-04" });
  await page.keyboard.press("Escape");
  await expect(forkastDialog(page)).toBeVisible();
  await expect(forkastDialog(page).getByRole("button", { name: "Avbryt" })).toBeFocused();
  await forkastDialog(page).getByRole("button", { name: "Forkast" }).click();
  await expect(page).toHaveURL(/\/$/);
  expect((await lagret(page)).hendelser).toEqual([]);
  await åpneIApp(page);
  await expect(tittel(page)).toHaveValue("");
  await expect(dato(page)).toHaveValue("");
});

test("Esc etter bare Gjenta: Hver uke spør «Forkaste endringene?»", async ({ page }) => {
  await start(page);
  await åpneIApp(page);
  await gjenta(page, "Hver uke").click();
  await page.keyboard.press("Escape");
  await expect(forkastDialog(page)).toBeVisible();
});

test("Esc etter Hver uke, Til og med og så Ingen lukker uten å spørre", async ({ page }) => {
  await start(page);
  await åpneIApp(page);
  await gjenta(page, "Hver uke").click();
  await tilOgMed(page).fill("2026-12-31");
  await gjenta(page, "Ingen").click();
  await expect(tilOgMed(page)).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/\/$/);
  await expect(forkastDialog(page)).toBeHidden();
});

test("tomt hendelsesskjema: tilbakepil lukker uten å spørre", async ({ page }) => {
  await start(page);
  await nyHendelse(page);
  await page.getByRole("button", { name: "Tilbake" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(forkastDialog(page)).toBeHidden();
});

test("nettleserens tilbake lukker uten dialog, og utkastet står der neste gang", async ({ page }) => {
  await start(page);
  await åpneIApp(page);
  await fyllUt(page, { tittel: "Halvferdig", start: "10:00" });
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await expect(forkastDialog(page)).toBeHidden();
  await expect(tittel(page)).toHaveCount(0);
  expect((await lagret(page)).hendelser).toEqual([]);
  await page.goForward();
  await expect(page).toHaveURL(/\/\?ny=hendelse$/);
  await expect(tittel(page)).toHaveValue("Halvferdig");
  await expect(startfelt(page)).toHaveValue("10:00");
});

test("sperret skriving: ingen hendelse, og skjemaet står åpent med innholdet", async ({ page }) => {
  await start(page);
  await nyHendelse(page);
  await fyllUt(page, { tittel: "Kan ikke lagres", dato: "2026-11-04", start: "10:00", slutt: "11:00" });
  await page.evaluate((nøkkel) => {
    Storage.prototype.getItem = () => {
      throw new Error("SecurityError");
    };
    window.dispatchEvent(new StorageEvent("storage", { key: nøkkel, storageArea: localStorage }));
  }, NØKKEL);
  await expect(page.getByRole("alert").filter({ hasText: "Nettleseren lar ikke appen lagre." })).toBeVisible();

  await lagreKnapp(page).click();
  await expect(page).toHaveURL(/\/\?ny=hendelse$/);
  await expect(tittel(page)).toHaveValue("Kan ikke lagres");
  const rå = await page.evaluate((nøkkel) => (localStorage as unknown as Record<string, string>)[nøkkel], NØKKEL);
  expect(JSON.parse(rå).hendelser).toEqual([]);
});

test("PC: Enter i skrivefeltet fra «Ny hendelse» åpner «Ny oppgave» med teksten", async ({ page }) => {
  test.skip(test.info().project.name !== "pc", "Skrivefeltet finnes bare fra lg");
  await start(page);
  await nyHendelse(page);
  const skrivefelt = page.getByRole("textbox", { name: "Ny oppgave" });
  await skrivefelt.fill("Lese kap. 5");
  await skrivefelt.press("Enter");
  await expect(page).toHaveURL(/\/\?ny=oppgave$/);
  await expect(tekstfelt(page)).toHaveValue("Lese kap. 5");
  await expect(tekstfelt(page)).toBeFocused();
});

test("Endre i oppgavedetaljen viser ingen velger", async ({ page }) => {
  await start(page, { oppgaver: [oppgave({ id: "a", tekst: "Lese kap. 4" })] }, "/?oppgave=a");
  await page.getByRole("button", { name: "Endre", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Endre oppgave" })).toBeVisible();
  await expect(tekstfelt(page)).toHaveValue("Lese kap. 4");
  await expect(velger(page)).toHaveCount(0);
});

test("Gjenta: Ingen som standard uten «Til og med»; Hver uke viser feltet, og knappene er minst 44 px", async ({ page }) => {
  await start(page);
  await nyHendelse(page);
  await expect(gjenta(page, "Ingen")).toHaveAttribute("aria-pressed", "true");
  await expect(tilOgMed(page)).toHaveCount(0);
  for (const navn of ["Ingen", "Hver uke", "Annenhver uke"]) {
    expect((await gjenta(page, navn).boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
  await gjenta(page, "Hver uke").click();
  await expect(gjenta(page, "Hver uke")).toHaveAttribute("aria-pressed", "true");
  await expect(gjenta(page, "Ingen")).toHaveAttribute("aria-pressed", "false");
  await expect(tilOgMed(page)).toBeVisible();
  await expect(tilOgMed(page)).toHaveAttribute("type", "date");
  await expect(tilOgMed(page)).toHaveAttribute("aria-required", "true");
});

test("serie: Hver uke tre uker fram gir 4 rader med felles seriesId, og forekomsten neste uke står i «I dag»", async ({
  page,
}) => {
  await start(page);
  await åpneIApp(page);
  await fyllUt(page, { tittel: "Trening", dato: "2026-11-04", start: "18:00", slutt: "20:00" });
  await gjenta(page, "Hver uke").click();
  await tilOgMed(page).fill("2026-11-25");
  await lagreKnapp(page).click();
  await expect(page).toHaveURL(/\/$/);

  const rader = (await lagret(page)).hendelser;
  expect(rader.map((h) => h.dato)).toEqual(["2026-11-04", "2026-11-11", "2026-11-18", "2026-11-25"]);
  expect(new Set(rader.map((h) => h.seriesId)).size).toBe(1);
  expect(rader[0].seriesId).toMatch(/^[0-9a-f-]{36}$/);
  for (const h of rader) expect(h.gjentakelse).toEqual({ hver: "uke", sluttdato: "2026-11-25" });

  const rad = page.locator("[data-hendelse-id]").filter({ hasText: "Trening" });
  await expect(rad).toHaveAttribute("data-hendelse-id", rader[0].id);
  await page.clock.fastForward(7 * 24 * 60 * 60 * 1000);
  await expect(rad).toHaveAttribute("data-hendelse-id", rader[1].id);
});

test("serie: Til og med tom, før datoen eller over ett år gir feil ved feltet, og ingenting lagres", async ({ page }) => {
  await start(page);
  await nyHendelse(page);
  await fyllUt(page, { tittel: "Trening", dato: "2026-12-03", start: "18:00", slutt: "20:00" });
  await gjenta(page, "Annenhver uke").click();

  for (const [verdi, feil] of [
    ["", SKJEMAFEIL.dato],
    ["2026-12-02", SKJEMAFEIL.sluttdatoFørDato],
    ["2027-12-04", SKJEMAFEIL.sluttdatoForLangt],
  ] as const) {
    await tilOgMed(page).fill(verdi);
    await lagreKnapp(page).click();
    await expect(page.getByText(feil)).toBeVisible();
    await expect(tilOgMed(page)).toHaveAttribute("aria-invalid", "true");
    await expect(tilOgMed(page)).toBeFocused();
    await expect(tittel(page)).toHaveValue("Trening");
  }
  expect((await lagret(page)).hendelser).toEqual([]);

  // Samme dato året etter er lov.
  await tilOgMed(page).fill("2027-12-03");
  await lagreKnapp(page).click();
  await expect(page).toHaveURL(/\/$/);
  expect((await lagret(page)).hendelser).toHaveLength(27);
});

test("serie: endret Dato fjerner «før datoen» og «for langt» ved Til og med, men ikke «gyldig dato»", async ({ page }) => {
  await start(page);
  await nyHendelse(page);
  await fyllUt(page, { tittel: "Trening", dato: "2026-12-03", start: "18:00", slutt: "20:00" });
  await gjenta(page, "Hver uke").click();

  for (const [verdi, feil] of [
    ["2026-12-02", SKJEMAFEIL.sluttdatoFørDato],
    ["2027-12-04", SKJEMAFEIL.sluttdatoForLangt],
  ] as const) {
    await tilOgMed(page).fill(verdi);
    await lagreKnapp(page).click();
    await expect(page.getByText(feil)).toBeVisible();
    await dato(page).fill("2026-12-01");
    await expect(page.getByText(feil)).toHaveCount(0);
    await expect(tilOgMed(page)).not.toHaveAttribute("aria-invalid");
    await dato(page).fill("2026-12-03");
  }

  // Tom sluttdato: feilen står til feltet selv endres.
  await tilOgMed(page).fill("");
  await lagreKnapp(page).click();
  await expect(page.getByText(SKJEMAFEIL.dato)).toBeVisible();
  await dato(page).fill("2026-12-01");
  await expect(page.getByText(SKJEMAFEIL.dato)).toBeVisible();
  await expect(tilOgMed(page)).toHaveAttribute("aria-invalid", "true");
  expect((await lagret(page)).hendelser).toEqual([]);
});

test("serie: Gjenta tilbake til Ingen lagrer en enkelthendelse uten å sjekke Til og med", async ({ page }) => {
  await start(page);
  await nyHendelse(page);
  await fyllUt(page, { tittel: "Trening", dato: "2026-12-03", start: "18:00", slutt: "20:00" });
  await gjenta(page, "Hver uke").click();
  await tilOgMed(page).fill("2026-12-01");
  await lagreKnapp(page).click();
  await expect(page.getByText(SKJEMAFEIL.sluttdatoFørDato)).toBeVisible();
  await gjenta(page, "Ingen").click();
  await expect(tilOgMed(page)).toHaveCount(0);
  await expect(page.getByText(SKJEMAFEIL.sluttdatoFørDato)).toHaveCount(0);
  await lagreKnapp(page).click();
  await expect(page).toHaveURL(/\/$/);
  const rader = (await lagret(page)).hendelser;
  expect(rader).toHaveLength(1);
  expect(rader[0]).toMatchObject({ dato: "2026-12-03", seriesId: null, gjentakelse: null });
});

for (const modus of ["light", "dark"] as const) {
  test(`axe i ${modus === "light" ? "lys" : "mørk"} modus med hendelsesskjemaet åpent`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: modus });
    await start(page, { samtykke: JA });
    await nyHendelse(page);
    await lås(page).click();
    await fyllUt(page, { start: "16:00", slutt: "22:00" });
    const axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations).toEqual([]);

    // Med Gjenta og «Til og med» (5.7).
    await gjenta(page, "Hver uke").click();
    await expect(tilOgMed(page)).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    // Med feil ved feltene.
    await fyllUt(page, { slutt: "16:00" });
    await lagreKnapp(page).click();
    await expect(tittel(page)).toHaveAttribute("aria-invalid", "true");
    await expect(tilOgMed(page)).toHaveAttribute("aria-invalid", "true");
    const medFeil = await new AxeBuilder({ page }).analyze();
    expect(medFeil.violations).toEqual([]);
  });
}
