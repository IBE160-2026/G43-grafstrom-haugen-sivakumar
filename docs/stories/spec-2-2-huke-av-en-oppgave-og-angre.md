---
title: 'Story 2.2: Huke av en oppgave og angre'
type: 'feature'
created: '2026-11-28'
status: 'done'
baseline_commit: '2d786c6c90e177f7175bdd069044e553f594bc13'
route: 'dispatch'
story_key: '2-2-huke-av-en-oppgave-og-angre'
review_loop_iteration: 0
context:
  - '{project-root}/docs/stories/epic-2-context.md'
  - '{project-root}/docs/stories/spec-1-7-se-og-redigere-en-oppgave.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Studenten kan ikke krysse av at en oppgave er gjort. Ringen på kortet er bare pynt, og ferdige oppgaver blir liggende i de smarte listene.

**Approach:** Kommandoene `fullfør` og `gjenopprett` i butikken, en klikkbar avkrysningsring på kortet og *Fullfør* i detaljen, og en snackbar «Flyttet til Arkiv · Angre» som angrer med ett trykk.

## Boundaries & Constraints

**Always:** FR-7, FR-32 (angre rett etter avhuking), AD-2, AD-4/AD-12 (`fullført` er ISO-tidsstempel eller `null`, ingen `status`-felt; øktene endres aldri) og UX-DR8. `fullført` settes med `tidsstempel()` fra `lib/klokke.ts`. Ringen (`check-ring`) er 20 px med 2 px kant i `accent-ink` og 44 px trykkflate, er en egen knapp over den strukne kortlenken, og har navnet «Huk av: <oppgavetekst>». Ved avhuking fylles ringen med pastell og haken (`text-on-pastel`) spretter i ca. 300 ms, så kollapser kortet selv (høyde og opasitet, ca. 200 ms); først da kjører `fullfør`, og lista fjerner kortet. Er skriving sperret, starter ingen animasjon. Etter avhuking går fokus til ringen på neste kort i lista, ellers forrige, ellers skrivefeltet (fra `lg`) eller FAB-en. Ved `prefers-reduced-motion` kjører `fullfør` straks uten animasjon. Snackbaren (`snackbar`-tokenene, pille, `rounded-full`) viser «Flyttet til Arkiv» og knappen *Angre* i ca. 5 s; én om gangen, en ny erstatter den forrige; teksten annonseres (`role="status"`), *Angre* kan nås med Tab, og tiden står stille mens *Angre* har fokus eller pekeren står over. Live-regionen står alltid i `Ramme` rett etter `main`, og teksten tømmes og settes på nytt for hver ny snackbar, så den annonseres også to ganger på rad; *Angre* ligger utenfor regionen. *Angre* setter `fullført` tilbake til `null`, oppgaven står i lista som passer fristen, og fokus går til kortets lenke, ellers (bortfiltrert eller annen side) til skrivefeltet eller FAB-en. Etter 5 s er Arkiv (2.3) veien tilbake. Tekst i du-form, saklig.

