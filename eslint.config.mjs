import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

/** Nettleser- og lagrings-API-er som bare `lib/storage` får bruke (AD-3). */
const LAGRING = [
  { name: "localStorage", message: "AD-3: localStorage brukes bare i lib/storage." },
  { name: "sessionStorage", message: "AD-3: sessionStorage brukes bare i lib/storage." },
];

/** «Nå» kommer fra lib/klokke (AD-5), ikke fra Date direkte. */
const KLOKKE = [
  {
    selector: "NewExpression[callee.name='Date'][arguments.length=0]",
    message: "AD-5: «nå» kommer fra lib/klokke (state.nå eller parameteren nå), ikke new Date().",
  },
  {
    selector: "CallExpression[callee.object.name='Date'][callee.property.name='now']",
    message: "AD-5: «nå» kommer fra lib/klokke, ikke Date.now().",
  },
];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // AD-1: kjernen er ren TypeScript uten React, Next, lib/, komponenter, nettleser eller klokke.
  {
    files: ["kjerne/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            { group: ["react", "react-dom", "react/*", "next", "next/*"], message: "AD-1: kjerne/ er ren TypeScript." },
            { group: ["@/lib/*", "@/components/*", "@/app/*", "@/server/*", "../*"], message: "AD-1: kjerne/ importerer bare egne moduler og zod." },
          ],
        },
      ],
      "no-restricted-globals": [
        "error",
        ...LAGRING,
        { name: "window", message: "AD-1: ingen nettleser i kjerne/." },
        { name: "document", message: "AD-1: ingen nettleser i kjerne/." },
        { name: "navigator", message: "AD-1: ingen nettleser i kjerne/." },
      ],
      "no-restricted-syntax": ["error", ...KLOKKE],
    },
  },
  // AD-3: localStorage bare i lib/storage. AD-5: «nå» bare fra lib/klokke.
  {
    files: ["app/**/*.{ts,tsx}", "components/**/*.{ts,tsx}", "lib/**/*.{ts,tsx}", "server/**/*.ts"],
    ignores: ["lib/storage/**", "lib/klokke.ts"],
    rules: {
      "no-restricted-globals": ["error", ...LAGRING],
      "no-restricted-properties": [
        "error",
        { object: "window", property: "localStorage", message: "AD-3: localStorage brukes bare i lib/storage." },
        { object: "window", property: "sessionStorage", message: "AD-3: sessionStorage brukes bare i lib/storage." },
      ],
      "no-restricted-syntax": ["error", ...KLOKKE],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
