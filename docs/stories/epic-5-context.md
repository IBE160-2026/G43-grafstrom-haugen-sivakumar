# Epic 5 Context: Hendelser og Kalender

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Studenten legger inn jobbvakter, kamper og andre faste avtaler som hendelser, ser dagens hendelser øverst i «I dag» og ser oppgaver og hendelser i en månedskalender. Slik ser hun når hun er opptatt, og en nattevakt over midnatt blir riktig. Epicen legger grunnlaget for Epic 6: hendelsene blir det øktforslagene legges utenom. 5.1 (planleggingscaser) og 5.2 (hendelsesregler i kjernen) er ferdige. Det som gjenstår, er UI-delen: skjema, rader i «I dag», detalj, Kalender og (Bør) gjentakelse. Epicen er skive 3, som kuttes først, og Bør-storyen 5.7 kuttes før resten.

## Stories

- Story 5.1: Planleggingscaser i KI-testsettet (ferdig)
- Story 5.2: Hendelsesregler i kjernen (ferdig)
- Story 5.3: Legge inn en hendelse
- Story 5.4: Dagens hendelser øverst i «I dag»
- Story 5.5: Endre og slette en hendelse
- Story 5.6: Kalender med månedsvisning
- Story 5.7 (Bør): Gjentakende hendelser

## Requirements & Constraints

- En hendelse har tittel, dato, starttid og sluttid, og alle er påkrevd. Lik start og slutt er ugyldig. Slutt før start betyr neste dag og vises som «21:00 – 07:30 (+1 dag)».
- Hendelser kan ikke fullføres og havner aldri i Arkiv. Dagens hendelser står øverst i «I dag», sortert etter starttid, og forsvinner når de er over. De teller ikke i gruppeantallet og vises alltid uansett filter. Hendelser på andre dager vises bare i Kalender.
- Hendelser kan endres og slettes. Sletting må bekreftes.
- «🔒 Skjul tittel for KI» per hendelse betyr at KI bare får vite at hun er opptatt. Bryteren «Send hendelsestitler til KI» (standard på) i Personvern og data gjelder alle hendelser, og 🔒 per hendelse gjelder i tillegg.
- Kalender viser oppgaver på fristen, forfalte på opprinnelig dato i varselfarge, hendelser på sin dag og (fra Epic 6) bare godtatte økter. Oppgaver uten frist står i en egen seksjon. Filteret fra Oppgaver gjelder også Kalender, men hendelser vises alltid.
- Gjentakelse (Bør): Ingen / Hver uke / Annenhver uke, med påkrevd sluttdato. Uregelmessige tider legges inn én og én. Endring eller sletting av én forekomst spør «Bare denne / Denne og alle senere».
- Alle tekster om hendelser, påminnelser og tomtilstander brukes ordrett fra EXPERIENCE.md, via `kjerne/tekster.ts`. Norsk, WCAG 2.1 AA, trykkflater ≥ 44 px, farge aldri eneste signal, axe-sjekk uten brudd på hovedsidene (også `/kalender`).

## Technical Decisions

- Reglene er rene funksjoner i `kjerne/hendelser.ts`. Validering, «+1 dag»-visning, «er over» og valg av dagens hendelser finnes fra 5.2 og skal brukes, ikke lages på nytt i UI. `foldUt` for serier legges til i 5.7. «Nå» kommer som parameter fra `state.nå`; ingen andre leser klokka. Avledede verdier (om en hendelse er over, hvilken dag den vises på) lagres aldri.
- «Over» betyr lokal veggklokke på minuttnivå. Vitest kjører med tidssonen låst til Europe/Oslo. Kjent og godtatt avvik: natta klokka stilles til vintertid kan en hendelse som slutter mellom 02:00 og 03:00, dukke opp igjen i en time.
- Samlingen `hendelser` med `skjulTittelForKi`, `seriesId` og `gjentakelse` (med sluttdato) finnes i skjemaet, og `sendHendelsestitler` ligger i `innstillinger`. Epicen skal ikke trenge ny skjemaversjon. Trengs et nytt felt likevel, kreves ny skjemaversjon og en migrering med test.
- Datoer `YYYY-MM-DD` og klokkeslett `HH:mm` i lokal tid. Uka går mandag–søndag. ID-er med `crypto.randomUUID()`. Endringer går gjennom navngitte kommandoer i Zustand-butikken, og bare `lib/storage/` rører localStorage.
- En serie foldes ut til én hendelse per gang med felles `seriesId`. «Denne og alle senere» gir hendelsene fra valgt dato ny `seriesId`, og de tidligere får sluttdato dagen før.
- Ruter og søkeparametre: `?ny=hendelse`, `?hendelse=<id>` og `/kalender?dag=YYYY-MM-DD`. Under `lg` (1024 px) er detalj og skjema egen side med tilbakepil, fra `lg` et panel til høyre. Ingen parallel eller intercepting routes.
- Filter og søk ligger i `visning` i butikken (ikke lagret) og deles av Oppgaver og Kalender. Sortering er lokal.
- Om KI er på, avgjøres bare av `kiErPå`. Utdraget til KI tar hendelser for 14 dager, aldri etter fristdagen, og titler bare når `sendHendelsestitler` er på og hendelsen ikke har 🔒.
- Skive 3 legger ikke til nye samlinger, KI-kall eller rutemodeller.
- Tester: Vitest med fast «nå» for kjerneregler (5.7: utfolding og deling av serier). Playwright med `page.clock` og mock-KI.

