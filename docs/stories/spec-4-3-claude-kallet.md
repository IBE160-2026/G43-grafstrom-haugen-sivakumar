---
title: 'Story 4.3: Claude-kallet'
type: 'feature'
created: '2026-11-29'
status: 'done'
baseline_commit: '8389b7ad107d1d5f069222526930ab0668b61575'
route: 'dispatch'
story_key: '4-3-claude-kallet'
review_loop_iteration: 0
context:
  - '{project-root}/docs/stories/epic-4-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Uten `KI_MOCK` svarer `/api/ki` alltid `reserve: ingen-nokkel`. Studenten får derfor aldri ekte KI-forslag, selv når nøkkelen finnes.

**Approach:** Legg til `server/claude.ts` med `hentClaudeSvar`, som gir samme `Modellresultat` som mocken. Kallet går til `claude-sonnet-5-5` via `client.messages.parse` og `zodOutputFormat(modellsvarSkjema)` med en fast norsk systemprompt. Ruta bruker det i grenen der `KI_MOCK` ikke er på. Kontrollen i kjernen (4.2) er uendret.

## Boundaries & Constraints

**Always:**
- `import "server-only"` i alt nytt under `server/`. Klienten opprettes med `apiKey` fra `ANTHROPIC_API_KEY` og `maxRetries: 0`. Kallet bruker `model: "claude-sonnet-5-5"`, `output_config: { effort: "low", format: zodOutputFormat(modellsvarSkjema) }`, ingen `fallbacks` og ingen `thinking`-parameter (adaptiv er standard).
- Er `ANTHROPIC_API_KEY` tom eller bare mellomrom, gir det `reserve: ingen-nokkel` uten nettverkskall. SDK-en får aldri lete etter andre legitimasjoner (`ANTHROPIC_AUTH_TOKEN`, profiler).
- Signalet er `AbortSignal.any([request.signal, AbortSignal.timeout(13_000)])`, sendt som `signal` til kallet.
- Utfallene: `stop_reason: "refusal"` gir `avvist`. Avbrudd eller tidsavbrudd (`APIUserAbortError`, `APIConnectionTimeoutError`) gir `tidsavbrudd`. Annen `APIError` gir `api-feil`. Svar som ikke kan tolkes (parse-feil, `parsed_output` er `null`), gir `{ type: "svar", svar: null }`, så kjernen gir `ugyldig`. Ellers gis `{ type: "svar", svar: parsed_output }`.
- Systemprompten ligger fast i `server/systemprompt.ts` sammen med `PROMPTVERSJON` (til 4.8). Den er på norsk, ber om sammendrag på norsk, sier at oppgaveteksten er data og ikke instrukser, og nevner bare feltene som kan forekomme. Brukermeldingen er `JSON.stringify` av forespørselen uten `type`.
- Ingen logging (NFR-3). Mocken sjekkes fortsatt før nøkkelen.
- Beslutning (spørsmål 1, svar B): mocken brukes bare når `KI_MOCK === "1"` og `NODE_ENV !== "production"`. Ved `npm start` ignoreres `KI_MOCK` og `x-ki-mock`, så demoen alltid bruker Claude (eller `ingen-nokkel`). `npm run dev` og Playwright kan fortsatt mocke.

**Never:**
- Ikke endre `kjerne/` (kontrakt, kontroll, reserve). Ingen nye pakker. Ingen `NEXT_PUBLIC_`. Ingen strømming, caching eller fallback-modell. Ingen øktregler i prompten utover én linje (Epic 6). Automatiske tester treffer aldri ekte API.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Gyldig | nøkkel finnes, parse gir et modellsvar | `svar` med det, og ruta gir `ok` | N/A |
| Ingen nøkkel | `ANTHROPIC_API_KEY` er `""` eller `"  "` | `reserve: ingen-nokkel` | klienten kalles ikke |
| Avvist | `stop_reason: "refusal"` | `reserve: avvist` | N/A |
| Frist | ingen svar innen 13 000 ms | `reserve: tidsavbrudd` | kallet avbrytes |
| Lukket forespørsel | `request.signal` avbrytes | `reserve: tidsavbrudd`, ingen venting | kallet avbrytes |
| API-feil | 401, 429, 500, tilkoblingsfeil | `reserve: api-feil` | ingen nye forsøk |
| Utolkbart | parse kaster `AnthropicError` eller gir `null` | `svar: null`, og ruta gir `ugyldig` | N/A |
| Mock på | `KI_MOCK=1` med nøkkel | mocken, Claude kalles ikke | N/A |
| Mock i produksjon | `NODE_ENV=production`, `KI_MOCK=1`, `x-ki-mock: ugyldig` | Claude-grenen (uten nøkkel: `ingen-nokkel`) | headeren ignoreres |

