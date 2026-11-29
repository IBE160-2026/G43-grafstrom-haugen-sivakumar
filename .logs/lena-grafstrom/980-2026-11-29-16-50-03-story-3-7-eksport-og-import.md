# Story 3.7 (Bør): Eksportere og importere data

## 2026-11-29 kl. 16:50 — Lena Grafstrøm

### Oppgave
Bygge story 3.7 (spor B) med `bmad-build`: *Eksporter* og *Importer* i Personvern og data, så studenten kan flytte dataene sine til en annen PC (Flyt 7).

### Plan
- Spec: [spec-3-7-eksportere-og-importere-data.md](../../docs/stories/spec-3-7-eksportere-og-importere-data.md). Beslutninger (Lena): «Importen er fullført.» øverst på steg 1 i oppsettet med navnet utfylt (1A); eksportadvarselen i en dialog med *Avbryt* / *Eksporter* (2A); specen holdt samlet.
- Bygget direkte i hovedsesjonen, deretter tre gjennomgangsagenter (Blind Hunter, Edge Case Hunter, Verification Gap).

### Resultat
- Commit `cc0d78e`: `kjerne/import.ts` (`importert` via `migrer`, nullstiller samtykke og ventende kall), `importer`/`lukkImportmelding` og `visning.importert` i butikken, `lib/nedlasting.ts` (felles med feilsiden), `bekreftStil` i `Slettedialog`, ny `components/eksport-import.tsx`, meldingen på steg 1 i `components/oppstart.tsx`, nye tester (`tests/kjerne/import.test.ts`, `tests/e2e/eksport-import.spec.ts` med Flyt 7 i to nettleserkontekster).
- Gjennomgang: 19 funn, 9 rettet (viktigst: fila leses først etter *Importer*, og «Importen er fullført.» vises bare når lagringen lyktes), 1 utsatt til `deferred-work.md` (KI-kall i gang ved import, avgjøres i 4.4), resten avvist med begrunnelse i specens Review Triage Log. Testen for *Hopp over* feiler uten rettelsen (sjekket).
- Verifisert: Vitest 610/610, lint, typecheck, build, Playwright 491 bestått / 29 hoppet over; 2 feilet på en utdatert sjekk i `personvern.spec.ts` (Eksporter/Importer skulle ikke finnes), som ble oppdatert og er grønn (34/34).
- Sprint-status: `3-7-bør-eksportere-og-importere-data: review`. Alle spor B-stories er nå bygget.

### Åpne punkter
- Abhira går gjennom story 3.7 før den settes til `done`.
