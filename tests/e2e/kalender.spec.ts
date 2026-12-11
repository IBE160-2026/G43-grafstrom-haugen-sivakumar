import AxeBuilder from "@axe-core/playwright";
import { besvart, expect, test, type Page } from "./fikstur";
import { nyttDokument, type Dokument, type Hendelse, type Oppgave, type Økt } from "@/kjerne/skjema";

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
    dato: "2026-11-12",
    start: "08:00",
    slutt: "10:00",
    skjulTittelForKi: false,
    seriesId: null,
    gjentakelse: null,
    createdAt: "2026-11-01T10:00:00.000Z",
    ...felt,
  };
}

const RAPPORT = oppgave({ id: "o-rapport", tekst: "Levere rapport", frist: "2026-11-13", etikett: "Skole" });
const FORFALT = oppgave({ id: "o-forfalt", tekst: "Svare veileder", frist: "2026-11-09" });
const VAKT_OPPGAVE = oppgave({ id: "o-jobb", tekst: "Bytte vakt", frist: "2026-11-12", etikett: "Jobb" });
const UTEN_FRIST = oppgave({ id: "o-uten", tekst: "Rydde bokhylla" });
const FULLFØRT = oppgave({
  id: "o-ferdig",
  tekst: "Ferdig oppgave",
  frist: "2026-11-13",
  fullført: "2026-11-10T10:00:00.000Z",
});
function økt(felt: Partial<Økt> & { id: string; oppgaveId: string; dato: string }): Økt {
  return {
    start: "09:00",
    slutt: "10:00",
    kilde: "manuell",
    avhuket: null,
    createdAt: "2026-11-01T10:00:00.000Z",
    ...felt,
  };
}

const NATTEVAKT = hendelse({ id: "h-natt", tittel: "Nattevakt", dato: "2026-11-12", start: "21:00", slutt: "07:30" });

const STANDARD = {
  oppgaver: [RAPPORT, FORFALT, VAKT_OPPGAVE, UTEN_FRIST, FULLFØRT],
  hendelser: [NATTEVAKT],
};

/**
 * Tre økter på «Levere rapport»: 9.11 (forfalt), 12.11 kl. 09 før en
 * forelesning kl. 10, og 13.11 kl. 14 på fristdagen.
 */
const MED_ØKTER = {
  oppgaver: [RAPPORT],
  hendelser: [
    hendelse({ id: "h-forelesning", tittel: "Forelesning", dato: "2026-11-12", start: "10:00", slutt: "12:00" }),
  ],
  økter: [
    økt({ id: "ø-1", oppgaveId: RAPPORT.id, dato: "2026-11-09" }),
    økt({ id: "ø-2", oppgaveId: RAPPORT.id, dato: "2026-11-12" }),
    økt({ id: "ø-3", oppgaveId: RAPPORT.id, dato: "2026-11-13", start: "14:00", slutt: "15:00" }),
  ],
};

/**
 * Legger dokumentet i lageret én gang og låser klokka før appen starter.
 * Onsdag 11. november 2026 kl. 12 i Oslo.
 */
async function start(
  page: Page,
  sti = "/kalender",
  { oppgaver, hendelser, økter = [] }: { oppgaver: Oppgave[]; hendelser: Hendelse[]; økter?: Økt[] } = STANDARD,
) {
  const dokument = besvart({ ...nyttDokument(), oppgaver, hendelser, økter });
  await page.clock.install({ time: new Date("2026-11-11T12:00:00+01:00") });
  await page.addInitScript(
    ([nøkkel, verdi]) => {
      if (sessionStorage.getItem("lagt-inn")) return;
      sessionStorage.setItem("lagt-inn", "1");
      localStorage.setItem(nøkkel, verdi);
    },
    [NØKKEL, JSON.stringify(dokument)] as const,
  );
  await page.goto(sti);
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible({ timeout: 15_000 });
}

async function lagret(page: Page): Promise<Dokument> {
  return JSON.parse((await page.evaluate((n) => localStorage.getItem(n), NØKKEL))!);
}

const erPc = (page: Page) => (page.viewportSize()?.width ?? 0) >= 1024;
const meny = (page: Page) => page.getByRole("navigation", { name: "Hovedmeny" });
const rutenett = (page: Page) => page.getByRole("grid");
const måned = (page: Page) => page.getByRole("heading", { level: 2, name: /^[A-ZÆØÅ][a-zæøå]+ \d{4}$/ });
/** Knappen for dagen `dato` (`YYYY-MM-DD`) i rutenettet. */
const dag = (page: Page, dato: string) => page.locator(`[data-dag="${dato}"]`);
const dagsliste = (page: Page) => page.locator("[data-dagsliste]");
const elementer = (page: Page) => dagsliste(page).locator(":scope > ul > li");
const dagNy = (page: Page) => dagsliste(page).getByRole("link", { name: "+ Ny" });
/** Den flytende knappen «+ Ny oppgave» (under `lg`). */
const fab = (page: Page) => page.getByRole("link", { name: "Ny oppgave", exact: true });