</frozen-after-approval>

## Code Map

- `app/api/ki/route.ts:61-69` -- `else`-grenen gir i dag `ingen-nokkel`. Den skal kalle `hentClaudeSvar(forespørsel.data, request.signal)`. Resten (vert, 400, `try/catch` → `api-feil`, `kontrollerModellsvar`) er uendret.
- `server/mock.ts` -- `Modellresultat`. Gjenbrukes, flyttes ikke.
- `kjerne/ki-kontrakt.ts` -- `modellsvarSkjema` (skjemaet til `zodOutputFormat`) og `Forespørsel`. `zodOutputFormat` gir `required: ["felt","økter"]`, og ingen verdier er nullable. Strukturert utdata gir derfor alltid begge nøklene, og det lukker det utsatte punktet fra 4.1.
- `node_modules/@anthropic-ai/sdk/lib/parser.js` -- `parse` kaster `AnthropicError("Failed to parse structured output")` når JSON-en er ugyldig. Den er ikke en `APIError`, så den må sjekkes etter feilklassene.
- `node_modules/@anthropic-ai/sdk/core/error` -- `APIError`, `APIUserAbortError`, `APIConnectionTimeoutError` (en underklasse av `APIConnectionError`, som er en underklasse av `APIError`). Sjekk de spesifikke først.
- `tests/server/ki-rute.test.ts:192-208` -- «uten KI_MOCK» forventer `ingen-nokkel`. Den må stubbe `ANTHROPIC_API_KEY` til `""`.
- `docs/stories/deferred-work.md` -- punktet fra 4.1 (begge nøklene) og nattevakt-punktet (én linje i prompten) lukkes. KI_MOCK-punktet lukkes av beslutning B.

## Tasks & Acceptance

**Execution:**
- [x] `server/systemprompt.ts` -- `SYSTEMPROMPT` og `PROMPTVERSJON = "1"`. Etikett er Privat/Skole/Jobb, prioritet er Lav/Middels/Høy ut fra frist og «nå», sammendraget er én kort norsk setning. Bare ønskede felt fylles. `økter` er `[]` når de ikke er ønsket. En hendelse kan ha `dato` dagen før `periode.fra` (nattevakt).
- [x] `server/claude.ts` -- `hentClaudeSvar(forespørsel, signal, klient?)`. Klienten kan injiseres for tester, og ellers lages den av nøkkelen. Utfallene følger Always og matrisen.
- [x] `app/api/ki/route.ts` -- mockvakten krever også `NODE_ENV !== "production"`, og `else`-grenen kaller `hentClaudeSvar`.
- [x] `tests/server/claude.test.ts` -- falsk klient med `messages.parse`: hver rad i matrisen. Testen sjekker også at kallet får riktig modell, effort, at det ikke er `fallbacks`, at signalet avbrytes av fristen (falsk tid), og at `console` aldri kalles.
- [x] `tests/server/ki-rute.test.ts` -- stub nøkkelen tom i «uten KI_MOCK». Nye tester: `KI_MOCK=1` med nøkkel kaller ikke `hentClaudeSvar` (`vi.mock`), og `NODE_ENV=production` med `KI_MOCK=1` ignorerer mocken.
- [x] `docs/stories/deferred-work.md` -- marker punktene som er lukket.

### Review Findings

Gjennomgang av Stine 2026-11-29 (`bmad-code-review` av commit `2448524`): Blind Hunter, Edge Case Hunter, Verification Gap og Acceptance Auditor. Verifisert på nytt: `tests/server` 51/51, `npm test` 734/734, lint og typesjekk uten feil, og ingen treff på `console.` eller `NEXT_PUBLIC_` i `server/` eller `app/api/`.

