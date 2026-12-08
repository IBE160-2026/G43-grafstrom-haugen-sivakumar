# Epic 4 Context: KI-forslag til etikett, prioritet og sammendrag

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Når studenten har lagret en oppgave, får hun KI-forslag til etikett, prioritet og sammendrag, ett per felt, og godtar eller endrer hvert av dem med ett trykk. Svarer ikke KI, får hun regelbaserte forslag fra nøkkelord, så appen hjelper henne uansett. Har hun sagt nei til KI, kommer det ingen forslag. Epicen bygger hele KI-veien: kontrakt og utdrag i kjernen, `/api/ki` med mock-KI, Claude-kallet, klienten med tidsfrist og kallgrense, reglene for når KI spørres, KI-boksen og reserveløsningen. Forslagene skulle måles mot KI-testsettet, og epicen avsluttes med en brukertest. Fordi gruppa ikke skal betale for API-kall, er det ennå ikke vist at KI-veien virker mot en ekte modell. Gruppa vedtok derfor 2026-12-08 en ny, liten story: OpenRouter som proof-of-concept for KI-kallet, av som standard og bare med fiktive data. Skive 3 (økter) bruker samme vei uten nye kall eller ruter.

## Stories

- Story 4.1: KI-kontrakt og utdrag
- Story 4.2: Serverrute med mock-KI
- Story 4.3: Claude-kallet
- Story 4.4: KI-klient med tidsfrist og kallgrense
- Story 4.5: Når KI spørres
- Story 4.6: Godta og endre KI-forslag
- Story 4.7: Regelbaserte forslag når KI ikke svarer
- Story 4.8: Måle KI-forslagene mot testsettet
- Story 4.9: Brukertest av oppgaver, KI-forslag og samtykke
- Story 4.10 (Bør): Bytte ut telefonnumre og e-post før sending
- Ny story (vedtatt 2026-12-08, ikke ført i `epics.md` ennå): OpenRouter som proof-of-concept for KI-kallet

## Requirements & Constraints

- Oppgaven lagres straks ved «Lagre». Forslagene hentes etterpå, og lagringen venter aldri på dem (oppgaven står i lista innen 1 s, også med en mock som bruker 10 s).
- Forslag hentes bare når KI er på og oppgaven ikke har 🔒. Ny oppgave eller endret tekst gir feltforslag, bare endret frist gjør det ikke. KI foreslår aldri frist.
- Etikett er Privat, Skole eller Jobb. Prioritet er Lav, Middels eller Høy. All tekst, også sammendrag fra KI, er på norsk.
- Svaret kontrolleres før det vises. Ugyldige felt forkastes og får reserveforslag hver for seg.
- Reserveløsningen slår inn ved manglende nøkkel, tidsavbrudd, tomt eller ugyldig svar, avvisning, API-feil og kallgrense. Den gir bare etikett og prioritet, aldri sammendrag eller økter.
- KI får bare oppgavetekst, frist og notater (ikke notater når «Send aldri notater til KI» er på), aldri fornavnet og ingenting fra en 🔒-oppgave. Telefonnumre og e-post byttes med plassholdere. Navn maskeres ikke.
- Kall avbrytes etter 15 s. Én lagring gir høyst ett kall, og høyst 10 KI-kall per minutt per fane.
- Uten nøkkel virker alt unntatt KI-forslag. Automatiske tester bruker bare mock-svar og treffer aldri en ekte modell.
- Suksesskriterier: 16 av 20 etiketter og 14 av 20 prioriteringer i KI-testsettet. I brukertesten skal minst 4 av 5 klare oppgave + endret KI-forslag uten hjelp på 5 minutter, og minst 4 av 5 svare riktig på begge samtykkespørsmålene.
- **Ingen betalte API-kall (faglærer 2026-11-30).** Kriteriene som krever ekte modell (`effort` i 4.3, målingen i 4.8) er dokumentert som begrensning. Ny kode må ikke forutsette at KI svarer.
- **Betingelser for OpenRouter-storyen (2026-12-08):**
  - Av som standard. Bare gruppa slår det på, og bare med fiktive data.
  - Personverntekstene i `kjerne/tekster.ts` og PRD-en nevner Claude og Anthropic i USA (samtykke, demo-advarsel, erklæring, «Slett alle data»). Storyen endrer ikke samtykketeksten. Bruken av en annen leverandør føres som avvik i `prd-avvik.md`. Gratismodeller kan trene på dataene, derfor bare fiktive data.
  - Ugyldig eller tomt JSON-svar skal falle tilbake til reserveløsningen.
  - Kjernen, UI, ferdige stories og brukertesten endres ikke.
  - Bygges på `feat/openrouter` og slås sammen med `main` først etter brukertesten 10.12, senest 12.12 (ingen nye funksjoner 13.–15.12). Samtykkespørsmålene i testen bygger på Anthropic og reserveløsningen.
  - Gratismodeller (`:free`) tåler 50 forespørsler per døgn og 20 per minutt uten kjøp. Det holder til demo og én kjøring av testsettet.

## Technical Decisions