/** Åpner «Ny oppgave» på Oppgaver uten omlasting: skrivefeltet fra `lg`, ellers den flytende knappen. */
async function nyFraOppgaver(page: Page) {
  await meny(page).getByRole("link", { name: "Oppgaver" }).click();
  await expect(page).toHaveURL(/\/$/);
  if (erPc(page)) await page.locator("[data-skrivefelt]").press("Enter");
  else await fab(page).click();
  await expect(page).toHaveURL(/\/\?ny=oppgave$/);
}

/** Skjemaet Ny på Oppgaver er tomt: verken frist eller dato fra Kalender, og Esc spør ikke. */
async function tomtSkjema(page: Page) {
  await expect(page.getByRole("region", { name: "Ny oppgave" }).getByLabel("Frist")).toHaveValue("");
  await page.getByRole("region", { name: "Ny oppgave" }).getByRole("button", { name: "Hendelse" }).click();
  await expect(page.getByRole("region", { name: "Ny hendelse" }).getByLabel(/^Dato/)).toHaveValue("");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page).toHaveURL(/\/$/);
}

test("Kalender-fanen åpner /kalender med fanen aktiv", async ({ page }) => {
  await start(page, "/");
  const kalender = meny(page).getByRole("link", { name: "Kalender" });
  await expect(meny(page).getByRole("link")).toHaveText(
    erPc(page)
      ? ["Oppgaver", "Kalender", "Arkiv", "Innstillinger", "Personvern og data", "Personvernerklæring"]
      : ["Oppgaver", "Kalender", "Arkiv"],
  );
  await kalender.click();
  await expect(page).toHaveURL(/\/kalender$/);
  await expect(kalender).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("heading", { level: 1, name: "Kalender" })).toBeVisible();
  await expect(page).toHaveTitle("Kalender – dueNext");
  // Uten ?dag er valgt dag i dag, med ring (aria-current="date").
  await expect(måned(page)).toHaveText("November 2026");
  await expect(dag(page, "2026-11-11")).toHaveAttribute("aria-current", "date");
  await expect(dag(page, "2026-11-11")).toHaveAttribute("tabindex", "0");
  await expect(page.getByRole("gridcell", { selected: true })).toHaveCount(1);
  await expect(dagsliste(page).getByRole("heading", { level: 2 })).toHaveText("Onsdag 11. november");
});

test("?dag velger dagen; ugyldig ?dag gir i dag", async ({ page }) => {
  await start(page, "/kalender?dag=2026-12-24");
  await expect(måned(page)).toHaveText("Desember 2026");
  await expect(dag(page, "2026-12-24")).toHaveAttribute("tabindex", "0");
  await expect(dagsliste(page).getByRole("heading", { level: 2 })).toHaveText("Torsdag 24. desember");

  await page.goto("/kalender?dag=2026-13-40");
  await expect(måned(page)).toHaveText("November 2026");
  await expect(dag(page, "2026-11-11")).toHaveAttribute("tabindex", "0");
  // Stille fallback: adressen skrives ikke om.
  await expect(page).toHaveURL(/dag=2026-13-40/);
});

test("rutenettet: mandag–søndag, nabomåneder og tekster for skjermleser", async ({ page }) => {
  await start(page);
  await expect(rutenett(page).getByRole("columnheader")).toHaveText([
    "manmandag",
    "tirtirsdag",
    "onsonsdag",
    "tortorsdag",
    "frefredag",
    "lørlørdag",
    "sønsøndag",
  ]);
  const celler = rutenett(page).locator("[data-dag]");
  await expect(celler).toHaveCount(42);
  await expect(celler.first()).toHaveAttribute("data-dag", "2026-10-26");
  await expect(celler.last()).toHaveAttribute("data-dag", "2026-12-06");

  await expect(dag(page, "2026-11-13")).toHaveAccessibleName("Fredag 13. november, 1 oppgave");
  await expect(dag(page, "2026-11-09")).toHaveAccessibleName("Mandag 9. november, 1 forfalt oppgave");
  await expect(dag(page, "2026-11-12")).toHaveAccessibleName("Torsdag 12. november, 1 oppgave, 1 hendelse");
  // Nattevakten vises bare på startdagen.
  await expect(dag(page, "2026-11-14")).toHaveAccessibleName("Lørdag 14. november");
});

