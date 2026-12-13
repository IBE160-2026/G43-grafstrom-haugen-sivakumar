# Utsatt arbeid

- source_spec: `docs/stories/spec-1-1-gjor-prosjektet-klart-etter-arkitekturen.md`
  summary: (Løst i story 1.2.) Fjern `passWithNoTests` i `vitest.config.mts` og `--pass-with-no-tests` i `test:e2e` når første test finnes i hver mappe. Begge flaggene er fjernet.
  evidence: Med flaggene gikk `npm test` og `npm run test:e2e` grønt selv om en feil glob eller mappe gjorde at ingen tester ble kjørt.
- source_spec: `docs/stories/spec-1-1-gjor-prosjektet-klart-etter-arkitekturen.md`
  summary: (Løst i story 4.3 med beslutning B: mocken brukes bare når `KI_MOCK === "1"` og `NODE_ENV !== "production"`. `npm run dev` med `KI_MOCK=1` i `.env.local` mocker fortsatt; akseptert av Sabrina, `.env.example` sier at variabelen bare er for tester.) Sørg i story 4.2/4.3 for at mock-KI sjekkes før nøkkelen brukes, og at `KI_MOCK=1` aldri gir stille mock ved vanlig bruk (uverifisert, middels).
  evidence: Playwrights dev-server laster `.env.local` med `ANTHROPIC_API_KEY`; garantien om at e2e aldri bruker ekte Claude hviler på rekkefølgen i `server/`. Avgjøres når ruta og mocken bygges.
- source_spec: `docs/stories/spec-1-1-gjor-prosjektet-klart-etter-arkitekturen.md`
  summary: Vurder en automatisk sjekk av at `dev` og `start` bare lytter på 127.0.0.1.
  evidence: Fjernes `-H 127.0.0.1`, går alle tester fortsatt grønt; i dag sjekkes det bare med manuell curl. **Lukket uten endring 2026-12-07** (retrospektiv Epic 1, tiltak 3): `dev` og `start` i `package.json` har `-H 127.0.0.1`, og Playwright starter serveren med `npm run dev` og går mot `http://127.0.0.1:3001` (`playwright.config.ts`). Flagget kan bare forsvinne ved en bevisst endring i `package.json`, og den går gjennom gjennomgang. En test som starter en server og prøver en annen adresse, gir lite igjen før fristen 15.12.
- source_spec: `docs/stories/spec-3-1-fastsatte-tekster-i-kjernen.md`
  summary: Sjekk i `tests/kjerne/tekster.test.ts` at hver «…»-, *…*- og **…**-enhet i KI-påminnelser, Innhold i Personvern og data og dialoglinjene har en konstant i `kjerne/tekster.ts`.
  evidence: I dag går sjekken bare fra kode til EXPERIENCE.md for disse deltekstene; en ny påminnelse lagt til i EXPERIENCE.md gir fortsatt grønn test. Trenger en liste over sitater som ikke er UI-tekst («Nei», «opptatt», «Godkjent 9.11.2026 (tekst v2)»). **Lukket uten endring 2026-12-02** (retrospektiv Epic 3, tiltak 3): sjekken fra kode til EXPERIENCE.md fanger at en eksisterende tekst glir, og det er den vanlige feilen. Den andre veien krever en liste over sitater som ikke er UI-tekst og gir falske treff, og kostnaden står ikke i forhold til nytten før fristen 15.12. En story som legger en ny fastsatt tekst inn i EXPERIENCE.md, må legge til konstanten selv, og gjennomgangen sjekker det.
- source_spec: `docs/stories/spec-3-1-fastsatte-tekster-i-kjernen.md`
  summary: (Løst i story 3.1 del 2: `kjerne/samtykke.ts` med `kiErPå` og `kanSendes`, testet i `tests/kjerne/samtykke.test.ts`.) Bygg resten av story 3.1: `kjerne/samtykke.ts` med `kiErPå(dokument)` og `kanSendes(oppgave, dokument)`, som importerer `GJELDENDE_SAMTYKKEVERSJON` fra `kjerne/tekster.ts`, med Vitest for ja, nei, `null` og gammel tekstversjon.
  evidence: Specen dekket bare tekstdelen fordi dokumentskjemaet fra story 1.2 ikke fantes ennå.
- source_spec: `docs/stories/spec-1-2-lagringsformat-som-taler-nye-versjoner.md`
  summary: (Løst i story 1.3: abonnementet validerer med `dokumentSkjema` før `skriv`.) La butikken i 1.3 (eller `skriv()`) validere dokumentet før lagring, så en feil i en kommando ikke gjør neste `les()` `ugyldig`.
  evidence: `skriv()` lagrer det den får; lesingen er streng, så et ugyldig dokument sender appen til feilsiden.
- source_spec: `docs/stories/spec-1-2-lagringsformat-som-taler-nye-versjoner.md`
  summary: Når første migrering legges til: hindre at en fane med gammel versjon skriver over et dokument fra nyere versjon.
  evidence: `skriv()` sjekker ikke `schemaVersion` på det som allerede er lagret. **Utsatt til v2 2026-12-07** (retrospektiv Epic 1, tiltak 3): skjemaet er fortsatt versjon 1, og `MIGRERINGER` i `kjerne/migrering.ts` er tom, så feilen kan ikke oppstå i v1. Punktet gjelder den som legger inn første migrering.
- source_spec: `docs/stories/spec-1-2-lagringsformat-som-taler-nye-versjoner.md`
  summary: Vurder ESLint-regler som hindrer `localStorage` utenfor `lib/storage/` og klokke/nettleser i `kjerne/`. **Løst 2026-12-01** (retrospektiv Epic 1): `eslint.config.mjs` har `no-restricted-imports`, `no-restricted-globals`, `no-restricted-properties` og `no-restricted-syntax` for AD-1, AD-3 og AD-5.
  evidence: AD-1 og AD-3 sjekkes i dag bare med manuell `git grep`.
- source_spec: `docs/stories/spec-1-3-appen-husker-og-folger-klokka.md`
  summary: Story 1.4 (Lena) gir feilsiden, dialogen og lagringsbanneret farger, fokusring og varselfarge på *Slett alt*, og kjører axe på banner- og dialogtilstanden.
  evidence: 1.3 la bevisst ingen stil (tokens kommer i 1.4); EXPERIENCE.md krever varselfarge og synlig fokusring. **Løst i story 1.4** (merket 2026-12-07, retrospektiv Epic 1, tiltak 3): `tests/e2e/lagring.spec.ts` kjører axe på feilsiden, på «Slette alle data?»-dialogen fra feilsiden og på lagringsbanneret, i lys modus. Mørk modus: se punktet under 1.4.
- source_spec: `docs/stories/spec-6-4-oktgrenser-i-kjernen.md`
  summary: Godtak (6.6) og merket «⚠ Kolliderer med <tittel>» (6.8) trenger en egen kollisjonsfunksjon som finner overlapp med hendelser og godtatte økter uavhengig av de andre FR-49-reglene, og som gir tilbake hendelsen/økta det kolliderer med.
  evidence: `sjekkØktforslag` stopper ved første brudd og gir bare en årsakskode, så en kollisjon skjules bak f.eks. `fortid` eller `utenfor-dagtid` (manuelle økter har ingen FR-49-grenser), og tittelen til merket kan ikke fylles inn. Design Notes i spesifikasjonen for 6.4 antar feilaktig at 6.6 kan bruke `sjekkØktforslag` direkte.

## Deferred from: code review of spec-1-4-appens-ramme-navigasjon-og-utseende (2026-11-28)

