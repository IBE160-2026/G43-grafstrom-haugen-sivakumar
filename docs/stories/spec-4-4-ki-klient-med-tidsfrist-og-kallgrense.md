---
title: 'Story 4.4: KI-klient med tidsfrist og kallgrense'
type: 'feature'
created: '2026-11-29'
status: 'done'
baseline_commit: 'a0489e3cd53a0c2a6f690a9b8e4fd0b5098eee35'
route: 'dispatch'
story_key: '4-4-ki-klient-med-tidsfrist-og-kallgrense'
review_loop_iteration: 0
context:
  - '{project-root}/docs/stories/epic-4-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Når `/api/ki` finnes (4.2), har nettleseren ingen felles måte å kalle den på. Uten én klient kan et kall henge for lenge, appen kan sende for mange kall (NFR-12), og feil fra nettverket eller serveren kan nå butikken som unntak i stedet for som `reserve`.

**Approach:** Lag `lib/ki/` med én funksjon som sender en `Forespørsel` til `/api/ki`, avbryter etter 15 s og alltid gir et gyldig `KiSvar`. Den kaller aldri ut over kallgrensen i `lib/ki/kallgrense.ts` (10 kall i et glidende vindu på 60 s). Begge testes med Vitest, falsk tid og en stubbet `fetch`.

## Boundaries & Constraints

**Always:**
- `lib/ki/` er eneste kode som kaller `/api/ki` (AD-8). Den endrer aldri tilstand, importerer ikke butikken (`lib/store`) og har ingen mock-kode, `x-ki-mock`-header eller `NEXT_PUBLIC_`-variabel (AD-14).
- `spørKi(forespørsel: Forespørsel): Promise<KiSvar>` avviser aldri (kaster ikke). Hvert utfall er et `KiSvar` som passer `kiSvarSkjema`.
- Kallgrensen sjekkes først. Når 10 kall er sendt de siste 60 s, gir neste kall straks `{ type: "reserve", årsak: "kallgrense" }` uten `fetch`. Grensen ligger bare i minnet, gjelder per fane og teller `forslag` og `nyTid` likt.
- `fetch("/api/ki", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(forespørsel), signal: AbortSignal.timeout(15000) })`. Fristen gjelder også lesingen av svaret.
- Svaret godtas bare når body-en passer `kiSvarSkjema` og `passerForespørsel(forespørsel, svar)` er sann. Statuskoden alene avgjør ingenting, siden 4.2 sender `reserve: ugyldig` med status 400. Uten gyldig body blir svaret `reserve: ugyldig` ved status 2xx og `reserve: api-feil` ellers.
- Ingen `console.*` eller annen logging i `lib/ki/` (NFR-3).

**Never:**
- Ingen trigger, `ventendeKall` eller `mottaKiSvar` (4.5). Ingen visning eller reserveforslag (4.6, 4.7). Ingen serverrute, mock eller Claude-kall (4.2, 4.3).
- Ikke endre `app/api/ki/`, `server/`, `kjerne/ki-kontroll.ts` eller spec 4.2 (Abhira). Ikke endre `kjerne/ki-kontrakt.ts` eller `kjerne/reserve.ts`.
- Ingen automatiske nye forsøk, ingen kø for kall over grensen, ingen deling mellom faner (`localStorage`, `BroadcastChannel`). Ingen nye pakker.
- Ingen andre endringer i `lib/klokke.ts` enn den nye `millisekunder()` (beslutning 2).