## UX & Interaction Patterns

- **Skjema:** Velgeren [Oppgave | Hendelse] øverst bytter feltene uten å miste teksten, og vises bare ved Ny. Feil står ved feltet, for eksempel «Slutt må være etter start», og innholdet beholdes. «🔒 Skjul tittel for KI» står nederst med hjelpeteksten «KI får bare vite at du er opptatt kl. <start>–<slutt>, ikke hva du skal.» med hendelsens egne klokkeslett.
- **KI-påminnelse under tittelen** (bare når KI er på): de fastsatte hendelsesvariantene. Ved 🔒 eller titler av: «KI ser bare at du er opptatt.»
- **Hendelsesrad:** uten ring, tid først, `border-subtle`, låsikon med skjermlesertekst «Skjult for KI», «(+1 dag)». Trykk åpner hendelsesdetaljen med tittel, dato, start–slutt, låsikon, *Endre* og *Slett*.
- **Dialoger:** fokusfelle, Esc = *Avbryt*, *Avbryt* har standardfokus ved sletting, fokus tilbake etter lukking. Aldri mer enn ett dialognivå.
- **Kalender:** Fanen står mellom Oppgaver og Arkiv. Topplinjen har ‹ › og «I dag» (på PC også «+ Ny»). Dagens dato har ring, valgt dag pastell og kant. Mobil viser prikker (oppgave fylt `accent-ink`, økt hul ring, hendelse `text-muted`, forfalt `warn`), nettbrett tekst, PC titler med klokkeslett og «+n til», som velger dagen. Dagslista står under rutenettet på mobil og i panelet på PC, med «+ Ny» og dagen ferdig utfylt. FAB fra Kalender med valgt dag fyller ut dato eller frist.
- **Tomtilstander:** «Fri dag 🙌» for en tom dag, «Ingen planer denne måneden ennå» for en tom måned. «Ingen frist (n)» er sammenleggbar.
- **Tastatur og skjermleser:** Piltastene flytter valgt dag, og hver dag har en tekst som «Onsdag 11. november, 2 oppgaver, 1 økt, 1 hendelse».

## Cross-Story Dependencies

- 5.3 → 5.2 og 3.5 (🔒-bryter og påminnelser). 5.4 → 5.3. 5.5 → 5.4. 5.6 → 5.4 og 2.5 (filter, ferdig). 5.7 (Bør) → 5.5. Stine eier 5.3, 5.4, 5.5 og 5.7; Lena eier 5.6.
- 5.3 trimmer tittelen før lagring, legger «Slutt må være etter start» i `kjerne/tekster.ts` og slår på bryteren «Send hendelsestitler til KI» i Personvern og data (tekstene til bryteren og påminnelsene finnes allerede).
- 5.6 slår på Kalender-fanen i rammen fra 1.4. Øktkort og hule ringer i Kalender fylles inn av Epic 6 (6.1 venter på 5.6).
- 5.7 folder ut serier ved lagring (AD-4), så utdraget til KI (`kjerne/utdrag.ts`) ser alle forekomstene uten endring. 5.7 skal bare ha en test som viser at alle forekomstene i perioden regnes som opptatt.
- 5.1: mock-svarene for økter er foreløpige og må justeres om KI-kontrakten krever det. Gruppa har ennå ikke gått gjennom de forventede svarene i planleggingscasene sammen.
- Epic 6 bruker hendelsene til øktforslag, kollisjonssjekk og merket «⚠ Kolliderer med <tittel>». Hendelsene står fortsatt øverst i «I dag», over økter og oppgaver.
