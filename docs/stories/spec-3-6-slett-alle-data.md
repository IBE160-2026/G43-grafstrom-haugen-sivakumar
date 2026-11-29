---
title: 'Story 3.6: Slett alle data'
type: 'feature'
created: '2026-11-29'
status: 'done'
baseline_commit: 'acea6ec34f577ea9cddb7c6d58b59d55b6aaf0df'
route: 'dispatch'
story_key: '3-6-slett-alle-data'
review_loop_iteration: 0
context:
  - '{project-root}/docs/stories/epic-3-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Studenten kan bare slette alt fra feilsiden, når dataene ikke kan leses. Hun har ingen vei til å fjerne alt appen har lagret på en maskin hun slutter å bruke.

**Approach:** Knappen «Slett alle data» i Personvern og data åpner dialogen «Slette alle data?». Feilsiden og Personvern og data bruker samme knapp, samme dialog og samme butikkommando `slettAlleData`.

## Boundaries & Constraints

**Always:** FR-40, UX-DR17/UX-DR20, AD-3 (bare `lib/storage/` rører localStorage; sletting går gjennom adapteren og butikken) og AD-15 (uten samtykke sender `AppTilstand` til `/oppstart`). Knappen bruker `PERSONVERN_VALG.slettAlleData` og står i venstre kolonne i Personvern og data etter Lagring og før lenken til personvernerklæringen, i varselfarge (`button-danger`, som `btn dan` i mockupen). Dialogen bruker `SLETT_ALLE_DATA_DIALOG` ordrett (tittel, tekst, *Avbryt*, *Slett alt*). *Avbryt* har standardfokus, Esc betyr *Avbryt*, fokus går tilbake til knappen, og Tab blir i dialogen. Dialogen gjenbruker `Slettedialog` fra 2.4, utvidet med teksten på bekreftknappen (standard «Slett», så 2.4 er uendret). *Slett alt* sletter alt i nettleseren: oppgaver, hendelser, økter, fornavn, prosjekter, innstillinger, tema og samtykke. Appen starter på `/oppstart`. Det som bare ligger i minnet, forsvinner også: et ulagret utkast, snackbaren, filteret og `avhukes` (visningen settes tilbake til start). Feilsiden bruker den samme komponenten med sin sekundære knappestil og beholder dagens oppførsel og tester. Alle tekster kommer fra `kjerne/tekster.ts`, som ikke endres.

**Never:** Ingen Eksporter/Importer (3.7). Ingen egen sletting av enkeltfelt. Ingen ny rute eller skjemaendring. Ingen sletting når skriving er sperret (dagens `slettAlleData` gjør ingenting da; banneret forklarer).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Avbryt | Personvern og data → «Slett alle data» → *Avbryt* (eller Esc) | Ingenting endres; fokus på knappen | N/A |
| Slett alt | Data med oppgaver, navn, tema «rosa», KI «ja» → *Slett alt* | Lageret har et nytt tomt dokument (`samtykke: null`, standard innstillinger); `/oppstart` steg 1; tema blått | N/A |
| Ulagret utkast | Ny-skjema med tekst (ikke lagret) → Personvern og data → *Slett alt* → gjennom oppsettet → Ny | Skjemaet er tomt | N/A |
| Snackbar | Avhuket rett før → *Slett alt* | Ingen snackbar etter oppsettet | N/A |
| Feilsiden | Uleselige data → «Slett alle data» → *Slett alt* | Som i dag: `/oppstart`, nytt dokument | N/A |
| Slettingen feiler | `removeItem` kaster | Ingenting endres; dialogen lukkes | Lagringsbanneret vises |
| Sperret skriving | `skrivingSperret` → *Slett alt* | Ingenting endres; fokus på knappen | Banneret forklarer |

</frozen-after-approval>

## Code Map

- `lib/store/index.ts:217` -- `slettAlleData()`: gjør ingenting ved sperret skriving, setter `lagringFeilet` når `lagring.slettAlt()` feiler, ellers `status: "klar"`, `nyttDokument()`, `rå: null`. Legg tilbakestilling av `visning` her (startverdien står inline på linje ~197; trekk den ut til en konstant og gi alltid et nytt objekt)
- `components/bekreftelsesdialog.tsx` -- `Slettedialog` (2.4): native `<dialog>`, *Avbryt* standardfokus, egen Tab-runde, fokus til opphavet. Bekreftknappen er hardkodet «Slett» (linje ~105); legg en valgfri prop for teksten
- `components/feilside.tsx` -- egen `<dialog>` med `SLETT_ALLE_DATA_DIALOG` og knappen i `SEKUNDÆR`; bytt til den felles komponenten
- `components/personvern.tsx` -- venstre kolonne har plass (`lg:grid-rows-[repeat(8,auto)_1fr]`, `VENSTRE`); knappen mellom Lagring og lenken
- `components/oppgaveskjema.tsx` -- `PRIMÆR`, `SEKUNDÆR`, `FARE`
- `kjerne/tekster.ts` -- `SLETT_ALLE_DATA_DIALOG`, `PERSONVERN_VALG.slettAlleData`, `FEILSIDE.knapper.slettAlleData`. Ikke endre
- `components/app-tilstand.tsx` -- omdirigerer til `/oppstart` når `samtykke === null`; ingen endring
- `tests/e2e/lagring.spec.ts:86`, `:177`, `tests/e2e/tema.spec.ts:120` -- feilsidens dialog og knappestil; skal fortsatt være grønne
- `tests/e2e/personvern.spec.ts:68` -- sjekker i dag at «Slett alle data» ikke finnes; oppdater

## Tasks & Acceptance

