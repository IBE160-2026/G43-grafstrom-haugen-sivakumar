---
title: 'Story 4.2: Serverrute med mock-KI'
type: 'feature'
created: '2026-11-29'
status: 'done'
baseline_commit: '5656a922049c654e336af822ec1600c4051ca7b1'
route: 'dispatch'
story_key: '4-2-serverrute-med-mock-ki'
review_loop_iteration: 0
context:
  - '{project-root}/docs/stories/epic-4-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Det finnes ingen `/api/ki` ennå, så klienten (4.4), triggeren (4.5) og e2e-testene har ingenting å kalle, og ingenting kontrollerer et modellsvar før det når nettleseren (FR-14, NFR-6).

**Approach:** Lag `app/api/ki/route.ts` (bare `POST`) som sjekker `Host`, validerer forespørselen mot `forespørselSkjema`, henter et modellsvar fra `server/mock.ts` når `KI_MOCK=1`, og lar en ren funksjon i `kjerne/ki-kontroll.ts` gjøre modellsvaret om til et `KiSvar`. Uten `KI_MOCK` svarer ruta `reserve: ingen-nokkel` til Claude-kallet kommer i 4.3.

## Boundaries & Constraints

**Always:**
- Ruta avviser `Host` som ikke har vertsnavnet `127.0.0.1` eller `localhost` (porten er lov) med 403 og tom body, før body-en leses (AD-11).
- Body som ikke er JSON eller ikke passer `forespørselSkjema` gir 400 med `{ type: "reserve", årsak: "ugyldig" }`. Alle andre svar er 200 med et `KiSvar` som passer `kiSvarSkjema`.
- Mock brukes bare når `process.env.KI_MOCK === "1"`, og det sjekkes før alt annet som har med KI å gjøre, slik at e2e aldri når Claude. Uten `KI_MOCK` ignoreres `x-ki-mock`.
- `x-ki-mock`: `gyldig` (også uten header), `ugyldig`, `tomt`, `tidsavbrudd` (svarer straks med `reserve: tidsavbrudd`) og `treg-10s` (gir `gyldig` etter 10 s, avbrytes ved `request.signal`). En ukjent verdi gir 400 som over, så en skrivefeil i en test oppdages.
- `server/mock.ts` og senere `server/claude.ts` returnerer samme form, `Modellresultat` = `{ type: "svar"; svar: unknown } | { type: "reserve"; årsak: Årsak }`, så 4.3 bare legger til en ny gren.
- `kontrollerModellsvar(forespørsel, svar: unknown): KiSvar` i `kjerne/` gjør hele kontrollen:
  - svar som ikke passer `modellsvarSkjema` gir `reserve: ugyldig`
  - bare ønskede felt beholdes. Et ønsket felt med ugyldig verdi, eller som mangler eller er tomt etter trim, havner i `forkastet`, så hvert ønsket felt alltid får verdi eller reserveforslag (oppfølging fra 4.1)
  - økter beholdes bare når `ønsker.økter` er på (ved `nyTid`: høyst den første), og hver økt som ikke passer `øktForslagSkjema.omit({ id: true })`, droppes for seg
  - har ingen ønsket del fått en verdi (ingen gyldige felt, og ingen økter når de ble ønsket), blir svaret `reserve: tomt`
  - til slutt: `passerForespørsel` er usann gir `reserve: ugyldig`
- Ingen `console.*` eller annen logging i ruta, `server/` eller `kjerne/ki-kontroll.ts`. Uventede feil fanges og gir 200 med `reserve: api-feil` uten at noe logges (NFR-3).
- Mockfilene ligger i `tests/ki-testsett/mock/` (AD-14) som `gyldig.json`, `ugyldig.json` og `tomt.json` med formen `{ "beskrivelse", "svar" }`, der `svar` er et modellsvar.

