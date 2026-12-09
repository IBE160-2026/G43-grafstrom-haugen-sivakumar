# Sjekk mot sensorveiledningen og PRD-en

## 2026-12-10 kl. 10:30 — Abhira Sivakumar

### Oppgave
Abhira ba om en sjekk av prosjektet mot sensorveiledningen for del 1, og spurte om PRD-en må revideres, siden det viktigste er at appen fungerer etter kriteriene i PRD-en. Retrospektivet for Epic 4 og 6 ble satt på vent.

### Plan
- Sjekk `origin/main` mot de sju kriteriene: rotmappa, `.gitignore`, nøkler i historikken, commits over tid, PR-er og grener, README-lenker, Vitest, lint og typesjekk.
- Sammenlign suksesskriteriene og NFR-ene i PRD-en med det som er målt og bygget.

### Resultat
- Vitest 1325/1325 grønne, `npm run lint` og `tsc --noEmit` uten feil. Playwright ble ikke kjørt.
- Ingen API-nøkler funnet i historikken, `.env*` er ignorert, alle relative lenker i README finnes. `.docs/` og `tilbakemelding-product-brief.md` er forklart i README som faglærers filer.
- 595 commits på `main` fra alle fire. Om lag 500 ligger i ukene 48–49, så det bør forklares i refleksjonsrapporten at planleggingen kom først. 14 PR-er er slått sammen (fra 4.12), 2 er åpne (#12 OpenRouter som utkast, #16), og det finnes 17 grener på GitHub. Ingen GitHub-issues; `issues.md` og `sprint-status.yaml` brukes i stedet.
- PRD-en: kravene trenger ingen endring, men en lett revisjon anbefales: status for suksesskriteriene (KI ikke målt, reserveløsningen 19/20 og 15/20, brukertest 5 av 5, samtykket 3 av 5), lenke til `prd-avvik.md`, lukk Å-7, og eventuelt OpenRouter.
- NFR-1 sier at v1 ikke publiseres på en offentlig adresse, men Vercel-prosjektet bygger fortsatt forhåndsversjoner for PR-er.

### Åpne punkter
- Lett revisjon av PRD-en (står allerede i `issues.md`): legg til status for suksesskriteriene og samtykke-motmålet (3 av 5), lenke til `prd-avvik.md`, lukk Å-7.
- Kjør retrospektivet for Epic 4 og 6 (satt på vent).

## 2026-12-10 kl. 11:00 — Abhira Sivakumar

### Oppgave
Abhira spurte om Vercel nå er koblet fra.

### Plan
- Sjekk nettadressen og om en ny push gir en Vercel-sjekk på GitHub.

### Resultat
- `g43-grafstrom-haugen-sivakumar.vercel.app` svarer 404 med `x-vercel-error: DEPLOYMENT_NOT_FOUND`.
- Loggcommiten `1f443e5` ble pushet til `docs/logger-abhira`, og det kom ingen Vercel-sjekk på tre minutter (forrige push 9.12 fikk sjekk). Vercel er koblet fra, og NFR-1 stemmer igjen.

### Åpne punkter
Ingen nye.
