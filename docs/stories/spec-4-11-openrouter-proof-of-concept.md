---
title: 'Story 4.11: OpenRouter som proof-of-concept for KI-kallet'
type: 'feature'
created: '2026-12-08'
status: 'ready-for-dev'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '16b003b2d0c446ef753576d1df1b5ec782a3d4b3'
context:
  - '{project-root}/docs/stories/epic-4-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Gruppa betaler ikke for API-kall, så det er aldri vist at KI-veien (`/api/ki` → modell → kontroll i kjernen) virker mot en ekte modell. Claude-kallet i 4.3 ga bare `api-feil` fordi kontoen mangler kreditt. Faglæreren anbefalte OpenRouter med en gratis modell som proof-of-concept.

**Approach:** Legg til `server/openrouter.ts`, som gir samme `Modellresultat` som `server/claude.ts`, og la ruta velge den når `KI_LEVERANDØR=openrouter`. Alt annet (kjernen, kontrollen, UI, Claude-koden) er uendret. Lena bygger (i stedet for Sabrina, avklart 2026-12-08). Grenen `feat/openrouter` slås sammen etter brukertesten 10.12, senest 12.12.

**Beslutninger (Lena 2026-12-08):**
1. Modellen velges med miljøvariabelen `OPENROUTER_MODEL`, med en fast standardverdi i koden: en gratismodell (`:free`) som støtter `structured_outputs`, valgt og prøvd under byggingen. Tom eller manglende variabel gir standardverdien.
2. Kallet sender ikke `data_collection: "deny"`. Leverandøren kan trene på det som sendes, så regelen om bare fiktive data står i README og i avviket.
3. Beviset er ekte kall: Lena lager en gratis OpenRouter-nøkkel, og noen kall fra appen med fiktive data føres i Implementation Notes (modell, dato, utfall). KI-testsettet kjøres ikke.
4. Specen beholdes samlet (ca. 2300 tokens).

## Boundaries & Constraints

**Always:**
- Av som standard: uten `KI_LEVERANDØR=openrouter` er oppførselen nøyaktig som før (Claude-grenen). Bare gruppa slår det på, og bare med fiktive data.
- Mocken sjekkes før leverandøren, så `KI_MOCK=1` (utenfor produksjon) aldri når OpenRouter, og e2e aldri treffer en ekte modell.
- `KI_LEVERANDØR=openrouter` uten `OPENROUTER_API_KEY` gir `reserve: ingen-nokkel` uten nettverkskall. Det faller aldri tilbake til Claude.
- Nøkkelen leses bare i `server/` med `import "server-only"`, sendes som `Authorization: Bearer`, og URL-en er fast (`https://openrouter.ai/api/v1/chat/completions`). Ingen logging av innhold (NFR-3), ingen nye forsøk, serverfrist `SERVERFRIST_MS` (13 s) og avbrudd ved `request.signal`.
- Samme `SYSTEMPROMPT` og samme brukermelding som Claude (`JSON.stringify` av forespørselen uten `type`). Svaret går gjennom `kontrollerModellsvar` i ruta som før, så ugyldige felt forkastes og får reserve.
- Avviket (annen leverandør enn PRD-en, personverntekstene nevner Anthropic, gratismodeller kan trene på data) føres i `prd-avvik.md`, og README forklarer oppsettet og at bare fiktive data skal brukes.

**Never:**
- Ingen endring i `kjerne/`, `components/`, `lib/`, personverntekstene, samtykket eller `server/claude.ts`.
- Ingen OpenRouter-SDK eller ny avhengighet; bruk `fetch`.
- Ingen `NEXT_PUBLIC_`-variabler, og ingen fallback til en annen modell eller leverandør.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Gyldig svar | 200, `choices[0].message.content` er JSON som passer `modellsvarSkjema` | `{ type: "svar", svar: <tolket objekt> }` | N/A |
| Ugyldig JSON | 200, innholdet kan ikke tolkes som JSON | `{ type: "svar", svar: null }` → kjernen gir `reserve: ugyldig` | Ingen kast |
| Tomt eller feil form | 200 uten `choices[0].message.content`, eller JSON som ikke passer skjemaet | `svar: null` eller objektet videre → kjernen gir `ugyldig` | Ingen kast |
| Avvist | `finish_reason` er `content_filter` eller `message.refusal` finnes | `reserve: avvist` | — |
| HTTP-feil | Status ≠ 2xx (400, 401, 402, 429, 5xx) | `reserve: api-feil` | Innholdet leses ikke ut i logg |
| Tidsavbrudd | Fristen eller `request.signal` avbryter `fetch` | `reserve: tidsavbrudd` | — |
| Nettverksfeil | `fetch` kaster annet enn avbrudd | `reserve: api-feil` | — |
| Ingen nøkkel | `OPENROUTER_API_KEY` tom eller bare mellomrom | `reserve: ingen-nokkel`, `fetch` kalles ikke | — |

