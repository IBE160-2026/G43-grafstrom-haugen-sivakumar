---
title: 'Story 2.4: Slette en oppgave'
type: 'feature'
created: '2026-11-29'
status: 'done'
baseline_commit: 'c977421c3404a4c62e48c3d12466aee9b6714cfe'
route: 'dispatch'
story_key: '2-4-slette-en-oppgave'
review_loop_iteration: 0
context:
  - '{project-root}/docs/stories/epic-2-context.md'
  - '{project-root}/docs/stories/spec-2-3-arkiv-med-nedtelling.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Studenten kan ikke slette en oppgave. Oppgaver hun ikke trenger, blir stående i lista eller i Arkiv i 7 dager.

**Approach:** Kommandoen `slettOppgave(id)` i butikken som bruker `utenOppgaver` fra 2.3, så øktene slettes samtidig. En gjenbrukbar bekreftelsesdialog åpnes fra *Slett* i oppgavedetaljen og fra *Slett nå* i Arkiv-menyen.

## Boundaries & Constraints

**Always:** FR-33, FR-34, AD-4 (øktene med samme `oppgaveId` slettes i samme kommando) og UX-DR17. Dialogen bruker native `<dialog>` med `showModal()` (fokusfelle). *Avbryt* har standardfokus, og Esc betyr *Avbryt*. Ved *Avbryt* går fokus tilbake til knappen som åpnet dialogen (i Arkiv er det radens «…»-knapp). Aldri mer enn ett dialognivå. Tittelen er «Er du sikker?». Uten økter er teksten «Oppgaven kan ikke gjenopprettes.». Med n økter er den «Oppgaven og n økter slettes. Det kan ikke angres.», og med én økt «Oppgaven og 1 økt slettes. Det kan ikke angres.». Knappene er *Avbryt* (`button-secondary`) og *Slett* (`button-danger`). Ingen angre og ingen snackbar etter sletting. `slettOppgave` lukker snackbaren hvis den gjelder samme oppgave, og fjerner id-en fra `visning.avhukes`.
- **Detaljen:** *Slett* (`button-danger`) står i samme rad som *Fullfør*, slik som i mockupen. For en fullført oppgave står *Slett* alene. Etter sletting lukkes detaljen, og fokus følger det som skjer i `Oppgaver` når et kort mangler (skrivefeltet fra `lg`, ellers knappen «Ny oppgave»).
- **Arkiv:** Menyen har *Gjenopprett* og *Slett nå*, i den rekkefølgen. Etter sletting annonseres «Slettet» i live-regionen, og fokus går dit det går etter *Gjenopprett*: neste rads menyknapp, ellers forrige, ellers overskriften.
- Med sperret skriving endrer *Slett* ingenting. Dialogen lukkes, fokus går tilbake til knappen, og banneret forklarer. Forsvinner oppgaven mens dialogen er åpen (en annen fane, `vedlikehold`), lukkes dialogen.

**Never:** Ingen sletting fra kortet i lista, ingen sletting av enkeltøkter (6.2), ingen dialog «Fullføre likevel?» (6.x), ingen endring av `kjerne/tekster.ts` (spor C eier fila) og ingen omskriving av dialogene i `feilside.tsx` og `innstillinger.tsx`.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Fra detaljen | Aktiv oppgave, *Slett* → *Slett* | Oppgaven er borte, detaljen er lukket, fokus som i Boundaries | N/A |
| Fra Arkiv | *Slett nå* → *Slett* | Raden er borte, «Slettet» annonseres, fokus til naboraden | N/A |
| Med økter | Oppgaven har 2 økter, en annen oppgave har 1 | Teksten sier «2 økter»; etterpå er bare den andre oppgavens økt igjen | N/A |
| Én økt | Oppgaven har 1 økt | «Oppgaven og 1 økt slettes. Det kan ikke angres.» | N/A |
| Avbryt / Esc | Dialogen er åpen | Ingenting slettes, fokus tilbake til knappen som åpnet dialogen | N/A |
| Esc i detaljen | Dialogen er åpen over detaljen | Bare dialogen lukkes, detaljen står | N/A |
| Snackbar | Avhuket nå, slettes fra Arkiv før snackbaren er borte | Snackbaren lukkes | N/A |
| Ukjent id | `slettOppgave("finnes-ikke")` | `false`, dokumentet er uendret | N/A |
| Sperret skriving | `skrivingSperret` | `false`, ingenting slettes | Banneret forklarer |