**Beslutninger (Sabrina, 2026-11-29):**
- **Spørsmål 1 → A: bare sendte kall teller i vinduet.** Et kall som stoppes av grensen, registreres ikke. Begrunnelse: grensen skal holde kostnaden lav (NFR-12), og et stoppet kall koster ingenting. Teller også stoppede kall, forlenges stoppen hver gang studenten lagrer, og hun kan få reserveforslag lenge etter at hun har sluttet. Med A blir KI tilgjengelig igjen 60 s etter det eldste sendte kallet. AD-8 sier «alle kall teller», og det tolkes som at alle *sendte* kall teller, både `forslag` og `nyTid`.
- **Spørsmål 2 → A: ny eksport `millisekunder(): number` i `lib/klokke.ts`** (`Date.now()`), som kallgrensen bruker som standard klokke. Begrunnelse: AD-5 sier at bare `lib/klokke.ts` leser klokka, og «nå» i butikken oppdateres bare hvert minutt, som er for grovt for et vindu på 60 s. `Date.now()` styres av `vi.useFakeTimers()`, så Vitest kan teste vinduet med falsk tid. Fila er fra spor A (1.3), så endringen er bare én ny funksjon, og Abhira får beskjed.
- **Lengde: specen holdes samlet** (ca. 2 500 tokens). Begrunnelse: klienten og kallgrensen er én leveranse, og akseptansekriteriene i epics.md binder dem sammen. Klienten kan ikke testes for `kallgrense` uten grensen, og grensen har ingen bruker uten klienten.
- **Rekkefølge:** implementeringen starter først når 4.2 (Abhira) er `done`, etter arbeidsmetoden i epics.md.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Gyldig | 200 med `ok` som passer forespørselen | samme `ok` | N/A |
| Reserve fra serveren | 200 med `reserve: tomt` eller 400 med `reserve: ugyldig` | samme `reserve` | N/A |
| Tidsavbrudd | ingen svar innen 15 s | `reserve: tidsavbrudd` | `TimeoutError` fanges |
| Treg body | headere kommer, body-en ikke innen 15 s | `reserve: tidsavbrudd` | Fanges |
| Ikke JSON eller feil form | 200 med HTML eller `{ type: "ok" }` uten felt | `reserve: ugyldig` | N/A |
| Passer ikke | `ok` med felt som ikke var ønsket | `reserve: ugyldig` | N/A |
| Feil vert eller serverfeil | 403 eller 500 uten gyldig body | `reserve: api-feil` | N/A |
| Nettverksfeil | `fetch` avviser med `TypeError` | `reserve: api-feil` | Fanges |
| Grense nådd | 10 kall sendt for 30 s siden | kall nr. 11 gir `reserve: kallgrense` | `fetch` kalles ikke |
| Vinduet glir | kall 1 for 60 s siden, 9 nyere | nytt kall sendes | N/A |
| `nyTid` teller | 6 `forslag` + 4 `nyTid` siste 60 s | neste kall gir `kallgrense` | N/A |
| Stoppede kall teller ikke | 10 sendte kall, så 5 stoppede, så 60 s etter det første sendte | neste kall sendes | N/A |

</frozen-after-approval>

## Code Map

- `kjerne/ki-kontrakt.ts` -- `Forespørsel`, `KiSvar`, `kiSvarSkjema`, `passerForespørsel`. Gjenbruk, ikke endre.
- `kjerne/reserve.ts` -- `Årsak`. Alle årsaker gir samme reserveregel i `RESERVETABELL`, så valget mellom `ugyldig` og `api-feil` endrer ikke hva studenten ser.
- `lib/klokke.ts` -- eneste kode som leser klokka (AD-5). Legg til `millisekunder()` ved siden av `tidsstempel()`. Ikke endre resten (spor A, 1.3).
- `docs/stories/spec-4-2-serverrute-med-mock-ki.md` -- ruta: 403 med tom body ved feil vert, 400 med `reserve: ugyldig`, ellers 200 med `KiSvar`. `x-ki-mock` settes av Playwright, aldri av klienten. Ikke endre.
- `vitest.config.mts` -- `environment: "node"` (Node 26 har `fetch`, `Response` og `AbortSignal.timeout`). Testene ligger i `tests/**/*.test.ts`.
- `docs/architecture/…/ARCHITECTURE-SPINE.md:104-112` -- AD-8. `:143-147` AD-13 (4.5 bruker klienten). `:149-153` AD-14.

## Tasks & Acceptance