- Tema-skriptet (`lib/storage/tema-skript.ts`) ser ikke på `schemaVersion`; når en migrering endrer `innstillinger`, kan eldre dokumenter gi blink i standardtema til `TemaSynk` retter det. **Utsatt til v2 2026-12-07** (retrospektiv Epic 1, tiltak 3): som punktet om `skriv()` under 1.2 kan dette bare skje etter første migrering, og skjemaet er fortsatt versjon 1.
- axe kjøres ikke på feilsiden, «Slette alle data?»-dialogen og lagringsbanneret i mørk modus; dagens tokens består (ca. 7,5:1), men en senere endring av `--warn` i mørk modus fanges ikke. **Delvis løst, resten lukket uten endring 2026-12-07** (retrospektiv Epic 1, tiltak 3): «Slette alle data?»-dialogen kjøres med axe i begge moduser (`tests/e2e/slett-alle-data.spec.ts:198`), og `tests/e2e/tema.spec.ts` kjører axe på Oppgaver og Innstillinger i alle seks temaer i lys og mørk modus. Feilsiden og banneret har axe bare i lys modus. De bruker de samme tokenene som er sjekket i mørk modus andre steder, og `--warn` endres ikke før fristen.
- source_spec: `docs/stories/spec-1-5-se-oppgavene-i-de-smarte-listene.md`
  summary: Kjør axe på oppgavelista i mørk modus og med «Ingen frist» lukket.
  evidence: axe kjøres i dag bare i lys modus med blått tema; `warn` og `text-muted` på `surface-base` har annen kontrast i mørk modus. **Løst i senere stories** (merket 2026-12-07, retrospektiv Epic 1, tiltak 3): oppgavelista med rader sjekkes med axe i mørk modus i `tests/e2e/avhuking.spec.ts` (snackbaren), `tests/e2e/dagens-hendelser.spec.ts` og `tests/e2e/tema.spec.ts` (alle temaer). «Ingen frist» lukket har ingen egen axe-test, men det endrer bare hvilke rader som vises, ikke fargene.
- source_spec: `docs/stories/spec-3-2-personvernerklaering-ett-klikk-unna.md`
  summary: Når Personvern og data finnes (3.4), bør erklæringen si hvor KI slås av og hvor data slettes, og «Personvern og data» legges over lenken i sidemenyen.
  evidence: Erklæringen sier bare «når som helst», og PC-lenken står i dag rett under Innstillinger fordi /personvern ikke finnes. **Delvis løst** (merket 2026-12-02, retrospektiv Epic 3, tiltak 2): erklæringen sier hvor KI slås av («Innstillinger → Personvern og data», `SAMTYKKETEKST.duBestemmer` og `utenKi` i `kjerne/tekster.ts`), og *Personvern og data* står over lenken til erklæringen i sidemenyen (`components/ramme.tsx`). **Resten løst 2026-12-02** (retrospektiv Epic 3, tiltak 3): «Hva appen lagrer» i `app/personvernerklaering/page.tsx` sier nå at alt slettes med *Slett alle data* i Innstillinger → Personvern og data, testet i `tests/e2e/personvernerklaering.spec.ts`.
- source_spec: `docs/stories/spec-3-2-personvernerklaering-ett-klikk-unna.md`
  summary: Omdirigeringen til /oppstart i 3.3 må unnta /personvernerklaering, slik at erklæringen kan leses fra oppsettet.
  evidence: Unntaket står bare i Design Notes i 3.2; ruta er en privat konstant i components/ramme.tsx. **Løst** (merket 2026-12-02, retrospektiv Epic 3, tiltak 2): `omdirigering` i `components/app-tilstand.tsx:20` unntar `PERSONVERNERKLÆRING`, testet i `tests/e2e/oppstart.spec.ts` («personvernerklæringen kan leses uten å ha svart»).
- source_spec: `docs/stories/spec-3-2-personvernerklaering-ett-klikk-unna.md`
  summary: Erklæringen kan ikke nås når feilsiden vises (data kan ikke leses).
  evidence: AppTilstand viser Feilside i stedet for rammen og sidene; godtatt i intent-matrisen for 3.2. **Løst 2026-12-02** (retrospektiv Epic 3, tiltak 3): feilsiden har `PersonvernLenke` nederst, og `AppTilstand` viser erklæringen i rammen også når dataene ikke kan leses; lageret endres ikke (`tests/e2e/lagring.spec.ts`, `tests/e2e/personvernerklaering.spec.ts`).
- source_spec: `docs/stories/spec-3-2-personvernerklaering-ett-klikk-unna.md`
  summary: Sjekk kontrasten på personvernlenken på mobil med en egen test (farge mot --surface-base, lys og mørk).
  evidence: Lenken ligger i .glod-kolonnen med gradient som bakgrunn, så axe legger den under incomplete, ikke violations. **Løst 2026-12-02** (retrospektiv Epic 3, tiltak 3): lenken står nederst, minst 699 px ned i kolonnen også på tomme sider, mens gløden er borte etter 238 px, så bakgrunnen er `surface-base`: 4,51 i lys og 6,96 i mørk modus. Testen «mobil: lenken står under gløden og har kontrast minst 4,5» i `tests/e2e/personvernerklaering.spec.ts` sjekker plasseringen og kontrasten i begge moduser. Lys modus har liten margin; inne i gløden ville `text-muted` gitt 2,9–3,9, mens `text-on-glow` gir minst 5,1.
- source_spec: `docs/stories/spec-2-7-prosjekter-i-innstillinger.md`
  summary: Lag en felles bekreftelsesdialog («Er du sikker?») og felles knappestiler når story 2.4 trenger den tredje.
  evidence: `components/feilside.tsx` og `components/innstillinger.tsx` har hver sin kopi av `<dialog>`-oppsettet og `SEKUNDÆR`/`FARE`. **Knappestilene løst 2026-12-02** (retrospektiv Epic 1, tiltak 2): `components/knappestil.ts` har `KNAPP`, `PRIMÆR`, `SEKUNDÆR`, `FARE` og de små variantene, og alle komponenter importerer derfra (også `oppstart.tsx`). **Dialogen løst 2026-12-02** (retrospektiv Epic 2, tiltak 7): «Er du sikker?» for prosjekter i `innstillinger.tsx` og «Forkaste endringene?» i `Skjemaramme` (`oppgaveskjema.tsx`) bruker nå `Slettedialog`, som har fått valgfri `tekst`. Filterarket i `filterlinje.tsx` er et ark med valg, ikke en bekreftelse, og beholder sin egen `<dialog>` (bare *Ferdig* bruker nå `SEKUNDÆR`).
- source_spec: `docs/stories/spec-3-1-samtykke-i-kjernen.md`
  summary: Sjekk automatisk (Vitest eller ESLint) at `samtykke.svar` og `samtykke.tekstversjon` bare sammenlignes i `kjerne/samtykke.ts`, så AD-12 håndheves når 3.3, 3.4 og 4.5 tar `kiErPå`/`kanSendes` i bruk.
  evidence: I dag sjekkes det bare med manuell `grep` i Verification. En ny `samtykke?.svar === "ja"` i en komponent gir grønne tester. Samme slags hull som punktet om ESLint-regler for AD-1/AD-3.
- source_spec: `docs/stories/spec-3-3-forstegangsoppsett-med-fornavn-og-ki-valg.md`
  summary: Uten svart KI-valg viser personvernerklæringen rammen med menyene; går hun videre via menyen i stedet for Tilbake, havner hun på steg 1 i stedet for steg 2.
  evidence: Omdirigeringen i `AppTilstand` går alltid til `/oppstart` uten `?steg=2`; fornavnet står likevel i feltet. **Løst 2026-12-02** (retrospektiv Epic 3, tiltak 3): med lagret fornavn går omdirigeringen til `/oppstart?steg=2`, men ikke rett etter import, der steg 1 viser at importen gikk bra (3.7). Uten fornavn (Hopp over) er det fortsatt steg 1. Testet i `tests/e2e/oppstart.spec.ts`.