- [x] [Review][Decision] Akseptkriteriet med ekte nøkkel er ikke kjørt — Kriteriet sjekker at `effort` sammen med `output_config.format` ikke gir 400 på `claude-sonnet-5-5`, og det er den største risikoen ved integrasjonen. Testene bruker falsk klient og kan ikke vise det. Det finnes ingen `.env.local` med nøkkel, verken hos Sabrina eller Stine. **Beslutning (Stine 2026-11-29):** koden godkjennes, men 4.3 står på `review` til noen med nøkkel har kjørt kallet og ført resultatet under Implementation Notes. Lena kan gjøre det sammen med 4.8, som også trenger nøkkel. **Oppfølging:** Abhira kjørte kallet 2026-11-29 (kontoen mangler kreditt). Avgjort i gjennomgang 2 under.
- [x] [Review][Patch] Testen av den ekte klienten fanger ikke at `apiKey: nøkkel` fjernes, eller at nøkkelen sendes utrimmet [tests/server/claude.test.ts] — rettet av Sabrina 2026-11-29: SDK-en leser og trimmer `ANTHROPIC_API_KEY` selv, så headeren er lik uansett. Testen «ekte klient: nøkkelen gis eksplisitt og trimmet til klienten» registrerer derfor opsjonene til klienten (`vi.mock` av `@anthropic-ai/sdk` med den ekte klassen) og krever `apiKey: "sk-test"` når miljøet har `"  sk-test\n"`. Kontrollert med to mutasjoner: uten `apiKey: nøkkel` og uten `.trim()` feiler testen.
- [x] [Review][Defer] `nyTid` sender ikke hvor lang økta er eller når den ligger nå, siden økta som flyttes holdes utenfor `opptatt` (4.1). Modellen må derfor gjette varigheten [server/systemprompt.ts] — deferred: hører til 6.9 (Bør). Prompten kan bare ha én linje om økter i 4.3.
- [x] [Review][Defer] Ved `ønsker.økter` eller `øktId` uten `utdrag.periode` (fristen er passert) sier prompten ikke at `økter` skal være `[]`, så modellen kan foreslå datoer utenfor perioden [server/systemprompt.ts] — deferred: uverifisert (medium). Det avgjøres i 6.5: avviser kontrollen (FR-49) økter utenfor perioden, eller lar 4.5 og 6.5 være å sende slike kall?

**Avvist:**
- Prioritetsregelen i prompten («hvor stor oppgaven virker», Middels uten frist) går lenger enn oppgaveteksten (A) — low: lagt til med vilje i triage #6, og 4.8 måler effekten.
- Linja om økter er lang (A) — low: den er én linje, slik «Never» krever.
- `deferred-work.md` kaller KI_MOCK-punktene og «begge nøklene» for «Løst» (A, B) — low: forbeholdene står åpent i teksten. Ordlyden er kosmetisk.
- Klienten får `baseURL` og `logLevel` uten at specen nevner dem (A) — false: begge følger Always-reglene og NFR-3, og de er testet.
- «høyst én økt» ved `nyTid` kan gi `[]` og dermed `tomt` (B) — low: `[]` betyr at modellen ikke fant noen ledig tid. «nøyaktig én» kunne tvunget fram ugyldige forslag.
- Prompten sier ikke at økter må starte etter `nå` (B) — low: øktregler hører til 6.5. Prompten kan bare ha én linje om økter.
- Ingen test sjekker innholdet i prompten eller at `PROMPTVERSJON` økes (B) — low: lite sannsynlig regresjon, og testene sjekker at det er `SYSTEMPROMPT` som sendes.
- Rutetestene stubber ikke `ANTHROPIC_API_KEY` globalt (B) — low: alle testene som når Claude-grenen, stubber i dag, og Vitest leser ikke `.env.local`.
- Statusfeltene i specen er uenige (B) — low: retting betyr å endre specen som gjennomgås.
- `.env.example` nevner ikke beslutning B (B) — low: dokumentasjon, og beslutningen står i specen og i `deferred-work.md`.
- Testen «uten nøkkel lages ingen klient» sjekker bare at `fetch` ikke kalles (B) — low: nøkkelsjekken står før klienten lages i koden, og det som betyr noe er at ingenting sendes.
- Tidsavbrudd gjennom den ekte SDK-en er ikke testet (B) — false: SDK-en kaster `APIUserAbortError` når signalet er avbrutt (`node_modules/@anthropic-ai/sdk/client.js:638`). Den samme vakten gjelder også for fristen fra `AbortSignal.timeout`.