**Execution:**
- [x] `lib/klokke.ts` -- ny eksport `millisekunder(): number` som gir `Date.now()` (beslutning 2).
- [x] `lib/ki/kallgrense.ts` -- `KALLGRENSE = { kall: 10, vinduMs: 60_000 }`, `lagKallgrense(nå: () => number = millisekunder)` med `prøv(): boolean`, som registrerer kallet bare når det er plass (beslutning 1), og én instans for fanen.
- [x] `lib/ki/klient.ts` -- `spørKi(forespørsel)` etter Always og matrisen.
- [x] `tests/lib/kallgrense.test.ts` -- vinduet med `vi.useFakeTimers()`: grensen, kall nr. 11, vinduet som glir (59 999 og 60 000 ms), og at stoppede kall ikke teller. Én test bruker standardklokka fra `lib/klokke.ts` med `vi.setSystemTime`.
- [x] `tests/lib/ki-klient.test.ts` -- hver rad i matrisen med `vi.stubGlobal("fetch", …)`, at `AbortSignal.timeout` kalles med `15000`, at `fetch` ikke kalles ved `kallgrense`, at `forslag` og `nyTid` bruker samme grense, og at `spørKi` aldri avviser.
- [x] `tests/lib/ki-grenser.test.ts` -- leser kildefilene: `/api/ki` står bare i `lib/ki/` (søk i `app/` utenom `app/api/`, `components/` og `lib/`), og `lib/ki/` importerer ikke `lib/store`, har ingen `console.`, `x-ki-mock`, `NEXT_PUBLIC_`, `localStorage`, `sessionStorage` eller `BroadcastChannel`.

### Review Findings

Gjennomgang av Stine 2026-11-29 (`bmad-code-review` av commit `866a555`): Blind Hunter, Edge Case Hunter, Verification Gap og Acceptance Auditor. Ingen funn må rettes. Verifisert på nytt: de tre testfilene 45/45, `npm test` 734/734, typesjekk og eslint uten feil, og ingen treff på `/api/ki` utenfor `lib/ki/` og `app/api/`.

**Avvist:**
- Spec-en sier `done` mens sprint-status sier `review` (B, E, A) — low: retting betyr å endre spec-en som gjennomgås. Løses ved at sprint-status settes til `done` etter denne gjennomgangen.
- `## Verification` er ikke oppdatert med resultater (B) — low: retting betyr å endre spec-en. Resultatene står i Review Triage Log.
- Klokka hopper over 60 s framover, så alle kall faller ut (E) — low: beslutning 2 bestemmer `Date.now()` via `millisekunder()`. Etter et hopp framover har det også gått reell tid, og det er sjeldent.
- Injisert klokke gir `NaN` (E) — false: standardklokka er `Date.now()`, og bare testene injiserer klokker.
- Grensetesten fanger ikke `import "@/lib/store"` uten `from`, eller `../../lib/store` (E, B) — low: lite sannsynlige importformer, og retting gir flere mønstre.
- Kallet telles selv om `AbortSignal.timeout` kaster før `fetch` (E, B, A) — low: der `AbortSignal.timeout` mangler, feiler alle kall uansett med `api-feil`. Telleren endrer ikke hva studenten ser. Det var vurdert før som E3 og B1.
- Når klokka stilles tilbake, utløper de klemte kallene samtidig (B, A) — low: grensen holdes fortsatt i reell tid, regelen er godkjent og dokumentert i Design Notes, og den testes.
- Testen «én kallgrense for fanen» beviser ikke at `kallgrense`-instansen deles (B) — low: `spørKi` har uansett én grense per fane, og ingen annen kode bruker `kallgrense` ennå.
- Søket etter `/api/ki` dekker ikke `kjerne/` og `server/` (B) — low: følger omfanget oppgaven har satt. `kjerne/` er ren og kaller ikke nettverket.
- Ikke-2xx med gyldig `ok`-body går gjennom, og har ingen egen test (B, A) — false: specen sier «Statuskoden alene avgjør ingenting». 400 med `reserve: ugyldig` dekker regelen.
- `lagSpørKi` eksporteres uten returtype (B) — low: typen utledes, og funksjonen brukes bare av testene.
- Testen av standardklokka beviser ikke at `millisekunder()` brukes (A) — low: var vurdert før som B8, og retting krever modul-mock.
- Klemregelen ligger utenfor matrisen (A) — false: den er godkjent av Sabrina og dokumentert i Design Notes, så den er ikke en feil.

