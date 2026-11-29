# Story 3.4: Personvern og data

## 2026-11-29 kl. 15:03 — Lena Grafstrøm

### Oppgave
Bygge story 3.4 «Personvern og data» (spor B) med `bmad-build`: én side der studenten kan endre KI-valget, se samtykkestatus, slå av notater til KI og lese hva som sendes.

### Plan
- Spec: [spec-3-4-personvern-og-data.md](../../docs/stories/spec-3-4-personvern-og-data.md). Epic 3-konteksten ble brukt som den var (bare uvedkommende endringer i EXPERIENCE.md siden).
- Beslutninger (Lena): samtykkestatus «Godkjent/Avslått d.m.åååå (tekst vN)», med «– teksten er endret siden» ved «ja» til en annen versjon (1A); samtykketeksten vises som kort over bryterne når KI slås på etter «nei» (2A); specen holdt samlet (~2 300 tokens).
- Bygget direkte i hovedsesjonen, deretter tre gjennomgangsagenter (Blind Hunter, Edge Case Hunter, Verification Gap).

### Resultat
- Commit `f870abd`: ny side `/personvern` (`components/personvern.tsx`), gjenbrukbar `Bryter` (`components/bryter.tsx`, også til 3.5), `DemoAdvarsel`/`Samtykketekst`/`Svarknapper` trukket ut av oppsettet til `components/samtykke.tsx`, `samtykkestatus` i `kjerne/samtykke.ts`, `settSendAldriNotater` i butikken, «Personvern og data» med låsikon i sidemenyen og en lenke i Innstillinger.
- Gjennomgang: 14 funn, 5 rettet (viktigst: *Nei* på kortet lagrer nå «nei», også etter en eldre «ja»; axe med kortet åpent i mørk modus; plass til åtte rader i PC-gridet til 3.6/3.7), 9 avvist med begrunnelse i specens Review Triage Log. Ingenting utsatt.
- Den nye testen for *Nei* etter eldre «ja» feiler uten rettelsen (sjekket).
- Verifisert: Vitest 583/583, lint, typecheck, build, Playwright 421 bestått / 29 hoppet over / 0 feilet.
- Sprint-status: `3-4-personvern-og-data: review`.

### Åpne punkter
- Abhira går gjennom story 3.4 før den settes til `done`.
- Story 3.6 (Slett alle data) og 3.7 (Eksporter/Importer) legges inn i venstre kolonne i `components/personvern.tsx` (gridet har plass).