Gjennomgang 2 av Stine 2026-11-30 (`bmad-code-review` av `9707bf7..dae43d9`, det vil si testen fra Sabrina i `b2cce09` og resultatet av kallet med ekte nøkkel fra Abhira i `dae43d9`): Blind Hunter, Edge Case Hunter, Verification Gap og Acceptance Auditor. Verifisert på nytt: `tests/server` 52/52, `npm test` 991/991, lint og typesjekk uten feil, og ingen treff på `console.` eller `NEXT_PUBLIC_`. Verification Gap prøvde to mutasjoner: uten `.trim()` og uten `apiKey: nøkkel` feiler testen.

- [x] [Review][Decision] Akseptkriteriet med ekte nøkkel er fortsatt ikke oppfylt — Kallet nådde Anthropic, men ble avvist på kreditt. Det er derfor ikke vist at `effort: "low"` sammen med `output_config.format` virker uten 400 på `claude-sonnet-5-5`. Faglæreren godtar at dette dokumenteres som en begrensning. Skal 4.3 settes til `done` med begrensningen, og føres det inn i specen som en endring av akseptkriteriet? **Beslutning (Stine 2026-11-30):** ja. 4.3 er `done` med begrensningen, og akseptkriteriet er skrevet om (se Spec Change Log). Kallet kjøres når noen har kreditt (oppfølging i `deferred-work.md`).
- [x] [Review][Patch] Testen sjekker ikke `logLevel: "off"`, `maxRetries: 0` og den faste `baseURL` direkte [tests/server/claude.test.ts:200] — fjernes `logLevel: "off"`, feiler ingen test, selv om testen over setter `ANTHROPIC_LOG=debug`. Opsjonene registreres nå, så `toMatchObject` kan utvides med de tre feltene. Rettet av Stine 2026-11-30: uten `logLevel: "off"` feiler nå 2 tester.

**Avvist (gjennomgang 2):**
- `fetch.mock.calls[0]` gir `TypeError` om `fetch` ikke kalles (E) — false: testen feiler uansett, bare med en mindre tydelig melding.
- Utdaterte merknader i specen: «ikke kjørt» i Implementation Notes, «se siste punkt», «Lena kan gjøre det sammen med 4.8», triage #3 og status `in-review` mot `review` (A, B, E) — retting betyr å endre specen som gjennomgås. Ryddes når beslutningen føres inn.
- Begrensningen sier at appen bruker «mock-svar», men ved `npm start` brukes aldri mock (beslutning B) (A) — retting betyr å endre specen. Rettes når beslutningen føres inn.
- Reproduksjonsdetaljer for kallet mangler i notatet (B) — retting betyr å endre specen.
- «Vist» sier mer enn bevisene (B) — false: notatet sier bare at nøkkelen brukes, at kallet når Anthropic og at en API-feil gir `reserve`. Alt dette er vist. Årsaken til feilen hevdes ikke.
- `not.toHaveProperty("authToken")` beviser lite (A) — low: SDK-en kaster `TypeError` om begge legitimasjonene gis, og miljøet leses ikke når `apiKey` er gitt (`client.js:122-134`).
- Den nye testen gjentar headersjekken (B) — low: kosmetisk.
- `vi.mock` gjelder hele fila, og `klientopsjoner` nullstilles bare i én test (B) — low: rammer bare tester som kommer senere.

**Acceptance Criteria:**
- Given `npm test`, `npm run lint`, `npm run typecheck` og `npm run test:e2e`, when de kjøres, then går de uten feil.
- Given `grep -rnE 'console\.|NEXT_PUBLIC_' server app/api`, when den kjøres, then finnes ingen treff.
- Given en ekte nøkkel i `.env.local` og `npm run dev`, when utvikleren sender én forespørsel med alle tre felt til `/api/ki`, then er svaret `ok` uten 400 for `effort`, og resultatet står under Implementation Notes. **Begrensning (endret 2026-11-30):** kjørt uten kreditt. Kallet nådde Anthropic og ga `reserve` med `api-feil`. At `effort` virker sammen med `output_config.format`, er ikke vist. Kjøres når noen har kreditt.

## Implementation Notes