test("prikker på mobil, titler fra md", async ({ page }) => {
  await start(page);
  const prikker = (dato: string) => dag(page, dato).locator("[data-prikk]");
  const titler = (dato: string) => dag(page, dato).locator("[data-tittel]");
  if ((page.viewportSize()?.width ?? 0) < 768) {
    await expect(prikker("2026-11-13")).toHaveCount(1);
    await expect(prikker("2026-11-13")).toHaveAttribute("data-prikk", "oppgave");
    await expect(prikker("2026-11-12")).toHaveCount(2);
    await expect(prikker("2026-11-09")).toHaveAttribute("data-prikk", "forfalt");
    await expect(titler("2026-11-12").first()).toBeHidden();
  } else {
    await expect(titler("2026-11-12")).toHaveText(["21:00 Nattevakt", "Bytte vakt"]);
    await expect(titler("2026-11-09")).toHaveText(["Svare veileder"]);
    const varsel = await page.evaluate(() => {
      const prøve = document.createElement("span");
      prøve.style.color = "var(--warn)";
      document.body.append(prøve);
      const farge = getComputedStyle(prøve).color;
      prøve.remove();
      return farge;
    });
    await expect(titler("2026-11-09").first()).toHaveCSS("color", varsel);
    await expect(prikker("2026-11-12").first()).toBeHidden();
  }
});

/** Fargen til CSS-variabelen `navn` som `rgb(…)`. */
async function farge(page: Page, navn: string): Promise<string> {
  return page.evaluate((v) => {
    const prøve = document.createElement("span");
    prøve.style.color = `var(${v})`;
    document.body.append(prøve);
    const ut = getComputedStyle(prøve).color;
    prøve.remove();
    return ut;
  }, navn);
}

test("økter: hul ring på mobil, «HH:MM <oppgave> n/N» fra md, og tekst for skjermleser", async ({ page }) => {
  await start(page, "/kalender", MED_ØKTER);
  await expect(dag(page, "2026-11-12")).toHaveAccessibleName("Torsdag 12. november, 1 økt, 1 hendelse");
  await expect(dag(page, "2026-11-13")).toHaveAccessibleName("Fredag 13. november, 1 oppgave, 1 økt");
  await expect(dag(page, "2026-11-09")).toHaveAccessibleName("Mandag 9. november, 1 forfalt økt");

  const prikker = (dato: string) => dag(page, dato).locator("[data-prikk]");
  const titler = (dato: string) => dag(page, dato).locator("[data-tittel]");
  if ((page.viewportSize()?.width ?? 0) < 768) {
    await expect(prikker("2026-11-12")).toHaveCount(2);
    const ring = dag(page, "2026-11-12").locator('[data-prikk="økt"]');
    await expect(ring).toHaveCount(1);
    // Hul: kant i accent-ink, uten fyll.
    await expect(ring).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await expect(ring).toHaveCSS("border-top-color", await farge(page, "--accent-ink"));
    const forfalt = prikker("2026-11-09");
    await expect(forfalt).toHaveCount(1);
    await expect(forfalt).toHaveAttribute("data-prikk", "økt-forfalt");
    await expect(forfalt).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await expect(forfalt).toHaveCSS("border-top-color", await farge(page, "--warn"));
    await expect(titler("2026-11-12").first()).toBeHidden();
  } else {
    // Økter og hendelser flettet etter start, så oppgavene.
    await expect(titler("2026-11-12")).toHaveText(["09:00 Levere rapport 2/3", "10:00 Forelesning"]);
    await expect(titler("2026-11-13")).toHaveText(["14:00 Levere rapport 3/3", "Levere rapport"]);
    await expect(titler("2026-11-09")).toHaveText(["09:00 Levere rapport 1/3"]);
    await expect(titler("2026-11-09").first()).toHaveCSS("color", await farge(page, "--warn"));
    await expect(prikker("2026-11-12").first()).toBeHidden();
  }
});

test("økter i dagslista: flettet etter start, og forfalt økt med stripe (del 2)", async ({ page }) => {
  await start(page, "/kalender?dag=2026-11-12", MED_ØKTER);
  await expect(elementer(page)).toHaveCount(2);
  await expect(elementer(page).nth(0)).toContainText("Økt 2/3 – Levere rapport");
  await expect(elementer(page).nth(0)).toContainText("09:00 – 10:00");
  await expect(elementer(page).nth(1)).toContainText("Forelesning");

  await dag(page, "2026-11-13").click();
  await expect(elementer(page)).toHaveCount(2);
  await expect(elementer(page).nth(0)).toContainText("Økt 3/3");
  await expect(elementer(page).nth(1)).toContainText("Levere rapport");

  // En dag med bare en forfalt økt: øktkortet med stripe, og ingen «Fri dag».
  await dag(page, "2026-11-09").click();
  await expect(page).toHaveURL(/dag=2026-11-09$/);
  await expect(dagsliste(page).getByText("Fri dag 🙌")).toHaveCount(0);
  const kort = dagsliste(page).locator("[data-okt-id='ø-1']");
  await expect(kort).toHaveCSS("border-left-color", await farge(page, "--warn"));
  await expect(kort.getByRole("link")).toHaveAccessibleName(/Økt 1\/3 – Levere rapport.*\(Forfalt\)/);
});

