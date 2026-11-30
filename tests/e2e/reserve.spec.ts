import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "./fikstur";
import { nyttDokument, type Dokument, type Oppgave } from "../../kjerne/skjema";
import { GJELDENDE_SAMTYKKEVERSJON } from "../../kjerne/samtykke";
import ugyldig from "../ki-testsett/mock/ugyldig.json";

/**
 * Regelbaserte forslag når KI ikke svarer (4.7, FR-16–18, NFR-6): svarer
 * `/api/ki` med `reserve` (her `tomt`, `tidsavbrudd` og `ingen-nokkel`), får
 * KI-boksen etikett og prioritet fra nøkkelordene med merket «regelbasert» og
 * reservelinjen. Ved `ugyldig` forkastes etiketten, og bare den raden er
 * regelbasert (beslutning B: ingen reservelinje). KI av gir ingen boks.
 */

const NØKKEL = "duenext";
const TEKST = "Lever oblig i statistikk i morgen";
const RESERVELINJE = "Forslag basert på nøkkelord – KI var ikke tilgjengelig";

const KI_PÅ: NonNullable<Dokument["samtykke"]> = {
  svar: "ja",
  tidspunkt: "2026-11-01T10:00:00.000Z",
  tekstversjon: GJELDENDE_SAMTYKKEVERSJON,
};
const KI_AV: NonNullable<Dokument["samtykke"]> = { ...KI_PÅ, svar: "nei" };

const RESERVEFORSLAG: NonNullable<Oppgave["forslag"]> = {
  felt: {
    etikett: { verdi: "Skole", kilde: "regelbasert" },
    prioritet: { verdi: "Middels", kilde: "regelbasert" },
  },
  økter: [],
};

function oppgave(felt: Partial<Oppgave> = {}): Oppgave {
  return {
    id: "a",
    tekst: TEKST,
    frist: null,
    prosjekt: null,
    etikett: null,
    prioritet: "Middels",
    sammendrag: null,
    notater: null,
    skjultForKi: false,
    createdAt: "2026-11-01T10:00:00.000Z",
    fullført: null,
    forslag: RESERVEFORSLAG,
    ventendeKall: null,
    ...felt,
  };
}

/** Legger dokumentet i lageret én gang (ikke ved omlasting) og åpner appen. */
async function start(page: Page, oppgaver: Oppgave[] = [], samtykke = KI_PÅ) {
  const dokument: Dokument = { ...nyttDokument(), samtykke, oppgaver };
  await page.addInitScript(
    ([nøkkel, verdi]) => {
      if (sessionStorage.getItem("lagt-inn")) return;
      sessionStorage.setItem("lagt-inn", "1");
      localStorage.setItem(nøkkel, verdi);
    },
    [NØKKEL, JSON.stringify(dokument)] as const,
  );
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: /^Hei/ })).toBeVisible();
}

async function lagrede(page: Page): Promise<Oppgave[]> {
  const rå = await page.evaluate((nøkkel) => localStorage.getItem(nøkkel), NØKKEL);
  return JSON.parse(rå!).oppgaver;
}

/** Første kall kompilerer `/api/ki` i `next dev`, så det kan ta noen sekunder. */
const VENT = { timeout: 20_000 };

const erMobil = (page: Page) => (page.viewportSize()?.width ?? 0) < 1024;
const tekstfelt = (page: Page) => page.getByRole("textbox", { name: "Oppgave", exact: true });
const detalj = (page: Page) => page.getByRole("region", { name: "Oppgave", exact: true });
const detaljtittel = (page: Page) => detalj(page).getByRole("heading", { level: 1 });
const kortlenke = (page: Page, tekst: string) => page.getByRole("link", { name: new RegExp(`^${tekst}`) });
const boks = (page: Page) => page.locator("[data-ki-boks]");
const skeleton = (page: Page) => page.locator("[data-ki-skeleton]");
const rader = (page: Page) => boks(page).locator("[data-ki-rad] > p");
const merker = (page: Page) => boks(page).locator("[data-ki-regelbasert]");
const reservelinje = (page: Page) => boks(page).locator("[data-ki-reservelinje]");
const prikk = (page: Page) => page.locator("[data-unanswered-dot]");
const knapp = (page: Page, navn: string) => page.getByRole("button", { name: navn, exact: true });

function verdi(page: Page, navn: string) {
  return detalj(page).locator("dt", { hasText: new RegExp(`^${navn}$`) }).locator("xpath=following-sibling::dd[1]");
}

async function nyOppgave(page: Page, tekst: string) {
  if (erMobil(page)) await page.getByRole("link", { name: "Ny oppgave" }).click();
  else await page.getByRole("textbox", { name: "Ny oppgave" }).press("Enter");
  await expect(tekstfelt(page)).toBeFocused();
  await tekstfelt(page).fill(tekst);
  await knapp(page, "Lagre").click();
}

async function åpne(page: Page, tekst: string) {
  await kortlenke(page, tekst).click();
  await expect(detaljtittel(page)).toHaveText(tekst);
}

/** Lagrer en ny oppgave, venter på svaret og åpner detaljen. */
async function lagreOgÅpne(page: Page) {
  await start(page);
  await nyOppgave(page, TEKST);
  await expect.poll(async () => (await lagrede(page)).map((o) => o.ventendeKall), VENT).toEqual([null]);
  await åpne(page, TEKST);
}

async function forventBareReserve(page: Page) {
  await expect(boks(page)).toBeVisible(VENT);
  await expect(rader(page)).toHaveText([/^Etikett: Skole regelbasert$/, /^Prioritet: Middels regelbasert$/]);
  await expect(merker(page)).toHaveCount(2);
  await expect(merker(page).first()).toHaveText("regelbasert");
  await expect(reservelinje(page)).toHaveText(RESERVELINJE);
  // Aldri sammendrag fra reserveløsningen (FR-17).
  await expect(boks(page)).not.toContainText("Sammendrag");
  expect((await lagrede(page))[0].forslag).toEqual(RESERVEFORSLAG);
}