- source_spec: `docs/stories/spec-2-5-filtrere-og-sortere.md`
  summary: E2e-tester mangler for lukkeveiene i filterarket og sorteringsmenyen utover Esc (klikk utenfor på PC, bakteppe på mobil, brytepunktbytte) og for at fokus går til «☰ Filter» etter «Fjern filter: …» og *Fjern filter*.
  evidence: Gjennomgangen av 2.5 (verification-gap) viste at å fjerne `pointerdown`-lytteren, bakteppets `onClick` eller `filterKnapp.current?.focus()` i `components/filterlinje.tsx`/`components/oppgaveliste.tsx` ikke får noen test i `tests/e2e/filter.spec.ts` til å feile. **Løst 2026-12-02** (retro-tiltak 3, Epic 2, Stine): nye tester i `tests/e2e/filter.spec.ts` for klikk utenfor nedtrekket og sorteringsmenyen, bakteppet på mobil, bytte til mobilbredde, og fokus til «☰ Filter» etter «Fjern filter: …» og *Fjern filter*. Kontrollert med mutasjoner: bakteppet, brytepunktet, begge fokusflyttingene og klikk utenfor sorteringsmenyen gjør hver en test rød. `pointerdown`-lytteren i `Filterark` gir ingen rød test, fordi `onBlur` på omslaget også lukker nedtrekket når et klikk utenfor flytter fokus. Lytteren er en reserve for klikk som ikke flytter fokus, og testen sjekker at klikk utenfor lukker.

- source_spec: `docs/stories/spec-1-6-opprette-en-oppgave.md`
  summary: IME-vakten (`isComposing`) på Enter i skrivefeltet i `components/oppgaver.tsx` har ingen test.
  evidence: Ingen test i diffen simulerer IME-skriving. Uten vakten ville Enter for å velge et IME-forslag åpne skjemaet med halvferdig tekst. Playwright kan ikke simulere ekte IME billig. **Lukket uten endring 2026-12-07** (retrospektiv Epic 1, tiltak 3): vakten er én linje (`components/oppgaver.tsx:104`), og det samme mønsteret står i `oppgavedetalj.tsx`, `hendelsesdetalj.tsx` og `oktskjema.tsx`. Appen er norsk, og målgruppen bruker sjelden IME. En test med falske `compositionstart`-hendelser ville teste nettleseren mer enn koden.

- source_spec: `docs/stories/spec-4-1-ki-kontrakt-og-utdrag.md`
  summary: (Løst i gjennomgangen av 4.1 2026-11-29: `passerForespørsel` krever nå at hvert ønsket felt står nøyaktig ett sted, og `kontrollerModellsvar` i spec 4.2 legger manglende felt i `forkastet`.) Story 4.2 må flytte ønskede felt som mangler i modellsvaret over til `forkastet`. `passerForespørsel` godtar et ønsket felt som verken står i `felt` eller `forkastet` ("høyst ett av stedene"), og da får feltet heller ikke noe reserveforslag.
  evidence: Uverifisert (medium). Om dette er et reelt problem, avgjøres av hvordan 4.2 bygger `ok`-svaret: får hvert ønsket felt alltid enten en verdi eller en plass i `forkastet`? En test i 4.2 der modellen utelater et ønsket felt, vil vise det.
- source_spec: `docs/stories/spec-4-1-ki-kontrakt-og-utdrag.md`
  summary: (Løst i story 4.3: `zodOutputFormat(modellsvarSkjema)` gir `required: ["felt", "økter"]` uten nullable verdier, så strukturert utdata gir alltid begge nøklene. Testet i `tests/server/claude.test.ts`.) `modellsvarSkjema` krever både `felt` og `økter` og avviser `null`. Mangler den ene nøkkelen i et svar, faller hele svaret til reserve, i stedet for at felt forkastes ett og ett (FR-14).
  evidence: Uverifisert (medium). Story 4.3 må bekrefte at strukturert utdata (`zodOutputFormat`) alltid gir begge nøklene uten `null`, eller gjøre skjemaet mildere med `.default()` eller `.nullish()`.
- source_spec: `docs/stories/spec-4-1-ki-kontrakt-og-utdrag.md`
  summary: Kommentaren øverst i `kjerne/reserve.ts` sier at `ki-kontrakt.ts` «finnes ikke ennå», og at 4.1 bør importere `Feltnavn` derfra. Den er nå utdatert: 4.1 har `FELTNAVN` med typesjekk begge veier.
  evidence: Spec 4.1 forbyr å endre `reserve.ts`. Kommentaren bør oppdateres neste gang fila endres, eller `Feltnavn` utledes av `FELTNAVN`.

## Deferred from: code review of spec-1-6-opprette-en-oppgave (2026-11-28)

- (Løst i `spec-frist-nedre-grense.md` 2026-11-29: `TIDLIGSTE_FRIST` = `2000-01-01` i `kjerne/oppgave.ts`, håndhevet av `sjekkUtkast` og satt som `min` på fristfeltet.) Fristfeltet godtar år som 0001 (gyldig `YYYY-MM-DD`), så en oppgave kan få en frist langt bak i tid og havne i Forfalt. Vurder `min` på feltet når skjemaet gjenbrukes i 1.7.
- source_spec: `docs/stories/spec-2-2-huke-av-en-oppgave-og-angre.md`
  summary: Test at fokus etter avhuking hopper over ringer som allerede animeres (to avhukinger innen 500 ms).
  evidence: `.filter(...)` på `avhukes` i `fullførOgFlyttFokus` er ikke testet; uten den kan fokus havne på `body`. **Løst 2026-12-01** (retrospektiv Epic 2): testen «fokus etter avhuking hopper over en ring som fortsatt animeres» i `tests/e2e/avhuking.spec.ts` feiler uten filteret.
- source_spec: `docs/stories/spec-2-3-arkiv-med-nedtelling.md`
  summary: Test `Meny` med to eller flere valg (piltaster rundt, Home/End, Shift+Tab) når *Slett nå* legges til i 2.4.
  evidence: Med bare *Gjenopprett* består tastaturtestene trivielt; `Meny` gjenbrukes i 2.4 og 6.2. **Løst 2026-12-01** (retrospektiv Epic 2): testen «Arkiv: menyen har Gjenopprett og Slett nå, ↑/↓ rundt og Home/End» i `tests/e2e/sletting.spec.ts:303`.

## Deferred from: code review of spec-4-1-ki-kontrakt-og-utdrag (2026-11-29)

- source_spec: `docs/stories/spec-4-1-ki-kontrakt-og-utdrag.md`
  summary: Story 5.7 må utvide gjentatte hendelser i `lagUtdrag` (`kjerne/utdrag.ts`). I dag regnes bare den lagrede raden som opptatt, ikke de senere forekomstene i perioden.
  evidence: Ingen del av appen lager hendelser med `gjentakelse` ennå. Uten utvidelse kan KI foreslå økter oppå ukentlige forelesninger. **Avklart 2026-12-02** i `docs/stories/spec-5-7-gjentakende-hendelser.md`: serien foldes ut ved lagring, så hver forekomst er en vanlig rad i `hendelser`, og `lagUtdrag` trenger ingen endring. 5.7 legger til en test i `tests/kjerne/utdrag.test.ts`.
