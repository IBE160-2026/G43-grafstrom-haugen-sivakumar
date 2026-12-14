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

## 2026-12-10 kl. 12:30 — Abhira Sivakumar

### Oppgave
Abhira ba om utkast til den lette PRD-revisjonen og en liste over grener som kan slettes, begge til fredagsmøtet 11.12.

### Plan
- PRD: `updated`, lenke til `prd-avvik.md` øverst, ny seksjon «Status etter v1 (2026-12-10)» foran «Utenfor scope», og lukk Å-7. Kravene endres ikke.
- Grener: `git branch -r --merged origin/main` og PR-status per gren. Ingenting slettes før gruppa har godkjent.

### Resultat
- `docs/prds/prd-G43-grafstrom-haugen-sivakumar-2026-11-02/prd.md` (ikke committet, utkast): statustabell for alle seks suksesskriteriene og de to motmålene, med kilder. KI-etikett og -prioritet ikke målt, smarte lister 20/20 (`tests/kjerne/smarte-lister.test.ts`), øktforslag sjekket med regler og mock, brukervennlighet 5 av 5 og 5 av 5, reserveløsningen nådd (19/20, 15/20). Samtykket 3 av 5, ikke nådd, med ✏️ for gruppas beslutning 11.12. Å-7 lukket (avgjort i 2.1 og 4.7).
- 13 grener på GitHub er slått sammen med `main` via PR #1–#11, #13 og #14: `docs/ad-14-mockverdier`, `docs/brukertest-10-12`, `docs/nattevakt-kollisjon`, `docs/prompter-abhira`, `docs/prompter-lena`, `docs/prompter-sabrina`, `docs/prompter-stine`, `docs/retro-lister-og-deferred`, `docs/rydd-issues-abhira`, `retro/epic-5`, `review/5-7-godkjent`, `status/5-7-fr43-epic5`, `status/retro-tiltak-17`. To er ikke slått sammen: `docs/logger-abhira` (PR #16) og `feat/openrouter` (PR #12, utkast, sist endret av Lena 8.12).

### Åpne punkter
- Fyll inn gruppas beslutning om samtykket i PRD-utkastet etter 11.12, og commit PRD-revisjonen.
- Få gruppas godkjenning 11.12 til å slette de 13 sammenslåtte grenene på GitHub.

## 2026-12-10 kl. 13:00 — Abhira Sivakumar

### Oppgave
Sette opp agenda for gruppemøtet fredag 11.12.

### Plan
- Samle alt som venter på gruppa fra `issues.md`, retrospektivene, brukertesten og sjekken mot sensorveiledningen, med forslag og plass til beslutning, så agendaen også blir referatet.