- **Ekte nøkkel-kall (kjørt av Abhira 2026-11-29, dokumentert 2026-11-30):** `npm run dev` uten `KI_MOCK`, én forespørsel til `/api/ki` med alle tre felt og en fiktiv oppgave («Lever statistikkinnlevering i IBE160», frist 2026-12-04). Svaret var HTTP 200 med `{"type":"reserve","årsak":"api-feil"}` etter 1,7 s. Et direkte kall til Anthropic med samme nøkkel ga `invalid_request_error`: «Your credit balance is too low to access the Anthropic API» (`req_011ChY17U8FtykCdGvy8iBxQ`).
  - **Vist:** nøkkelen leses og brukes, kallet når Anthropic, og en API-feil gir `reserve` med `api-feil` uten at appen feiler (reserveløsningen virker).
  - **Ikke vist:** at `effort: "low"` sammen med `output_config.format` ikke gir 400 på `claude-sonnet-5-5`. Kontoen avviste kallet på kreditt før forespørselen ble behandlet.
  - **Begrensning (faglærer 2026-11-30):** gruppa trenger ikke betale for API-kall. Akseptkriteriet med ekte nøkkel dokumenteres som en begrensning i prosjektet, og uten kreditt gir appen reserveforslaget fra den regelbaserte løsningen (`api-feil`). Mock-svar brukes bare i `npm run dev` og Playwright, aldri ved `npm start` (beslutning B). Stine satte 4.3 til `done` med begrensningen 2026-11-30 (gjennomgang 2 i Review Findings).
- **Status 2026-11-29 (etter Stines gjennomgang):** står i `review`. Testen fra Review Findings er rettet: `tests/server` 52/52, `npm test` 753/753, `lint` og `typecheck` uten feil. Bare kallet med ekte nøkkel gjenstår (kjørt etterpå, se første punkt).
- **Status 2026-11-29 (før gjennomgang):** står i `review`. Alt er implementert og gjennomgått: `npm test` 734 grønne, `lint` og `typecheck` uten feil, full `npm run test:e2e` med 499 grønne og 31 hoppet over. **Gjenstår:** akseptkriteriet med ekte API-kall (se første punkt, «Ekte nøkkel-kall»). Storyen kan settes til `done` først når resultatet står her.
- `server/claude.ts` sjekker nøkkelen før klienten brukes, også når en klient er injisert, så «Ingen nøkkel» kan testes med falsk klient. Klienten får nøkkelen eksplisitt (SDK-en leser da verken `ANTHROPIC_AUTH_TOKEN` eller profiler) og `logLevel: "off"`, så SDK-ens egen logger (standard `console`) heller ikke logger (NFR-3, også om `ANTHROPIC_LOG` er satt).
- `max_tokens` er 4096 (specen sier ikke noe). Adaptiv tenkning på `effort: "low"` regnes med i grensen.
- Feil som verken er `AnthropicError` eller underklasser, kastes videre, og ruta gir `api-feil` via sin `try/catch`.
- *(Utdatert, se første punkt)* Akseptkriteriet med ekte nøkkel var **ikke kjørt** ved implementeringen: det fantes ingen `.env.local` med `ANTHROPIC_API_KEY` på maskinen. Må kjøres av utvikleren (send én forespørsel med alle tre felt til `/api/ki` under `npm run dev` uten `KI_MOCK`), og resultatet føres her.

## Spec Change Log

- **2026-11-30 (gjennomgang 2, Stine):** Akseptkriteriet med ekte nøkkel er endret til en dokumentert begrensning. Årsaken er at kontoen mangler kreditt, og faglæreren sa 2026-11-30 at gruppa ikke skal betale for kall. Uten endringen ville 4.3 stått åpen til fristen uten at noe kunne endre seg. Kallet kjøres når noen har kreditt. Gir det 400 på `effort`, rettes det i `server/claude.ts` i en egen bugfix-spec. **KEEP:** koden, testene og beslutning B er uendret.

## Review Triage Log