- source_spec: `docs/stories/spec-4-1-ki-kontrakt-og-utdrag.md`
  summary: (Avklart i story 6.5: `kanSpørreOmØkter` i `ønskerVedLagring` gir `økter: false` når fristen er passert, så forslag med økter sendes ikke da. `nyTid` hører til 6.9.) Story 4.5 må avgjøre om `nyTid` og forslag med økter skal sendes når fristen er passert. `lagUtdrag` gir da ingen periode og tomme `hendelser` og `opptatt`.
  evidence: Triage #11 i spec 4.1 overlot dette til 4.5 uten at det ble ført opp her. **Avklart 2026-12-02** i `docs/stories/spec-6-9-foresla-ny-tid.md` (beslutning 4A): *Foreslå ny tid* vises og sendes bare når `kanSpørreOmØkter(frist, nå)` er sann, så `nyTid` sendes aldri med passert frist (`visForeslåNyTid` i `kjerne/ny-tid.ts`, testet i `tests/kjerne/ny-tid.test.ts`).
- source_spec: `docs/stories/spec-4-1-ki-kontrakt-og-utdrag.md`
  summary: (Prompt-delen løst i story 4.3: `server/systemprompt.ts` sier at en hendelse kan ha `dato` dagen før `periode.fra`. Overlappsjekken løst i story 6.5: `kontrollerModellsvar` sender alle `utdrag.hendelser` til `kontrollerØktforslag`, også nattevakt fra i går, testet i `tests/kjerne/ki-kontroll.test.ts`.) Prompten (4.3) og overlappsjekken (6.5) må vite at en nattevakt fra i går har `dato` dagen før `periode.fra`.
  evidence: `iPerioden` i `kjerne/utdrag.ts` tar med hendelser og økter fra i går som slutter i dag. Kode som krever at alt ligger i perioden, ville forkaste dem.

## Deferred from: code review of spec-4-2-serverrute-med-mock-ki (2026-11-29)

- source_spec: `docs/stories/spec-4-2-serverrute-med-mock-ki.md`
  summary: (Løst i story 4.3 med beslutning B: mocken brukes bare når `KI_MOCK === "1"` og `NODE_ENV !== "production"`. `npm run dev` med `KI_MOCK=1` i `.env.local` mocker fortsatt; akseptert av Sabrina, `.env.example` sier at variabelen bare er for tester.) Sørg for at `KI_MOCK=1` aldri gir stille mock ved vanlig bruk (resten av punktet fra spec-1-1). `/api/ki` bruker mock så lenge `KI_MOCK === "1"`, også ved `npm run dev` eller `npm start` med `KI_MOCK=1` i `.env.local`.
  evidence: Uverifisert (middels). Intent i 4.2 sa bare `KI_MOCK === "1"`. Avgjøres i 4.3, for eksempel med en vakt på `NODE_ENV` eller ved at Playwright setter variabelen bare for sin egen dev-server. En test som starter ruta med `KI_MOCK=1` uten testmiljø, vil vise det.
- source_spec: `docs/stories/spec-4-2-serverrute-med-mock-ki.md`
  summary: (Løst i story 6.5, beslutning 3: et beholdt forslag regnes som opptatt for de neste i samme svar, så overlapp gir `overlapp-økt`.) Like eller overlappende økter i samme modellsvar slipper gjennom både `kontrollerModellsvar` og `kontrollerØktforslag`.
  evidence: `kontrollerØktforslag` i `kjerne/okter.ts` sier selv «Overlapp mellom forslagene sjekkes ikke». Får betydning først i 6.5, når klienten viser øktforslag.
- source_spec: `docs/stories/spec-3-7-eksportere-og-importere-data.md`
  summary: Ved import bør KI-kall som alt er i gang for det gamle dokumentet, avbrytes eller ignoreres, så et svar ikke havner på en oppgave med samme id i det importerte dokumentet.
  evidence: Gjennomgang av 3.7 (funn 9). Ingen KI-kall finnes før Epic 4; avgjøres i 4.4 (KI-klient med tidsfrist og kallgrense), f.eks. ved å sjekke at dokumentet er det samme når svaret kommer. **Løst** (merket 2026-12-02, retrospektiv Epic 3, tiltak 2): `importert` setter `ventendeKall` til `null` på alle oppgaver (`kjerne/import.ts:19`, testet i `tests/kjerne/import.test.ts`), og `mottaKiSvar` forkaster et svar når id-en ikke er oppgavens ventende kall (`kjerne/ki-trigger.ts:135`, testet i «nyere kall eller ingen ventende kall: samme dokument» i `tests/kjerne/ki-trigger.test.ts`).

## Deferred from: code review of spec-4-3-claude-kallet (2026-11-29)

- source_spec: `docs/stories/spec-4-3-claude-kallet.md`
  summary: `nyTid` sender ikke hvor lang økta er eller når den ligger nå, siden økta som flyttes holdes utenfor `opptatt` (4.1). Modellen må derfor gjette varigheten.
  evidence: `nyTid`-forespørselen har bare `øktId` og `utdrag`, og systemprompten forklarer ikke varigheten. Hører til 6.9 (Bør): enten sendes varigheten i utdraget, eller så sier prompten hvordan den skal tolkes. **Løst 2026-12-02** i `docs/stories/spec-6-9-foresla-ny-tid.md` (beslutning 3A): `nyTid` har det valgfrie feltet `varighet` (heltall minutter, 1–1440, `kjerne/ki-kontrakt.ts`), klienten sender øktas varighet, og systemprompten ber om samme varighet (`PROMPTVERSJON` 2).
- source_spec: `docs/stories/spec-4-3-claude-kallet.md`
  summary: (Avklart i story 6.5: `kanSpørreOmØkter` hindrer forslagskall med økter når fristen er passert, og FR-49-kontrollen på serveren avviser datoer etter fristen og i fortiden. `nyTid` hører til 6.9.) Ved `ønsker.økter` eller `øktId` uten `utdrag.periode` (fristen er passert) sier prompten ikke at `økter` skal være `[]`, så modellen kan foreslå datoer utenfor perioden.
  evidence: Uverifisert (medium). Det avgjøres i 6.5: avviser kontrollen (FR-49) økter utenfor perioden, eller lar 4.5 og 6.5 være å sende slike kall? **Avklart for `nyTid` 2026-12-02** i `docs/stories/spec-6-9-foresla-ny-tid.md` (beslutning 4A): `nyTid` sendes bare når fristen finnes og ikke er passert, så utdraget har alltid `periode`. Prompten er ikke endret på dette punktet.
- source_spec: `docs/stories/spec-5-3-legge-inn-en-hendelse.md`
  summary: Ingen e2e-test sjekker at en halvt skrevet dato eller et halvt skrevet klokkeslett får Esc og tilbakepilen til å spørre «Forkaste endringene?», verken i hendelsesskjemaet eller for Frist i oppgaveskjemaet.
  evidence: Fjerner man `ufullstendig()` fra `endret` i `components/oppgaveskjema.tsx`, feiler ingen test. Alle testene fyller ut med hele verdier (`fill()`), og den eneste med halv dato (`ny-oppgave.spec.ts`) sjekker valideringen, ikke lukkingen.

## Deferred from: code review of spec-4-5-nar-ki-sporres (2026-11-29)

- source_spec: `docs/stories/spec-4-5-nar-ki-sporres.md`
  summary: (Løst i story 6.5: `mottaKiSvar` gir øktene nye id-er fra `nyId` og forkaster dem når fristen er endret siden kallet startet, beslutning 1.) `mottaKiSvar` ser bort fra `svar.økter` og beholder bare eksisterende `forslag.økter`. Når 6.5 slår på `ønsker.økter`, må øktforslagene fra svaret lagres (med ny `id`) og forkastes hvis fristen er endret siden kallet startet (AD-13).
  evidence: Gjennomgang av 4.5 (funn E8). I 4.5 er `ønsker.økter` alltid `false`, og da krever `passerForespørsel` tomme `økter`, så det gir ingen feil ennå.

## Deferred from: code review of spec-4-5-nar-ki-sporres.md (2026-11-30)