**Never:**
- Ingen Claude-kall, systemprompt eller bruk av `ANTHROPIC_API_KEY` (4.3). Ingen serverfrist på 13 s (4.3). Ingen klient, kallgrense eller trigger (4.4, 4.5). Ingen FR-49-kontroll av økter (6.5).
- Ikke endre `kjerne/ki-kontrakt.ts`, `kjerne/reserve.ts`, `kjerne/skjema.ts` eller `okter-*.json`. Ingen nye pakker. Ingen Server Actions og ingen `NEXT_PUBLIC_`-variabler.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Gyldig | `KI_MOCK=1`, ingen header, ønsker alle tre felt | 200 `ok` med etikett, prioritet og sammendrag, `forkastet: []`, `økter: []` | N/A |
| Bare noen felt | ønsker `["etikett"]`, `gyldig` | `ok` med bare etikett | N/A |
| Ugyldig verdi | `ugyldig` (etikett «Fritid») | `ok` uten etikett, `forkastet: ["etikett"]`, de andre feltene med | N/A |
| Felt mangler | modellsvar uten `sammendrag`, eller `"  "` | `sammendrag` i `forkastet` | N/A |
| Tomt | `tomt` | `reserve: tomt` | N/A |
| Tidsavbrudd | `tidsavbrudd` | `reserve: tidsavbrudd`, uten å vente | N/A |
| Treg | `treg-10s` | `gyldig` etter 10 s. Avbrutt forespørsel venter ikke ferdig | N/A |
| Ukjent header | `x-ki-mock: feil` | 400 `reserve: ugyldig` | N/A |
| Uten mock | `KI_MOCK` tom, med `x-ki-mock: ugyldig` | `reserve: ingen-nokkel` | Headeren ignoreres |
| Feil vert | `Host: example.com` eller `127.0.0.2:3000` | 403, tom body | Body leses ikke |
| Lokal vert | `Host: localhost:3001` | behandles | N/A |
| Ugyldig forespørsel | ikke JSON, eller `forslag` med hendelser uten `ønsker.økter` | 400 `reserve: ugyldig` | N/A |
| Ødelagt modellsvar | `svar` uten `økter` | `reserve: ugyldig` | N/A |
| Økter ikke ønsket | modellsvar med økter, `ønsker.økter: false` | `økter: []` | N/A |
| Økter ønsket | én gyldig og én med `start: "25:00"` | bare den gyldige | N/A |
| `nyTid` | modellsvar med felt og to gyldige økter | `ok`, `felt: {}`, `forkastet: []`, én økt | N/A |

</frozen-after-approval>

## Code Map

- `kjerne/ki-kontrakt.ts` -- `forespørselSkjema`, `modellsvarSkjema`, `kiSvarSkjema`, `passerForespørsel`, `FELTNAVN`, typene `Forespørsel`, `KiSvar`. Gjenbruk, ikke endre.
- `kjerne/reserve.ts` -- `ÅRSAKER` og `Årsak`. `RESERVETABELL` viser at `forkastet` får reserveforslag. Ikke endre.
- `kjerne/skjema.ts:21-30` -- `etikettSkjema`, `prioritetSkjema`, `øktForslagSkjema` (bruk `.omit({ id: true })`).
- `tests/ki-testsett/mock/okter-*.json` -- eksisterende form `{ planleggingscase, svar }`. Nye filer følger formen med `beskrivelse` i stedet for `planleggingscase`. `tests/ki-testsett/README.md` («Mock-svar med økter») beskriver mappa.
- `server/` -- tom. AD-14: mocken bor her med `import "server-only"`.
- `node_modules/server-only/package.json` -- `default` kaster, `react-server` → `empty.js`. Vitest trenger derfor alias til `server-only/empty.js` i `vitest.config.ts` (der `@`-aliaset allerede står).
- `playwright.config.ts` -- dev-server på 3001 med `KI_MOCK: "1"`, `baseURL` er `http://127.0.0.1:3001`.
- `node_modules/next/dist/docs/01-app/01-getting-started/15-route-handlers.md` -- `export async function POST(request: Request)`. Andre metoder gir 405 av seg selv. POST caches ikke.
- `docs/stories/deferred-work.md:7,71` -- mock før nøkkel, og manglende felt til `forkastet`. Begge lukkes av denne storyen.

## Tasks & Acceptance

