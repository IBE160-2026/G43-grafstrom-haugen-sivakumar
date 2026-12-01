import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "./fikstur";
import { nyttDokument, type Dokument, type Oppgave } from "../../kjerne/skjema";
import { GJELDENDE_SAMTYKKEVERSJON } from "../../kjerne/samtykke";
import gyldig from "../ki-testsett/mock/gyldig.json";

/**
 * Godta og endre KI-forslag (4.6): skeletonen mens kallet venter, KI-boksen
 * med *Godta*, *Endre* og *Godta alle*, «N KI-forslag klare», ✦-prikken på
 * kortet, og at ingenting vises med KI av eller 🔒. Kallene går til
 * `/api/ki` med mock-KI (`KI_MOCK=1`); `x-ki-mock: treg-10s` gir et svar
 * som venter i 10 s.
 */

const NØKKEL = "duenext";

const KI_PÅ: NonNullable<Dokument["samtykke"]> = {
  svar: "ja",
  tidspunkt: "2026-11-01T10:00:00.000Z",
  tekstversjon: GJELDENDE_SAMTYKKEVERSJON,
};
const KI_AV: NonNullable<Dokument["samtykke"]> = { ...KI_PÅ, svar: "nei" };

const { etikett: ETIKETT, prioritet: PRIORITET, sammendrag: SAMMENDRAG } = gyldig.svar.felt as {
  etikett: "Skole";
  prioritet: "Høy";
  sammendrag: string;
};

const FORSLAG: NonNullable<Oppgave["forslag"]> = {
  felt: {
    etikett: { verdi: ETIKETT, kilde: "ki" },
    prioritet: { verdi: PRIORITET, kilde: "ki" },
    sammendrag: { verdi: SAMMENDRAG, kilde: "ki" },
  },
  økter: [],
};