- **Kontrakt** i `kjerne/ki-kontrakt.ts` (zod). Forespørsel: `forslag` (`ønsker: { felt, økter }`, `utdrag`) eller `nyTid` (`øktId`, `utdrag`). Svar: `ok` (`felt`, `økter`, `forkastet`) eller `reserve` med `årsak` `ingen-nokkel | tidsavbrudd | tomt | ugyldig | avvist | api-feil | kallgrense`. En ny leverandør må gi samme form og samme årsaker.
- **Utdrag**: én ren funksjon i `kjerne/` er eneste kilde til det som sendes, også til en ny leverandør.
- **Eneste vei til KI** er `POST /api/ki` (route handler, ingen Server Actions). Ruta validerer mot kontrakten, avviser `Host` som ikke er `127.0.0.1` eller `localhost`, og logger aldri innhold. Kjernen kontrollerer svaret før det returneres.
- **Claude** i `server/claude.ts` med `import 'server-only'`: `claude-sonnet-5-5`, `messages.parse` med `zodOutputFormat`, `effort: "low"`, `maxRetries: 0`, ingen fallback-modell, serverfrist 13 000 ms, avbrytes ved `request.signal`. Systemprompten er norsk og ligger fast i `server/`. Claude-koden beholdes.
- **OpenRouter-forslaget**: `server/openrouter.ts` (fetch, samme resultattype som Claude-kallet), valgt i ruta med `KI_LEVERANDØR=openrouter` og nøkkelen `OPENROUTER_API_KEY`. Begge variablene i `.env.example`, med enhetstester og en kort spec.
- **Nøkler er hemmelige og bare på serveren**: i `.env.local` (ikke i Git), lest bare i `server/` med `server-only`. Ingen `NEXT_PUBLIC_`-variabler for KI. Uten nøkkel gir serveren `reserve: ingen-nokkel`.
- **Mock-KI** finnes bare i `server/mock.ts` og erstatter bare selve modellkallet. Med `KI_MOCK=1` velger headeren `x-ki-mock` et fast svar fra `tests/ki-testsett/mock/` (`gyldig`, `ugyldig`, `tomt`, `tidsavbrudd`, `treg-10s`, `okter-gyldig`, `okter-bryter-fr49`, `ny-tid`). Uten header brukes `gyldig`, og ukjent verdi gir 400 `reserve: ugyldig`. Med `NODE_ENV=production` eller uten `KI_MOCK=1` ignoreres headeren. Mocken sjekkes før leverandør og nøkkel, slik at e2e aldri treffer en ekte modell.
- **Klient**: `lib/ki/` er eneste kode som kaller `/api/ki`, med `AbortSignal.timeout(15000)`. Kallgrensen (glidende vindu, 10 kall per 60 s, per fane) ligger i `lib/ki/kallgrense.ts`.
- **Reserve**: én tabell i `kjerne/reserve.ts` (kalltype × årsak), med nøkkelordene fra story 2.1.
- **Livsløp**: `kjerne/ki-trigger.ts` avgjør `ønsker`. Kall startes bare av kommandoer, aldri ved oppstart, import eller visning. `ventendeKall` med `crypto.randomUUID()` hindrer at gamle svar brukes. `kiErPå` og `kanSendes` i `kjerne/samtykke.ts` er de eneste stedene som avgjør om KI brukes.
- **Lagret form**: `oppgave.forslag` med felt `{ verdi, kilde: "ki" | "regelbasert" }`. Nye felt krever ny skjemaversjon og migrering med test.
- **Tester**: Vitest for kontrakt, utdrag, trigger, reserve og kallgrense. Playwright med mock-headerne og axe-sjekk.

## UX & Interaction Patterns

- **KI-boksen** står på oppgavedetaljen med «✦ KI-forslag», én rad per felt med *Godta* og *Endre*, *Godta alle* og «Frist: ingen foreslått – legg til selv». Skeleton «✦ Lager forslag …» mens KI henter, og «3 KI-forslag klare» med `aria-live="polite"`.
- **Reserve**: merket «regelbasert» på hver rad og linjen «Forslag basert på nøkkelord – KI var ikke tilgjengelig» ordrett. Ingen sammendrag. **KI av eller 🔒**: ingen KI-boks.
- Fastsatte tekster ligger ordrett i `kjerne/tekster.ts`. WCAG 2.1 AA og trykkflater på minst 44 px.

## Cross-Story Dependencies

- Status 2026-12-08: 4.1–4.8 og 4.10 er done. 4.3 er godkjent med begrensning (det ekte kallet ga `api-feil` fordi kontoen mangler kreditt). 4.8 leverte ingen måling og ingen måleskript, bare begrensningen og et forslag til fasit i `tests/ki-testsett/README.md`.
- 4.9 kjøres 10.12 på commit `7fc7cd7`. Abhira tester alle fem og teller opp 11.–12.12. Brukertesten 6.7 kjøres i samme økt.
- OpenRouter-storyen: Sabrina skriver spec og bygger på `feat/openrouter` (9.–10.12), Stine går gjennom (11.12), og den slås sammen etter brukertesten, senest 12.12. Den gir et bevis på at KI-veien virker og kan gi en kjøring av KI-testsettet (4.8). Den må ikke endre det som ble testet i 4.9.
- Epic 6 (6.5, 6.6, 6.9) bruker samme vei for `ønsker.økter` og `nyTid`. En ny leverandør må derfor også gi gyldige `økter` og `nyTid`, eller falle tilbake til reserve.
