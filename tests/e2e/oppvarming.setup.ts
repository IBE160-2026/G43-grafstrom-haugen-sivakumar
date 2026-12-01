import { expect, test as oppsett } from "@playwright/test";

/**
 * Oppvarming før mobil og PC (prosjektet `oppvarming` i `playwright.config.ts`).
 * Dev-serveren kompilerer hver side første gang den besøkes. Når to arbeidere
 * starter samtidig, kan første `page.goto` bruke over 30 s, og den testen som
 * tilfeldigvis er først, feiler. Her besøkes alle sidene og API-ruta én gang,
 * så testene starter mot ferdig kompilerte sider.
 */
const SIDER = ["/", "/kalender", "/arkiv", "/innstillinger", "/oppstart", "/personvern", "/personvernerklaering"];

oppsett("kompiler alle sidene og /api/ki", async ({ page, request }) => {
  oppsett.setTimeout(240_000);
  for (const side of SIDER) {
    const svar = await page.goto(side, { timeout: 120_000 });
    expect(svar?.ok(), `${side} svarte ${svar?.status()}`).toBe(true);
  }
  // Et ugyldig kall kompilerer ruta uten å spørre KI.
  const svar = await request.post("/api/ki", { data: {}, timeout: 120_000 });
  expect(svar.status()).toBeLessThan(500);
});