**Execution:**
- [x] `lib/store/index.ts`, `tests/lib/butikk.test.ts` -- `slettAlleData` setter også `visning` tilbake til start; Vitest
- [x] `components/bekreftelsesdialog.tsx` -- valgfri tekst på bekreftknappen (standard «Slett»)
- [x] `components/slett-alle-data.tsx` -- knapp + `Slettedialog` med `SLETT_ALLE_DATA_DIALOG`, knappetekst og -stil som props
- [x] `components/feilside.tsx`, `components/personvern.tsx` -- bruk komponenten
- [x] `tests/e2e/slett-alle-data.spec.ts` -- matrisen på mobil og PC, axe med dialogen åpen i lys og mørk modus; oppdater `personvern.spec.ts`

**Acceptance Criteria:**
- Given feilsiden og Personvern og data, when «Slett alle data» brukes, then kaller begge samme komponent og samme `slettAlleData`
- Given 2.4-dialogene, when de åpnes, then heter bekreftknappen fortsatt «Slett»

## Implementation Notes

- Implementert direkte i hovedsesjonen.
- `lib/store/index.ts`: `startvisning()` gir startverdien for `visning` (brukt ved oppstart og i `slettAlleData`). `slettAlleData` setter `visning: startvisning()` sammen med det nye dokumentet; ved sperret skriving eller feilet sletting endres ingenting.
- `components/bekreftelsesdialog.tsx`: `Slettedialog` har `bekreft` (standard «Slett»), så 2.4 er uendret.
- `components/slett-alle-data.tsx` (ny): `SlettAlleData({ tekst, className })` er knappen og `Slettedialog` med `SLETT_ALLE_DATA_DIALOG`; *Slett alt* kaller `slettAlleData`, og `AppTilstand` sender til `/oppstart`.
- `components/feilside.tsx`: den egne `<dialog>` er byttet ut med `SlettAlleData` med `SEKUNDÆR`; dialogen har nå også `aria-describedby`, egen Tab-runde og fokus tilbake til knappen. Testene i `lagring.spec.ts` og `tema.spec.ts` er uendret og grønne.
- `components/personvern.tsx`: knappen i `FARE` og full bredde i venstre kolonne mellom Lagring og lenken, med plass til Eksporter/Importer (3.7) over.
- E2e for utkast og snackbar navigerer i appen uten ny lasting (ny lasting tømmer minnet uansett); begge feiler uten `visning: startvisning()` (sjekket).
- Etter gjennomgangen: Vitest for at visningen står når slettingen feiler; e2e for feilsidens knappestil og Esc/fokus; kommentarer ryddet.

## Spec Change Log

## Review Triage Log

| # | Kilde | Funn | Verdikt | Evidens / rute |
|---|---|---|---|---|
| 1 | gap | Ingen test for at visningen står når slettingen feiler | medium | Flyttes nullstillingen før `slettAlt()`, går et ulagret utkast tapt uten at noe er slettet → patch: Vitest «sletting som feiler: visningen står» |
| 2 | gap | Feilsidens knappestil sjekkes bare med `border-radius`, som `FARE` deler | low | Bytte til `FARE` ville passert → patch: e2e sjekker `border-border-input` og ikke `bg-warn` |
| 3 | blind | Esc/fokus tilbake på feilsiden er ikke testet etter byttet til `Slettedialog` | low | Direkte tillegg → patch: e2e med Esc, fokus og uendret lager |
| 4 | blind+gap | Dobbel JSDoc-linje i `feilside.tsx` | low | Direkte sletting → patch |
| 5 | blind | Kommentaren i `slettAlleData` nevner bare utkast, snackbar og filter | low | `startvisning()` nullstiller hele visningen → patch: «hele visningen» |
| 6 | blind+gap | Utdatert kommentar «(5.3, 3.7, 3.6)» i `personvern.spec.ts` | low | Direkte retting → patch |
| 7 | edge | En annen fane beholder utkast og snackbar etter *Slett alt* | low | Den andre fanen laster det nye dokumentet og sendes til oppsettet; bare et ulagret utkast i minnet der står. Krever to faner samtidig; retting krever ny gren i `lastPåNytt` → avvist |
| 8 | edge | Lokal skjemastate kan bevare gammel tekst | false | Ny-skjemaet leser utkastet fra butikken; Endre avmonteres ved omdirigeringen til `/oppstart` |
| 9 | blind | Avhukingstimere som starter før slettingen, fyrer etterpå | false | `fullfør` på en id som ikke finnes gir `false` og endrer ingenting; kortet er alt borte |
| 10 | blind | Standardteksten «Slett» i 2.4 er ikke testet | false | `sletting.spec.ts:141` finner knappen med `exact: true` |
| 11 | blind | Tab-runden er ikke testet i 3.6 | false | Samme `Slettedialog`, testet i `sletting.spec.ts` («fokusfelle») |
| 12 | blind | Testen for sperret skriving sjekker ikke at `removeItem` ikke kalles | low | Vitest dekker at `slettAlleData` returnerer før lageret; e2e sjekker URL, fokus og banner → avvist |
| 13 | blind | `personvern.tsx` importerer `FARE` fra `oppgaveskjema` | low | Samme mønster som 2.4 og 3.4; ingen konkret skade → avvist |
| 14 | blind | Knappen er full bredde | false | Mockupen har `.btn` som `display:block` i en kolonne (full bredde) |
| 15 | blind+gap | Specen sier `in-review`, sprint-status `in-progress` | false | Gruppas flyt: settes til `review` ved presentasjon |

## Verification

**Commands:**
- `npm test` -- expected: alle grønne
- `npm run lint`, `npm run typecheck`, `npm run build` -- expected: ingen feil
- `npx playwright test --workers=1` -- expected: alle grønne (lukk Chrome først)
