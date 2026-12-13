# Rapportrettinger og måling av KI-forslagene

## 2026-12-12 kl. 10:19 — Abhira

### Oppgave
Abhira spurte hva som kan forbedre innleveringen, og ba om at seks feil i refleksjonsrapporten rettes lokalt og at KI-forslagene måles mot testsettet med OpenRouter.

### Plan
- Rapporten rettes på en egen lokal gren og pushes ikke.
- Måleskript med egen Vitest-konfigurasjon, så `npm test` aldri gjør ekte kall. Reglene settes før målingen: ett kall per oppgave, manglende svar teller som bom, og resultatfila overskrives ikke.

### Resultat
- 09430f9 på `docs/rapport-rettinger` (ikke pushet): OpenRouter er med i 3.1, nattevaktfeilen i 4.2 ble funnet i retrospektivet med KI, 2.2 sier at noen logger og rapportendringer gikk rett på `main`, retroene for Epic 4 og 6 er lenket, og tallene er «over 50 specer» og «over 740 commits».
- 2c5e4a5 på `feat/ki-maling` (ikke pushet): `tests/ki-testsett/openrouter.maling.ts` og `vitest.maling.config.mts`. Prøvd mot en lokal etterligning, og tellingen stemte. Vitest 1364/1364, lint og typesjekk grønne.
- **Ingen ekte måling er gjort.** Det finnes ingen OpenRouter-nøkkel på Abhiras maskin.

### Åpne punkter
- Legg inn en gratis OpenRouter-nøkkel i `.env.local` og kjør målingen. Før resultatet i README for KI-testsettet, PRD-en og rapporten, uansett utfall.
- Avklar med Lena: spec 4.11 sier at KI-testsettet ikke kjøres mot OpenRouter.
- Systemprompten vurderer prioritet etter hvor nær fristen er og hvor stor oppgaven er, mens fasiten følger konsekvensen hvis fristen glipper. Nevn det når prioritetstallet tolkes.
- Rapporten er på om lag 5 500 ord, og grensen er 5 000.

## 2026-12-12 kl. 10:28 — Abhira

### Oppgave
Pushe rapportrettingene med pull request, og kjøre målingen av KI-forslagene med OpenRouter.

### Plan
- PR for `docs/rapport-rettinger` med Lena som reviewer. Målingen kjøres én gang etter reglene som ble satt på forhånd.