**Execution:**
- [x] `kjerne/ki-kontroll.ts` -- `kontrollerModellsvar` etter Always. Ren, importerer bare fra `kjerne/` og `zod`.
- [x] `server/mock.ts` -- `import "server-only"`, typen `Modellresultat`, `MOCKVALG` og `hentMockSvar(valg, signal): Promise<Modellresultat>` som importerer JSON-filene statisk.
- [x] `tests/ki-testsett/mock/gyldig.json`, `ugyldig.json`, `tomt.json` -- faste modellsvar med `økter: []`. `gyldig` gir Skole/Høy og et kort norsk sammendrag.
- [x] `app/api/ki/route.ts` -- `POST`: vert, JSON, skjema, mockvalg (`KI_MOCK` først), ellers `ingen-nokkel`, så `kontrollerModellsvar`. `try/catch` rundt alt etter vertssjekken.
- [x] `vitest.config.ts` -- alias `server-only` → `server-only/empty.js`.
- [x] `tests/kjerne/ki-kontroll.test.ts` -- radene i matrisen som gjelder kontrollen, og at hvert `ok`-resultat passer `kiSvarSkjema` og `passerForespørsel`.
- [x] `tests/server/ki-rute.test.ts` -- kaller `POST` med `new Request(...)` og `vi.stubEnv`: vert, 400-tilfellene, hvert mockvalg, uten `KI_MOCK`, `treg-10s` med falsk tid og med avbrudd, og at `console` aldri kalles (spion på `log`, `info`, `warn` og `error`).
- [x] `tests/e2e/ki-rute.spec.ts` -- med Playwrights `request`: `gyldig` uten header gir `ok`, og `ugyldig` gir `forkastet: ["etikett"]` gjennom den ekte Next-serveren.
- [x] `tests/ki-testsett/README.md` -- kort avsnitt om de tre nye filene og header-valgene.

**Acceptance Criteria:**
- Given `app/api/ki/route.ts`, `server/` og `kjerne/ki-kontroll.ts`, when det søkes etter `console.`, `ANTHROPIC_API_KEY` og `NEXT_PUBLIC_`, then finnes ingen treff.
- Given `npm test`, `npm run lint`, `npm run typecheck` og `npm run test:e2e`, when de kjøres, then går de uten feil.

## Implementation Notes

## Spec Change Log

## Review Triage Log