</frozen-after-approval>

## Code Map

- `server/claude.ts` -- mønsteret som følges: nøkkelsjekk først, `AbortSignal.any([signal, AbortSignal.timeout(SERVERFRIST_MS)])`, utfall til `Modellresultat`. Gjenbruk `SERVERFRIST_MS`. Endres ikke.
- `server/mock.ts` -- `Modellresultat`-typen. Gjenbrukes.
- `server/systemprompt.ts` -- `SYSTEMPROMPT`. Gjenbrukes uendret (ingen ny `PROMPTVERSJON`).
- `kjerne/ki-kontrakt.ts:125` -- `modellsvarSkjema`. Gjøres om til JSON Schema med `z.toJSONSchema` (zod 4.6.7) for `response_format`.
- `kjerne/ki-kontroll.ts:77` -- `kontrollerModellsvar` validerer svaret med `safeParse`; `null` eller feil form gir `reserve: ugyldig`. Derfor trenger OpenRouter-koden bare å tolke JSON, ikke validere felt.
- `app/api/ki/route.ts:61-69` -- `else`-grenen kaller `hentClaudeSvar`. Ny grein: `process.env.KI_LEVERANDØR === "openrouter"` → `hentOpenRouterSvar(forespørsel.data, request.signal)`. Mockvakten står først og endres ikke.
- `tests/server/claude.test.ts` -- mønster for falsk klient, falsk tid og sjekk av at `console` aldri kalles.
- `tests/server/ki-rute.test.ts:273-340` -- `vi.mock` av `@/server/claude`; legg til tilsvarende for `@/server/openrouter`.
- `.env.example`, `README.md` (avsnitt «2. Sett opp `.env.local`»), `docs/ux-designs/ux-G43-grafstrom-haugen-sivakumar-2026-11-09/prd-avvik.md` (tabellen «Godtatte avvik», neste nr. 27).

## Tasks & Acceptance

**Execution:**
- [ ] `server/openrouter.ts` -- `hentOpenRouterSvar(forespørsel, signal, hent = fetch)`: POST med `model`, `messages` (system + user), `response_format: { type: "json_schema", json_schema: { name: "modellsvar", strict: true, schema } }`, `provider: { require_parameters: true }`. Modellen er `OPENROUTER_MODEL` (trimmet) eller standardkonstanten. Utfall etter matrisen. `hent` kan injiseres i tester.
- [ ] `app/api/ki/route.ts` -- velg OpenRouter når `KI_LEVERANDØR === "openrouter"`, ellers Claude som før.
- [ ] `tests/server/openrouter.test.ts` -- én test per rad i matrisen, pluss: riktig URL, header og modell, `require_parameters`, `SYSTEMPROMPT` sendes, fristen avbryter (falsk tid), `console` kalles aldri.
- [ ] `tests/server/ki-rute.test.ts` -- `KI_LEVERANDØR=openrouter` kaller OpenRouter og ikke Claude; uten variabelen kalles Claude; `KI_MOCK=1` med `KI_LEVERANDØR=openrouter` kaller ingen av dem.
- [ ] `.env.example` og `README.md` -- `KI_LEVERANDØR`, `OPENROUTER_API_KEY` og `OPENROUTER_MODEL` med forklaring: proof-of-concept, av som standard, bare fiktive data, gratisgrensen (50 kall per døgn).
- [ ] `prd-avvik.md` -- avvik nr. 27 for OpenRouter.

**Acceptance Criteria:**
- Given ingen `KI_LEVERANDØR`, when appen brukes, then er oppførselen og alle eksisterende tester uendret.
- Given `KI_LEVERANDØR=openrouter` og en nøkkel, when en oppgave lagres med KI på, then kommer forslagene fra OpenRouter og vises som KI-forslag, eller som regelbaserte forslag hvis svaret er ugyldig.
- Given Lenas gratisnøkkel og fiktive data, when noen oppgaver lagres i appen med `KI_LEVERANDØR=openrouter`, then er minst ett svar et ekte KI-forslag (uten merket «regelbasert»), og modell, dato og utfall står i Implementation Notes.
- Given `npm test`, `npm run lint` og `npm run typecheck`, when de kjøres, then går de uten feil.

## Implementation Notes

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `npm test` -- expected: alle grønne, også `tests/server/openrouter.test.ts`
- `npm run lint` og `npm run typecheck` -- expected: ingen feil
- `npx playwright test tests/e2e/ki-forslag.spec.ts` -- expected: grønn (mocken er uendret)