### Resultat
- PR #34 (`docs/rapport-rettinger`) mot `main` er opprettet, med Lena som reviewer.
- 0dd5ebd på `feat/ki-maling` (ikke pushet): målingen og en retting i skriptet (`.env.local` ble ikke lest under Vitest; ingen kall var gjort før rettingen).
- Måling 2026-12-12, `nvidia/nemotron-3.5-super-vl:free`, promptversjon 2: 17 av 20 med KI-svar (oppgave 1, 2 og 8 fikk tidsavbrudd etter 13 s), **16 av 20 etiketter** (mål 16, nådd) og **5 av 20 prioriteringer** (mål 14, ikke nådd). Reserveløsningen har 19 og 15.
- Av de 12 gale prioriteringene var 9 for høye og 3 for lave. Den eneste gale etiketten er oppgave 19 (studielån: Skole, fasit Privat).
- Resultatet er ført i README for KI-testsettet og PRD-en (4c2a078 på `feat/ki-maling`) og i rapporten 3.1, 4.2 og 7.2 (2abb303 på `docs/rapport-ki-maling`, som bygger på PR #34). Ikke pushet.

### Åpne punkter
- Avklar målingen med Lena før grenene pushes. `feat/ki-maling` må inn i `main` før eller sammen med `docs/rapport-ki-maling`, fordi rapporten lenker til målingen.

## 2026-12-12 kl. 10:32 — Abhira

### Oppgave
Korte ned 2.4 i refleksjonsrapporten, fordi rapporten er over ordgrensen på 5 000.

### Plan
- Forslag A–G (brief, PRD, tilbakemelding, KI i planleggingen, FR-58, utvidelsen, brukertesten) vist til Abhira først, og så lagt inn i egen commit som kan reverseres alene.

### Resultat
- f68ff9d på `docs/rapport-ki-maling` (ikke pushet): 2.4 er kortet fra om lag 1 430 til 950 ord, og hele rapporten fra om lag 5 670 til 5 200. Alle lenker til filer i repoet finnes.

### Åpne punkter
- Lena har ansvar for 2.4 og 7.2 og må godkjenne de nye tekstene.
- Rapporten må trolig kortes med 400–700 ord til når Sabrina og Stine er ferdige. Gjentakelser finnes i 2.2 (pull requests), 3.3 og 4.2 (6.6 og 6.8) og 3.1 (utfordring 3).

## 2026-12-12 kl. 10:33 — Abhira

### Oppgave
Pushe målingen og de siste rapportendringene med pull requests og Lena som reviewer.

### Plan
- To PR-er mot `main`, med rekkefølgen i beskrivelsen.

### Resultat
- PR #35 (`feat/ki-maling`) og PR #36 (`docs/rapport-ki-maling`) er opprettet med Lena som reviewer. Begge kan slås sammen uten konflikter. Spørsmålet om spec 4.11 er stilt i PR #35, og godkjenningen av 2.4 og 7.2 i PR #36.

### Åpne punkter
- Slå sammen i rekkefølgen #34, #35, #36, helst før Sabrina og Stine skriver videre i rapporten.

## 2026-12-12 kl. 10:35 — Abhira

### Oppgave
Avklare om spec 4.11 må endres etter målingen, og legge inn merknader i PR #35.

### Plan
- De låste delene av specene endres ikke. Daterte merknader i «Spec Change Log».

### Resultat
- c78a5b6 på `feat/ki-maling` (pushet til PR #35): merknad i spec 4.11 (beslutning 3) og spec 4.8 (beslutning 1A), og punktet om måleskript i `deferred-work.md` er merket delvis løst.
- Lena er reviewer på PR #33–#36.

### Åpne punkter
- Når Lena har svart i PR #35: bytt ut «venter på godkjenning fra Lena» i spec 4.8 og 4.11.

## 2026-12-12 kl. 10:36 — Abhira

### Oppgave
Oppdatere spec 4.8 og 4.11 etter at Lena godkjente målingen (meldt av Abhira).

### Plan
- Bytte ut «venter på godkjenning fra Lena» i begge specene og pushe til PR #35.

### Resultat
- db69c9d på `feat/ki-maling` (pushet til PR #35): begge specene sier «godkjent av Lena 2026-12-12». Ingen formell godkjenning er lagt inn på GitHub i PR #33–#36 ennå.

### Åpne punkter
- Lena trykker «Approve» på PR-ene på GitHub før de slås sammen.

## 2026-12-12 kl. 10:37 — Abhira

### Oppgave
Føre at Lena har godkjent rapportteksten i 2.4 og 7.2 (meldt av Abhira).

### Plan
- Lukke punktet i `issues.md`. Rapporten trenger ingen endring.

### Resultat
- Punktet om Lenas godkjenning av 2.4 og 7.2 (PR #36) er lukket.

### Åpne punkter
Ingen nye.

## 2026-12-12 kl. 10:39 — Abhira

### Oppgave
Slå sammen PR #34, #35 og #36.

### Plan
- I den rekkefølgen, og deretter Vitest, lint og typesjekk på `main`.

### Resultat
- Alle tre er slått sammen (93c0a87, 4d4919d, 0bdb6a7) uten konflikter. Ingen av dem hadde en formell godkjenning på GitHub. Lena hadde godkjent målingen, 2.4 og 7.2 (meldt av Abhira).
- Sjekkene på `main` er kjørt etterpå. E2e er ikke kjørt.
- Grenene til #34, #35 og #36 er slettet lokalt og på GitHub. PR #33 slås sammen til slutt, og `logg/grenrydding-12-12` slettes da også.

### Åpne punkter
Ingen nye.

## 2026-12-13 kl. 01:16 — Abhira

### Oppgave
Legge inn kuttene i 2.2, 3.1, 3.3 og 4.2 i refleksjonsrapporten, så det blir mindre å korte ned søndag kveld.

### Plan
- Forslag A–K fra 12.12 på en egen lokal gren (L, fasiten i 4.2, kom inn med PR #38). ✏️-avsnittene røres ikke.

### Resultat
- 838a15e på `docs/rapport-kutt` (ikke pushet): rapporten er kortet fra om lag 5 190 til 4 870 ord. Alle lenker til filer i repoet finnes, og ingen ✏️-linjer er endret.
- PR #38 er godkjent og slått sammen av Lena 12.12, og grenen er slettet.

### Åpne punkter
- Abhira leser gjennom kuttene før de pushes.
- Sabrina (3.2, 5.1, 5.3, 7.4) og Stine (5.4, 6.1, 6.3, 7.1, 7.4) har ikke lagt inn avsnittene sine på GitHub ennå. De gir trolig 700–900 ord til, så rapporten må kortes mer.

## 2026-12-13 kl. 01:21 — Abhira

### Oppgave
Sjekke at tallene og det som er hentet fra filene i repoet, er riktig i refleksjonsrapporten, og rette feilene lokalt.

### Plan
- Hver påstand i kapittel 2–6 sjekkes mot filer, git-historikk og GitHub. Tallene i 5.5 sjekkes mot kildene på nett.

### Resultat
- Tallene for omfang, tester, måling, brukertest, gjennomganger og forskning stemmer.
- 51b0a52 på `docs/rapport-kutt` (ikke pushet) retter: 24 avvik tatt inn i PRD-en (2.4), avviket på 30 minutter når klokka stilles tilbake (3.1), oppgave 6 og 7 avgjort 11.12 (3.2), PRD-en validert 11.11 (4.1), ESLint-reglene fra 1.12 (4.1 og 6.2), to slettede tester i økter i Kalender (4.2), KI la fram løsningene for «Fullfør» (4.2), instruksen i `AGENTS.md` kom fra Next.js, og den gamle Next-versjonen fra prosjektmalen (6.2).
- `epic-5-retro-2026-12-04.md` sier også «overgang til sommertid». Den er ikke endret.

### Åpne punkter
- Gruppa avklarer FR-58 i 2.4: rapporten sier at vi la til 🔒 selv, men beslutningsloggen for UX viser at KI først foreslo å vurdere en slik markering for hendelser.
- Gruppa bekrefter det som ikke kan sjekkes i filene: møter omtrent annenhver uke (2.2), og at ingen API-nøkler eller personopplysninger er delt med KI-verktøyet (5.5).

## 2026-12-13 kl. 01:22 — Abhira

### Oppgave
Føre inn Abhiras avklaringer om FR-58, møtene og deling av data med KI.

### Plan
- Rette 2.4. La 2.2 og 5.5 stå, siden de stemmer med det Abhira bekrefter.

### Resultat
- 5aa55a1 på `docs/rapport-kutt` (ikke pushet): 2.4 sier at KI først foreslo låsen for oppgaver, og at gruppa la den til på hendelser.
- Abhira bekrefter at gruppa møttes over Teams omtrent annenhver uke (2.2), og at ingen API-nøkler eller personopplysninger er delt med KI-verktøyet (5.5).

### Åpne punkter
Ingen nye.

## 2026-12-13 kl. 01:25 — Abhira

### Oppgave
Fjerne utkastboksen øverst i rapporten, og si i 5.2 at rapporten startet som et utkast fra Claude Code.

### Plan
- Begge endringene på `docs/rapport-kutt`, pushet til PR #39.

### Resultat
- 8b10040 (boksen) og 03a8a2e (5.2). PR #39 (`docs/rapport-kutt`) er opprettet med Lena som reviewer.
- Beskrivelsen av PR #39 er utvidet med de to endringene (boksen er fjernet, og den nye setningen i 5.2). PR-en har ingen konflikter med `main` og venter på Lena.

### Åpne punkter
- Stine sjekker at KI-erklæringen sier at rapporten startet som et KI-utkast.
