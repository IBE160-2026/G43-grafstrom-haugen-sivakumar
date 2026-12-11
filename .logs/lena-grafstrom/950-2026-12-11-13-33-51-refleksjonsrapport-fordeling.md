# Refleksjonsrapport: fordeling

## 2026-12-11 kl. 13:33 — Lena Grafstrøm

### Oppgave
Lena ville vite hva som gjenstår etter 4.11, og ba om et utkast til avslutningen av 4.9. Så ville hun vite om Abhira har sendt forslag til refleksjonsrapporten, og ba om å fordele ✏️-avsnittene jevnt mellom de fire i gruppa. Fordelingen skulle inn i agendaen for gruppemøtet 11.12.

### Plan
- «Hva skal jeg gjøre»: fordelingen i `docs/epics.md`, sprint-status og `issues.md`.
- 4.9: `docs/brukertest/resultater-4-9.md`, `docs/stories/epic-4-retro-2026-12-10.md` (tiltak 19) og akseptansekriteriene i `epics.md`.
- Refleksjonsrapporten: Abhiras logg `.logs/abhira/939-2026-12-09-00-36-52-refleksjonsrapport.md` (selve utkastet ligger i Teams, ikke i repoet) og malen fra Canvas (`reflection-report-template (1).md` i Downloads).

### Resultat
- **Utkast til avslutning av 4.9** (bare i chatten): linje til sprint-status, to varianter for samtykkebeslutningen (A: dokumentere, B: rette før 15.12) og et avsnitt til refleksjonsrapporten. Agendaen foreslår det samme som variant A.
- **Fordeling av ✏️-avsnittene** etter poeng (antall spørsmål i malen):
  - Lena: brukertesten + 2.4 + 7.2
  - Abhira: 4.3 + 4.4
  - Sabrina: 5.1 + 5.3
  - Stine: 5.4 + 7.1
  - Alle: 7.4
- **Lagt inn under sak 5b** i `docs/moter/2026-12-11-gruppemote.md` på grenen `docs/agenda-5b-lena` (commit `e23032f`, PR #17). Bare 5b er endret, så det blir ikke konflikt med Abhiras endring i 1c på `docs/logger-abhira`.
- Malen har plass til tre medlemmer (seksjon 1 og 7.4), men gruppa er fire.

### Åpne punkter
- Gruppa avgjør fordelingen og fristen for ✏️-avsnittene (sak 5b), og Abhira sjekker at ✏️-lista er komplett.
- Lena skriver refleksjonen om brukertesten, bekrefter 2.4, skriver 7.2 og sin egen 7.4 (hvis fordelingen godtas).
- Etter møtet: sett 4.9 til `done` i sprint-status med valgt variant for samtykket, og lukk tiltak 19.

## 2026-12-11 kl. 15:48 — Lena Grafstrøm

### Oppgave
Gruppa valgte variant A for samtykket (sak 1b). Lena ba om å sette 4.9 til `done`.

### Plan
- Oppdatere `docs/stories/sprint-status.yaml` på grenen `status/4-9-done`.

### Resultat
- 4.9 satt til `done` med resultatene og variant A i statuslinja: samtykketeksten endres ikke før fristen, resultatet skrives ærlig i PRD-en og refleksjonsrapporten, bedre synlighet føres som v2.
- Epic 4 satt til `done`, fordi alle storyene 4.1–4.11 nå er done.
- Tiltak 19 (Avgjør 4.9 og samtykke-motmålet) satt til `done`.
- 6.7 og Epic 6 satt til `done` (5 av 5, målet nådd), tiltak 24 lukket.
- Dommen i retrospektivene for Epic 4 og 6 endret fra *rejected* til *accepted-with-open-items*, med gruppas beslutning lagt til under «Acceptance verdict».
- Grena `status/4-9-done` pushet og PR #19 laget.
- PRD-en: resultatet for samtykke-motmålet (3 av 5, ikke nådd, fra Abhiras resultater og T1–T5) og beslutningen (variant A) lagt inn under motmålet i «Suksesskriterier», `updated` satt til 2026-12-11. Abhiras eget PRD-utkast (statustabell, Å-7) ligger ukommittert på hennes PC og kan overlappe.

### Åpne punkter
- Variant A: skriv samtykkeresultatet inn i refleksjonsrapporten (PRD-en er gjort).

## 2026-12-11 kl. 16:58 — Lena Grafstrøm

### Oppgave
Lena ville vite hva som mangler i prosjektet, og skrive sine deler av refleksjonsrapporten (2.4 og 7.2 etter fordelingen fra møtet 11.12).

### Plan
- Rapporten ligger nå i `docs/rapport/refleksjonsrapport.md` (vedtak 5c). Fordelingen og fristen står i referatet `docs/moter/2026-12-11-gruppemote.md` (5b).
- Lenas svar skrevet inn; 7.2 laget som forslag fra repoet og justert av Lena.

### Resultat
- 2.4, spørsmål 1 (FR-58): alle var enige om at titler sendes som standard, låsen var gruppas tillegg, vi ville valgt det samme i dag.
- 2.4, spørsmål 2: gruppa er fornøyd med utvidelsen (hendelser, økter, Kalender), støttet med 5 av 5 i brukertesten for 6.7.
- 7.2: tekniske valg (avklare KI-tilgang før KI-delen, dele opp butikken tidlig), bruk av KI (grenser for omfang, se flere stories samtidig), samarbeid (fornøyde, jevnt arbeid, bare PR fra første dag). «Jevnere fordeling» strøket etter Lenas svar; 3.2 (Sabrina) nevner fortsatt skjev fordeling.
- Committet og pushet på grena `docs/rapport-lena`.
- 7.4 (Lena): skrevet ut fra Lenas egne ord (læring, VS Code som det vanskeligste, KI overraskende enkelt, Claude forklarte og forsto endringer, takknemlig for gruppa), om lag 145 ord. PR laget for grena.

### Åpne punkter
- Lørdag 12.12: gå gjennom 1c (Abhira).

## 2026-12-11 kl. 17:41 — Lena Grafstrøm

### Oppgave
Gå gjennom Abhiras 1c (PR #25: «Tilbake» med tekst, *Fullfør* som sekundærknapp, DESIGN.md med *Lagre* øverst) og slå den sammen.

### Plan
- Sjekk koden, kjør lint, typesjekk, Vitest og e2e for de berørte sidene, og test i nettleseren.

### Resultat
- Lint og typesjekk rene, Vitest 1364/1364, e2e for oppgavedetalj, ny-oppgave, personvern og hendelsesdetalj 182 grønne (11 hoppet over).
- GitHub meldte konflikt (trolig flere merge-baser etter Abhiras flette i d797c31), men lokal flett var ren. `main` flettet inn i grena (fe802d4), deretter MERGEABLE.
- Lena testet i nettleseren og slo sammen PR #25 (2467643). Ingen «Approve» registrert på GitHub.

### Åpne punkter
Ingen nye.