**Never:** Ikke Arkiv-lista, *Gjenopprett* fra Arkiv eller `ryddArkiv` (2.3), ikke sletting (2.4), ikke dialogen «Du har n økter igjen» eller avhuking av økter (6.2/6.3). Ingen nye søkeparametre. Ingen endring av andre felt enn `fullført`.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Huk av | Trykk på ringen | Ringen fylles, haken spretter, kortet glir ut; `fullført` satt; oppgaven i ingen smart liste; snackbar «Flyttet til Arkiv · Angre» | N/A |
| Redusert bevegelse | `prefers-reduced-motion: reduce` → trykk på ringen | Kortet forsvinner straks, snackbaren vises | N/A |
| Angre | *Angre* innen 5 s | `fullført: null`, oppgaven tilbake i riktig liste, snackbaren borte, fokus på kortet | N/A |
| Tiden går | Ingen handling i 5 s | Snackbaren forsvinner; oppgaven er fortsatt fullført | N/A |
| Pause | Fokus eller peker på *Angre* | Snackbaren blir stående til fokus/peker går bort | N/A |
| To på rad | Huk av A, så B | Snackbaren gjelder B; *Angre* gjenoppretter bare B | N/A |
| Fra detaljen | *Fullfør* i detaljen | Detaljen lukkes først, så `fullfør`; snackbaren vises | N/A |
| Åpen i panelet | PC: A står i detaljpanelet, huk av A i lista | Detaljen lukkes, A er fullført | N/A |
| Fokus etter avhuking | Huk av med tastatur | Fokus på ringen til neste kort (eller forrige, eller skrivefelt/FAB) | N/A |
| Ny sortering under animasjon | Bytt sortering mens ringen animeres | `fullfør` kjører én gang, ringen blinker ikke tom | N/A |
| Dobbeltklikk | To trykk på samme ring under animasjonen | `fullfør` kjører én gang | N/A |
| Bort under animasjon | Naviger bort mens ringen animeres | `fullfør` kjører likevel | N/A |
| Sperret skriving | `skrivingSperret` → trykk på ringen | Ingen animasjon, ingenting endres, ingen snackbar | Banneret forklarer |
| Etter omlasting | Avhuket oppgave, last siden på nytt | Fortsatt borte fra lista (lagret) | N/A |

</frozen-after-approval>

## Code Map

- `lib/store/index.ts` -- `redigerbart()`, `endreOppgave`, `visning` (ikke lagret); legg `fullfør(id)`, `gjenopprett(id)` og `visning.snackbar` her. `gjenopprett` brukes også fra Arkiv i 2.3
- `lib/klokke.ts` -- `tidsstempel()`
- `components/oppgavekort.tsx` -- ringen er `<span aria-hidden>`; strukket lenke med `after:absolute after:inset-0` på tittelen. Ringen må få `relative z-10` (notert i 1.7)
- `components/oppgaveliste.tsx` -- rendrer kortene per gruppe; animasjonen før `fullfør` styres per kort
- `components/oppgavedetalj.tsx` -- `Visning` med *Endre*; legg *Fullfør* her (ingen *Slett* før 2.4)
- `components/oppgaver.tsx` -- `lukkDetalj` (`router.back()`/`replace("/")`); snackbaren rendres her eller i `Ramme` så den lever videre når detaljen lukkes
- `components/ramme.tsx` -- bunnmenyen er 3.5rem; FAB-en står `bottom-[calc(3.5rem+env(safe-area-inset-bottom)+1rem)]` under `lg`
- `app/globals.css` -- `--snackbar-bg/-text/-action` for lys og mørk modus, `--shadow-fab`
- `components/ikoner.tsx` -- `HakeIkon` finnes

## Tasks & Acceptance