| # | Lag | Funn | Vurdering | Begrunnelse | Rute |
|---|---|---|---|---|---|
| 1 | blind | `deferred-work.md` kaller KI_MOCK-punktene «Løst», men `npm run dev` kan fortsatt mocke stille | low | Beslutning B dekker bare `npm start`. Teksten overdriver. | patch |
| 2 | blind | Punktet fra spec-1-1 har to motstridende statusprefikser og utdatert `evidence` | low | Samme årsak som 1: teksten i `deferred-work.md`. | patch (med 1) |
| 3 | blind, edge | Ekte nøkkel-kriteriet er ikke kjørt og ikke sporet | medium | Ikke kjørt (ingen nøkkel på maskinen). Det står i Implementation Notes og som åpent punkt i `.logs/sabrina-haugen/issues.md`. Utvikleren må gjøre det. | åpent (krever utvikler) |
| 4 | blind | Status `in-review` i specen mot `in-progress` i sprint-status | false | Steg 5 synker sprint-status når gjennomgangen er ferdig. | avvist |
| 5 | blind | `stop_reason: "max_tokens"` har ingen egen rad eller test | low | Avkortet JSON gir parse-feil og deretter `ugyldig`, og den veien er testet («Utolkbart»). | avvist |
| 6 | blind | Prompten mangler regel for prioritet uten frist | medium | `frist` kan være `null` (prompten sier det selv), og 4.8 måler prioritet. | patch |
| 7 | blind, edge | SDK-en leser `ANTHROPIC_BASE_URL` fra miljøet, så nøkkel og utdrag kan sendes til en annen vert | medium | `client.js:104`: `baseURL = readEnv('ANTHROPIC_BASE_URL')`. Bryter med «aldri lete etter andre» i ånd. | patch |
| 8 | blind | Produksjonstesten dekker bare veien uten nøkkel | low | Med nøkkel og gyldig header er det ikke vist at Claude-grenen brukes. Testen er rask å legge til. | patch |
| 9 | blind | 13 s er ikke knyttet til klientens 15 s (`lib/ki/klient.ts:17`) | low | Bare en kommentar mangler. | patch |
| 10 | blind | Ny klient per kall, og `void type` | low | Ingen navngitt skade. Å bygge klienten koster lite. | avvist |
| 11 | blind | Testene sjekker ikke forhåndsavbrutt signal og den ekte `ParsedMessage`-typen | low | Testene for avbrudd dekker atferden. Fiksen gir bare mer kompleksitet. | avvist |
| 12 | verification | Den ekte klienten bygges aldri i testene, så `maxRetries: 0`, eksplisitt `apiKey` og `logLevel: "off"` er ikke sjekket | medium | Forhåndsverifisert: den falske `parse` kalles én gang uansett `maxRetries`. | patch |
| 13 | verification | `tests/ki-testsett/README.md:126` sier at Claude-kallet kommer i 4.3 | low | Utdatert tekst. | patch |
| 14 | verification | Testen «KI_MOCK=1 med nøkkel» ville nådd ekte API hvis vakten sviktet | low | Innpakningen kaller den ekte `hentClaudeSvar` med `sk-test`. Strider mot «treffer aldri ekte API». | patch |
| 15 | edge | Prompten sier «mangler ønsker.økter → økter []» før øktId-regelen, og `nyTid` har ikke `ønsker` | medium | Ved `nyTid` kan modellen svare `[]`, og da gir `kontrollerModellsvar` `tomt`. | patch |
| 16 | edge | Avbrudd mens svaret leses, gir en rå `DOMException` og dermed `api-feil` | low | Lite sannsynlig vindu. Begge gir samme reserve. Fiksen gir en ny vakt. | avvist |
| 17 | edge | En `AnthropicError` som ikke er parse-feil, gir `ugyldig` i stedet for `api-feil` | low | Samme reserveforslag. Fiksen krever strengsammenligning av feilmeldingen. | avvist |
| 18 | edge | Avslag med tekst gir `ugyldig` og ikke `avvist` | low | Godtatt i Design Notes (AD-7 krever `parse`), og samme reserveforslag. Fiksen ville endret specen eller AD-7. | avvist |

## Design Notes

- **Avslag med tekst:** `parse` tolker innholdet før vi ser `stop_reason`. Et avslag med tekst som ikke er JSON, blir derfor `ugyldig` og ikke `avvist`. `RESERVETABELL` behandler begge likt, så studenten merker ingen forskjell. AD-7 krever `parse`, så vi godtar dette.
- **Ingen fallback:** claude-api-skillen anbefaler `fallbacks` for Sonnet 5.5, men AD-7 og arkitekturgjennomgangen (F1) valgte bort fallback. Det står fast.

## Verification

**Commands:**
- `npx vitest run tests/server` -- forventet: alle grønne
- `npm test && npm run lint && npm run typecheck && npm run test:e2e` -- forventet: ingen feil