### Resultat
- `docs/moter/2026-12-11-gruppemote.md` (ikke committet): brukertesten (4.9/6.7 done, samtykket, «Fullfør», fargeskille), retrospektivet (✦, OpenRouter), eldre punkter (prioritetsregelen i KI-testsettet, tiltakene, fiktive data), repoet (13 grener, PR #16, PRD-oppdateringen), refleksjonsrapporten og plan fram til 15.12.

### Åpne punkter
- Fyll inn beslutningene i agendaen under møtet 11.12, og commit den som referat.

## 2026-12-10 kl. 13:30 — Abhira Sivakumar

### Oppgave
Abhira spurte om GitHub bør ryddes. Hun la deretter til Gmail-adressen sin på GitHub og ba om en sjekk, og om at Vercel-lenken fjernes fra «About».

### Plan
- Sjekk hvilke commit-identiteter som er koblet til GitHub-kontoer, og fjern nettsiden i repoets innstillinger med `gh repo edit --homepage ""`.

### Resultat
- Før: 267 commits med navnet «Abhira» og Gmail-adressen var ikke koblet til `abhsiv`, så GitHub Insights viste bare om lag 19 commits for Abhira. Etter at Abhira la til og bekreftet adressen, er både den nyeste og den eldste av disse commitene koblet til `abhsiv`.
- Vercel-lenken kunne ikke fjernes: `gh repo edit` ga 404 fordi Abhira har skrivetilgang, ikke admin. Bare `bipa` og `TesAgi-HiMolde` er admin på repoet.
- Anbefalt å ikke skrive om historikken eller slå sammen commits.

### Åpne punkter
- Be faglærer (admin på repoet) fjerne nettsiden `g43-grafstrom-haugen-sivakumar.vercel.app` under «About», siden den gir 404.

## 2026-12-10 kl. 14:00 — Abhira Sivakumar

### Oppgave
Abhira spurte om README er oppdatert, og ba om at den oppdateres og pushes.

### Plan
- Legg de nye dokumentene inn under «Dokumentasjon» i README og sjekk at alle relative lenker finnes.

### Resultat
- README: retrospektivene for Epic 4 og 6, lenke til `docs/moter/`, og lenke til `docs/brukertest/resultater-4-9.md` med en kort oppsummering av brukertesten. Alle relative lenker finnes. Committet og pushet til `docs/logger-abhira` (PR #16).

### Åpne punkter
Ingen nye.

## 2026-12-11 kl. 17:40 — Abhira

### Oppgave
Gjøre den lette PRD-revisjonen (aksjonspunkt 22 fra retroen for Epic 4), frist 13.12.

### Plan
- Utkastet fra 10.12 var aldri committet og fantes ikke lenger, så revisjonen ble skrevet på nytt fra kildene.
- Egen gren `docs/prd-revisjon` fra `main`, i en midlertidig worktree, så 1c-grenen ikke berøres.

### Resultat
- Commit 0c02e1f: PRD-en har ny seksjon «Status etter v1 (2026-12-11)» under Suksesskriterier, med resultat, nådd/ikke og kilde for hvert mål og motmål. KI-etikett og -prioritet ikke målt, smarte lister 20/20, øktforslag delvis (reglene ja, KI ikke målt), brukervennlighet 5/5 og 5/5, reserveløsningen nådd (19/20, 15/20), dataminimering sikret med regler og tester, samtykket 3/5 ikke nådd.
- Lenke til avvikene i `prd-avvik.md` øverst, og Å-7 lukket (nøkkelordene avgjort i story 2.1). Kravene er ikke endret.
- `sprint-status.yaml`: aksjonspunkt 22 satt til `done`.
- Lukket to punkter i `issues.md` (PRD-revisjonen og samtykke-motmålet).

### Åpne punkter
- Ingen nye.


## 2026-12-12 kl. 00:17 — Abhira

### Oppgave
Abhira spurte hvordan prosjektet ligger an mot sensorveiledningen for del 1, tre dager før fristen.

### Plan
- Gå gjennom de sju kriteriene på nytt mot `origin/main` (`47d6f24`), også fra en ren klone.

### Resultat
- Ren klone: `npm install` og `npm run build` uten feil. E2e for seks filer (ny-oppgave, oppgavedetalj, reserve, ki-forslag, ny-hendelse, personvern): 213 grønne, 10 hoppet over. Hele e2e-suiten ble ikke kjørt.
- I arbeidskopien (`d5e2026`, to commits bak, bare dokumentendringer): Vitest 1364/1364, lint og typesjekk uten feil.
- Ingen ekte nøkler eller `.env`-filer i historikken. Alle relative lenker i README, prosessoversikten, rapporten og brief-en finnes.
- 662 av 733 commits er fra 26.11 eller senere. 28 av 30 PR-er er slått sammen, men bare 6 har en formell godkjenning på GitHub. PR #28 og #29 (Stine) er åpne.
- Anslag: 1 A–B, 2 A–B, 3 A, 4 B, 5 B, 6 A, 7 B. Skår 4,25–4,75, altså sterk B eller A. Kriterium 1 avgjør.
- Ingen kode eller dokumentasjon er endret.

### Åpne punkter
- `docs/prosess-og-ki-bruk.md` mangler retrospektivene for Epic 4 og 6, lenke til `resultater-4-9.md` og eksempler fra brukertesten (1c) og 4.11.
- Proposal ligger ikke i repoet: sjekk at sensor har den, og forklar endringene fra proposal til levert app.
- Utdatert kommentar øverst i `kjerne/reserve.ts` (står i Stines `issues.md`).

## 2026-12-12 kl. 00:23 — Abhira

### Oppgave
Oppdatere `docs/prosess-og-ki-bruk.md` på en egen gren, som var det viktigste tiltaket fra sjekken mot sensorveiledningen.

### Plan
- Hente fakta fra spec 1c, spec 4.11, retrospektivene og brukertestresultatene, og sjekke commit-hasher og lenker.

### Resultat
- Commit `caa443a` på grenen `docs/prosess-oppdatering`: to nye eksempler på styring av KI (`KI_LEVERANDØR` i 4.11 og «Fullfør» fra brukertesten i 1c), raden om ekte KI-kall oppdatert med OpenRouter, brukertestresultatene, retrospektivene for Epic 4 og 6, lenke til referatet 11.12, 50 stories og omtrent 170 logger.
- Alle relative lenker i fila finnes, og de fire nye hashene ligger i historikken. Bare dokumentasjon, så testene ble ikke kjørt.
- Lukket punktet om prosessdokumentet i `issues.md`.

### Åpne punkter
- Refleksjonsrapporten sier 49 stories to steder (linje 36 og 80), men `epics.md` har 50 etter 4.11.

## 2026-12-12 kl. 00:24 — Abhira

### Oppgave
Pushe `docs/prosess-oppdatering` med pull request, og rette antall stories i refleksjonsrapporten.

### Plan
- Pull request for prosessdokumentet uten rapporten. Rapporten rettes på en egen lokal gren, fordi den bare pushes når Abhira sier det uttrykkelig.

### Resultat
- `2ad55ab` på den lokale grenen `docs/rapport-tall` (fra `main`): 49 → 50 stories tre steder i rapporten (linje 36, 80 og 164). Ikke pushet.
- `docs/prosess-oppdatering` pushes med pull request mot `main`.

### Åpne punkter
- Rettingen av antall stories i rapporten ligger bare lokalt til Abhira sier at den kan pushes.

## 2026-12-12 kl. 00:25 — Abhira

### Oppgave
Pushe rettingen av antall stories i refleksjonsrapporten og lage en pull request. Abhira sa uttrykkelig ja til å pushe rapporten.

### Plan
- Pushe `docs/rapport-tall`, som bare inneholder rapportendringen.

### Resultat
- PR #32 mot `main` er opprettet (49 → 50 stories tre steder). Prosessdokumentet ligger i PR #31.

### Åpne punkter
- Antall specer i rapporten (linje 100 sier 53) telles på nytt når #28 og #29 er slått sammen.

## 2026-12-12 kl. 00:31 — Abhira

### Oppgave
Rydde grener på GitHub før innleveringen.

### Plan
- Sjekke hver gren mot `origin/main` og bare slette dem som er slått sammen. Abhira godkjente lista.

### Resultat
- Lena er lagt til som reviewer på PR #31 og #32.
- 10 sammenslåtte grener er slettet på GitHub (siste commit i parentes, alle ligger i `main`): `docs/logger-abhira` (8a543b4), `docs/ordgrense-sondag` (10034c0), `docs/prd-revisjon` (8f70c2f), `docs/rapport-lena` (0861192), `docs/readme-ki-og-commits` (df10cdd), `docs/referat-11-12` (a23670c), `docs/refleksjonsrapport` (800a5f0), `feat/1c-fullfor-tilbake` (fe802d4), `logg/gruppemote-11-12` (800a5f0) og `status/4-9-done` (70dafb7).
- Igjen på GitHub: `main` og grenene til de åpne PR-ene #28, #29, #31 og #32. Lokale grener er ikke slettet.

### Åpne punkter
- Slett grenene til #28, #29, #31 og #32 når de er slått sammen.

## 2026-12-12 kl. 10:12 — Abhira

### Oppgave
Hente siste versjon av `main` og slette grenen `docs/prosess-oppdatering` lokalt og på GitHub.

### Plan
- Spole `main` frem og sjekke at grenen er slått sammen før den slettes på GitHub.

### Resultat
- Lokal `main` er spolt frem fra d464456 til 7bbd59c. Lena slo sammen PR #31 og #32 i dag.
- `docs/prosess-oppdatering` (a730223, ligger i `main`) er slettet lokalt og på GitHub.
- `docs/rapport-tall` (2ad55ab, PR #32, ligger i `main`) er også slettet begge steder.
- Rapporten i `main` sier nå 50 stories, så det punktet er lukket i `issues.md`.

### Åpne punkter
- Slett grenene til #28 og #29 når de er slått sammen.

## 2026-12-12 kl. 10:44 — Abhira

### Oppgave
Avklare om sensor har proposal-en.

### Plan
- Søke i repoet, historikken og sensorveiledningen, og lukke punktet når det er avklart.

### Resultat
- Abhira opplyser at `proposal.md` var fjorårets innlevering, og at den nå er byttet ut med `product-brief.md`. Briefen ligger i `docs/product-brief.md` og er lenket fra README.
- Utviklingen fra brief til levert app står i refleksjonsrapporten 2.4 og i `prd-avvik.md`. Punktet er lukket.

### Åpne punkter
Ingen nye.

## 2026-12-12 kl. 13:20 — Abhira

### Oppgave
Kjøre hele e2e-suiten på siste `main`, slette grenene til PR #28 og #29 og lukke punktene som er løst.

### Plan
- E2e i repo-mappa på `43062a5` (etter PR #28 og #29), med standard to workers. Tester som feiler, kjøres på nytt alene.

### Resultat
- Vitest 1388/1388, lint og typesjekk grønne.
- Hele e2e-suiten (25,7 min): 944 grønne, 52 hoppet over, **3 røde**, alle på PC: `las-og-paminnelser.spec.ts:67` og `:85` (overskriften kom ikke innen 5 s) og `kalender.spec.ts:699` i lys modus (tidsavbrudd på 30 s).
- De tre er kjørt tre ganger hver på nytt og var grønne hver gang. Begge filene er også grønne i sin helhet på PC (50 grønne, 1 hoppet over). Feilene tyder på treg lasting under full last, ikke en feil i appen. Det finnes altså ingen helt grønn kjøring av hele suiten på denne commiten.
- `docs/5-7-retro-15` og `fix/5-7-retro-16` er slettet på GitHub. Bare `main` er igjen.
- Lukket tre punkter: kommentaren i `kjerne/reserve.ts` (rettet av Stine i b00b689), specetellingen (rapporten sier «over 50 specer») og slettingen av grenene.

### Åpne punkter
- `las-og-paminnelser.spec.ts:67` og `:85` og `kalender.spec.ts:699` (PC) er ustabile under full e2e-last.

## 2026-12-12 kl. 13:25 — Abhira

### Oppgave
Sette retro-tiltak 15 og 16 til `done`, og lage forslag til kutt i 2.2, 3.1, 3.3 og 4.2 i refleksjonsrapporten.

### Plan
- Statusen endres i `sprint-status.yaml`. Kuttene vises Abhira før noe endres i rapporten.

### Resultat
- e5f7445: tiltak 15 og 16 er `done`, godkjent av Sabrina og slått sammen i PR #29 og #28.
- Forslaget til kutt er laget, men ikke lagt inn i rapporten.
- Funn: 4.2 i rapporten sier at forslagene om å endre fasiten for to oppgaver ble tatt ut, men gruppa endret oppgave 6 og 7 til Høy 11.12 (README for KI-testsettet).

### Åpne punkter
- Rett setningen om fasiten i 4.2 i rapporten.

## 2026-12-12 kl. 13:29 — Abhira

### Oppgave
Rette setningen om fasiten i 4.2 i refleksjonsrapporten, og rydde grener.

### Plan
- Bare 4.2 endres, på en egen lokal gren.

### Resultat
- 80d2542 på `docs/rapport-fasit-4-2` (ikke pushet): 4.2 sier nå at gruppa vedtok en regel for prioritet før fasiten for de to oppgavene ble endret. Punktet er lukket.
- PR #37 er slått sammen (827e081). `logg/proposal-avklart` og 12 sammenslåtte lokale grener er slettet. `logg/pr4-merget` (07f8b1d, én logg som ikke lå i `main`) er slettet etter beskjed fra Abhira.

### Åpne punkter
Ingen nye.

## 2026-12-13 kl. 11:47 — Abhira

### Oppgave
Ny sjekk av `main` mot sensorveiledningen for del 1. Deretter legge KI-målingen inn i prosessdokumentet og lukke gamle punkter i `issues.md`.

### Plan
- Ren klone av `main` (66af19f), bare etter README. Endringene gjøres på grenen `docs/ki-maling-prosess`.
- Et punkt lukkes bare når repoet viser at det er løst. Abhira ba om at punktene til Lena, Sabrina og Stine også lukkes.

### Resultat
- Ren klone: `npm install` og `npm run build` uten feil, Vitest 1388/1388, lint og typesjekk grønne. Ingen API-nøkler eller `.env`-filer funnet i historikken.
- Anslag: skår 4,1–4,8 (A fra 4,5). Kriterium 1 betyr mest. 11 av 38 sammenslåtte PR-er er godkjent på GitHub.
- 4523632: `docs/prosess-og-ki-bruk.md` har målingen fra 12.12 (16/20 etiketter, 5/20 prioriteringer) som eksempel og under kvalitetssikring.
- fae1e39: 11 punkter lukket hos Lena (6), Sabrina (3) og Stine (2), hvert med grunn. Ett punkt er lukket hos Abhira (PR #30).
- Punktet om ulik regel for prioritet i systemprompten og fasiten er løst med 4523632, men står åpent til PR #39 er slått sammen, for å unngå konflikt i `issues.md`.

### Åpne punkter
- README sier at e2e-suiten tar 15–20 minutter, men den tok 25,7 minutter 12.12, og tre tester er ustabile under full last.

## 2026-12-13 kl. 12:24 — Abhira

### Oppgave
Kjøre hele e2e-suiten, øke tidsgrensene i Playwright, lage forslag til kutt i rapporten, og rydde etter PR #39 og #40.

### Plan
- E2e i en ren klone. Kuttforslagene lages ut fra #39 og #41 slått sammen, uten å endre rapporten.

### Resultat
- Hele e2e-suiten på 66af19f (19,2 min): 944 grønne, 52 hoppet over, 3 røde på PC (`kalender.spec.ts:342`, `ki-forslag.spec.ts:150` og `:278`), alle grønne fem av fem ganger alene. PC-en var i hvilemodus 11:55–11:57 under kjøringen, se neste seksjon.
- Lengre tidsgrenser i Playwright ble prøvd, men tatt bort igjen, se neste seksjon.
- 27 kuttforslag (927 ord): rapporten går fra om lag 5 510 til 4 590 ord før Stines avsnitt. Ikke lagt inn, gruppa skal bli enig først.
- PR #39 og #40 er godkjent og slått sammen av Lena. `docs/rapport-kutt` (67b96c5) og `docs/ki-maling-prosess` (0cbe718) er slettet lokalt og på GitHub.
- Punktet om ulik regel for prioritet er lukket i `issues.md`.

### Åpne punkter
- Gruppa blir enig om kuttforslagene 1–27. De legges inn etter at PR #41 er slått sammen.

## 2026-12-13 kl. 13:24 — Abhira

### Oppgave
Finne ut hvorfor e2e-tester feiler i full kjøring, og rette det som er galt.

### Plan
- Full kjøring på `main` med opprinnelige tidsgrenser mens PC-en holdes våken, og sammenligne med strømloggen i Windows.

### Resultat
- PC-en gikk i hvilemodus under kjøringene 12.12 og 13.12 (på batteri etter 3 minutter). Det er den sannsynlige årsaken til de røde testene da.
- Full kjøring på 66af19f med PC-en våken (27,2 min): 946 grønne, 52 hoppet over, 1 rød (`ny-oppgave.spec.ts:303` på mobil).
- 9422b6c på `fix/e2e-esc-test` (ikke pushet): testen trykket Esc før dialogen hadde meldt fra at den var lukket. Den venter nå på fokus. Appen er ikke endret.
- Den rettede testen er kjørt om lag 300 ganger. Esc-feilen er ikke sett igjen, men 19 kjøringer feilet på noe annet: sidene svarte tregt (to av feilene mangler detaljer). Serveren brukte flere ganger om lag 10 sekunder på et svar mens testnettleserne kjørte, men var rask alene (514 kall). Årsaken er ikke funnet.
- Hele suiten er ikke kjørt på nytt etter rettingen.

### Åpne punkter
- E2e kan feile på en belastet PC fordi dev-serveren av og til svarer tregt. Vurder `retries: 1` i `playwright.config.ts` og et råd i README om lader og hvilemodus.

## 2026-12-13 kl. 14:04 — Abhira

### Oppgave
Legge inn ett nytt forsøk i Playwright og råd i README, kjøre hele suiten og lage pull request.

### Plan
- Full kjøring av grenen i en ren klone med PC-en våken. Pushes bare hvis ingen tester feiler begge gangene.

### Resultat
- 88b8493: `retries: 1` i `playwright.config.ts`, og råd i README om lader, hvilemodus og hva «flaky» betyr.
- Hele e2e-suiten på 88b8493 (12,9 min): 947 grønne, 52 hoppet over, 0 røde, ingen nye forsøk brukt. Etterpå er bare tidsangivelsen endret til 15–30 minutter.
- Punktet om e2e på en belastet PC er lukket i `issues.md`. Årsaken til at dev-serveren av og til svarer tregt, er ikke funnet.
- `fix/e2e-esc-test` er pushet med pull request mot `main`, med Lena som reviewer.

### Åpne punkter
Ingen nye.

## 2026-12-13 kl. 16:05 — Abhira

### Oppgave
Rydde i fire av Abhiras åpne punkter før innlevering.

### Plan
- Lukke det som er avgjort eller utsatt, og samle de to punktene om ordgrensen i ett.

### Resultat
- Lukket i `issues.md`: kanten på gløden rundt lista (1.5, utsatt til v2), flytting av `tilbakemelding-product-brief.md` (blir liggende) og det eldste punktet om ordgrensen.
- Punktet om ordgrensen fra 12.12 har fått nye tall.
- PR #42 er godkjent og slått sammen av Lena. `fix/e2e-esc-test` er slettet lokalt og på GitHub.
- PR #41 (Sabrinas avsnitt) er godkjent og slått sammen av Abhira. `sabrina-refleksjonsrapport` er slettet på GitHub.
- Appen legges ikke ut på Vercel: koden trenger ingen endring, men publisering bryter NFR-1 og AD-11, og KI virker bare lokalt.
- Abhira har bedt faglærer fjerne Vercel-lenken under «About». Punktet lukkes når lenken er borte.
- Abhira godtar kuttforslagene 15, 16, 17, 18 og 26 (kapittel 4, −121 ord). Lagt inn sammen med 27 på `docs/rapport-kutt-2` (9dae5d6 0877fdc), pushet etter ønske fra Abhira. Rapporten er på om lag 5220 ord.
- Tall, datoer og lenker i rapporten er sjekket mot repoet: ingen feil tall. Fire formuleringer er justert (3782e37): dato 14.12, over 800 commits, «I starten» om Vitest hos Lena (3.1) og leveranseskivene i 7.4 (Abhira). Ikke sjekket: at alle promptene er ordrette (5.2), og selve studien til Obar og Oeldorf-Hirsch (tallene er bekreftet i en artikkel fra UConn).

### Åpne punkter
Ingen nye.

## 2026-12-13 kl. 22:36 — Abhira

### Oppgave
Gjøre rapporten klar for mandag.

### Plan
- Sjekke Stines avsnitt og telle ord. Gruppa har utsatt resten til mandag 14.12, så Stine får skrevet ferdig 7.4.

### Resultat
- PR #46 (`docs/rapport-kutt-2`) ble opprettet og lukket igjen etter ønske fra Abhira. Grenen ligger på GitHub.
- `docs/rapport-stine` (1f544e5) har 5.4, 6.1, 6.3 og 7.1. Tallene er sjekket mot repoet, og grenen kan slås sammen med `docs/rapport-kutt-2` uten konflikter. Ikke slått sammen ennå.
- Samlet er rapporten på om lag 5 370 ord, og om lag 4 810 med de 18 kuttene som er igjen utenom Sabrinas (23–25).
- Siste sjekk av appen: Vitest 1388/1388, lint, typesjekk og bygging uten feil. Appkoden er uendret siden full e2e på 88b8493. 5.2 sier nå «promptene som styrte arbeidet», ikke «ordrett», fordi noen korte prompts er utelatt (a6619f3).

### Åpne punkter
- Mandag 14.12: Stines 7.4, svar på kuttene, samle rapporten i én pull request, og Sabrina leser over før ettermiddagen.

## 2026-12-14 kl. 17:33 — Abhira

### Oppgave
Hente siste endringer og samle rapporten med Stines avsnitt.

### Plan
- Slå `main` inn i `docs/rapport-kutt-2` og prøve kuttene som er igjen i en kopi.

### Resultat
- Stines del av 7.4 er ferdig. Sabrina slo sammen PR #47 til `main`, og `main` er slått inn i `docs/rapport-kutt-2` lokalt uten konflikter. Ikke pushet.
- Rapporten er på om lag 5 460 ord, over grensen på 5 000. Med kuttene 1–14 og 19–22 blir den om lag 4 910 (prøvd i en kopi, ikke lagt inn). Sabrinas 23–25 trengs da ikke.

- Gruppa (Abhira, Lena og Stine på Teams) godtok kuttene 1–12, 14 og 19–22. Nr. 13 («Feil i bokføringen») beholdes. Lagt inn i rapporten, som nå er på om lag 4 930 ord (kapittel 2–7). Ordantallet er fylt inn og ✏️-merkene er fjernet. Lenkene til repoet er sjekket.

### Åpne punkter
- Én samlet pull request med rapporten, KI-erklæringen (Stine) og student-ID-ene i WISEflow-versjonen.

## 2026-12-14 kl. 17:41 — Abhira

### Oppgave
Få den ferdige rapporten inn i `main` og sjekke `main` før innlevering.

### Plan
- Pull request med Lena som reviewer, og siste kontroll etter sammenslåing.

### Resultat
- PR #48 er godkjent og slått sammen av Lena (32061e9). Sabrina har lest rapporten.
- Kontroll av `main` på 32061e9: Vitest 1388/1388, lint, typesjekk og bygging uten feil. Appkoden er uendret siden full e2e på 88b8493 (947 grønne, 0 røde), e2e er ikke kjørt på nytt.

### Åpne punkter
- KI-erklæringen (Stine), student-ID-ene i WISEflow-versjonen og levering innen 15.12. Vercel-lenken under «About» står der fortsatt (ført i `issues.md` fra før).

## 2026-12-14 kl. 17:50 — Abhira

### Oppgave
Lukke ferdige åpne punkter før innlevering.

### Plan
- Gå gjennom `issues.md` og lukke det som er gjort.

### Resultat
- Fire punkter er lukket: ✏️-avsnittene, ordantall og student-ID-er, KI-erklæringen og kuttforslagene.
- Sabrinas åtte åpne punkter er lukket i `.logs/sabrina-haugen/issues.md`, etter avtale med Sabrina. Tre er utsatt til v2, fire er ikke lenger aktuelle, og ett er dekket av testene. Begrunnelsen står på hvert punkt.
- Leveringsfila i Markdown er laget utenfor repoet, med student-ID-ene. Teksten er ellers lik rapporten i `main`.

### Åpne punkter
- Levere i WISEflow, og Vercel-lenken under «About» (begge står i `issues.md` fra før).

## 2026-12-14 kl. 17:52 — Abhira

### Oppgave
Lukke leveringspunktet etter innlevering.

### Plan
- Oppdatere `issues.md`.

### Resultat
- Gruppa har levert i WISEflow 2026-12-14 (opplyst av Abhira). Punktet fra gruppemøtet 11.12 er lukket.

### Åpne punkter
- Vercel-lenken under «About» venter på faglærer (står i `issues.md` fra før).