- source_spec: `docs/stories/spec-4-5-nar-ki-sporres.md`
  summary: (Løst i story 6.5: testene «frist passert, ny tekst» og «bare frist endret til en passert dato» i `tests/kjerne/ki-trigger.test.ts` feiler uten regelen.) Regelen `kanSpørreOmØkter` (beslutning A) blir aldri kalt fra `ønskerVedLagring`, fordi alle radene i tabellen har `økter: false`. Testen «frist passert» ville derfor bestått også uten regelen.
  evidence: Fjerner man `&& kanSpørreOmØkter(ny.frist, nå)` i `kjerne/ki-trigger.ts:73`, feiler ingen test. 6.5/6.9 må legge til tester av `ønskerVedLagring`: passert frist gir `økter: false`, frist i dag eller senere gir `true`, og bare frist med passert frist gir `null`.

## Deferred from: code review of spec-4-6-godta-og-endre-ki-forslag (2026-11-30)

- source_spec: `docs/stories/spec-4-6-godta-og-endre-ki-forslag.md`
  summary: Et sammendrag studenten har skrevet selv i Endre, vises med «✦» i detaljen og på kortet, som om det kom fra KI.
  evidence: Gjennomgang av 4.6 (funn B3). Fantes før 4.6, fordi Endre-skjemaet har hatt Sammendrag siden 1.7 og visningen alltid viser ✦. Rettingen krever at dokumentet lagrer hvor verdien kom fra (ny skjemaversjon) eller en annen regel for ✦. Godtatt for v1 av gruppa 2026-12-11 (gruppemøtet, sak 2a) og ført som avvik 28 i `prd-avvik.md`.

## Deferred from: code review of spec-5-3-legge-inn-en-hendelse (2026-11-30)

- source_spec: `docs/stories/spec-5-3-legge-inn-en-hendelse.md`
  summary: (Avklart i story 6.5: FR-49-grensene og mock-svarene står i `docs/stories/epic-6-context.md`, og 6.5 bruker dem.) Ved omskrivingen av `docs/stories/epic-5-context.md` i 5.3 falt to ting ut: FR-49-grensene (1–5 økter, 30 min–3 t, 07–23, ingen økt de 8 timene etter en nattevakt) og at mock-svarene fra 5.1 (ett gyldig, og ett med en økt som bryter FR-49) brukes i Epic 6.
  evidence: Gjennomgang av 5.3 (Blind Hunter). Begge står fortsatt i `docs/epics.md` (FR-49, FR-14). Ta dem med i `epic-6-context.md` når specene for 6.5 og 6.6 skrives, eller lag epic-5-konteksten på nytt.

## Deferred from: code review of spec-5-5-endre-og-slette-en-hendelse.md (2026-11-30)

- source_spec: `docs/stories/spec-5-5-endre-og-slette-en-hendelse.md`
  summary: `endreHendelse` og `slettHendelse` behandler en hendelse med `seriesId`/`gjentakelse` som en enkelthendelse. 5.7 må bestemme hva Endre og Slett gjør med serier («Bare denne / Denne og alle senere»).
  evidence: Gjennomgang av 5.5 (funn B4/E4). Ubekreftet som feil i dag, fordi ingen kode lager serier ennå (`nyHendelse` setter `seriesId: null`). Butikktesten viser at feltene på en seriehendelse kan endres. **Løst 2026-12-02** i `docs/stories/spec-5-7-gjentakende-hendelser.md`: `endreHendelse` og `slettHendelse` tar et omfang («Bare denne» / «Denne og alle senere») og bruker `endreSerie` og `slettSerie` i `kjerne/hendelser.ts`, og detaljen viser valget for en forekomst i en serie (`tests/kjerne/hendelser.test.ts`, `tests/e2e/hendelsesdetalj.spec.ts`).
- source_spec: `docs/stories/spec-5-5-endre-og-slette-en-hendelse.md`
  summary: Dobbel Esc eller dobbeltklikk på Tilbake før detaljen er borte kan kalle `router.back()` to ganger i `lukkDetalj` (`components/oppgaver.tsx`). Det gjelder både oppgave- og hendelsesdetaljen.
  evidence: Gjennomgang av 5.5 (funn E1). Ubekreftet: det må prøves i nettleseren om to raske kall faktisk går to steg tilbake. En sperre i `lukkDetalj` ville rette begge detaljene.
- source_spec: `docs/stories/spec-4-8-male-ki-forslagene-mot-testsettet.md`
  summary: Kjente svakheter i nøkkelordlista i `kjerne/reserve.ts` (bøyninger, sammensatte ord, «arbeidskrav») er ikke rettet.
  evidence: Overført til 4.8 i `.logs/stine-olsen/issues.md:8`, men spec 4.8 forbyr endring av `kjerne/reserve.ts` (faglærers råd: ingen KI-måling, bare dokumentasjon og fasit).
- source_spec: `docs/stories/spec-4-8-male-ki-forslagene-mot-testsettet.md`
  summary: (Avklart i story 6.5: kriteriet er erstattet av Vitest. Begge mock-svarene kjøres mot sin planleggingscase, og alle seks casene kjøres gjennom serverkontrollen med eksempeløktene fra README. At KI-forslagene ikke er målt, står som begrensning i spec 6.5.) Akseptkriteriet for øktforslag i Epic 6 (`docs/epics.md:1430`) forutsetter «skriptet fra story 4.8» og en ekte nøkkel, men 4.8 lager ikke noe skript.
  evidence: Beslutning 1A i spec 4.8 (ingen måleskript, ingen betalte kall etter faglærers råd 2026-11-30). Kriteriet må skrives om eller dokumenteres som begrensning når 6.5 spesifiseres.
- source_spec: `docs/stories/spec-4-7-regelbaserte-forslag-nar-ki-ikke-svarer.md`
  summary: Beslutning B i 4.7 (reservelinjen vises bare når alle radene er regelbaserte) står ikke som avvik i `EXPERIENCE.md` (:101, :154) eller `prd-avvik.md`.
  evidence: EXPERIENCE.md sier at boksen har reservelinjen «i tillegg» til merket. Beslutningen ble tatt av Abhira 2026-11-30 i spec 4.7; UX-dokumentet bør få samme regel. **Løst 2026-11-30:** EXPERIENCE.md:101 oppdatert (linje 154 og 385 gjelder når KI ikke er tilgjengelig, og stemmer).
- source_spec: `docs/stories/spec-6-1-legge-til-en-okt-selv.md`
  summary: Kalender viser ikke økter (hul ring på mobil, klokkeslett på PC); verken 6.1 eller 5.6 tar det med.
  evidence: Beslutning 1B i spec 6.1 flyttet visningen ut av 6.1, og spec 5.6 (Never, linje 45) utelater økter. Avtalt 2026-11-30: bygges etter 5.6, helst i 6.2, med øktene fra `kjerne/okt-liste.ts`. **Løst 2026-12-01** (merket 2026-12-10, retrospektiv Epic 6, tiltak 2): bygget som egne små stories etter 5.6, alle `done` og gått gjennom av Lena: rutenettet i `docs/stories/spec-okter-i-kalender-rutenett.md` (`dd20632`), dagslista i `docs/stories/spec-okter-i-kalender-dagsliste.md` (`56a5f14`) og titlene i `docs/stories/spec-okter-i-kalender-titler.md` (`f611272`). Se kommentaren på 6.1 i `sprint-status.yaml`.

## Deferred from: code review of spec-4-3-claude-kallet.md (2026-11-30)

