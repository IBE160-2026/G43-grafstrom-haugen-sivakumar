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
