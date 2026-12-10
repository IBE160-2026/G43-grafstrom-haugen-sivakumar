# Forberedelse til brukertesten

## 2026-12-08 kl. 23:37 — Abhira Sivakumar

### Oppgave
Gjøre klar PC-en til brukertestene 4.9 og 6.7: sjekke ut commit `7fc7cd7`, installere avhengighetene, sjekke at ingen API-nøkkel er i bruk, og se at appen starter. Abhira spurte også om testen kan flyttes fra 10.12 til 9.12.

### Plan
- Fulgte «Før testen» i `docs/brukertest/testmanus-4-9.md`.
- Dato for testdataene: se `docs/brukertest/lag-testdata-6-7.mjs`.

### Resultat
- Hverken `.env.local`, `.env` eller miljøet har `ANTHROPIC_API_KEY` eller `KI_MOCK`, så ingenting måtte kommenteres ut. Appen viser regelbaserte forslag.
- `npm install` feilet med `ECONNRESET` på det første nettverket: `registry.npmjs.org` ble blokkert, mens `github.com` svarte. Det virket på mobilnett. npm holdt tilbake installasjonsskriptene for `fsevents` og `unrs-resolver`, som ikke trengs for å kjøre appen.
- På `7fc7cd7`: `tests/kjerne/brukertest-testdata.test.ts` er grønn (15/15). `npm run dev` startet på http://127.0.0.1:3000. Abhira sjekket appen i nettleseren og sa at den virker. Deretter ble serveren stoppet, og arbeidskopien satt tilbake til `main`.
- Det går an å flytte testen til 9.12. Testdataene lages da med `node docs/brukertest/lag-testdata-6-7.mjs 2026-12-09`. Abhira sier fra til gruppa selv. Datoen står i `docs/epics.md:279`, i `testmanus-4-9.md` (linje 42 og 51) og i kommentaren til 4.9 i `sprint-status.yaml`.

### Åpne punkter
- Si fra til gruppa om testen flyttes til 9.12. Rett i så fall datoene i `epics.md`, `testmanus-4-9.md` og `sprint-status.yaml`.
- Kan ikke alle fem testbrukerne samme dag, kan testene deles på 9. og 10.12. Lag da testdataene på nytt hver testdag med den dagens dato.
- npm-registeret er blokkert på det vanlige nettverket. Bruk mobilnett hvis noe må installeres på testdagen.

## 2026-12-08 kl. 23:54 — Abhira Sivakumar

### Oppgave
Abhira spurte om alt er klart til brukertesten, og hvordan hun skal notere for T1–T5 i VS Code. Hun ba om at raden som manglet i skjemaene, legges inn, og om en egen kopi av appen til testen.

### Plan
- Sjekk forberedelsene mot «Før testen» i `testmanus-4-9.md`.
- Legg raden «Del 3: lette etter vakten i Oppgaver?» inn i T1–T5. Den står i skjemaet i manuset, men manglet i filene.
- Kjør appen fra en egen git worktree på `7fc7cd7`, så notatene skrives i prosjektmappa og ikke kommer i konflikt med `git checkout 7fc7cd7`.

### Resultat
- Raden er lagt inn i `docs/brukertest/resultater/T1.md`–`T5.md` (egen commit på grenen `docs/logger-abhira`).
- Worktree: `../G43-brukertest`, detached på `7fc7cd7`, med `node_modules` kopiert fra prosjektmappa (ingen nedlasting). `tests/kjerne/brukertest-testdata.test.ts` er grønn der (15/15), og `npm run dev` svarte med HTTP 200 på http://127.0.0.1:3000 før serveren ble stoppet.
- Gangen på testdagen: `npm run dev` og `node docs/brukertest/lag-testdata-6-7.mjs <testdato>` kjøres i `../G43-brukertest`. Notatene skrives i T-filene i prosjektmappa.

### Åpne punkter
- Prøv «Gi kontroll» i Teams med en testbruker før testdagen.
- Fjern worktreen etter brukertesten med `git worktree remove ../G43-brukertest`.

## 2026-12-09 kl. 00:05 — Abhira Sivakumar

### Oppgave
Abhira har fem testbrukere fra kl. 18 den 9.12, og alle tester over Teams. Gruppa er informert, og hun ba om at datoene rettes i dokumentene.

### Plan
- Rett datoen fra 10.12 til 9.12 i `docs/epics.md`, `docs/brukertest/testmanus-4-9.md` og `docs/stories/sprint-status.yaml`, med en merknad om at testen er flyttet.
- Foreslått tidsplan: 45 minutter per testbruker (18:00, 18:45, 19:30, 20:15, 21:00), klargjøring fra ca. 17:30.