- source_spec: `docs/stories/spec-4-3-claude-kallet.md`
  summary: Kjør kallet med ekte nøkkel og kreditt når det finnes (`npm run dev` uten `KI_MOCK`, én forespørsel med alle tre felt til `/api/ki`), og strek begrensningen i spec-4-3. Gir det 400 på `effort` sammen med `output_config.format`, rettes `server/claude.ts` i en egen bugfix-spec.
  evidence: Gjennomgang 2 av 4.3 (Stine 2026-11-30). Kallet fra Abhira 2026-11-29 ble avvist fordi kontoen mangler kreditt (`req_011ChY17U8FtykCdGvy8iBxQ`). Faglæreren sa 2026-11-30 at det skal dokumenteres som en begrensning, og 4.3 er satt til `done` med den.

## Videre arbeid (v2): ekte KI-kall (Abhira 2026-12-01)

Integrasjonen med Claude er bygget (`server/claude.ts`, story 4.3) og testet med mock, men ikke kjørt mot ekte KI: gruppa betaler ikke for API-kall (faglærer 2026-11-30). Dette er derfor ikke ny funksjonalitet, men kall og målinger som gjenstår. Alt under forutsetter kreditt på API-kontoen. I rapporten står det som første punkt i videre arbeid.

- source_spec: `docs/stories/spec-4-3-claude-kallet.md`
  summary: Kreditt på API-kontoen, og ett ekte kall som bekrefter at `server/claude.ts` virker (se punktet over fra gjennomgangen av 4.3).
  evidence: Kallet 2026-11-29 ble avvist fordi kontoen mangler kreditt (`req_011ChY17U8FtykCdGvy8iBxQ`). Uten nøkkel eller kreditt viser appen de regelbaserte forslagene fra 4.7.