for (const mock of ["tomt", "tidsavbrudd"] as const) {
  test(`${mock}: KI-boksen viser reserveforslag med «regelbasert» og reservelinjen (NFR-6)`, async ({ page }) => {
    await page.setExtraHTTPHeaders({ "x-ki-mock": mock });
    await lagreOgÅpne(page);
    await forventBareReserve(page);
    // ✦-prikken på kortet virker likt for reserveforslag.
    if (erMobil(page)) await knapp(page, "Tilbake").click();
    await expect(prikk(page)).toBeVisible();
  });
}

test("ingen-nokkel (via page.route): reserveforslagene vises", async ({ page }) => {
  await page.route("**/api/ki", (route) => route.fulfill({ json: { type: "reserve", årsak: "ingen-nokkel" } }));
  await lagreOgÅpne(page);
  await forventBareReserve(page);
});

test("ugyldig: prioritet og sammendrag fra KI, etikett regelbasert, ingen reservelinje (beslutning B)", async ({
  page,
}) => {
  await page.setExtraHTTPHeaders({ "x-ki-mock": "ugyldig" });
  await lagreOgÅpne(page);
  await expect(boks(page)).toBeVisible(VENT);
  const sammendrag = ugyldig.svar.felt.sammendrag;
  await expect(rader(page)).toHaveText([
    /^Etikett: Skole regelbasert$/,
    /^Prioritet: Høy$/,
    new RegExp(`^Sammendrag: ${sammendrag}$`),
  ]);
  await expect(merker(page)).toHaveCount(1);
  await expect(boks(page).locator("[data-ki-rad=etikett] [data-ki-regelbasert]")).toHaveCount(1);
  await expect(reservelinje(page)).toHaveCount(0);
  expect((await lagrede(page))[0].forslag).toEqual({
    felt: {
      etikett: { verdi: "Skole", kilde: "regelbasert" },
      prioritet: { verdi: "Høy", kilde: "ki" },
      sammendrag: { verdi: sammendrag, kilde: "ki" },
    },
    økter: [],
  });
});

test("Godta på en regelbasert rad: verdien settes og raden forsvinner, som for KI", async ({ page }) => {
  await start(page, [oppgave()]);
  await åpne(page, TEKST);
  await expect(rader(page)).toHaveCount(2);
  await knapp(page, "Godta foreslått etikett: Skole").click();
  await expect(verdi(page, "Etikett")).toHaveText("Skole");
  await expect(rader(page)).toHaveCount(1);
  await expect(knapp(page, "Godta foreslått prioritet: Middels")).toBeFocused();
  await expect(reservelinje(page)).toHaveText(RESERVELINJE);
  await knapp(page, "Godta foreslått prioritet: Middels").click();
  await expect(boks(page)).toHaveCount(0);
  expect((await lagrede(page))[0]).toMatchObject({ etikett: "Skole", prioritet: "Middels", forslag: null });
});

test("KI av: ingen kall, ingen KI-boks og ingen forslag (FR-19)", async ({ page }) => {
  let kall = 0;
  await page.route("**/api/ki", (route) => {
    kall++;
    return route.fulfill({ json: { type: "reserve", årsak: "tidsavbrudd" } });
  });
  await start(page, [], KI_AV);
  await nyOppgave(page, TEKST);
  await expect.poll(async () => (await lagrede(page)).length).toBe(1);
  await åpne(page, TEKST);
  // `sendKall` går etter lagringen, så gi et eventuelt feilaktig kall tid til å komme.
  await page.waitForTimeout(500);
  expect(kall).toBe(0);
  await expect(boks(page)).toHaveCount(0);
  await expect(skeleton(page)).toHaveCount(0);
  expect((await lagrede(page))[0]).toMatchObject({ forslag: null, ventendeKall: null });
});

for (const modus of ["light", "dark"] as const) {
  test(`axe og farger med reserverader (${modus})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: modus });
    await start(page, [oppgave({ prioritet: "Lav" })]);
    await åpne(page, TEKST);
    await expect(reservelinje(page)).toBeVisible();
    await expect(merker(page)).toHaveCount(2);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    // Merket er `fallback-badge` (surface-raised, text-muted); all annen tekst
    // utenfor knappene er i text-primary eller accent-ink.
    const brudd = await boks(page).evaluate((rot) => {
      const ref = (egenskap: "color" | "backgroundColor", v: string) => {
        const e = document.createElement("span");
        e.style[egenskap] = `var(${v})`;
        rot.appendChild(e);
        const farge = getComputedStyle(e)[egenskap];
        e.remove();
        return farge;
      };
      const tillatt = [ref("color", "--text-primary"), ref("color", "--accent-ink")];
      const merketekst = ref("color", "--text-muted");
      const merkebakgrunn = ref("backgroundColor", "--surface-raised");
      const funnet: string[] = [];
      for (const e of rot.querySelectorAll("*")) {
        if (e.closest("button")) continue;
        const stil = getComputedStyle(e);
        if (e.hasAttribute("data-ki-regelbasert")) {
          if (stil.color !== merketekst || stil.backgroundColor !== merkebakgrunn) funnet.push(`merket: ${stil.color}`);
          continue;
        }
        const harTekst = [...e.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim());
        if (harTekst && !tillatt.includes(stil.color)) funnet.push(`${e.textContent}: ${stil.color}`);
      }
      return funnet;
    });
    expect(brudd).toEqual([]);
  });
}