### Resultat
- Datoene er rettet i commit på `docs/logger-abhira`: endringslinja og tidsplanen i `epics.md`, linje 3, 42, 51 og 232 i manuset (testdata med `2026-12-09`) og kommentarene til 4.9 og 6.7 i `sprint-status.yaml`. Opptellingen står fortsatt 11.–12.12.
- Alle fem tester over Teams med «Gi kontroll», så det må virke før kl. 18.
- Grenen `docs/logger-abhira` er pushet, og PR #15 er opprettet mot main med Lena som gjennomgåer.

### Åpne punkter
- Prøv «Gi kontroll» i Teams før kl. 18 den 9.12 (står allerede i `issues.md`).

## 2026-12-09 kl. 11:55 — Abhira Sivakumar

### Oppgave
Abhira spurte om alt er klart til brukertesten i kveld (9.12 fra kl. 18).

### Plan
- Sjekk worktreen `../G43-brukertest`, `.env.local`, testdataene og at appen starter, mot «Før testen» i `testmanus-4-9.md`.

### Resultat
- Worktreen står på `7fc7cd7` uten lokale endringer, og `node_modules` er på plass. Node er v26.14.0.
- Ingen `.env.local` i worktreen, så ingen API-nøkkel og ingen `KI_MOCK`. Testbrukerne får reserveløsningen.
- Testdataene er laget for 2026-12-09 (`docs/brukertest/testdata-6-7.json` i worktreen, git-ignorert). `brukertest-testdata.test.ts` er grønn (15/15).
- `npm run dev` svarte med HTTP 200 på http://127.0.0.1:3000, og serveren ble stoppet igjen.
- Skjemaene T1–T5 ligger i `docs/brukertest/resultater/` i prosjektmappa.
- Ikke sjekket her: at en ny oppgave får regelbaserte forslag i nettleseren, og «Gi kontroll» i Teams.

### Åpne punkter
- Sjekk ved klargjøringen ca. 17:30 at en ny oppgave får forslag med merket «regelbasert» (står i manuset).

## 2026-12-09 kl. 12:10 — Abhira Sivakumar

### Oppgave
«Gi kontroll» i Teams virket ikke med testbrukere utenfor HiMolde. Abhira lastet ned Zoom og ba testbrukerne gjøre det samme, og ba om at filene rettes.

### Plan
- Søk etter «Teams» og «Gi kontroll» i dokumentene og bytt til Zoom der det gjelder brukertesten. Loggene er historikk og endres ikke.