| # | Lag | Funn | Vurdering | Begrunnelse | Rute |
|---|---|---|---|---|---|
| 1 | edge | Ingen størrelsesgrense på body i `route.ts:56` | low | Bare lokale klienter slipper forbi vertssjekken. Fiksen krever ny vakt og ny status. | avvist |
| 2 | edge, blind | `etikett`/`prioritet` trimmes og normaliseres ikke for store/små bokstaver, men `sammendrag` trimmes | false | Specen sier at en ugyldig verdi går til `forkastet`. Enum-verdiene skal matche eksakt, og feltet får reserveforslag. | avvist |
| 3 | edge, blind | `sammendrag` har ingen maksimal lengde og kan bestå av bare tegn med null bredde | low | `kiSvarSkjema` og `oppgaveForslagSkjema` har heller ingen grense, så ingenting brytes. Mocken kan ikke gi slike svar. | avvist |
| 4 | edge, blind | Økt der `slutt` ≤ `start` slipper gjennom | false | Intent: ingen FR-49-kontroll (6.5). `sjekkØktforslag` i `kjerne/okter.ts` gir `varighet` for slutt ≤ start og brukes i 6.5. | avvist |
| 5 | edge, blind | Like økter slipper gjennom | low | Fantes fra før: `kontrollerØktforslag` sjekker ikke overlapp mellom forslagene. Ingen klient bruker økter før 6.5. | utsatt |
| 6 | edge | Én økt der en verdi ikke er streng, gjør hele svaret `ugyldig` | false | `modellsvarSkjema` er låst (4.1), og første regel er at svar som ikke passer skjemaet, gir `ugyldig`. Allerede ført som utsatt i 4.1. | avvist |
| 7 | edge | `null` eller tall i et felt gir `ugyldig` i stedet for `forkastet` | false | Samme som 6. | avvist |
| 8 | blind | `new URL` godtar `127.1`, `2130706433` og `localhost/x` | false | DNS-rebinding krever angriperens vertsnavn, og det avvises. Disse aliasene kan bare sendes fra maskinen selv. Designnotatet ber om `new URL(...).hostname`. | avvist |
| 9 | blind | Ingen e2e av `Host` gjennom Next | low | Enhetstestene dekker logikken. Ingen feil er vist. | avvist |
| 10 | blind | E2e dekker ikke `tomt`, `tidsavbrudd`, ukjent header eller ødelagt body | low | Alt er dekket av enhetstestene i `tests/server/ki-rute.test.ts`. `treg-10s` brukes bare i tester. | avvist |
| 11 | blind | Testen av at `tidsavbrudd` ikke venter, kan bare feile ved tidsavbrudd | false | Den feiler likevel, bare med en dårligere melding. | avvist |
| 12 | blind | `api-feil`-testen avhenger av rekkefølgen headerne leses i | low | Bare testkvalitet. 4.3 legger til egne feilgrener med egne tester. | avvist |
| 13 | blind | Mock og fixtures havner i produksjonsbunten | false | AD-14 legger mocken i `server/` med fixtures i `tests/ki-testsett/mock/`. Mocken aktiveres bare av `KI_MOCK === "1"`. | avvist |
| 14 | blind | Typekonverteringer (`as`) i `gyldigVerdi` | low | Ingen kalle-side går feil. `kiSvarSkjema` og `passerForespørsel` kontrolleres i hver test. | avvist |
| 15 | blind | Spec og sprint-status mangler i diffen, og specen sier `vitest.config.ts` | false | Holdt utenfor diffen med vilje. Fiksen ville vært å redigere specen. | avvist |
| 16 | blind | Mangler tester for `[::1]`, `nyTid` med felt, 405 og tom `x-ki-mock` | false | `[::1]` avvises etter specen. `nyTid` med felt er testet («ingen felt, ingen forkastet»). 405 gir Next selv. `""` gir 400 etter `tolkMockvalg`. | avvist |
| 17 | verification | Ingen hull i verifikasjonen | — | — | — |
| 18 | verification | `deferred-work.md` er ikke oppdatert for punktene 4.2 lukker | medium | Begge punktene står fortsatt som åpne. | patch |
| 19 | verification | Andre halvdel av utsatt punkt 7 (`KI_MOCK=1` i `.env.local` gir stille mock) er ikke løst | maybe-false (middels, uverifisert) | Intent sier bare `KI_MOCK === "1"`. En vakt på `NODE_ENV` ligger utenfor. | utsatt |

## Design Notes

- **Hvorfor 400 med et `KiSvar`:** klienten i 4.4 kan da alltid lese body-en med `kiSvarSkjema` og havner i reserve, uansett status. 403 ved feil vert har tom body fordi det ikke er en klient fra appen.
- **Vertsnavn:** `new URL(\`http://${host}\`).hostname`. Mangler headeren eller kan den ikke tolkes, regnes den som feil vert.
- **`tomt` mot `forkastet`:** er ingen ønskede felt gyldige og det ikke er noen økter, gir kontrollen `reserve: tomt`, også når modellen svarte med ugyldige verdier (`kjerne/ki-kontroll.ts:83`). `ok` med `forkastet` gis bare når minst ett felt er gyldig. Begge gir de samme reserveforslagene etter `RESERVETABELL`. (Rettet 2026-11-30: notatet sa før at alt ugyldig ga `ok` med alt i `forkastet`.)
- **`gyldig` uten økter:** et kall som bare ønsker økter, gir `tomt` med `gyldig`. Epic 6 legger til egne mockvalg for økter (`okter-*.json`) når det trengs.

## Verification

**Commands:**
- `npx vitest run tests/kjerne/ki-kontroll.test.ts tests/server` -- forventet: alle grønne
- `npm test`, `npm run lint`, `npm run typecheck`, `npm run test:e2e` -- forventet: ingen feil
- `grep -rnE 'console\.|ANTHROPIC_API_KEY|NEXT_PUBLIC_' app/api server kjerne/ki-kontroll.ts` -- forventet: ingen treff