test("økter i dagslista: ringen huker av uten å fullføre oppgaven (del 2)", async ({ page }) => {
  await start(page, "/kalender?dag=2026-11-12", MED_ØKTER);
  const kort = dagsliste(page).locator("[data-okt-id='ø-2']");
  await kort.locator("[data-okt-ring]").click();
  await expect(kort.locator("p")).toHaveCSS("text-decoration-line", "line-through");
  const d = await lagret(page);
  expect(d.økter.find((ø) => ø.id === "ø-2")?.avhuket).not.toBeNull();
  expect(d.oppgaver.find((o) => o.id === RAPPORT.id)?.fullført).toBeNull();
});

test("øktkortet åpner oppgavens detalj over Kalender og lukkes tilbake til samme dag (del 2)", async ({ page }) => {
  await start(page, "/kalender?dag=2026-11-12", MED_ØKTER);
  const lenke = dagsliste(page).locator("[data-okt-id='ø-2']").getByRole("link");
  await lenke.click();
  await expect(page).toHaveURL(/\/kalender\?dag=2026-11-12&oppgave=o-rapport$/);
  const detalj = page.getByRole("region", { name: "Oppgave", exact: true });
  await expect(detalj.getByRole("heading", { level: 1 })).toHaveText("Levere rapport");
  // Fra lg står detaljen i panelet i stedet for dagslista; under lg som egen side.
  await page.getByRole("button", { name: "Tilbake" }).click();
  await expect(page).toHaveURL(/\/kalender\?dag=2026-11-12$/);
  await expect(dagsliste(page).locator("[data-okt-id='ø-2']").getByRole("link")).toBeFocused();
});

test("økter: avhuket økt i dag står med strek over fra md (FR-56)", async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) < 768, "titlene vises fra md");
  await start(page, "/kalender", {
    oppgaver: [RAPPORT],
    hendelser: [],
    økter: [økt({ id: "ø-i-dag", oppgaveId: RAPPORT.id, dato: "2026-11-11", avhuket: "2026-11-11T10:00:00.000Z" })],
  });
  const tittel = dag(page, "2026-11-11").locator("[data-tittel]").first();
  await expect(tittel).toHaveText("09:00 Levere rapport 1/1");
  await expect(tittel).toHaveCSS("text-decoration-line", "line-through");
});

test("økter: en måned med bare økter er ikke tom", async ({ page }) => {
  await start(page, "/kalender?dag=2026-11-16", {
    oppgaver: [oppgave({ id: "o-x", tekst: "Lese", frist: null })],
    hendelser: [],
    økter: [økt({ id: "ø-x", oppgaveId: "o-x", dato: "2026-11-16" })],
  });
  await expect(dag(page, "2026-11-16")).toHaveAccessibleName(/1 økt/);
  await expect(page.getByText("Ingen planer denne måneden ennå")).toHaveCount(0);
});

test("økter: etikettfilteret gjelder øktene", async ({ page }) => {
  await start(page, "/kalender", MED_ØKTER);
  await page.getByRole("button", { name: "Jobb" }).click();
  await expect(dag(page, "2026-11-12")).toHaveAccessibleName("Torsdag 12. november, 1 hendelse");
  await expect(dag(page, "2026-11-09")).toHaveAccessibleName("Mandag 9. november");
  await page.getByRole("button", { name: "Skole" }).click();
  await expect(dag(page, "2026-11-12")).toHaveAccessibleName("Torsdag 12. november, 1 økt, 1 hendelse");
});

test("dagslista: hendelser først, så oppgaver; fullførte vises ikke", async ({ page }) => {
  await start(page, "/kalender?dag=2026-11-12");
  const li = elementer(page);
  await expect(li).toHaveCount(2);
  await expect(li.nth(0)).toContainText("21:00 – 07:30 (+1 dag)");
  await expect(li.nth(0)).toContainText("Nattevakt");
  await expect(li.nth(1)).toContainText("Bytte vakt");

  await dag(page, "2026-11-13").click();
  await expect(page).toHaveURL(/dag=2026-11-13$/);
  await expect(elementer(page)).toHaveCount(1);
  await expect(dagsliste(page)).toContainText("Levere rapport");
  await expect(page.getByText("Ferdig oppgave")).toHaveCount(0);
});

test("+n til fra md velger dagen", async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) < 768, "Titler og «+n til» vises fra md");
  const mange = ["A", "B", "C", "D", "E"].map((t) => oppgave({ id: `o-${t}`, tekst: `Oppgave ${t}`, frist: "2026-11-20" }));
  await start(page, "/kalender", { oppgaver: mange, hendelser: [] });
  await expect(dag(page, "2026-11-20").locator("[data-tittel]")).toHaveCount(3);
  const flere = dag(page, "2026-11-20").getByText("+2 til");
  await expect(flere).toBeVisible();
  await flere.click();
  await expect(page).toHaveURL(/dag=2026-11-20$/);
  await expect(elementer(page)).toHaveCount(5);
});