- source_spec: `docs/stories/spec-4-8-male-ki-forslagene-mot-testsettet.md`
  summary: Måleskript som kjører KI-testsettet (`tests/ki-testsett/testsett.json`) mot ekte Claude, og måling mot suksesskriteriene: etikett ≥ 16/20, prioritet ≥ 14/20, smarte lister 20/20.
  evidence: Beslutning 1A i spec 4.8: ingen måleskript og ingen betalte kall. I dag er bare reserveløsningen talt opp (README i `tests/ki-testsett/`). **Delvis løst 2026-12-12** (PR #35): skriptet finnes for OpenRouter, og en gratismodell er målt (16/20 etiketter, 5/20 prioriteringer). Måling mot ekte Claude er fortsatt utsatt.
- source_spec: `docs/stories/spec-6-5-ki-foreslar-okter.md`
  summary: Hvis 6.5 blir med: mål øktforslagene fra ekte Claude mot planleggingscasene (alle forslag holder FR-49, hvert case får minst én økt).
  evidence: Spec 6.5 bytter måleskriptet med Vitest mot planleggingscasene (begrensning, jf. 4.8). Om 6.5, 6.6 og 6.9 kuttes eller gjøres mindre, venter på gruppa (2026-12-01).
- source_spec: `docs/brukertest/testmanus-4-9.md`
  summary: Ny brukertest med ekte KI-forslag, siden testbrukerne i 4.9 bare ser regelbaserte forslag.
  evidence: Testmanuset (forslag 2026-11-30/12-01) kjører testen uten API-nøkkel. Resultatet viser om testbrukerne klarer å endre et forslag, men ikke hvordan de opplever forslag fra KI.
- source_spec: `docs/epics.md`
  summary: Story 6.9 (Bør, Foreslå ny tid) hvis gruppa kutter den nå.
  evidence: Kuttrekkefølgen i `docs/epics.md:294` kutter Bør-stories i skive 3 først. Varigheten i `nyTid` er heller ikke avklart (punktet om `nyTid` over).

## Deferred from: code review of spec-6-5-ki-foreslar-okter (2026-12-01)

- source_spec: `docs/stories/spec-6-5-ki-foreslar-okter.md`
  summary: 6.6 må avgjøre om ubesvarte øktforslag skal fjernes når en økt legges til eller godtas på oppgaven (`leggTilØkt`). I dag står de, og regelen i 6.5 hindrer bare nye forslag.
  evidence: Triage #2. Godtak av ett forslag i 6.6 må ikke fjerne de andre, så regelen hører hjemme der. **Løst 2026-12-02** i `docs/stories/spec-6-6-godta-oktforslag.md` (beslutning 2A): ubesvarte øktforslag står når hun legger til en økt selv, og *Godta* på ett forslag fjerner ikke de andre. Testet i `tests/kjerne/ki-forslag.test.ts` og `tests/lib/butikk.test.ts`.
- source_spec: `docs/stories/spec-6-5-ki-foreslar-okter.md`
  summary: Øktforslag kontrolleres mot kalenderen slik den var da kallet startet. En hendelse eller en annen økt som legges til mens kallet pågår, kan derfor overlappe et lagret forslag. Det samme gjelder ubesvarte forslag på andre oppgaver, som ikke regnes som opptatt. 6.6 må sjekke kollisjon på nytt ved godtak.
  evidence: Triage #3 og #5. Medium, uverifisert i praksis. `mottaKiSvar` sjekker bare fristen, og `utdrag.opptatt` har bare godtatte økter. Epic-6-konteksten sier at kollisjon sjekkes ved godtak. **Løst 2026-12-02** i `docs/stories/spec-6-6-godta-oktforslag.md` (Design Notes, beslutning 4A): forslaget godtas også når det kolliderer (FR-50), og merket «⚠ Kolliderer med <tittel>» regnes ut ved visning av `øktmerker` (6.8) mot dagens hendelser. Overlapp med en annen økt gir ikke merke.
- source_spec: `docs/stories/spec-6-5-ki-foreslar-okter.md`
  summary: Et øktforslag som har startet, ligger i `forslag.økter` til neste `vedlikehold` (oppstart eller hver time), også når svaret kom sent. 6.6 må skjule eller sjekke passerte forslag på nytt når de vises og godtas.
  evidence: Triage #4. `utenPasserteØktforslag` kalles bare fra `vedlikehold`. **Løst 2026-12-02** i `docs/stories/spec-6-6-godta-oktforslag.md`: `øktforslagsrader` i `kjerne/ki-forslag.ts` skjuler forslag som har startet, og `godtaØktforslag` og `godtaAlle` godtar dem ikke.
- source_spec: `docs/stories/spec-6-5-ki-foreslar-okter.md`
  summary: Serverkontrollen (FR-49 mot utdraget) gjelder allerede `nyTid`, med `utdrag.opptatt` uten økta som flyttes. 6.9 bygger på dette. Fortsatt åpent for 6.9: prompten sier ikke at `økter` skal være `[]` når `utdrag.periode` mangler (fra 4.1 og 4.3).
  evidence: Triage #9 og #13. `innenforGrensene` i `kjerne/ki-kontroll.ts` kjøres for begge kalltypene. Punktene fra 4.1 og 4.3 ble avklart bare for forslagskall. **Avklart 2026-12-02** i `docs/stories/spec-6-9-foresla-ny-tid.md` (beslutning 4A): `nyTid` sendes bare med frist som ikke er passert, så `utdrag.periode` finnes alltid i et `nyTid`-kall fra appen.
- source_spec: `docs/stories/spec-6-5-ki-foreslar-okter.md`
  summary: Mockvalgene `okter-gyldig` og `okter-bryter-fr49` har faste datoer i november 2026. En e2e-test i 6.6 som bruker dem, må låse klokka til «nå» fra casen og bruke fristen og kalenderen fra casen. Ellers forkaster kontrollen alle øktene.
  evidence: Triage #15 (Verification Gap). Kontrollen bruker `utdrag.nå` og `oppgave.frist`. **Løst 2026-12-02** i `docs/stories/spec-6-6-godta-oktforslag.md`: `tests/e2e/okt-forslag.spec.ts` låser klokka til «nå» i case 1 og bruker fristen og hendelsene fra casen.

## Sjekket 2026-12-01: forslag etter Endre utenfor KI-boksen (Abhira)

- source_spec: `docs/stories/spec-4-6-godta-og-endre-ki-forslag.md`
  summary: Endrer studenten etikett, prioritet eller sammendrag med den vanlige *Endre*-knappen i detaljen (ikke *Endre* på en rad i KI-boksen), blir KI-forslaget for feltet stående. Boksen viser fortsatt det gamle forslaget, og *Godta* overskriver verdien hun valgte selv. Forslag til retting: `endreOppgave` fjerner forslaget for felt der verdien er endret (i kjernen, med Vitest og en e2e-test). Gruppa avgjør om det rettes før brukertest 4.9. **Løst 2026-12-01** i `docs/stories/spec-bugfiks-forslag-etter-endre.md` (Abhira bestilte rettingen før brukertesten).
  evidence: `endretOppgave` (`kjerne/oppgave.ts:133`) kopierer `forslag` uendret, og `besvarForslag` kalles bare når skjemaet er åpnet fra en rad i KI-boksen (`components/oppgaveskjema.tsx:192`, beslutning 1A i 4.6). Punktet ble notert i 1.7 og var ment for 4.6, men 4.6 dekket bare *Endre* i boksen. Testmanuset for 4.9 godtar «endre feltet selv» som løsning, så testbrukerne kan møte dette.
- source_spec: `docs/stories/spec-bugfiks-forslag-etter-endre.md`
  summary: Et KI-kall som pågår mens studenten lagrer en endret etikett, prioritet eller sammendrag med *Endre*, legger forslaget for feltet tilbake når svaret kommer, og *Godta* kan da overskrive verdien hun valgte (medium, fantes før rettingen).
  evidence: `mottaKiSvar` (`kjerne/ki-trigger.ts`) erstatter feltforslagene med svaret uten å se på felt som er endret siden kallet startet, og vanlig Endre uten endret tekst starter ikke nytt kall, så `ventendeKall` står. Sjeldent: svaret kommer vanligvis innen sekunder, og uten nøkkel (brukertest 4.9) med en gang. Retting: hopp over felt der verdien er endret siden kallet (sammenlign med `utdrag` i kallet), med Vitest.
- source_spec: `docs/stories/spec-okter-i-kalender-rutenett.md`
  summary: Økter i Kalender, del 2: øktkort (`Oktkort`) i dagslista for valgt dag, med ring som huker av, og trykk som åpner oppgavens detalj over Kalender og lukkes til samme dag (`Oktkort` trenger en `href`-prop som `Oppgavekort`). Rekkefølgen (hendelser og økter flettet etter start) og varselfarge på forfalte økter er bestemt i del 1 og gjelder også dagslista.
  evidence: Abhira delte specen 2026-12-01 fordi den ble ca. 2 200 tokens. I del 1 viser rutenettet øktene, men dagslista hopper over dem: en dag med bare økter har en tom dagsliste uten «Fri dag 🙌». Testen «økter: dagslista viser dem ikke ennå» i `tests/e2e/kalender.spec.ts` må skrives om i del 2. **Løst 2026-12-01** i `docs/stories/spec-okter-i-kalender-dagsliste.md`.
- source_spec: `docs/stories/spec-okter-i-kalender-rutenett.md`
  summary: Til Abhira (fra Lenas gjennomgang av del 1, 2026-12-01): en oppgavefrist kan forsvinne bak «+n til» i rutenettet på PC, fordi hendelser og økter står foran oppgavene (beslutning 1B) og bare 3 titler vises (`MAKS_I_DAG`).
  evidence: Sett i nettleser (1280 px): 16.12 med tre økter, et møte og fristen for «Vaktplan» viser bare de tre øktene, og møtet og fristen ligger i «+2 til» (`components/kalender.tsx:38`). På mobil synes fristen som fylt prikk. Mulig retting: oppgaver med frist først, eller alltid minst én plass til fristen. Lena godkjente del 1 med punktet notert. **Løst 2026-12-01** i `docs/stories/spec-okter-i-kalender-titler.md` (siste plass holdes av til fristen).
- source_spec: `docs/stories/spec-okter-i-kalender-rutenett.md`
  summary: Til Abhira (fra Lenas gjennomgang av del 1, 2026-12-01): økttitlene i rutenettet på PC blir kuttet før oppgavenavnet, så det står bare «09:00 Økt 1/…».
  evidence: Sett i nettleser (1280 px): titlene «HH:MM Økt n/N – <oppgave>» (`components/kalender.tsx:432`) får `truncate`, og cellene er for smale til at oppgavenavnet vises. Mulig retting: kortere form (for eksempel «09:00 <oppgave> 1/6»), eller oppgavenavnet først. Lena godkjente del 1 med punktet notert. **Løst 2026-12-01** i `docs/stories/spec-okter-i-kalender-titler.md` («09:00 Levere rapport 1/3»).

## Deferred from: code review of spec-6-5-ki-foreslar-okter.md (2026-12-01)

- source_spec: `docs/stories/spec-6-5-ki-foreslar-okter.md`
  summary: Serverkontrollen (`innenforGrensene` i `kjerne/ki-kontroll.ts`) beholder ingen økter når utdraget ikke har frist. Da blir hvert `nyTid`-kall på en oppgave uten frist `reserve: tomt`, selv om manuelle økter er lov på slike oppgaver. 6.9 må bestemme hva som skal gjelde.
  evidence: Gjennomgang av 6.5 (Stine, Edge Case Hunter og Acceptance Auditor). Står i Implementation Notes i spec 6.5, men punktet for 6.9 sier bare at kontrollen gjelder `nyTid`. **Avklart 2026-12-02** i `docs/stories/spec-6-9-foresla-ny-tid.md` (beslutning 4A): uten frist vises bare *Endre tid*, og `nyTid` sendes ikke. Kontrollen er ikke endret.
- source_spec: `docs/stories/spec-6-5-ki-foreslar-okter.md`
  summary: AD-14 i `docs/epics.md:146`, `docs/stories/epic-4-context.md:42` og arkitekturen viser bare `gyldig | ugyldig | tomt | tidsavbrudd | treg-10s` for `x-ki-mock`. `MOCKVALG` har nå også `okter-gyldig` og `okter-bryter-fr49`.
  evidence: Gjennomgang av 6.5 (Blind Hunter). 6.6 trenger valgene når e2e for øktforslag skrives. **Løst 2026-12-02** i 6.9 for `docs/epics.md` (AD-14 viser nå også `okter-gyldig`, `okter-bryter-fr49` og `ny-tid`) og `tests/ki-testsett/README.md`. `docs/stories/epic-4-context.md` og arkitekturen er ikke endret. **Løst 2026-12-04** for `docs/stories/epic-4-context.md` og AD-14 i `ARCHITECTURE-SPINE.md` (alle åtte verdiene, ukjent verdi gir 400, og headeren ignoreres også med `NODE_ENV=production`).

## Deferred from: code review of a7da4f1 og 6dfed33 (2026-12-02)

- source_spec: none (retro-tiltak 7 og 13, commits `a7da4f1` og `6dfed33`)
  summary: Personvernlenken på mobil kan havne inne i gløden når skjermen er lav (for eksempel liggende telefon, ca. 360 px høy), og kontrasten kan da falle under 4,5:1. Uverifisert, medium hvis det stemmer.
  evidence: Lenken står med `mt-auto` nederst i kolonnen med `.glod` (`components/ramme.tsx:203`), og kontrasttesten i `tests/e2e/personvernerklaering.spec.ts` antar at toppen er over 238 px (70 % av 340 px-gløden i `app/globals.css`) i en vanlig mobilvisning. Avgjøres ved å måle plassering og kontrast med en lav visning (for eksempel 640 × 360) på en side med lite innhold.

## Deferred from: code review of spec-6-9-foresla-ny-tid (2026-12-02)

- source_spec: `docs/stories/spec-6-9-foresla-ny-tid.md`
  summary: AD-14 i `docs/stories/epic-4-context.md` og i arkitekturen viser fortsatt bare `gyldig | ugyldig | tomt | tidsavbrudd | treg-10s` for `x-ki-mock`, uten `okter-gyldig`, `okter-bryter-fr49` og `ny-tid`.
  evidence: Triage #8 i spec 6.9 (Blind Hunter). `docs/epics.md` og `tests/ki-testsett/README.md` er oppdatert i 6.9, men punktet over fra 6.5 er merket løst uten de to andre filene. **Løst 2026-12-04:** `docs/stories/epic-4-context.md` og AD-14 i `docs/architecture/architecture-G43-grafstrom-haugen-sivakumar-2026-11-26/ARCHITECTURE-SPINE.md` viser nå alle åtte verdiene fra `MOCKVALG` i `server/mock.ts`.

## Deferred from: code review of spec-4-11-openrouter-proof-of-concept (2026-12-11)

- source_spec: `docs/stories/spec-4-11-openrouter-proof-of-concept.md`
  summary: At `$schema` fjernes fra JSON Schema-et i `response_format` (`server/openrouter.ts:21`), er ikke låst av en test. Tas det bort, sender appen et annet skjema uten at noen test går rød.
  evidence: Funnet av verifiseringsgranskeren i Stines gjennomgang av PR #12. Utsatt fordi 4.11 er en proof-of-concept som er av som standard, og en feil gir regelbaserte forslag. Legg til `expect(body.response_format.json_schema.schema).not.toHaveProperty("$schema")` hvis skjemaet endres.

## Ideer til videre arbeid (fra Abhiras åpne punkter, 2026-12-03)

- source_spec: `docs/stories/spec-3-7-eksportere-og-importere-data.md`
  summary: Oppfordre til eksport før import, siden importen erstatter alle data uten sikkerhetskopi.
  evidence: Idé fra gjennomgangen av 3.4–3.7 (`.logs/abhira/966-…`). UX-en i `EXPERIENCE.md` sier at import erstatter alt etter en bekreftelse, så dette er en forbedring, ikke en feil.
- source_spec: `docs/stories/spec-1-6-opprette-en-oppgave.md`
  summary: Egen feilmelding når fristen er en ekte dato før 2000-01-01, i stedet for den generelle «Skriv inn en gyldig dato».
  evidence: Fra økta om nedre grense for frist (`.logs/abhira/964-…`). Krever en ny tekst i `kjerne/tekster.ts` og i `EXPERIENCE.md`.
- source_spec: `docs/stories/spec-6-8-merker-pa-okter-som-kolliderer-eller-ligger-etter-fristen.md`
  summary: Vise kollisjonsmerket («⚠ Kolliderer med …») også i Kalender-rutenettet, ikke bare på øktkortene.
  evidence: Fra Abhiras gjennomgang av 6.8 (`.logs/abhira/947-…`). I dag viser rutenettet bare forfalte økter i varselfarge.

## Kjent avvik fra retrospektivet for Epic 5 (2026-12-04)

- source_spec: `docs/stories/spec-5-6-kalender-med-manedsvisning.md`
  summary: En nattevakt vises bare på startdagen i Kalender, men kollisjonsmerket fra 6.8 regner den også inn i neste dag. En økt neste morgen kan derfor få «⚠ Kolliderer med <vakt>» på en dag der vakten ikke står i Kalender. Godtatt for v1. Mulig retting i v2: vise nattevakten også på dagen den slutter (for eksempel «til 07:30»), både i rutenettet og i dagslista.
  evidence: Hver regel er dokumentert hver for seg: spec 5.6 (Design Notes, «Nattevakter vises bare på startdagen») og spec 6.8 (Boundaries, «Nattevakter regnes til neste dag»). Koden: `kjerne/kalender.ts:14` og `intervall` i `kjerne/okter.ts:70-74`. Kombinasjonen ble funnet i retrospektivet for Epic 5 (`docs/stories/epic-5-retro-2026-12-04.md`, tiltak 3).
- source_spec: `docs/stories/spec-4-11-openrouter-proof-of-concept.md`
  summary: `docs/stories/epic-4-context.md` sier at Sabrina bygger 4.11 og nevner to variabler, og omskrivingen 2026-12-08 tok bort detaljer om `ventendeKall`, lagret form, 4.7-beslutningene og UX som 6.5, 6.6 og 6.9 kan trenge.
  evidence: Funnet av blind-granskeren i 4.11; sprint-status sier Lena bygger, og koden har tre variabler. Konteksten lages på nytt fra `docs/` neste gang en Epic 4-story bygges.

## Funn fra brukertest 4.9 og 6.7 (Abhira 2026-12-09)

Fra [resultater-4-9.md](../brukertest/resultater-4-9.md). Gruppa avgjør hva som rettes før fristen 15.12.

- source_spec: `docs/stories/spec-2-2-huke-av-en-oppgave-og-angre.md`
  summary: (Løst 2026-12-11 i 1c, ordet «Arkiver» valgt bort.) *Fullfør* i oppgavedetaljen forveksles med tilbake eller lagre. Vurder et tydeligere ord (testbrukerforslag: «Arkiver») og en mer synlig tilbakeknapp.
  evidence: Tre av fem (T1, T2, T4) trykket *Fullfør* da de ville ut av detaljen etter å ha lagt inn en oppgave, og oppgaven havnet i Arkiv. T3 syntes ordet var forvirrende. Bare T5 brukte tilbakepilen uten å nøle. Endres ordet, må teksten endres i `kjerne/tekster.ts` og `EXPERIENCE.md`, og e2e-testene som finner knappen på navn, må oppdateres. **Løst 2026-12-11** (gruppemøtet 11.12, sak 1c, A og B; `docs/stories/spec-1c-fullfor-og-tilbake.md`): tilbakepila har den synlige teksten «Tilbake» på alle fire sidene med tilbakepil, og *Fullfør* er en sekundærknapp med samme ord og hake. Ordet er ikke endret (alternativ C valgt bort). Avvik 29 i `prd-avvik.md`.
- source_spec: `docs/stories/spec-3-3-forstegangsoppsett-med-fornavn-og-ki-valg.md`
  summary: Målet «Samtykket forstås» er ikke nådd (3 av 5, mål minst 4 av 5). Vurder å gjøre de to viktigste punktene (hva som sendes, og at det ikke kan slettes fra appen) mer synlige i dialogen.
  evidence: De to som svarte feil (T1, T5), leste ikke samtykketeksten. De tre som leste den helt eller delvis, svarte riktig på begge spørsmålene. Ingen åpnet personvernerklæringen. Samtykketeksten er versjonert, så en endring krever ny tekstversjon.
- source_spec: `docs/stories/spec-4-7-regelbaserte-forslag-nar-ki-ikke-svarer.md`
  summary: Fange opp en frist som står i tittelen («… fredag 18. desember») og foreslå den som frist.
  evidence: T4 og T5 skrev fristen i tittelen før de fant fristfeltet, og ønsket at appen forsto den. Passer best som videre arbeid med ekte KI (se «Videre arbeid (v2): ekte KI-kall»), siden reserveløsningen bare ser etter nøkkelord.
- source_spec: `docs/stories/spec-5-6-kalender-med-manedsvisning.md`
  summary: Tydeligere fargeskille mellom hendelser og oppgaver i Kalender.
  evidence: Ønske fra T5. Alle fem fant vakten i Kalender, så dette er en forbedring, ikke en feil. Gruppa avgjorde 2026-12-11 å føre det som idé til v2 (gruppemøtet, sak 1d).