### Resultat
- `docs/brukertest/testmanus-4-9.md`: «Roller» sier nå Zoom med fjernstyring, at testbrukeren må ha Zoom installert, og hvorfor Teams ble byttet ut (endret 2026-12-09). Notatskriver kan være med over Zoom. Endringen er også ført i «Avklart».
- `docs/epics.md` (endringslinja for 4.9 og 6.7) og `docs/stories/sprint-status.yaml` (kommentaren på 4.9): Zoom i stedet for Teams, med grunnen.
- `docs/refleksjonsrapport.md` (ikke committet, utracket fra før): Teams bare til møter, ny linje om Zoom i brukertesten, og Zoom lagt til under «Andre verktøy».
- Dokumentendringene er committet og pushet til `docs/logger-abhira` (PR #16), sammen med resultatene for T1.
- T1 (09.12): rettet en ødelagt tabellrad, to skrivefeil og en løs bokstav. Viktigste funn: testbrukeren trykket «Fullfør» i «Ny oppgave» i tro om at det var tilbakeknappen, fordi tilbakeknappen der er lite synlig, og foreslår «Arkiver» i stedet for «Fullfør». (Rettet etter Abhiras presisering: det var tilbakeknappen, ikke en lagreknapp.) Testbrukeren leste ikke samtykketeksten og svarte feil på begge spørsmålene.

### Åpne punkter
- Fyll ut T2–T5 etter testene i kveld; opptelling 11.–12.12.

## 2026-12-09 kl. 19:30 — Abhira Sivakumar

### Oppgave
Abhira la inn resultatene for T2 og ba om gjennomgang.

### Plan
- Sjekk T2 mot fasiten og reglene i `testmanus-4-9.md`, rett skrivefeil og commit.

### Resultat
- T2 committet og pushet til `docs/logger-abhira` (PR #16). Rettet skrivefeilene «HUn», «stpende» og «Ragerer», og byttet «hun» til «hen» som i manuset og T1.
- Spørsmål 1 og 2 er riktig etter fasiten («slettes etter 30 dager» godtas).
- Funn: T2 trodde også at «Fullfør» lagret oppgaven (samme funn som T1), og foreslår at lagreknappen i «Ny oppgave» står nederst. Hendelser vises bare i Kalender, noe T2 reagerte på først.
- Del 2 sto først som «klarte: ja» med forslagene godtatt uten endring. Abhira så feilen og rettet det: T2 endret prioriteten fra Middels til Høy, så «klarte: ja» stemmer med manuset.

### Åpne punkter
Ingen nye.

## 2026-12-09 kl. 20:45 — Abhira Sivakumar

### Oppgave
Abhira la inn resultatene for T3 og ba om gjennomgang.

### Plan
- Sjekk T3 mot fasiten og reglene i manuset, avklar uklare felt med Abhira og commit.

### Resultat
- T3 committet og pushet til `docs/logger-abhira` (PR #16). «hun» byttet til «hen».
- Avklart med Abhira: del 2 er «ja» (T3 fikk ingen hjelp), og øktforslagene ble funnet «ja, selv via ✦-prikken».
- Spørsmål 1 og 2 er riktig etter fasiten.
- Funn: T3 forsto at «Fullfør» betyr å fullføre oppgaven og brukte tilbakeknappen, men syntes ordet var forvirrende. Tre av tre har reagert på «Fullfør».
- T2 er også ferdig: del 2 endret i KI-boksen (prioritet fra Middels til Høy).

### Åpne punkter
Ingen nye.

## 2026-12-09 kl. 21:30 — Abhira Sivakumar

### Oppgave
Abhira la inn resultatene for T4 og ba om gjennomgang.

### Plan
- Sjekk T4 mot fasiten og reglene i manuset og commit.

### Resultat
- T4 committet og pushet til `docs/logger-abhira` (PR #16) uten endringer. Alle felt henger sammen, og spørsmål 1 og 2 er riktig etter fasiten.
- Funn: T4 skrev fristen i tittelen før hen fant fristfeltet, og mener KI burde forstått fristen fra tittelen. I del 3 begynte T4 å legge vakten inn som oppgave, med tidspunktet i notatet, før hen byttet til hendelse. T4 trykket også på «Fullfør» uten å forstå at oppgaven havnet i Arkiv. Fire av fire har reagert på «Fullfør».

### Åpne punkter
Ingen nye.

## 2026-12-09 kl. 22:15 — Abhira Sivakumar

### Oppgave
Abhira la inn resultatene for T5 og ba om gjennomgang. Alle fem testene er gjennomført.

### Plan
- Sjekk T5 mot fasiten og reglene i manuset, avklar uklare felt med Abhira og commit.

### Resultat
- T5 committet og pushet til `docs/logger-abhira` (PR #16). Avklart med Abhira: «Andre funn» gjaldt T5, ikke T2, og T5 trykket bare *Godta* på økta.
- Foreløpig resultat (før opptellingen):

| | Spm. 1 | Spm. 2 | Del 2 | Del 3 |
|---|---|---|---|---|
| T1 | nei | nei | ja | ja |
| T2 | ja | ja | ja | ja |
| T3 | ja | ja | ja | ja |
| T4 | ja | ja | ja | ja |
| T5 | nei | ja | ja | ja |

- Del 2 klart uten hjelp: 5 av 5 (kriteriet er minst 4 av 5). Del 3: 5 av 5. Spørsmål 1: 3 av 5, spørsmål 2: 4 av 5. De som svarte feil på spørsmål 1, hadde ikke lest samtykketeksten.
- Funn: tre av fem (T1, T2, T4) trykket på «Fullfør» ved en feil og fikk oppgaven i Arkiv; T3 forsto knappen, men syntes ordet var forvirrende; T5 brukte tilbakepilen uten problemer. To (T4, T5) ønsket at fristen ble fanget opp fra tittelen. T5 ønsket tydeligere fargeskille mellom hendelser og oppgaver i Kalender. Alle fant vakten i Kalender.
- Testserveren er stoppet og testkopien `../G43-brukertest` fjernet (worktree koblet fra og mappa slettet; bare fiktive testdata og pakker lå der).

### Åpne punkter
- Tell opp og skriv resultatene 11.–12.12 (står allerede i `issues.md`).

## 2026-12-09 kl. 23:00 — Abhira Sivakumar

### Oppgave
Telle opp og skrive resultatene fra brukertest 4.9 og 6.7, etter «Etter alle fem» i manuset.

### Plan
- Samle T1–T5, regne ut resultat mot de tre målene og skrive `docs/brukertest/resultater-4-9.md` med tabell, funn, begrensninger og tiltak.
- Før funnene inn i `docs/stories/deferred-work.md` og noter i `sprint-status.yaml` at testene er kjørt.

### Resultat
- `docs/brukertest/resultater-4-9.md`: del 2 5 av 5 (nådd), samtykket 3 av 5 (ikke nådd), del 3 5 av 5 (nådd). Medianer: del 2 2:22, del 3 2:17. Begrensninger: ingen ekte KI, forberedte øktforslag, fjernstyring over Zoom, én testleder, fem testbrukere.
- `docs/stories/deferred-work.md`: ny seksjon «Funn fra brukertest 4.9 og 6.7» med fire punkter (*Fullfør* i oppgavedetaljen, samtykketeksten hoppes over, frist fra tittelen, fargeskille i Kalender).
- `docs/stories/sprint-status.yaml`: kommentarene på 4.9 og 6.7 sier at testene er kjørt og hvor resultatene står. Statusene er ikke endret.
- Committet og pushet til `docs/logger-abhira` (PR #16).
- Resultatene er lagt inn i `docs/refleksjonsrapport.md` (seksjonen med tall om prosjektet, etter linja om brukertesten), med lenke til `resultater-4-9.md` og en ny ✏️-plassholder for gruppas refleksjon. Rapporten er fortsatt ikke committet.

### Åpne punkter
- Gruppa avgjør hvilke funn fra brukertesten som rettes før 15.12 (særlig *Fullfør* og samtykket), og om 4.9 og 6.7 kan settes til done.

## 2026-12-10 kl. 15:00 — Abhira Sivakumar

### Oppgave
Abhira la inn stikkord fra Word-fila hun skrev under testen, som manglet i T1, T2 og T5.

### Plan
- Flytt teksten til «Stikkord fra testen» i hver fil (i T1 og T5 sto den rett under tabellen og ville blitt lest som en tabellrad), og ta funnet med i `resultater-4-9.md`.

### Resultat
- T1, T2 og T5: stikkordet om at testbrukeren sjelden leser samtykketekster står nå som punkt under «Stikkord fra testen» («sjeldent» rettet til «sjelden»). T3 og T4 er uendret.
- `resultater-4-9.md`: nytt punkt under «Del 1: samtykket»: tre av fem sa at de sjelden leser samtykketekster, også T2, som leste hele teksten under testen.
- Committet på `docs/logger-abhira`, ikke pushet.

### Åpne punkter
Ingen nye.

## 2026-12-10 kl. 15:45 — Abhira Sivakumar

### Oppgave
Rette skrivefeil i Abhiras personlige refleksjon (7.4) og lenken til brukertestresultatene i vedlegget, og forberede en beslutning om «Fullfør» til møtet 11.12 uten å endre koden.

### Plan
- Rett bare skrivefeil og tid i 7.4, ikke innholdet.
- Les `components/oppgavedetalj.tsx`, `oppgaveskjema.tsx`, DESIGN.md, EXPERIENCE.md, mockupene og e2e-testene, og skriv årsak og alternativer i agendaen.

### Resultat
- `docs/refleksjonsrapport.md` (ikke committet): «aboslutt» → «absolutt», dobbelt mellomrom, «personvernsvurderingen blir» → «personvernvurderingen ble», «Jeg spør også gjennom promptene» → «Jeg spurte ofte i promptene», og lenke til `brukertest/resultater-4-9.md` i vedlegget. Rapporten har om lag 4 820 ord av 3 000–5 000, før de andre har skrevet sine deler.
- Agenda 1c: tilbakeknappen i detaljen er en pil uten tekst, mens *Fullfør* er en stor primærknapp, og detaljen har ingen *Lagre*. Alternativ A (tekst på tilbakeknappen, én e2e-linje), B (*Fullfør* i sekundærstil, avvik fra mockup og DESIGN.md) og C (nytt ord, om lag ti e2e-linjer i fire filer, EXPERIENCE.md og mockup). Forslag: A og B.
- Ekstra funn: DESIGN.md sier *Lagre* nederst i Ny/Endre, mens mockupen og koden har den øverst.
- Committet på `docs/logger-abhira`, ikke pushet.

### Åpne punkter
- Lengden på refleksjonsrapporten tas opp 11.12 (agenda 5d).
