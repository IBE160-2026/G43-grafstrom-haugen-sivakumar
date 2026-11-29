---
title: 'Story 3.7 (Bør): Eksportere og importere data'
type: 'feature'
created: '2026-11-29'
status: 'done'
baseline_commit: '468ab03fce98652385a722e946e1b76481ad1773'
route: 'dispatch'
story_key: '3-7-bør-eksportere-og-importere-data'
review_loop_iteration: 0
context:
  - '{project-root}/docs/stories/epic-3-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Studenten kan ikke flytte dataene sine til en annen PC. Bytter hun maskin, må hun begynne på nytt.

**Approach:** *Eksporter* og *Importer* i Personvern og data. Eksport lagrer hele dokumentet som fil etter en advarsel. Import leser en fil gjennom samme `migrer` som lagringen, og erstatter alt bare når hele fila er gyldig. Samtykket følger ikke med, så KI-valget besvares på nytt i oppsettet.

## Boundaries & Constraints

**Always:** FR-43, AD-3 (import går samme vei som lesing: rå JSON → `migrer(rå)` → validert dokument; `for-ny` eller `ugyldig` endrer ingenting), AD-12 (bare `kiErPå` avgjør KI), AD-15 (uten samtykke sender `AppTilstand` til `/oppstart`) og UX-DR17. Tekstene er `EKSPORT_ADVARSEL.tekst`, `IMPORT_DIALOG` (tittel, tekst, *Avbryt* / *Importer*, `suksess`, `feil`) og `PERSONVERN_VALG.eksporter`/`importer` ordrett fra `kjerne/tekster.ts`, som ikke endres. Knappene *Eksporter* og *Importer* er like store, sekundære og side om side, over «Slett alle data» i venstre kolonne (mockupen `duo`). Eksportfila er hele dokumentet som JSON, `duenext-data.json` (samme navn og nedlasting som feilsiden). *Importer* åpner filvelgeren (`.json`); når en fil er valgt, vises dialogen «Importere data?» (*Avbryt* har standardfokus, *Importer* er primær, Esc = *Avbryt*). Etter *Importer* leses fila og kjøres gjennom en ren kjernefunksjon som gir det nye dokumentet med `samtykke: null` og `ventendeKall: null` på alle oppgaver, eller feil. Ved suksess erstattes dokumentet, visningen settes tilbake (som etter «Slett alle data»), og ingen KI-kall startes. Ved feil (ikke JSON, ugyldig, nyere versjon, tom eller uleselig fil) endres ingenting, og «Fila kunne ikke leses. Ingen data er endret.» vises i en live-region på siden. Sperret skriving: importen endrer ingenting; banneret forklarer.


**Meldingen etter import (besluttet av Lena 2026-11-29):** «Importen er fullført.» står øverst på steg 1 i oppsettet, som en nøytral statuslinje (`role="status"`) over «Hei! Hva heter du?», med navnet fra fila ferdig utfylt. Meldingen ligger i `visning` (lagres ikke) og forsvinner når hun går videre fra steg 1.

**Eksportadvarselen (besluttet av Lena 2026-11-29):** *Eksporter* åpner en dialog med `EKSPORT_ADVARSEL.tekst` og knappene *Avbryt* / *Eksporter* (primær), samme dialogmønster som import og sletting (*Avbryt* standardfokus, Esc = *Avbryt*, fokus tilbake). Fila lagres først etter *Eksporter* i dialogen.

**Never:** Ingen sammenslåing med eksisterende data (import erstatter alt). Ingen skjemaendring eller ny `schemaVersion`. Ingen eksport av samtykke-spesifikk logikk utover at fila er hele dokumentet. Ingen «Send hendelsestitler til KI» (5.3).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Eksport | *Eksporter* | Advarselen vises før fila lagres; fila er `duenext-data.json` med hele dokumentet | N/A |
| Import gyldig | Fil fra en annen PC (oppgaver, navn, tema, samtykke «ja», ventende kall) → *Importer* | Dokumentet erstattet; `samtykke: null`, alle `ventendeKall: null`; `/oppstart` med navnet fra fila; «Importen er fullført.» vises | N/A |
| Avbryt | Fil valgt → *Avbryt* eller Esc | Ingenting endres; fokus på *Importer* | N/A |
| Ugyldig fil | Ikke JSON / feil form / tom | Ingenting endres | «Fila kunne ikke leses. Ingen data er endret.» |
| Nyere versjon | `schemaVersion` høyere enn appens | Ingenting endres | Samme feilmelding |
| Eldre versjon | `schemaVersion` som kan migreres | Migreres og importeres | N/A |
| Ulagret utkast | Utkast i minnet → import | Utkast, snackbar og filter borte | N/A |
| Sperret skriving | `skrivingSperret` → import | Ingenting endres | Banneret forklarer |
| Flyt 7 | Eksport i A → import i B → «Slett alle data» i A | B har dataene; A starter på oppsettet uten spor | N/A |

</frozen-after-approval>

