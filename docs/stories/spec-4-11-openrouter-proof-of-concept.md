---
title: 'Story 4.11: OpenRouter som proof-of-concept for KI-kallet'
type: 'feature'
created: '2026-12-08'
status: 'done'
route: 'dispatch'
review_loop_iteration: 1
baseline_commit: '16b003b2d0c446ef753576d1df1b5ec782a3d4b3'
context:
  - '{project-root}/docs/stories/epic-4-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Gruppa betaler ikke for API-kall, så det er aldri vist at KI-veien (`/api/ki` → modell → kontroll i kjernen) virker mot en ekte modell. Claude-kallet i 4.3 ga bare `api-feil` fordi kontoen mangler kreditt. Faglæreren anbefalte OpenRouter med en gratis modell som proof-of-concept.

**Approach:** Legg til `server/openrouter.ts`, som gir samme `Modellresultat` som `server/claude.ts`, og la ruta velge den når `KI_LEVERANDOR=openrouter`. Alt annet (kjernen, kontrollen, UI, Claude-koden) er uendret. Lena bygger (i stedet for Sabrina, avklart 2026-12-08). Grenen `feat/openrouter` slås sammen etter brukertesten 10.12, senest 12.12.

**Beslutninger (Lena 2026-12-08):**
1. Modellen velges med miljøvariabelen `OPENROUTER_MODEL`, med en fast standardverdi i koden: en gratismodell (`:free`) som støtter `structured_outputs`, valgt og prøvd under byggingen. Tom eller manglende variabel gir standardverdien.
2. Kallet sender ikke `data_collection: "deny"`. Leverandøren kan trene på det som sendes, så regelen om bare fiktive data står i README og i avviket.
3. Beviset er ekte kall: Lena lager en gratis OpenRouter-nøkkel, og noen kall fra appen med fiktive data føres i Implementation Notes (modell, dato, utfall). KI-testsettet kjøres ikke.
4. Specen beholdes samlet (ca. 2300 tokens).

## Boundaries & Constraints

**Always:**
- Av som standard: uten `KI_LEVERANDOR=openrouter` er oppførselen nøyaktig som før (Claude-grenen). Bare gruppa slår det på, og bare med fiktive data.
- Mocken sjekkes før leverandøren, så `KI_MOCK=1` (utenfor produksjon) aldri når OpenRouter, og e2e aldri treffer en ekte modell.
- `KI_LEVERANDOR=openrouter` uten `OPENROUTER_API_KEY` gir `reserve: ingen-nokkel` uten nettverkskall. Det faller aldri tilbake til Claude.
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
- `app/api/ki/route.ts:61-69` -- `else`-grenen kaller `hentClaudeSvar`. Ny grein: `process.env.KI_LEVERANDOR === "openrouter"` → `hentOpenRouterSvar(forespørsel.data, request.signal)`. Mockvakten står først og endres ikke.
- `tests/server/claude.test.ts` -- mønster for falsk klient, falsk tid og sjekk av at `console` aldri kalles.
- `tests/server/ki-rute.test.ts:273-340` -- `vi.mock` av `@/server/claude`; legg til tilsvarende for `@/server/openrouter`.
- `.env.example`, `README.md` (avsnitt «2. Sett opp `.env.local`»), `docs/ux-designs/ux-G43-grafstrom-haugen-sivakumar-2026-11-09/prd-avvik.md` (tabellen «Godtatte avvik», neste nr. 27).

## Tasks & Acceptance

**Execution:**
- [x] `server/openrouter.ts` -- `hentOpenRouterSvar(forespørsel, signal, hent = fetch)`: POST med `model`, `messages` (system + user), `response_format: { type: "json_schema", json_schema: { name: "modellsvar", strict: true, schema } }`, `provider: { require_parameters: true }`. Modellen er `OPENROUTER_MODEL` (trimmet) eller standardkonstanten. Utfall etter matrisen. `hent` kan injiseres i tester.
- [x] `app/api/ki/route.ts` -- velg OpenRouter når `KI_LEVERANDOR === "openrouter"`, ellers Claude som før.
- [x] `tests/server/openrouter.test.ts` -- én test per rad i matrisen, pluss: riktig URL, header og modell, `require_parameters`, `SYSTEMPROMPT` sendes, fristen avbryter (falsk tid), `console` kalles aldri.
- [x] `tests/server/ki-rute.test.ts` -- `KI_LEVERANDOR=openrouter` kaller OpenRouter og ikke Claude; uten variabelen kalles Claude; `KI_MOCK=1` med `KI_LEVERANDOR=openrouter` kaller ingen av dem.
- [x] `.env.example` og `README.md` -- `KI_LEVERANDOR`, `OPENROUTER_API_KEY` og `OPENROUTER_MODEL` med forklaring: proof-of-concept, av som standard, bare fiktive data, gratisgrensen (50 kall per døgn).
- [x] `prd-avvik.md` -- avvik nr. 27 for OpenRouter.