</frozen-after-approval>

## Code Map

- `kjerne/oppgave.ts` -- `utenOppgaver(dokument, ids)` (2.3) fjerner oppgaver og øktene deres. Gjenbrukes, ikke endres. Legg til `antallØkter(dokument, id)` og `SLETT_OPPGAVE`-tekstene her.
- `lib/store/index.ts` -- mønsteret fra `gjenopprett`/`vedlikehold` med `redigerbart()`. Legg `slettOppgave(id): boolean` ved siden av, med JSDoc som de andre.
- `components/feilside.tsx`, `components/innstillinger.tsx` (`Prosjekter`) -- eksisterende `<dialog>`-mønster: klassene `SEKUNDÆR`/`FARE`, `showModal()` og så `avbryt.focus()`, `onClose`. Kopier mønsteret, ikke endre filene.
- `components/oppgavedetalj.tsx` -- `Visning` har *Fullfør* (`PRIMÆR`). Esc-lytteren hopper over når `dialog[open]` finnes, så Esc i dialogen lukker ikke detaljen.
- `components/oppgaver.tsx` -- `lukkDetalj`, `fullførFraDetalj` (mønster for `slettFraDetalj`), og fokus-effekten etter lukking (kort mangler → skrivefelt/knapp). `ukjent` gir `router.replace("/")` når oppgaven forsvinner.
- `components/arkivliste.tsx` -- `gjenopprett(id)`: naboer, live-regionen (tøm og sett etter 50 ms) og `fokuser`. Gjenbruk for sletting.
- `components/arkivrad.tsx` -- `Meny` med `valg`. Fjern kommentaren «*Slett nå* kommer i 2.4».
- `components/meny.tsx` -- `vedValg` kjører etter at menyen er lukket og fokus står på knappen. Den knappen blir den som åpnet dialogen.
- `tests/e2e/arkiv.spec.ts`, `tests/e2e/oppgavedetalj.spec.ts`, `tests/e2e/fikstur.ts` -- hjelpere for å legge inn dokument (med økter), `page.clock`, `sperrSkriving` og axe.
- `tests/lib/butikk.test.ts`, `tests/kjerne/oppgave.test.ts`, `tests/kjerne/arkiv.test.ts` -- mønster for butikktester og for sjekken av at tekstene står ordrett i EXPERIENCE.md.

## Tasks & Acceptance

**Execution:**
- [x] `kjerne/oppgave.ts` -- `antallØkter(dokument, id)` og `slettebekreftelse(antallØkter)` → `{ tittel, tekst }` med tekstene fra Boundaries -- tekstene ligger i kjernen, så de kan testes ordrett.
- [x] `lib/store/index.ts` -- `slettOppgave(id)` via `redigerbart()` og `utenOppgaver`. Den lukker snackbaren for samme id og fjerner id-en fra `avhukes`, og gir `false` ved ukjent id, sperret skriving og før innlasting.
- [x] `components/bekreftelsesdialog.tsx` -- `Slettedialog({ åpen, tittel, tekst, vedSlett, vedLukk })`: `showModal` når `åpen` blir true, fokus på *Avbryt*, `close` når den blir false, `onClose` → `vedLukk` (dekker Esc), `aria-labelledby` og `aria-describedby`. Fokus tilbake til opphavsknappen ved *Avbryt*/Esc.
- [x] `components/oppgavedetalj.tsx`, `components/oppgaver.tsx` -- *Slett* ved *Fullfør*, dialogen og `slettFraDetalj`: lukk detaljen først, så `slettOppgave` (som `fullførFraDetalj`).
- [x] `components/arkivliste.tsx`, `components/arkivrad.tsx` -- *Slett nå* i menyen, én dialog i lista med valgt id (lukkes hvis id-en ikke lenger finnes), «Slettet» i live-regionen og fokus som etter *Gjenopprett*.
- [x] `tests/kjerne/oppgave.test.ts`, `tests/lib/butikk.test.ts` -- radene i matrisen som gjelder kjernen og butikken, og at tekstene for 0 og n økter står ordrett i EXPERIENCE.md.
- [x] `tests/e2e/sletting.spec.ts` -- slett fra detaljen (mobil og PC), *Slett nå* fra Arkiv, teksten med økter, Avbryt/Esc med fokus tilbake, Esc lukker ikke detaljen, sperret skriving, menyen med to valg (↑/↓ rundt, Home/End) og axe med åpen dialog i lys og mørk modus.

