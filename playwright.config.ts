import { defineConfig, devices } from "@playwright/test";

// Egen port og KI_MOCK=1, slik at e2e-testene aldri treffer en vanlig
// dev-server som bruker ekte Claude.
export default defineConfig({
  testDir: "tests/e2e",
  // Én dev-server kompilerer sidene ved første besøk. Med standard antall
  // arbeidere (halvparten av kjernene) blir den overbelastet, og mange tester
  // får tidsavbrudd på `page.goto`. Med 2 tar hele pakken 10–30 min.
  // Overstyr ved behov med `npx playwright test --workers=N`.
  workers: 2,
  // På en belastet PC svarer dev-serveren av og til tregt, og en tilfeldig
  // test får tidsavbrudd. Den får ett nytt forsøk og merkes «flaky» i
  // rapporten. En test som er gal, feiler begge gangene.
  retries: 1,
  use: {
    baseURL: "http://127.0.0.1:3001",
  },
  projects: [
    // Kompilerer alle sidene før testene, så første `page.goto` ikke får
    // tidsavbrudd (se `tests/e2e/oppvarming.setup.ts`).
    { name: "oppvarming", testMatch: /oppvarming\.setup\.ts/ },
    { name: "mobil", use: { ...devices["Pixel 7"] }, dependencies: ["oppvarming"] },
    { name: "pc", use: { ...devices["Desktop Chrome"] }, dependencies: ["oppvarming"] },
  ],
  webServer: {
    command: "npm run dev -- -p 3001",
    url: "http://127.0.0.1:3001",
    reuseExistingServer: false,
    timeout: 120_000,
    env: { KI_MOCK: "1" },
  },
});