**Acceptance Criteria:**
- Given ingen `KI_LEVERANDOR`, when appen brukes, then er oppførselen og alle eksisterende tester uendret.
- Given `KI_LEVERANDOR=openrouter` og en nøkkel, when en oppgave lagres med KI på, then kommer forslagene fra OpenRouter og vises som KI-forslag, eller som regelbaserte forslag hvis svaret er ugyldig.
- Given Lenas gratisnøkkel og fiktive data, when noen oppgaver lagres i appen med `KI_LEVERANDOR=openrouter`, then er minst ett svar et ekte KI-forslag (uten merket «regelbasert»), og modell, dato og utfall står i Implementation Notes.
- Given `npm test`, `npm run lint` og `npm run typecheck`, when de kjøres, then går de uten feil.

### Review Findings

Gjennomgang av Stine 2026-12-11 (bmad-code-review på PR #12, `ae3d892` mot `main`; fire granskere: blind, kanttilfeller, verifiseringshull, akseptanse). Vitest 1364/1364, lint og typesjekk rene på grenen. Ingen funn over low; alle akseptkriteriene og hele I/O-matrisen er oppfylt. Alle seks rettingene er gjort av Stine samme dag; den nye testen for `redirect` går rød når linja fjernes i `server/openrouter.ts`. Vitest 1364/1364 etter rettingene. Godkjent av Stine 2026-12-11.

- [x] [Review][Patch] `redirect: "error"` er ikke låst av noen test: fjernes linja, er alle testene fortsatt grønne [tests/server/openrouter.test.ts]
- [x] [Review][Patch] Kommentaren over mockvakten sier fortsatt «så demoen alltid bruker Claude» [app/api/ki/route.ts:61]
- [x] [Review][Patch] Avvik nr. 27 nevner ikke teksten under «Lagring» (`LAGRING` i `kjerne/tekster.ts:167`), som også nevner Anthropic [prd-avvik.md]
- [x] [Review][Patch] README og `.env.example` sier ikke at verdien må være nøyaktig `openrouter` med små bokstaver; `OpenRouter` gir Claude uten varsel [README.md, .env.example]
- [x] [Review][Patch] Story 4.11 står ikke i `docs/epics.md`, så den mangler i fordelingen «hva skal jeg gjøre» leser [docs/epics.md]
- [x] [Review][Patch] PR-beskrivelsen har fortsatt «Ekte kall … (AC 3)» som ikke avkrysset, selv om Implementation Notes viser at det er gjort [PR #12]
- [x] [Review][Defer] At `$schema` fjernes fra skjemaet i `response_format`, er ikke låst av en test [server/openrouter.ts:21] — deferred: proof-of-concept, av som standard, og en feil gir regelbaserte forslag; legg til `not.toHaveProperty("$schema")` hvis skjemaet endres
- [x] [Review][Defer] `epic-4-context.md` har feil eier, to i stedet for tre variabler, feil testdato (10.12, ikke 9.12) og mistet detaljer [docs/stories/epic-4-context.md] — deferred: står allerede i `deferred-work.md` (funn #13 fra bmad-build); konteksten lages på nytt fra `docs/`

**Avvist (16):**
- Gammel setning i Implementation Notes («Ikke prøvd med ekte kall ennå») motsier AC 3-punktet: low, rettingen er en endring av specen under gjennomgang.
- `refusal` teller bare som ikke-tom streng: low, OpenRouter sender `null` eller streng; et objekt er ikke vist, og utfallet er reserve uansett.
- Testen importerer `@next/env`, som ikke står i `package.json`: low, kommer alltid med `next` ved `npm install`; å legge den til er en ny avhengighet, som specen forbyr.
- Bevisene for AC 3 er tynne (antall kall, eksempel): low, AC 3 krever modell, dato og utfall, som står der; skjermbilde er allerede sak 2b på gruppemøtet 11.12.
- `økter` og `nyTid` er ikke prøvd mot OpenRouter: low, koden er lik for alle typer (forespørselen sendes som den er), og feil svar gir reserve i kjernen.
- Standardmodellen kan forsvinne: low, `OPENROUTER_MODEL` overstyrer den, og feil gir regelbaserte forslag.
- README sier ikke hvordan man ser at gratisgrensen er brukt opp: low, proof-of-concept for gruppa.
- `loadEnvConfig`-testen endrer global tilstand: low, `vi.unstubAllEnvs()` rydder, og ingen annen test i fila kaller `loadEnvConfig`.
- `SERVERFRIST_MS` importeres fra `server/claude.ts`: false, Code Map sier at den skal gjenbrukes derfra.
- Specen sier `done`, sprint-status `review`: false, sprint-status er riktig til gjennomgangen er ferdig.
- Avvik 27 mot konteksten om «Slett alle data»: false, den teksten nevner ikke Anthropic (`kjerne/tekster.ts:192`); den som mangler, er «Lagring» (patch over).
- Avkortet svar eller JSON i ```-blokk gir `ugyldig`: low, `strict` med strukturerte svar gir ren JSON, og utfallet er reserve.
- `null` for et valgfritt felt gjør hele svaret ugyldig: false, JSON Schema-typen er `string` uten `null`, så strukturerte svar kan ikke gi `null`.
- `strict: true` uten `required` kan gi 400 med andre modeller: low, bekreftet virker med standardmodellen; feil gir reserve (funn #2 i bmad-build).
- `z.toJSONSchema` kan kaste ved innlasting hvis skjemaet får en `transform` senere: false, skjemaet har ingen i dag, og en slik endring fanges av testene.
- Nettverksfeil akkurat ved fristen kalles `tidsavbrudd`: low, bare årsaken blir feil; brukeren får reserve.

## Implementation Notes

- Standardmodell: `nvidia/nemotron-3.5-super-vl:free` (`STANDARDMODELL` i `server/openrouter.ts`). Valgt 2026-12-08 fra `GET /api/v1/models?supported_parameters=structured_outputs`, der bare tre `:free`-modeller sto (`liquid/lfm-3-1.7b:free`, `particle-ai/particle-1:free` og denne). Ikke prøvd med ekte kall ennå, fordi det ikke fantes noen nøkkel på maskinen.
- JSON Schema lages med `z.toJSONSchema(modellsvarSkjema)` uten `$schema`-nøkkelen. Feltene i `felt` er valgfrie i skjemaet; strenge OpenAI-lignende leverandører kan kreve at alle egenskaper står i `required`. Avviser modellen skjemaet, gir det HTTP 400 → `api-feil` → regelbaserte forslag.
- Utover matrisen: 200 med `error` i body (OpenRouter gjør det ved oppstrømsfeil) gir `api-feil`, en body som ikke er JSON gir `svar: null`, og avbrudd mens body leses gir `tidsavbrudd`. `redirect: "error"`, så nøkkelen aldri følger en omdirigering.
- `SERVERFRIST_MS` importeres fra `server/claude.ts` (uendret).
- **Ekte kall (AC 3), 2026-12-08, Lena:** modell `nvidia/nemotron-3.5-super-vl:free` (standardmodellen, `OPENROUTER_MODEL` tom), `KI_LEVERANDOR=openrouter` i `.env.local`, gratisnøkkel. Noen oppgaver med fiktive data lagret i appen (`npm run dev`); utfall: KI-forslag uten merket «regelbasert». `strict: true` med valgfrie felt i `felt` ble dermed godtatt av modellen.


## Spec Change Log

- 2026-12-08, gjennomgang runde 1, funn #1 (intent_gap): `KI_LEVERANDØR` leses ikke fra `.env.local`, fordi Next bare godtar `[\w.-]` i nøkkelnavn. Lena valgte `KI_LEVERANDOR`, og navnet er byttet overalt i specen, også i den frosne delen (godkjent av Lena). Unngått tilstand: en proof-of-concept som ikke kan slås på, og som sender data til Claude når `ANTHROPIC_API_KEY` er satt. KEEP: resten av implementeringen (ingen andre funn over low), så koden ble ikke rullet tilbake. Bare navnet og to småfikser endres. Lena valgte også å beholde `strict: true` til et ekte kall har avgjort det.
- 2026-12-12, etter at storyen var ferdig: KI-testsettet ble likevel kjørt mot OpenRouter, som eget arbeid i PR #35 (venter på godkjenning fra Lena). Resultat: 16 av 20 etiketter og 5 av 20 prioriteringer, se [README for KI-testsettet](../../tests/ki-testsett/README.md#story-48-måling-av-ki-forslagene). Beslutning 3 («KI-testsettet kjøres ikke») gjaldt leveransen i 4.11 og er ikke endret.

## Review Triage Log

Runde 1 (2026-12-08, tre granskere: blind, kanttilfeller, verifiseringshull):

| # | Funn | Dom | Bevis | Rute |
|---|------|-----|-------|------|
| 1 | `KI_LEVERANDØR` leses aldri fra `.env.local` (alle tre granskerne) | high | `loadEnvConfig` fra `@next/env` på en `.env.local` med `KI_LEVERANDØR=openrouter` og `KI_LEVERANDOR=openrouter`: bare ASCII-nøkkelen kom fram. Ruta havner alltid i Claude-grenen, og med `ANTHROPIC_API_KEY` satt går data til Anthropic. Navnet står i den frosne intensjonen. | intent_gap → løst av Lena: `KI_LEVERANDOR` |
| 2 | `strict: true` med `felt` uten `required` (valgfrie felt) | maybe-false (medium) | `z.toJSONSchema` gir `felt` med `properties` og `additionalProperties: false`, men uten `required`. Om OpenRouter eller standardmodellen avviser dette, avgjøres først av et ekte kall. | Lena: behold `strict: true`; ekte kall 2026-12-08 ga KI-forslag, så funnet er false for standardmodellen |
| 3 | `finish_reason: "error"` / `choices[0].error` gir `ugyldig` i stedet for `api-feil` | low | Begge faller til `svar: null`. Brukeren får reserve uansett; bare årsaken er feil. Rettes med én linje. | patch (rettet) |
| 4 | `provider.data_collection` testes på feil nivå | low | `expect(body).not.toHaveProperty("data_collection")` ser på toppnivået; OpenRouter leser `provider.data_collection`. | patch (rettet) |
| 5 | Feilsvar-body lukkes ikke | low | undici frigjør ved GC; ingen merkbar skade ved høyst 10 kall i minuttet. | avvist |
| 6 | Mangler `max_tokens` | false | Gratisgrensen teller kall, ikke tokens, og fristen på 13 s stopper lange svar. | avvist |
| 7 | `enum` for etikett og prioritet i skjemaet | low | Feil verdier forkastes av kjernen og gir reserve, som specen sier. Krever eget skjema. | avvist |
| 8 | Ingen vakt mot produksjon | false | Ruta godtar bare `Host` 127.0.0.1/localhost; appen kjøres bare lokalt, og variabelen må settes bevisst. | avvist |
| 9 | Nesten-riktige verdier (`OpenRouter`) gir Claude | low | Den frosne intensjonen sier nøyaktig `openrouter`; testene låser det bevisst. | avvist |
| 10 | 429 gir `api-feil`, ikke `kallgrense` | false | Matrisen sier 429 → `api-feil`. | avvist |
| 11 | Specen manglet i diffen | false | Bevisst: specen går bare til kanttilfelle-granskeren. | avvist |
| 12 | Standardmodellen er ikke bekreftet | false | Implementation Notes forteller hvordan den ble valgt; AC 3 (ekte kall) dekker bekreftelsen. | avvist |
| 13 | `epic-4-context.md` sier Sabrina, to variabler og har mistet detaljer | low | Konteksten er en generert cache fra forrige økt (`c678ed1`), ikke del av koden. | defer (det gamle navnet er rettet) |

## Verification

**Commands:**
- `npm test` -- expected: alle grønne, også `tests/server/openrouter.test.ts`
- `npm run lint` og `npm run typecheck` -- expected: ingen feil
- `npx playwright test tests/e2e/ki-forslag.spec.ts` -- expected: grønn (mocken er uendret)