**Acceptance Criteria:**
- Given en oppgave med økter i dokumentet, when den slettes, then er alle økter med samme `oppgaveId` borte etter omlasting, og andre økter står igjen.
- Given at dialogen er åpen, when studenten trykker Tab gjentatte ganger, then blir fokus inne i dialogen.

## Design Notes

Den nye dialogkomponenten brukes foreløpig bare her. Den er laget slik at 6.2 («Slette økta?») og 5.5 kan bruke den uten endringer. De to eldre dialogene får stå, så diffen holder seg innenfor spor A.

## Implementation Notes

- `kjerne/oppgave.ts`: `antallØkter`, `SLETT_OPPGAVE` (`tittel`, `utenØkter`) og `slettebekreftelse(n)`. En Vitest sjekker at «Er du sikker? Oppgaven kan ikke gjenopprettes.» og «Oppgaven og n økter slettes. Det kan ikke angres.» står ordrett i EXPERIENCE.md.
- `Slettedialog` (`components/bekreftelsesdialog.tsx`) husker elementet som hadde fokus da `åpen` ble true (opphavsknappen). *Slett* lukker dialogen, gir fokus til opphavet og kjører så `vedSlett`, som kan flytte fokus videre; ved sperret skriving blir fokus stående på knappen. Avbryt/Esc gir fokus til opphavet i `onClose`. Chrome lar Tab gå ut av en modal `<dialog>` til adresselinjen, så dialogen har en egen Tab/Shift+Tab-runde mellom knappene.
- `FARE` eksporteres nå fra `components/oppgaveskjema.tsx` (som `PRIMÆR`/`SEKUNDÆR`), og dialogen bruker den. `feilside.tsx` og `innstillinger.tsx` er urørt.
- `Oppgaver`: `slettFraDetalj` husker id-en i `slettet`, så `ukjent`-effekten ikke kaller `router.replace("/")` i tillegg til `lukkDetalj` (ellers `router.back()` + `replace` i samme øyeblikk).
- `Arkivliste`: én dialog med `valgt`; `åpen` er `valgt` finnes blant radene, så dialogen lukkes når raden forsvinner. Live-regionen er gjort generell (`annonser(tekst)`), og naboberegningen deles med *Gjenopprett*.
- `tests/e2e/arkiv.spec.ts`: menyen har nå to valg, så telling og piltast-testen er oppdatert.
- Etter gjennomgangen: `loggNavigasjoner` i `tests/e2e/sletting.spec.ts` registrerer `back`, `pushState` og adresseendrende `replaceState`; sletting fra detaljen gir nøyaktig én navigering (`back` fra kort, `replace` ved direkte lenke). `slettet`-vakten i `Oppgaver` endrer ikke utfallet i dag, fordi Next kjører `replace` etter `back()`, men den står som sikring.

## Spec Change Log

## Review Triage Log