**Acceptance Criteria:**
- Given `lib/ki/`, when den kaller `/api/ki`, then er den eneste kode som gjør det, avbryter etter 15 s med `AbortSignal.timeout(15000)` og gir `reserve: tidsavbrudd` (NFR-12, AD-8), og den endrer aldri tilstand og importerer ikke butikken.
- Given `lib/ki/kallgrense.ts`, when 10 kall er sendt innen 60 s, then gir neste kall `reserve: kallgrense` uten nettverkskall, grensen ligger i minnet per fane og teller `nyTid`, og Vitest tester vinduet med falsk tid.
- Given `npm test`, `npm run lint` og `npm run typecheck`, when de kjøres, then går de uten feil.

## Implementation Notes

- `lib/ki/klient.ts` eksporterer `spørKi` (bruker fanens `kallgrense`) og `lagSpørKi(grense)`, som testene bruker for å få et eget vindu per test. `TIDSFRIST_MS = 15_000`.
- Lesingen av body-en kappløper mot signalet (`lesInnenFrist`), så fristen gjelder body-en også når `fetch` er stubbet. Annen feil under lesingen gir tom body, altså `ugyldig` ved 2xx og `api-feil` ellers.
- Kallgrensen klemmer registrerte kall som ligger etter «nå» (klokka stilt tilbake) til «nå». Regelen er godkjent av Sabrina 2026-11-29, se «Klokka stilt tilbake» under Design Notes.
- Kall som sendes men feiler (nettverk, tidsavbrudd), teller i vinduet, siden de ble sendt (beslutning 1).

## Spec Change Log

## Review Triage Log

Gjennomgang 1 (2026-11-29): Blind Hunter (B), Edge Case Hunter (E) og Verification Gap (V). Diffen ble laget mot `HEAD` (`b1e4b3f`) og ikke mot `baseline_commit`, fordi commitene imellom er andres arbeid (4.2, 3.7 m.fl.).