## Code Map

- `kjerne/migrering.ts` -- `migrer(rå)` gir `ok` (med `dokument`), `for-ny` eller `ugyldig`; kaster aldri. Ny ren `importert(rå)` (f.eks. i `kjerne/import.ts`) bygger på den og nullstiller `samtykke` og `ventendeKall`
- `lib/store/index.ts` -- `slettAlleData` og `startvisning()` (3.6) er mønsteret; legg `importer(rå): "ok" | "feil" | "sperret"` som setter dokumentet (abonnementet skriver det) og `visning: startvisning()` (+ meldingen etter import)
- `components/feilside.tsx` -- `lastNed(rå)` og `FILNAVN`; flytt til en felles hjelper og bruk den til eksport også
- `components/bekreftelsesdialog.tsx` -- `Slettedialog` har *Avbryt*-fokus, Esc, Tab-runde og fokus tilbake, men bekreftknappen er `FARE`. Import og eksport trenger primær bekreftknapp: legg en valgfri stil-prop (standard `FARE`)
- `components/personvern.tsx` -- plass i venstre kolonne over `SlettAlleData` (kommentaren «Eksporter / Importer kommer her med 3.7»); live-regionen for feil
- `components/oppstart.tsx` -- steg 1 `Fornavn` leser `profil.fornavn` fra butikken ved montering
- `components/app-tilstand.tsx` -- omdirigering; ingen endring
- `kjerne/tekster.ts` -- `EKSPORT_ADVARSEL`, `IMPORT_DIALOG`, `PERSONVERN_VALG`. Ikke endre
- `tests/e2e/slett-alle-data.spec.ts`, `tests/e2e/lagring.spec.ts` (nedlasting med `waitForEvent("download")`) -- mønstre

## Tasks & Acceptance

**Execution:**
- [x] `kjerne/import.ts`, `tests/kjerne/import.test.ts` -- `importert(rå)`; Vitest for gyldig, ugyldig, tom, nyere, eldre (med testmigrering) og nullstilling av samtykke/ventende kall
- [x] `lib/store/index.ts`, `tests/lib/butikk.test.ts` -- `importer(rå)`; Vitest for ok, feil (ingenting endret), sperret og visning
- [x] `lib/nedlasting.ts` -- felles nedlasting; `components/feilside.tsx` bruker den
- [x] `components/bekreftelsesdialog.tsx` -- valgfri stil på bekreftknappen
- [x] `components/eksport-import.tsx`, `components/personvern.tsx` -- knappene, filvelgeren, dialogene og feilmeldingen
- [x] `components/oppstart.tsx` -- meldingen «Importen er fullført.» på steg 1
- [x] `tests/e2e/eksport-import.spec.ts` -- matrisen og Flyt 7 med to nettleserkontekster (eksport, import, Slett alle data), axe med dialogene åpne

**Acceptance Criteria:**
- Given en eksportert fil, when den importeres i en tom nettleser, then er dokumentet likt det eksporterte bortsett fra `samtykke` og `ventendeKall`
- Given en ugyldig fil, when importen feiler, then er lageret byte for byte uendret

## Implementation Notes

- Implementert direkte i hovedsesjonen.
- `kjerne/import.ts` (ny): `importert(rå, valg?)` kaller `migrer(rå, valg)` og gir dokumentet med `samtykke: null` og `ventendeKall: null`, eller `null`. `valg` sendes videre til `migrer`, så eldre versjoner kan testes med en falsk migreringskjede.
- `lib/store/index.ts`: `importer(rå)` gir `"sperret"` ved sperret skriving, `"feil"` før innlasting eller når fila ikke kan brukes (ingenting endres), ellers `"ok"`: nytt dokument (abonnementet skriver det) og `visning: { ...startvisning(), importert: true }`. `lukkImportmelding()` fjerner meldingen. `visning.importert` er nytt felt (lagres ikke).
- `lib/nedlasting.ts` (ny): `lastNed` og `FILNAVN` flyttet fra feilsiden; brukes av feilsiden og eksporten.
- `components/bekreftelsesdialog.tsx`: `bekreftStil` (standard `FARE`); eksport og import bruker `PRIMÆR`.
- `components/eksport-import.tsx` (ny): to `SEKUNDÆR`-knapper i et rutenett med to kolonner, skjult filvelger (`.json`), to `Slettedialog` (eksport: tittel og bekreftknapp «Eksporter», tekst `EKSPORT_ADVARSEL`; import: `IMPORT_DIALOG`). Den valgte `File` lagres, og `text()` kjøres først etter *Importer*; uleselig fil gir feilmeldingen. Fokus settes på *Importer* før dialogen åpnes, så den får fokus tilbake. Feilmeldingen (`role="status"`, `text-warn`) tømmes og settes på nytt for hver feil. Eksportfila er dokumentet med `JSON.stringify(…, null, 2)`.
- Eksportdialogen har ingen fastsatt tittel i `kjerne/tekster.ts`; den bruker `PERSONVERN_VALG.eksporter` («Eksporter»), siden tekstene ikke kan endres her.
- `components/personvern.tsx`: `EksportImport` og `SlettAlleData` i samme kolonneelement.
- `components/oppstart.tsx`: steg 1 viser «Importen er fullført.» i en nøytral statuslinje når `visning.importert`; teksten settes 50 ms etter montering, så den leses opp. *Fortsett* og *Hopp over* kaller `lukkImportmelding`.
- `tests/e2e/eksport-import.spec.ts`: Flyt 7 bruker en ny nettleserkontekst for «ny PC» (uten samtykkefiksturen).
- Full Playwright: 491 bestått, 2 feilet (utdatert sjekk i `personvern.spec.ts` om at Eksporter/Importer ikke finnes) → testen oppdatert og grønn.
- Etter gjennomgangen: fila leses først etter *Importer*; «Importen er fullført.» bare når lagringen lyktes; eksport tømmer feilmeldingen; flere tester (nullstilling av hele visningen, *Hopp over*, to feil på rad, Flyt 7 mot eksporten).