test("+n til fra md teller økter med", async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) < 768, "Titler og «+n til» vises fra md");
  const a = oppgave({ id: "o-a", tekst: "Oppgave A", frist: "2026-11-20" });
  const b = oppgave({ id: "o-b", tekst: "Oppgave B", frist: "2026-11-20" });
  await start(page, "/kalender", {
    oppgaver: [a, b],
    hendelser: [],
    økter: [
      økt({ id: "ø-a", oppgaveId: "o-a", dato: "2026-11-20", start: "08:00" }),
      økt({ id: "ø-b", oppgaveId: "o-b", dato: "2026-11-20", start: "13:00" }),
    ],
  });
  await expect(dag(page, "2026-11-20").locator("[data-tittel]")).toHaveText([
    "08:00 Oppgave A 1/1",
    "13:00 Oppgave B 1/1",
    "Oppgave A",
  ]);
  const flere = dag(page, "2026-11-20").getByText("+1 til");
  await expect(flere).toBeVisible();
  await flere.click();
  await expect(page).toHaveURL(/dag=2026-11-20$/);
  // Dagslista viser alle fire: øktene etter start, så oppgavene.
  await expect(elementer(page)).toHaveCount(4);
});

test("fra md holdes siste plass av til fristen når dagen er full", async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) < 768, "Titler og «+n til» vises fra md");
  const vakt = oppgave({ id: "o-v", tekst: "Vaktplan", frist: "2026-11-16" });
  const lese = oppgave({ id: "o-l", tekst: "Lese" });
  await start(page, "/kalender", {
    oppgaver: [vakt, lese],
    hendelser: [hendelse({ id: "h-m", tittel: "Møte", dato: "2026-11-16", start: "12:00", slutt: "13:00" })],
    økter: [
      økt({ id: "ø-1", oppgaveId: "o-l", dato: "2026-11-16", start: "08:00" }),
      økt({ id: "ø-2", oppgaveId: "o-l", dato: "2026-11-16", start: "09:00", slutt: "10:00" }),
      økt({ id: "ø-3", oppgaveId: "o-l", dato: "2026-11-16", start: "10:00", slutt: "11:00" }),
    ],
  });
  await expect(dag(page, "2026-11-16").locator("[data-tittel]")).toHaveText([
    "08:00 Lese 1/3",
    "09:00 Lese 2/3",
    "Vaktplan",
  ]);
  await expect(dag(page, "2026-11-16").getByText("+2 til")).toBeVisible();
});

test("filteret: etiketten gjelder oppgavene og deles med Oppgaver; hendelser vises alltid", async ({ page }) => {
  await start(page, "/kalender?dag=2026-11-12");
  await page.getByRole("button", { name: "Skole" }).click();
  await expect(page.getByRole("button", { name: "Skole" })).toHaveAttribute("aria-pressed", "true");
  await expect(elementer(page)).toHaveCount(1);
  await expect(dagsliste(page)).toContainText("Nattevakt");
  await expect(dag(page, "2026-11-12")).toHaveAccessibleName("Torsdag 12. november, 1 hendelse");
  await expect(dag(page, "2026-11-13")).toHaveAccessibleName("Fredag 13. november, 1 oppgave");
  // Ingen sortering og ingen «☰ Filter» på Kalender.
  await expect(page.getByRole("button", { name: /Filter/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Sortering/ })).toHaveCount(0);

  await meny(page).getByRole("link", { name: "Oppgaver" }).click();
  await expect(page.getByRole("button", { name: "Skole" })).toHaveAttribute("aria-pressed", "true");
});

test("tomtilstander: tom måned og fri dag", async ({ page }) => {
  await start(page, "/kalender", { oppgaver: [], hendelser: [] });
  await expect(rutenett(page)).toBeVisible();
  await expect(page.getByText("Ingen planer denne måneden ennå")).toBeVisible();
  await expect(dagsliste(page).getByText("Fri dag 🙌")).toBeVisible();
  await expect(dagNy(page)).toBeVisible();
  await expect(page.getByText(/^Ingen frist/)).toHaveCount(0);
});

test("tom måned vises ikke når måneden har noe", async ({ page }) => {
  await start(page);
  await expect(page.getByText("Ingen planer denne måneden ennå")).toHaveCount(0);
  await page.getByRole("button", { name: "Neste måned" }).click();
  await expect(måned(page)).toHaveText("Desember 2026");
  await expect(page).toHaveURL(/dag=2026-12-01$/);
  await expect(page.getByText("Ingen planer denne måneden ennå")).toBeVisible();
});

test("«Ingen frist (n)» er lukket fra start og kan åpnes", async ({ page }) => {
  await start(page);
  const knapp = page.getByRole("button", { name: "Ingen frist (1)" });
  await expect(knapp).toHaveAttribute("aria-expanded", "false");
  await expect(page.getByText("Rydde bokhylla")).toBeHidden();
  await knapp.click();
  await expect(knapp).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByText("Rydde bokhylla")).toBeVisible();
});

