import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Måling av KI-forslagene mot KI-testsettet. Egen konfigurasjon, så `npm test`
// aldri gjør ekte KI-kall. Se tests/ki-testsett/openrouter.maling.ts.
process.env.TZ = "Europe/Oslo";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./", import.meta.url)),
      // Som i vitest.config.mts: `server-only` kaster utenfor `react-server`.
      "server-only": fileURLToPath(
        new URL("./node_modules/server-only/empty.js", import.meta.url),
      ),
    },
  },
  test: {
    environment: "node",
    include: ["tests/ki-testsett/openrouter.maling.ts"],
    testTimeout: 10 * 60_000,
  },
});