## Spec Change Log

## Review Triage Log

| # | Kilde | Funn | Verdikt | Evidens / rute |
|---|---|---|---|---|
| 1 | blind+edge | «Importen er fullført.» vises selv om skrivingen etter import feiler | medium | Abonnementet skriver synkront og setter `lagringFeilet`; meldingen ville lovet noe som ikke er lagret → patch: `importert: true` bare når `lagringFeilet` er usann; Vitest |
| 2 | edge | Fila leses når den velges, ikke etter *Importer* som specen sier | medium | Avvik fra Boundaries → patch: `File` lagres, `text()` kjøres etter *Importer*; uleselig fil gir feilmeldingen etter dialogen |
| 3 | gap | Importtesten sjekker ikke at filter, snackbar og `avhukes` nullstilles | medium | `toMatchObject` med to felt → patch: Vitest setter alle og bruker `toEqual` |
| 4 | gap | *Hopp over* etter import er ikke testet | low | → patch: e2e med `goBack`; feiler uten rettelsen (sjekket, etter å ha ventet ut 50 ms-forsinkelsen) |
| 5 | gap+blind | Bare én mislykket import per test | low | → patch: e2e med to på rad |
| 6 | blind | Feilmeldingen står igjen etter eksport | low | → patch: eksport tømmer meldingen; e2e |
| 7 | blind | Flyt 7 sammenligner ikke det importerte med eksporten (AK 1), og den nye konteksten lukkes ikke ved feil | low | → patch: sammenligning og `try/finally` |
| 8 | blind | Sperret-testen i Vitest sjekker ikke at ingenting skrives | low | → patch: `skrivinger` er tom |
| 9 | blind | KI-kall som alt er i gang for det gamle dokumentet, stoppes ikke ved import | maybe-false | Ingen KI-kall finnes ennå (Epic 4); id-er kan kollidere mellom PC-er → defer (4.4) |
| 10 | blind+edge | Meldingen forsvinner bare via *Fortsett*/*Hopp over*, ikke via lenken til erklæringen | low | Å komme tilbake til steg 1 fra erklæringen og se meldingen igjen er ufarlig; avmonteringseffekt ville tømt den under StrictMode → avvist |
| 11 | blind | `Slettedialog`/`vedSlett` brukes for eksport og import | low | Kosmetisk navn; endring rører 2.4 og 3.6 → avvist |
| 12 | blind | 50 ms-forsinkelsen er skrevet to steder | low | Samme mønster som snackbar og arkiv; ingen skade → avvist |
| 13 | blind+edge | Ingen størrelsesgrense på fila | low | Brukeren velger selv fila; ny vakt er mer enn direkte retting → avvist |
| 14 | edge | Gammel feiltimer kan fyre under dialogen for en gyldig fil | false | Krever et nytt filvalg innen 50 ms; filvelgeren gjør det umulig |
| 15 | edge | Ingen tilbakemelding i siden ved `"sperret"` | low | Specen sier at banneret forklarer → avvist |
| 16 | blind | Eldre versjon og uleselig fil har ikke e2e | low | Vitest dekker eldre versjon (ingen migrering finnes ennå); uleselig fil går samme vei som ugyldig → avvist |
| 17 | blind | Beslutningene står i frosset blokk uten Spec Change Log | false | De kom fra Open Questions før godkjenning, som arbeidsflyten krever; Change Log gjelder senere endringer |
| 18 | blind | Manglende tom linje før **Never:** | low | Ren formatering → rettet |
| 19 | blind+gap | Specen sier `in-review`, sprint-status `in-progress` | false | Gruppas flyt: `review` ved presentasjon |

## Verification

**Commands:**
- `npm test` -- expected: alle grønne
- `npm run lint`, `npm run typecheck`, `npm run build` -- expected: ingen feil
- `npx playwright test --workers=1` -- expected: alle grønne (lukk Chrome først)
