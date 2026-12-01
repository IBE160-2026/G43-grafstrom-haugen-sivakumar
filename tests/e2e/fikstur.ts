import { test as base, type Page } from "@playwright/test";
import { nyttDokument, type Dokument } from "@/kjerne/skjema";
import { GJELDENDE_SAMTYKKEVERSJON } from "@/kjerne/samtykke";

export { expect, type Page } from "@playwright/test";

/**
 * Et besvart KI-valg («nei»). Uten svar sender appen til `/oppstart` (3.3,
 * AD-15), så testene som ikke handler om oppsettet starter med dette.
 */
export const SVART: NonNullable<Dokument["samtykke"]> = {
  svar: "nei",
  tidspunkt: "2026-11-01T10:00:00.000Z",
  tekstversjon: GJELDENDE_SAMTYKKEVERSJON,
};

/** Dokumentet med besvart KI-valg, hvis det ikke allerede har et. */
export function besvart(dokument: Dokument): Dokument {
  return { ...dokument, samtykke: dokument.samtykke ?? SVART };
}

/**
 * Playwright-testen for appen. Som standard legges et nytt dokument med
 * besvart KI-valg i lageret før appen starter, men bare når lageret er tomt,
 * så tester som legger inn egne data bestemmer selv. Tester av første
 * oppstart slår det av med `test.use({ medSamtykke: false })`.
 */
export const test = base.extend<{ medSamtykke: boolean }>({
  medSamtykke: [true, { option: true }],
  // På konteksten, så også sider fra `context.newPage()` får det.
  context: async ({ context, medSamtykke }, bruk) => {
    if (medSamtykke) {
      await context.addInitScript(
        ([nøkkel, verdi]) => {
          try {
            // Bare første gang i hver fane, så tester som tømmer lageret og
            // laster på nytt ser det appen selv skrev.
            if (sessionStorage.getItem("samtykke-lagt-inn")) return;
            sessionStorage.setItem("samtykke-lagt-inn", "1");
            if (localStorage.getItem(nøkkel) === null) localStorage.setItem(nøkkel, verdi);
          } catch {
            // Blokkert lager: appen viser banneret, og testen avgjør resten.
          }
        },
        ["duenext", JSON.stringify(besvart(nyttDokument()))] as const,
      );
    }
    await bruk(context);
  },
});

type Logg = { __navigasjoner: string[] };

/**
 * Logger navigasjonene appen gjør: `history.back()`, `pushState` og
 * `replaceState` som endrer adressen. Next lagrer også egen tilstand med
 * `replaceState` på samme adresse; de kallene telles ikke.
 */
export async function loggNavigasjoner(page: Page) {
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

export const navigasjoner = (page: Page) => page.evaluate(() => (window as unknown as Logg).__navigasjoner);
export const tømNavigasjoner = (page: Page) => page.evaluate(() => ((window as unknown as Logg).__navigasjoner = []));