test("piltastene flytter valgt dag, også over månedsgrensen", async ({ page }) => {
  await start(page, "/kalender?dag=2026-11-28");
  await dag(page, "2026-11-28").focus();
  await page.keyboard.press("ArrowDown");
  await expect(page).toHaveURL(/dag=2026-12-05$/);
  await expect(måned(page)).toHaveText("Desember 2026");
  await expect(dag(page, "2026-12-05")).toBeFocused();
  await expect(dag(page, "2026-12-05")).toHaveAttribute("tabindex", "0");
  await page.keyboard.press("ArrowLeft");
  await expect(dag(page, "2026-12-04")).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(dag(page, "2026-11-27")).toBeFocused();
  await expect(måned(page)).toHaveText("November 2026");
  await page.keyboard.press("ArrowRight");
  await expect(dag(page, "2026-11-28")).toBeFocused();
  await expect(page).toHaveURL(/dag=2026-11-28$/);
  // Bare valgt dag er i tabulatorrekkefølgen.
  await expect(rutenett(page).locator("[data-dag][tabindex='0']")).toHaveCount(1);
});

test("‹ fra 31.03 velger 1.02, og «I dag» velger i dag", async ({ page }) => {
  await start(page, "/kalender?dag=2026-03-31");
  await page.getByRole("button", { name: "Forrige måned" }).click();
  await expect(page).toHaveURL(/dag=2026-02-01$/);
  await expect(måned(page)).toHaveText("Februar 2026");
  await page.getByRole("button", { name: "I dag", exact: true }).click();
  await expect(page).toHaveURL(/dag=2026-11-11$/);
  await expect(måned(page)).toHaveText("November 2026");
});

test("«+ Ny» fyller ut dagen som frist og dato, og Lagre går tilbake til dagen", async ({ page }) => {
  await start(page, "/kalender?dag=2026-11-20");
  await dagNy(page).click();
  await expect(page).toHaveURL(/\/kalender\?dag=2026-11-20&ny=oppgave$/);
  const skjema = page.getByRole("region", { name: "Ny oppgave" });
  await expect(skjema.getByLabel("Frist")).toHaveValue("2026-11-20");
  await expect(page).toHaveTitle("Ny oppgave – dueNext");
  if (erPc(page)) await expect(rutenett(page)).toBeVisible();
  else await expect(rutenett(page)).toBeHidden();

  // Bytte til hendelse: dato er fylt ut, og adressen blir på Kalender.
  await skjema.getByRole("button", { name: "Hendelse" }).click();
  await expect(page).toHaveURL(/\/kalender\?dag=2026-11-20&ny=hendelse$/);
  const hendelsesskjema = page.getByRole("region", { name: "Ny hendelse" });
  await expect(hendelsesskjema.getByLabel(/^Dato/)).toHaveValue("2026-11-20");
  await hendelsesskjema.getByRole("button", { name: "Oppgave" }).click();

  await page.getByRole("region", { name: "Ny oppgave" }).getByLabel(/^Oppgave/).fill("Skrive notat");
  await page.getByRole("button", { name: "Lagre" }).click();
  await expect(page).toHaveURL(/\/kalender\?dag=2026-11-20$/);
  await expect(dagsliste(page)).toContainText("Skrive notat");
  const ny = (await lagret(page)).oppgaver.find((o) => o.tekst === "Skrive notat");
  expect(ny?.frist).toBe("2026-11-20");
});