**Execution:**
- [x] `lib/store/index.ts` -- `fullfør(id): boolean` (idempotent: setter `fullført` til `tidsstempel()` via `redigerbart()`, `false` ved ukjent/allerede fullført/sperret, og setter `visning.snackbar = { id, oppgaveId }` med ny `id` hver gang) og `gjenopprett(id): boolean` (`false` når ikke fullført; setter `fullført: null` og lukker snackbaren hvis den gjelder samme oppgave — brukes fra Arkiv i 2.3); `lukkSnackbar()`; `visning.avhukes: string[]` (id-er under animasjon, ikke lagret) så ringen ikke blinker tom når kortet monteres på nytt. Tester i `tests/lib/butikk.test.ts`
- [x] `components/oppgavekort.tsx` -- ringen som vanlig `<button>` (ingen `aria-pressed`) med 44 px trykkflate (`relative z-10`), navn «Huk av: …», fylt/hake-tilstand; fyll ~300 ms og så kollaps av kortet ~200 ms. Timeren startes i `onClick` (ikke i `useEffect`), så den overlever avmontering og StrictMode; `prefers-reduced-motion` sjekkes med `matchMedia` og gir `fullfør` straks. Ingen animasjon ved `skrivingSperret`. Fokus etter avhuking som i Boundaries
- [x] `components/oppgavedetalj.tsx`, `components/oppgaver.tsx` -- *Fullfør* (skjult når `fullført !== null`) som lukker detaljen først og så kaller `fullfør`; fullføres oppgaven som står åpen i panelet fra lista, lukkes detaljen
- [x] `components/snackbar.tsx` -- pille med «Flyttet til Arkiv» og *Angre*; `role="status"`; 5 s timer som nullstilles ved ny snackbar og står stille ved fokus/hover; *Angre* kaller `gjenopprett` og flytter fokus til kortets lenke (`[data-oppgave-id]`). Plassering i tre trinn, sentrert i innholdsflaten (ikke over sidemenyen): under `md` over bunnmenyen og FAB-en; `md`–`lg` over FAB-en (som står `md:bottom-6`); nederst fra `lg`. Rendres i `Ramme` rett etter `main`
- [x] `tests/e2e/avhuking.spec.ts` -- alle rader i matrisen på mobil og PC; `page.clock.install()` før `goto`, og bare `setTimeout` i koden (klokka styrer ikke CSS-overganger); `emulateMedia({ reducedMotion: "reduce" })`; ringens størrelse (20 px synlig, 44 px trykkflate) og navn; axe med snackbaren synlig i lys og mørk modus

**Acceptance Criteria:**
- Given en fullført oppgave, when dokumentet leses, then er bare `fullført` endret (ingen andre felt, ingen økter)
- Given snackbaren, when den måles mot bakgrunnen, then har tekst og *Angre* kontrast etter DESIGN.md i lys og mørk modus (axe uten brudd)

## Design Notes

Snackbaren ligger i butikkens `visning` (ikke lagret), så den overlever at detaljen lukkes og navigering mellom sider. Under `lg` står den over FAB-en, så de ikke dekker hverandre. Kortet animerer selv både fyll og kollaps, fordi lista filtrerer bort fullførte oppgaver i samme render som `fullfør` kjører; dataene endres først når animasjonen er ferdig. Søk i fullførte (2.6) vil trenge en fullført-tilstand på ringen. Arkivet finnes ikke som liste før 2.3, men teksten «Flyttet til Arkiv» er riktig allerede nå.

## Implementation Notes

- Butikken har i tillegg `startAvhuking(id)`, som legger id-en i `visning.avhukes` og gir `false` ved sperret skriving, ukjent/fullført oppgave og når den alt animeres (dobbeltklikk). `fullfør` fjerner alltid id-en fra `avhukes`, også når den gir `false`.
- Kortet er pakket i en grid-beholder (`grid-rows-[1fr]` → `[0fr]` + opasitet) for kollapsen; selve kortet har `data-kort`. De tre eksisterende e2e-selektorene `:scope > div` er byttet til `[data-kort]`.
- Fokus etter avhuking flyttes bare når ringen hadde fokus og `fullfør` ga `true`; naboringene velges ut før `fullfør`. Redusert bevegelse med sperret skriving gjør ingenting. Oppgaver flytter ikke fokus når detaljen lukkes og fokus står på en ring (`[data-ring-id]`). Skrivefeltet og FAB-en har `data-skrivefelt`/`data-ny-knapp`, felles hjelpere i `components/fokus.ts`.
- Oppgaver lukker detaljen bare ved overgangen fra aktiv til fullført for samme oppgave (ringen i lista eller en annen fane); en detalj som åpnes for en alt fullført oppgave, står uten *Fullfør*; en ref sørger for at den bare lukkes én gang når *Fullfør* i detaljen alt har lukket den. *Fullfør* gjør ingenting ved sperret skriving.
- Snackbarens nedtelling går i steg på 100 ms med `setTimeout`, så den kan stå stille uten å lese klokka (AD-5). Pausen gjelder fokus og peker på *Angre*. *Angre* bruker `flushSync`, så kortet står i lista når fokus flyttes. Uten kort, skrivefelt eller FAB (f.eks. på Arkiv) går fokus til `main` (`tabIndex={-1}`). Gir `gjenopprett` `false`, lukkes snackbaren.
- *Fullfør* i detaljen er `button-primary` med hake under tittelraden; ingen animasjon der (kortet er ikke synlig).