function oppgave(felt: Partial<Oppgave> = {}): Oppgave {
  return {
    id: "a",
    tekst: "Les kapittel 3",
    frist: null,
    prosjekt: null,
    etikett: null,
    prioritet: "Middels",
    sammendrag: null,
    notater: null,
    skjultForKi: false,
    createdAt: "2026-11-01T10:00:00.000Z",
    fullført: null,
    forslag: FORSLAG,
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
const rader = (page: Page) => boks(page).locator("[data-ki-rad]");
const prikk = (page: Page) => page.locator("[data-unanswered-dot]");
const knapp = (page: Page, navn: string) => page.getByRole("button", { name: navn, exact: true });

/** Verdien til et felt i detaljen (`<dt>` → `<dd>`). */
function verdi(page: Page, navn: string) {
  return detalj(page).locator("dt", { hasText: new RegExp(`^${navn}$`) }).locator("xpath=following-sibling::dd[1]");
}

async function nyOppgave(page: Page, tekst: string) {
  if (erMobil(page)) await page.getByRole("link", { name: "Ny oppgave" }).click();
  else await page.getByRole("textbox", { name: "Ny oppgave" }).press("Enter");
  // Fokus i teksten betyr at skjemaet er hydrert, så tiden måles fra et trykk som virker.
  await expect(tekstfelt(page)).toBeFocused();
  await tekstfelt(page).fill(tekst);
  await knapp(page, "Lagre").click();
}

async function åpne(page: Page, tekst: string) {
  await kortlenke(page, tekst).click();
  await expect(detaljtittel(page)).toHaveText(tekst);
}

/** Holder kallene til `/api/ki` til `slipp` kalles; mock-KI svarer deretter som vanlig. */
async function holdKi(page: Page) {
  let slipp!: () => void;
  const port = new Promise<void>((r) => (slipp = r));
  await page.route("**/api/ki", async (route) => {
    await port;
    await route.continue();
  });
  return slipp;
}

test("treg-10s: oppgaven står i lista innen 1 s, og detaljen viser skeletonen (FR-2)", async ({ page }) => {
  await page.setExtraHTTPHeaders({ "x-ki-mock": "treg-10s" });
  await start(page);
  // Oppvarming: `next dev` kompilerer navigeringen Ny → lista første gang, og
  // det skal ikke telle med i sekundet.
  if (erMobil(page)) await page.getByRole("link", { name: "Ny oppgave" }).click();
  else await page.getByRole("textbox", { name: "Ny oppgave" }).press("Enter");
  await expect(tekstfelt(page)).toBeFocused();
  await knapp(page, "Tilbake").click();
  await expect(tekstfelt(page)).toHaveCount(0);
  await nyOppgave(page, "Les kapittel 3");
  // Lagret og i lista innen 1 s, lenge før mock-svaret etter 10 s (FR-2, NFR-5).
  await expect.poll(async () => (await lagrede(page)).map((o) => o.tekst), { timeout: 1_000 }).toEqual([
    "Les kapittel 3",
  ]);
  // På mobil vises lista først etter navigeringen tilbake til `/`, som i
  // `next dev` med to arbeidere av og til bruker over ett sekund på serveren.
  await expect(kortlenke(page, "Les kapittel 3")).toBeVisible({ timeout: erMobil(page) ? 5_000 : 1_000 });
  await åpne(page, "Les kapittel 3");
  await expect(skeleton(page)).toHaveText(/✦ Lager forslag …/);
  await expect(boks(page)).toHaveCount(0);
  // Pulseringen stopper ved prefers-reduced-motion.
  await page.emulateMedia({ reducedMotion: "reduce" });
  const animasjon = await skeleton(page).locator(".animate-pulse").first().evaluate((e) => getComputedStyle(e).animationName);
  expect(animasjon).toBe("none");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test("forslagene kommer mens detaljen er åpen: «3 KI-forslag klare», boks og prikk; Godta og Godta alle", async ({
  page,
}) => {
  const slipp = await holdKi(page);
  await start(page);
  await nyOppgave(page, "Les kapittel 3");
  await åpne(page, "Les kapittel 3");
  await expect(skeleton(page)).toBeVisible();

  slipp();
  await expect(boks(page)).toBeVisible(VENT);
  await expect(skeleton(page)).toHaveCount(0);
  await expect(detalj(page).locator("[aria-live=polite]")).toHaveText("3 KI-forslag klare");
  await expect(rader(page)).toHaveText([`Etikett: ${ETIKETT}`, `Prioritet: ${PRIORITET}`, `Sammendrag: ${SAMMENDRAG}`].map((t) => new RegExp(`^${t}`)));
  await expect(boks(page)).toContainText("✦ KI-forslag");
  await expect(boks(page)).toContainText("Frist: ingen foreslått – legg til selv");
  // Standardverdiene gjelder til hun godtar (FR-12).
  await expect(verdi(page, "Prioritet")).toHaveText("Middels");

  await knapp(page, `Godta foreslått etikett: ${ETIKETT}`).click();
  await expect(verdi(page, "Etikett")).toHaveText(ETIKETT);
  await expect(rader(page)).toHaveCount(2);
  await expect(knapp(page, `Godta foreslått prioritet: ${PRIORITET}`)).toBeFocused();
  expect((await lagrede(page))[0]).toMatchObject({ etikett: ETIKETT, prioritet: "Middels" });

  if (erMobil(page)) {
    await knapp(page, "Tilbake").click();
    await expect(prikk(page)).toBeVisible();
    await expect(kortlenke(page, "Les kapittel 3")).toHaveAccessibleName(/Ubesvarte KI-forslag/);
    await åpne(page, "Les kapittel 3");
  } else {
    await expect(prikk(page)).toBeVisible();
    await expect(kortlenke(page, "Les kapittel 3")).toHaveAccessibleName(/Ubesvarte KI-forslag/);
  }

  await knapp(page, "Godta alle").click();
  await expect(boks(page)).toHaveCount(0);
  // Meldingen blir ikke stående i live-regionen når boksen er borte.
  await expect(detalj(page).locator("[aria-live=polite]")).toHaveText("");
  await expect(verdi(page, "Prioritet")).toHaveText(PRIORITET);
  await expect(verdi(page, "Sammendrag")).toHaveText(`✦ ${SAMMENDRAG}`);
  await expect(detaljtittel(page)).toBeFocused();
  expect((await lagrede(page))[0]).toMatchObject({
    etikett: ETIKETT,
    prioritet: PRIORITET,
    sammendrag: SAMMENDRAG,
    forslag: null,
  });
  if (erMobil(page)) await knapp(page, "Tilbake").click();
  await expect(kortlenke(page, "Les kapittel 3")).toBeVisible();
  await expect(prikk(page)).toHaveCount(0);
});

test("Endre: forkastet lar forslaget stå; lagret fjerner bare den raden; «(nå: …)»", async ({ page }) => {
  await start(page, [oppgave({ prioritet: "Lav" })]);
  await åpne(page, "Les kapittel 3");
  await expect(rader(page).nth(1)).toHaveText(/^Prioritet: Høy \(nå: Lav\)/);
  await expect(rader(page).nth(0)).toHaveText(/^Etikett: Skole(?! \()/);

  await knapp(page, "Endre foreslått prioritet").click();
  await expect(page.getByRole("heading", { level: 1, name: "Endre oppgave" })).toBeVisible();
  await expect(knapp(page, "Lav")).toBeFocused();
  await knapp(page, "Tilbake").click();
  await expect(detaljtittel(page)).toHaveText("Les kapittel 3");
  await expect(rader(page)).toHaveCount(3);
  expect((await lagrede(page))[0].forslag).toEqual(FORSLAG);

  // Lagre som feiler valideringen, lar forslaget stå (beslutning 1A).
  await knapp(page, "Endre foreslått prioritet").click();
  await tekstfelt(page).fill("");
  await knapp(page, "Lagre").click();
  await expect(tekstfelt(page)).toHaveAttribute("aria-invalid", "true");
  await knapp(page, "Tilbake").click();
  await page.getByRole("dialog", { name: "Forkaste endringene?" }).getByRole("button", { name: "Forkast" }).click();
  await expect(detaljtittel(page)).toHaveText("Les kapittel 3");
  await expect(rader(page)).toHaveCount(3);
  expect((await lagrede(page))[0].forslag).toEqual(FORSLAG);

  await knapp(page, "Endre foreslått prioritet").click();
  await knapp(page, "Lagre").click();
  await expect(detaljtittel(page)).toHaveText("Les kapittel 3");
  await expect(rader(page)).toHaveCount(2);
  await expect(verdi(page, "Prioritet")).toHaveText("Lav");
  const [lagret] = await lagrede(page);
  expect(lagret.prioritet).toBe("Lav");
  expect(lagret.forslag).toEqual({ felt: { etikett: FORSLAG.felt.etikett, sammendrag: FORSLAG.felt.sammendrag }, økter: [] });

  // Endre på sammendraget: fokus i feltet, og en endret verdi lagres.
  await knapp(page, "Endre foreslått sammendrag").click();
  const felt = page.getByRole("textbox", { name: "Sammendrag" });
  await expect(felt).toBeFocused();
  await felt.fill("Mitt eget");
  await knapp(page, "Lagre").click();
  await expect(verdi(page, "Sammendrag")).toHaveText("✦ Mitt eget");
  await expect(rader(page)).toHaveCount(1);
});

test("vanlig Endre: endret prioritet fjerner bare det forslaget, og Godta kan ikke overskrive (bugfiks 2026-12-01)", async ({
  page,
}) => {
  await start(page, [oppgave()]);
  await åpne(page, "Les kapittel 3");
  await expect(rader(page)).toHaveCount(3);

  await detalj(page).getByRole("button", { name: "Endre", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Endre oppgave" })).toBeVisible();
  await knapp(page, "Lav").click();
  await knapp(page, "Lagre").click();
  await expect(detaljtittel(page)).toHaveText("Les kapittel 3");

  await expect(verdi(page, "Prioritet")).toHaveText("Lav");
  await expect(rader(page)).toHaveCount(2);
  await expect(page.getByRole("button", { name: /^Godta foreslått prioritet/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Godta foreslått etikett/ })).toHaveCount(1);
  const [lagret] = await lagrede(page);
  expect(lagret.prioritet).toBe("Lav");
  expect(lagret.forslag).toEqual({ felt: { etikett: FORSLAG.felt.etikett, sammendrag: FORSLAG.felt.sammendrag }, økter: [] });

  // Godta alle setter bare de to som står igjen.
  await knapp(page, "Godta alle").click();
  await expect(boks(page)).toHaveCount(0);
  await expect(verdi(page, "Prioritet")).toHaveText("Lav");
  await expect(verdi(page, "Etikett")).toContainText(ETIKETT);
  await expect(verdi(page, "Sammendrag")).toContainText(SAMMENDRAG);
  const [etter] = await lagrede(page);
  expect(etter).toMatchObject({ etikett: ETIKETT, prioritet: "Lav", sammendrag: SAMMENDRAG, forslag: null });
});

test("Godta på midterste rad: fokus til neste Godta, og på siste rad til den som står igjen", async ({ page }) => {
  await start(page, [oppgave()]);
  await åpne(page, "Les kapittel 3");
  await knapp(page, `Godta foreslått prioritet: ${PRIORITET}`).click();
  await expect(rader(page)).toHaveCount(2);
  await expect(knapp(page, `Godta foreslått sammendrag: ${SAMMENDRAG}`)).toBeFocused();
  await knapp(page, `Godta foreslått sammendrag: ${SAMMENDRAG}`).click();
  await expect(rader(page)).toHaveCount(1);
  await expect(knapp(page, `Godta foreslått etikett: ${ETIKETT}`)).toBeFocused();
});

test("ny overgang fra skeleton til rader: live-regionen tømmes og annonserer på nytt", async ({ page }) => {
  // Holder hvert kall til `/api/ki` til testen slipper det.
  const ventende: (() => void)[] = [];
  await page.route("**/api/ki", async (route) => {
    await new Promise<void>((r) => ventende.push(r));
    await route.continue();
  });
  const slippNeste = async () => {
    await expect.poll(() => ventende.length, VENT).toBe(1);
    ventende.shift()!();
  };
  await start(page);
  await nyOppgave(page, "Les kapittel 3");
  await åpne(page, "Les kapittel 3");
  const live = detalj(page).locator("[aria-live=polite]");
  await expect(skeleton(page)).toBeVisible();
  await slippNeste();
  await expect(boks(page)).toBeVisible(VENT);
  await expect(live).toHaveText("3 KI-forslag klare");

  // Endret tekst gir et nytt kall (4.5): skeletonen kommer, og meldingen tømmes.
  await knapp(page, "Endre").click();
  await tekstfelt(page).fill("Les kapittel 4");
  await knapp(page, "Lagre").click();
  await expect(skeleton(page)).toBeVisible();
  await expect(live).toHaveText("");
  await slippNeste();
  await expect(boks(page)).toBeVisible(VENT);
  await expect(live).toHaveText("3 KI-forslag klare");
});

test("Endre foreslått etikett: fokus på første etikett, eller på den valgte", async ({ page }) => {
  await start(page, [oppgave(), oppgave({ id: "b", tekst: "Skriv notat", etikett: "Jobb" })]);
  await åpne(page, "Les kapittel 3");
  await knapp(page, "Endre foreslått etikett").click();
  await expect(page.getByRole("heading", { level: 1, name: "Endre oppgave" })).toBeVisible();
  await expect(detalj(page).getByRole("button", { name: "Privat", exact: true })).toBeFocused();
  await knapp(page, "Tilbake").click();
  await expect(detaljtittel(page)).toHaveText("Les kapittel 3");
  if (erMobil(page)) await knapp(page, "Tilbake").click();

  await åpne(page, "Skriv notat");
  await knapp(page, "Endre foreslått etikett").click();
  await expect(page.getByRole("heading", { level: 1, name: "Endre oppgave" })).toBeVisible();
  await expect(detalj(page).getByRole("button", { name: "Jobb", exact: true })).toBeFocused();
});

test("omlasting: ubesvarte forslag vises igjen med standardverdiene (FR-12)", async ({ page }) => {
  await start(page, [oppgave()]);
  await page.reload();
  await expect(kortlenke(page, "Les kapittel 3")).toBeVisible();
  await expect(prikk(page)).toBeVisible();
  await åpne(page, "Les kapittel 3");
  await expect(rader(page)).toHaveCount(3);
  await expect(verdi(page, "Prioritet")).toHaveText("Middels");
  await expect(verdi(page, "Etikett")).toHaveText(/ingen/);
});

test("KI av eller 🔒: ingen boks, skeleton eller prikk, og forslaget blir liggende", async ({ page }) => {
  const låst = oppgave({ id: "b", tekst: "Hemmelig", skjultForKi: true, ventendeKall: { id: "k", type: "forslag" } });
  await start(page, [oppgave(), låst], KI_AV);
  await expect(kortlenke(page, "Les kapittel 3")).toBeVisible();
  await expect(prikk(page)).toHaveCount(0);
  await åpne(page, "Les kapittel 3");
  await expect(boks(page)).toHaveCount(0);
  await expect(skeleton(page)).toHaveCount(0);
  if (erMobil(page)) await knapp(page, "Tilbake").click();
  await åpne(page, "Hemmelig");
  await expect(boks(page)).toHaveCount(0);
  await expect(skeleton(page)).toHaveCount(0);
  const lagret = await lagrede(page);
  expect(lagret.map((o) => o.forslag)).toEqual([FORSLAG, FORSLAG]);
});

test("🔒 med KI på: ingen boks eller prikk", async ({ page }) => {
  await start(page, [oppgave({ skjultForKi: true })]);
  await expect(kortlenke(page, "Les kapittel 3")).toBeVisible();
  await expect(prikk(page)).toHaveCount(0);
  await åpne(page, "Les kapittel 3");
  await expect(boks(page)).toHaveCount(0);
});

for (const modus of ["light", "dark"] as const) {
  test(`axe og farger i KI-boksen (${modus})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: modus });
    await start(page, [oppgave({ prioritet: "Lav" })]);
    await åpne(page, "Les kapittel 3");
    await expect(boks(page)).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    // All tekst utenfor knappene er i text-primary eller accent-ink.
    const farger = await boks(page).evaluate((rot) => {
      const ref = (v: string) => {
        const e = document.createElement("span");
        e.style.color = `var(${v})`;
        rot.appendChild(e);
        const farge = getComputedStyle(e).color;
        e.remove();
        return farge;
      };
      const tillatt = [ref("--text-primary"), ref("--accent-ink")];
      const brudd: string[] = [];
      for (const e of rot.querySelectorAll("*")) {
        if (e.closest("button")) continue;
        const harTekst = [...e.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim());
        const farge = getComputedStyle(e).color;
        if (harTekst && !tillatt.includes(farge)) brudd.push(`${e.textContent}: ${farge}`);
      }
      return brudd;
    });
    expect(farger).toEqual([]);

    // Trykkflatene er minst 44 px.
    for (const k of await boks(page).getByRole("button").all()) {
      const b = (await k.boundingBox())!;
      expect(b.height).toBeGreaterThanOrEqual(44);
      expect(b.width).toBeGreaterThanOrEqual(44);
    }
  });
}