| # | Funn | Dom | Begrunnelse | Rute |
|---|------|-----|-------------|------|
| E1+E5 | `kallgrense.ts`: `s <= t` dropper alle kall i vinduet når klokka stilles litt tilbake, og testen dekker bare 1 time | low | Stemmer. Med 1 s tilbake tømmes vinduet, og 10 nye kall slipper gjennom. Rettes med én linje. | patch (rettet: tidspunktene klemmes til nå, og to tester er lagt til) |
| E2 | `prøv()` står utenfor `try`, så en klokke som kaster gir avvisning | false | Standardklokka er `Date.now()` og kaster ikke. Bare testene injiserer klokker. | avvist |
| E3 | Mangler `AbortSignal.timeout` i gamle nettlesere | low | Specen krever `AbortSignal.timeout(15000)`. Utfallet blir et ryddig `api-feil`. Lite sannsynlig, og retting gir ny gren. | avvist |
| E4+B4 | Tidsavbrudd gjenkjennes på feilens form (`instanceof Error`, `TimeoutError`) | low | Moderne `fetch` avviser med `signal.reason`, en `DOMException` `TimeoutError` som er `instanceof Error`. Eldre motorer kan gi `api-feil`, men `RESERVETABELL` gir samme reserve, så studenten merker ingenting. | avvist |
| V1 | Årsaken når body-lesingen feiler (ikke tidsavbrudd) sjekkes ikke | low | Forhåndsverifisert: testen «body-en feiler» sjekker bare `type`. | patch (rettet: to tester, 200 gir `ugyldig` og 500 gir `api-feil`) |
| B1 | Kallet registreres før `fetch`, så noe som kaster synkront teller | false | Ekte `fetch` kaster ikke synkront. Feilede kall teller med vilje (beslutning 1). | avvist |
| B2 | Mangler `client-only`, så en serverimport ville delt grensen | false | Ingen serverkode importerer `lib/ki/` (grep). Problemet er hypotetisk. | avvist |
| B3 | Forespørselen valideres ikke før sending | low (maybe-false) | Typen sikres av TypeScript, og 4.5 bygger forespørselen i kjernen. I verste fall går ett kall med. | avvist |
| B5 | Body-strømmen avbrytes ikke ved tidsavbrudd | false | `fetch` med `signal` avslutter body-strømmen når signalet avbryter (WHATWG fetch). | avvist |
| B6 | Grensetesten dekker ikke `.js`, oppdelte strenger eller `require` | low | Kodebasen er TS/ESM. Lite sannsynlig, og retting gir mer kompleksitet. | avvist |
| B7 | Regex for butikkimport treffer `@/lib/storage` | false | `@\/lib\/store` treffer ikke `@/lib/storage` (`stora` ≠ `store`). | avvist |
| B8 | Testen av standardklokka beviser ikke at `millisekunder()` brukes | low | Stemmer, men retting krever modul-mock. Lite sannsynlig regresjon. | avvist |
| B9 | Utestede grener i `passerForespørsel`, og gyldig body med ikke-2xx | false | `passerForespørsel` dekkes i `tests/kjerne/ki-kontrakt.test.ts` (20 treff). 400 med `reserve: ugyldig` viser at status alene ikke avgjør. | avvist |
| B10 | Tidsavbrudd-stubben henger hvis signalet allerede er avbrutt | false | Signalet avbrytes aldri før kallet i testen. | avvist |
| B11 | JSDoc for `millisekunder()` nevner én bruker | low | Stemmer. Rettes direkte i kommentaren. | patch (rettet) |

Verifisering etter rettingene: `npm test` gir 706/706 grønne, `npm run lint` og `npm run typecheck` gir ingen feil, og grep-sjekken for `/api/ki` gir ingen treff.

## Design Notes

- **Tidsavbrudd i test:** Node bruker interne tidtakere for `AbortSignal.timeout`, og dem styrer ikke `vi.useFakeTimers()`. Bruk `vi.spyOn(AbortSignal, "timeout")`, sjekk at den kalles med `15000`, og returner signalet fra en egen `AbortController`. Testen avbryter så med `new DOMException("…", "TimeoutError")`.
- **Per fane, ikke per nettleser:** NFR-12 sier «per nettleser», men AD-8 bestemmer «per fane» uten lagring. Kommentaren i `kallgrense.ts` viser til AD-8.
- **Rekkefølge:** klienten testes med stubbet `fetch` og trenger ikke ruta. Etter arbeidsmetoden i epics.md starter implementeringen likevel først når 4.2 er `done`.
- **Klokka stilt tilbake (godkjent av Sabrina 2026-11-29):** når `millisekunder()` gir et tidspunkt før et registrert kall, settes det kallet til «nå» (`Math.min(s, t)`) i stedet for å droppes. Kallet teller da fortsatt, men høyst 60 s til. En liten tilbakestilling (f.eks. NTP-justering) slipper derfor ingen ekstra kall gjennom, og en stor tilbakestilling holder grensen stengt i høyst 60 s. Matrisen dekker ikke regelen, siden den kom etter gjennomgangen (funn E1+E5). Den testes i `tests/lib/kallgrense.test.ts`: «omgås ikke når klokka stilles 1 s tilbake» og «henger ikke fast når klokka stilles tilbake: åpner 60 s etter tilbakestillingen».

## Verification

**Commands:**
- `npx vitest run tests/lib/kallgrense.test.ts tests/lib/ki-klient.test.ts tests/lib/ki-grenser.test.ts` -- forventet: alle grønne
- `npm test`, `npm run lint`, `npm run typecheck` -- forventet: ingen feil
- `grep -rn "/api/ki" app components lib | grep -vE "^(lib/ki/|app/api/)"` -- forventet: ingen treff