## Spec Change Log

## Review Triage Log

| # | Kilde | Funn | Verdikt | Evidens / rute |
|---|---|---|---|---|
| 1 | gap+blind+edge | Detaljen lukkes for alle fullførte oppgaver, ikke bare ved overgangen | medium | Direkte `/?oppgave=<fullført>` lukkes straks; blokkerer Arkiv-detalj i 2.3 og gjør `fullført === null`-sjekken død → patch |
| 2 | gap | Pausen i snackbaren nullstilles når *Angre* forsvinner, men det er ikke testet | medium | Uten nullstillingen blir alle senere snackbarer stående → patch (test) |
| 3 | gap | Kortet kommer tilbake når `fullfør` feiler etter animasjonen, men det er ikke testet | medium | Uten `settKollapser(false)` forsvinner en aktiv oppgave → patch (test) |
| 4 | gap | Sperret skriving på *Fullfør* i detaljen er ikke testet | low | Uten vakten lukkes detaljen uten at noe lagres → patch (test) |
| 5 | edge | Fokus flyttes selv når `fullfør` feiler; reduced-motion sjekker ikke sperret skriving | low | Direkte retting → patch |
| 6 | blind | Ringen har ingen egen `focus-visible`, standardomrisset kuttes av `overflow-hidden` | low | Tastatur er hovedveien i storyen → patch |
| 7 | edge | *Angre* som feiler lar snackbaren stå | low | Direkte retting → patch |
| 8 | blind+edge | *Angre* på side uten kort/skrivefelt/FAB slipper fokus til `body` | low | Direkte retting (fokus til `main`) → patch |
| 9 | gap | Fokus hopper ikke over ringer som allerede animeres (ikke testet) | low | Sjeldent → defer |
| 10 | blind | Fokus sjekkes ved slutten av animasjonen, ikke ved klikket | low | Krever Tab i løpet av 500 ms → avvist |
| 11 | blind+edge | Kort som monteres på nytt midt i animasjonen mister kollapsen | low | Kortet fjernes rett etter uansett → avvist |
| 12 | blind+edge | Knappene er ikke deaktivert ved sperret skriving | low | Banneret forklarer → avvist |
| 13 | blind | Snackbaren sier «Flyttet til Arkiv» selv om lagringen feilet | low | Lagringsbanneret vises samtidig → avvist |
| 14 | edge | Snackbar står igjen etter `lastPåNytt`/`slettAlleData` | low | *Angre* lukker den nå (funn 7) → avvist |
| 15 | edge | `fullførFraDetalj` lukker før `fullfør` som kan feile | false | Eneste feilvei (sperret) er vaktet før lukking; `status` er alltid `klar` i detaljen |
| 16 | edge | Fokus tilbake til kortet hoppes over når fokus står på en annen ring | low | Sjeldent → avvist |
| 17 | edge | Bakgrunnsfane bremser `setTimeout`, snackbaren varer lenger | low | AD-5: ingen klokkelesing; ufarlig → avvist |
| 18 | blind | Ringens navn endres ikke under animasjonen | low | Klikket svelges med vilje av `startAvhuking` → avvist |
| 19 | blind | Typen og komponenten heter begge `Snackbar` | low | Kosmetisk → avvist |
| 20 | blind | Ingen enhetstester for snackbarens nedtelling | low | Dekket av e2e med `page.clock` → avvist |
| 21 | blind | Specen mangler i diffen | false | Utelatt med vilje; specen er påstandsfila |

## Verification

**Commands:**
- `npm test` -- expected: alle grønne
- `npm run lint`, `npm run typecheck`, `npm run build` -- expected: ingen feil
- `npx playwright test --workers=1` -- expected: alle grønne