test("«+ Ny» uten endringer lukkes uten spørsmål og etterlater ikke dagen", async ({ page }) => {
  await start(page, "/kalender?dag=2026-11-20");
  await dagNy(page).click();
  await page.getByRole("button", { name: "Tilbake" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page).toHaveURL(/\/kalender\?dag=2026-11-20$/);
  // Skjemaet fra Oppgaver er tomt igjen (uten omlasting, så butikken står).
  await nyFraOppgaver(page);
  await tomtSkjema(page);
});

test("«+ Ny» forlatt via menyen uten Tilbake etterlater ikke dagen", async ({ page }) => {
  await start(page, "/kalender?dag=2026-11-20");
  await dagNy(page).click();
  await expect(page.getByRole("region", { name: "Ny oppgave" }).getByLabel("Frist")).toHaveValue("2026-11-20");
  await nyFraOppgaver(page);
  await tomtSkjema(page);
});

test("skjemaet åpnet rett på adressen er uendret og lukkes uten spørsmål", async ({ page }) => {
  await start(page, "/kalender?dag=2026-11-20&ny=oppgave");
  await expect(page.getByRole("region", { name: "Ny oppgave" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page).toHaveURL(/\/kalender\?dag=2026-11-20$/);
});

test("den flytende knappen fyller ut fristen og beholder teksten i utkastet", async ({ page }) => {
  test.skip(erPc(page), "Den flytende knappen vises under lg");
  await start(page, "/kalender?dag=2026-11-20");
  await fab(page).click();
  await expect(page).toHaveURL(/\/kalender\?dag=2026-11-20&ny=oppgave$/);
  const skjema = page.getByRole("region", { name: "Ny oppgave" });
  await expect(skjema.getByLabel("Frist")).toHaveValue("2026-11-20");
  await skjema.getByLabel(/^Oppgave/).fill("Påbegynt");
  // Tilbake i historikken: utkastet står, så ny dag gir ny frist og samme tekst.
  await page.goBack();
  await expect(page).toHaveURL(/\/kalender\?dag=2026-11-20$/);
  await dag(page, "2026-11-25").click();
  await expect(page).toHaveURL(/dag=2026-11-25$/);
  await fab(page).click();
  await expect(skjema.getByLabel("Frist")).toHaveValue("2026-11-25");
  await expect(skjema.getByLabel(/^Oppgave/)).toHaveValue("Påbegynt");
});

test("«+ Ny» står i topplinjen fra lg", async ({ page }) => {
  await start(page, "/kalender?dag=2026-11-20");
  const topp = page.locator("[data-topp-ny]");
  if (!erPc(page)) {
    await expect(topp).toBeHidden();
    return;
  }
  await topp.click();
  await expect(page.getByRole("region", { name: "Ny oppgave" }).getByLabel("Frist")).toHaveValue("2026-11-20");
  // Skjult mens skjemaet står i panelet, så et nytt trykk ikke overskriver utkastet.
  await expect(topp).toHaveCount(0);
});

test("oppgavedetaljen åpnes over Kalender og lukkes tilbake til samme dag", async ({ page }) => {
  await start(page, "/kalender?dag=2026-11-13");
  const lenke = dagsliste(page).getByRole("link", { name: /Levere rapport/ });
  await lenke.click();
  await expect(page).toHaveURL(/\/kalender\?dag=2026-11-13&oppgave=o-rapport$/);
  const detalj = page.getByRole("region", { name: "Oppgave", exact: true });
  await expect(detalj.getByRole("heading", { level: 1 })).toHaveText("Levere rapport");
  await expect(page).toHaveTitle("Oppgave – dueNext");
  if (erPc(page)) await expect(rutenett(page)).toBeVisible();
  else await expect(rutenett(page)).toBeHidden();
  await page.getByRole("button", { name: "Tilbake" }).click();
  await expect(page).toHaveURL(/\/kalender\?dag=2026-11-13$/);
  await expect(dagsliste(page).getByRole("link", { name: /Levere rapport/ })).toBeFocused();
});

test("hendelsesdetaljen åpnes over Kalender og lukkes tilbake til samme dag", async ({ page }) => {
  await start(page, "/kalender?dag=2026-11-12");
  await dagsliste(page).getByRole("link", { name: /Nattevakt/ }).click();
  await expect(page).toHaveURL(/\/kalender\?dag=2026-11-12&hendelse=h-natt$/);
  const detalj = page.getByRole("region", { name: "Hendelse", exact: true });
  await expect(detalj.getByRole("heading", { level: 1 })).toHaveText("Nattevakt");
  await expect(page).toHaveTitle("Hendelse – dueNext");
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/\/kalender\?dag=2026-11-12$/);

  // Rett til detaljen (ikke fra et kort): lukking erstatter med dagen.
  await page.goto("/kalender?dag=2026-11-12&hendelse=h-natt");
  await page.getByRole("button", { name: "Tilbake" }).click();
  await expect(page).toHaveURL(/\/kalender\?dag=2026-11-12$/);
  await expect(page).toHaveTitle("Kalender – dueNext");
});

test("serie (5.7): Slett → Denne og alle senere fra detaljen i Kalender", async ({ page }) => {
  const regel = { hver: "uke" as const, sluttdato: "2026-11-26" };
  const serie = ["2026-11-05", "2026-11-12", "2026-11-19", "2026-11-26"].map((dato, i) =>
    hendelse({ id: `s${i + 1}`, tittel: "Trening", dato, start: "18:00", slutt: "20:00", seriesId: "S", gjentakelse: regel }),
  );
  await start(page, "/kalender?dag=2026-11-19", { oppgaver: [], hendelser: serie });
  await dagsliste(page).getByRole("link", { name: /Trening/ }).click();
  await expect(page).toHaveURL(/\/kalender\?dag=2026-11-19&hendelse=s3$/);
  const detalj = page.getByRole("region", { name: "Hendelse", exact: true });
  await expect(detalj.locator("dt", { hasText: "Gjentas" }).locator("xpath=following-sibling::dd[1]")).toHaveText(
    "Hver uke til og med torsdag 26. nov",
  );
  await detalj.getByRole("button", { name: "Slett", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Er du sikker?" });
  await expect(dialog.getByRole("button")).toHaveText(["Avbryt", "Bare denne", "Denne og alle senere"]);
  await expect(dialog.getByRole("button", { name: "Avbryt" })).toBeFocused();
  await dialog.getByRole("button", { name: "Denne og alle senere" }).click();

  await expect(detalj).toHaveCount(0);
  await expect(page).toHaveURL(/\/kalender\?dag=2026-11-19$/);
  await expect(dagsliste(page).getByRole("link", { name: /Trening/ })).toHaveCount(0);
  expect((await lagret(page)).hendelser).toEqual([
    { ...serie[0], gjentakelse: { ...regel, sluttdato: "2026-11-18" } },
    { ...serie[1], gjentakelse: { ...regel, sluttdato: "2026-11-18" } },
  ]);
});

for (const [param, region] of [
  ["oppgave", "Oppgave"],
  ["hendelse", "Hendelse"],
] as const) {
  test(`ukjent ?${param} gir Kalender med dagen, uten detalj`, async ({ page }) => {
    await start(page, `/kalender?dag=2026-11-13&${param}=finnes-ikke`);
    await expect(page).toHaveURL(/\/kalender\?dag=2026-11-13$/);
    await expect(page.getByRole("region", { name: region, exact: true })).toHaveCount(0);
    await expect(dagsliste(page)).toContainText("Levere rapport");
  });
}

test("«Ingen frist»-kort ved siden av en åpen detalj erstatter adressen (lg)", async ({ page }) => {
  test.skip(!erPc(page), "Kortene står ved siden av detaljen fra lg");
  await start(page, "/kalender?dag=2026-11-13");
  await dagsliste(page).getByRole("link", { name: /Levere rapport/ }).click();
  await expect(page).toHaveURL(/oppgave=o-rapport$/);
  await page.getByRole("button", { name: "Ingen frist (1)" }).click();
  const kort = page.getByRole("link", { name: /Rydde bokhylla/ });
  await kort.click();
  await expect(page).toHaveURL(/\/kalender\?dag=2026-11-13&oppgave=o-uten$/);
  await expect(kort).toHaveAttribute("aria-current", "true");
  await page.getByRole("button", { name: "Tilbake" }).click();
  await expect(page).toHaveURL(/\/kalender\?dag=2026-11-13$/);
});

test("trykkflatene i rutenettet er minst 44 px, også ved 320 px", async ({ page }) => {
  await start(page);
  for (const bredde of erPc(page) ? [1280] : [320, 412]) {
    await page.setViewportSize({ width: bredde, height: 900 });
    for (const dato of ["2026-10-26", "2026-11-11", "2026-12-06"]) {
      const boks = (await dag(page, dato).boundingBox())!;
      expect(boks.width).toBeGreaterThanOrEqual(44);
      expect(boks.height).toBeGreaterThanOrEqual(44);
    }
    for (const navn of ["Forrige måned", "Neste måned", "I dag"]) {
      const boks = (await page.getByRole("button", { name: navn, exact: true }).boundingBox())!;
      expect(boks.height).toBeGreaterThanOrEqual(44);
      expect(boks.width).toBeGreaterThanOrEqual(44);
    }
    const scroll = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(scroll).toBeLessThanOrEqual(0);
  }
});

for (const modus of ["light", "dark"] as const) {
  test(`axe på /kalender i ${modus === "light" ? "lys" : "mørk"} modus`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: modus });
    await start(page, "/kalender?dag=2026-11-12");
    await expect(elementer(page)).toHaveCount(2);
    await page.getByRole("button", { name: "Ingen frist (1)" }).click();
    await expect(page).toHaveTitle("Kalender – dueNext");
    let axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations).toEqual([]);
    // Valgt dag med forfalt oppgave, og en tom måned.
    await dag(page, "2026-11-09").click();
    await expect(page).toHaveURL(/dag=2026-11-09$/);
    await expect(page).toHaveTitle("Kalender – dueNext");
    axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations).toEqual([]);
    await page.getByRole("button", { name: "Neste måned" }).click();
    await expect(page).toHaveURL(/dag=2026-12-01$/);
    await expect(page.getByText("Ingen planer denne måneden ennå")).toBeVisible();
    await expect(page).toHaveTitle("Kalender – dueNext");
    axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations).toEqual([]);
  });

  test(`axe på /kalender med økter i ${modus === "light" ? "lys" : "mørk"} modus`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: modus });
    await start(page, "/kalender?dag=2026-11-12", MED_ØKTER);
    await expect(dag(page, "2026-11-12")).toHaveAccessibleName("Torsdag 12. november, 1 økt, 1 hendelse");
    let axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations).toEqual([]);
    // Valgt dag med forfalt økt.
    await dag(page, "2026-11-09").click();
    await expect(page).toHaveURL(/dag=2026-11-09$/);
    axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations).toEqual([]);
  });
}