| # | Kilde | Funn | Verdikt | Evidens / rute |
|---|---|---|---|---|
| 1 | gap | `slettet`-vakten i `Oppgaver` er ikke testet: uten den er testene grønne selv om `replace` og `back()` begge kjører | medium | Forhåndsverifisert → patch (test). Testen logger nå navigasjonene og sjekker `history.length`, men vakten kan ikke festes: Next kjører `replace("/")` etter at `back()` er ferdig, og da er kallet uten virkning. Vakten beholdes som sikring |
| 2 | blind | Sletting fra detalj åpnet med direkte adresse (`router.replace`-veien) er ikke testet | low | Vanlig etter omlasting på detaljen; testen er et direkte tillegg → patch (test) |
| 3 | blind | JSDoc på `SLETT_OPPGAVE` sier «ordrett fra EXPERIENCE.md», men entall «1 økt» står ikke der | low | Direkte kommentarrettelse → patch |
| 4 | edge+blind | Forsvinner Arkiv-raden mens dialogen er åpen, er menyknappen borte og fokus faller til `body` | low | Krever annen fane eller timetakt i samme øyeblikk; fiksen er en ny vakt/prop. Samme vurdering som 2.3 #7 → avvist |
| 5 | blind | Detaljen avmonteres med åpen dialog uten `close()`, så fokus faller til `body` | false | `Oppgaver`s fokuseffekt kjører når `detaljId` blir `null` og fokuserer skrivefeltet/knappen |
| 6 | blind | Dialogen navngir ikke oppgaven som slettes | low | Tekstene er fastsatt ordrett i EXPERIENCE.md; i Arkiv har skjermleseren nettopp lest «Mer for <oppgave>» → avvist |
| 7 | blind | «Slett» er hardkodet, så gjenbruk i 5.5/6.2 er begrenset | false | Både 5.5 og 6.2 bekrefter sletting med *Slett* |
| 8 | blind | Dialogen importerer knappestiler fra skjemamodulen | low | Kobling uten konkret skade nå → avvist |
| 9 | blind | `slettet`-ref kan bli stående hvis `back()` lander på en adresse med samme `?oppgave=` | false | `åpnetFraListe` settes bare fra kort i lista, så forrige historikkinnslag er lista |
| 10 | blind | `slettFraDetalj` sjekker `skrivingSperret` i tillegg til butikken | false | Samme mønster som `fullførFraDetalj`; nødvendig for at detaljen ikke lukkes når ingenting slettes |
| 11 | blind | «Ellers forrige»-grenen ved sletting i Arkiv er ikke testet | false | `naboer`/`fokuserNabo` deles med *Gjenopprett*, testet i `arkiv.spec.ts` («gjenopprett nederste rad») |
| 12 | blind | Fokusfelletesten sjekker at fokus blir i dialogen, ikke selve rundgangen | low | Akseptansekriteriet er nettopp at fokus blir i dialogen → avvist |
| 13 | blind | Ingen komponenttest for `Slettedialog` | low | Oppførselen dekkes av e2e i detalj og Arkiv → avvist |
| 14 | blind | `slettOppgave` rydder bare `snackbar` og `avhukes` i `visning` | false | De andre feltene (`filter`, `utkast`, `åpnetFraListe`) har ingen oppgave-id |
| 15 | blind | Endringen i `epic-2-context.md` hører ikke til 2.4 | false | Konteksten ble oppdatert med vilje i planleggingen, fordi EXPERIENCE.md var nyere |
| 16 | blind | Specen mangler i diffen | false | Utelatt med vilje; specen er påstandsfila |
| 17 | blind | `role="alertdialog"` bør vurderes | low | De andre dialogene i appen bruker `dialog`; designvalg uten brudd → avvist |
| 18 | gap | Teksttesten mot EXPERIENCE.md ser ut som dekning | false | Ordlyden er festet av enhetstesten og `toHaveAccessibleDescription` i e2e |

## Verification

**Commands:**
- `npm test` -- expected: alle grønne
- `npm run lint`, `npm run typecheck`, `npm run build` -- expected: ingen feil
- `npx playwright test --workers=1` -- expected: alle grønne (lukk Chrome først; trenger 4–5 GB ledig minne)
