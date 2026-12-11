# Gruppemøte fredag 11.12.2026

**Til stede:** Abhira, Lena, Sabrina og Stine (alle)
**Frist for innlevering:** tirsdag 15.12. Etter tidsplanen i `docs/epics.md` er 13.–15.12 bare for feilretting og dokumentasjon, ikke nye funksjoner.

Hvert punkt har et forslag. Skriv beslutningen og hvem som gjør det på linja «Beslutning». Da blir agendaen også referatet.

## 1. Brukertesten 4.9 og 6.7

Resultatene står i [resultater-4-9.md](../brukertest/resultater-4-9.md), og funnene i [deferred-work.md](../stories/deferred-work.md) under «Funn fra brukertest 4.9 og 6.7».

| Mål | Resultat |
|---|---|
| Lage en oppgave og endre et KI-forslag uten hjelp | 5 av 5, nådd |
| Samtykket forstås (riktig på begge spørsmålene) | 3 av 5, **ikke nådd** |
| Legge inn en hendelse og godta en økt uten hjelp | 5 av 5, nådd |

**1a. Sette 4.9 og 6.7 til `done`?**
Forslag: ja. Da kan dommen i retrospektivene for Epic 4 og 6 endres fra *rejected* til *accepted-with-open-items*.
Beslutning: Gruppa er enig i forslaget: 4.9 og 6.7 er `done`, Epic 4 og 6 er `done`, og dommen i retrospektivene er *accepted-with-open-items*. Ført av Lena i PR #19.

**1b. Samtykket (3 av 5).** De to som svarte feil, hadde ikke lest teksten.
Forslag: ikke endre samtykketeksten nå, fordi den er versjonert og en endring krever ny tekstversjon og nye tester rett før fristen. Skriv resultatet ærlig i PRD-en (utkastet er klart) og i refleksjonsrapporten.
Beslutning: Gruppa er enig i forslaget: samtykketeksten endres ikke nå. Resultatet (3 av 5, ikke nådd) står i PRD-en under motmålene (Lena, PR #19) og i 2.4 i refleksjonsrapporten. Å gjøre de to viktigste punktene mer synlige i dialogen er ført som forbedring til v2.

**1c. «Fullfør» i oppgavedetaljen.** Tre av fem trykket på den ved en feil, og oppgaven havnet i Arkiv.

*Hvorfor (sjekket i koden 10.12):* i oppgavedetaljen (`components/oppgavedetalj.tsx`) er tilbakeknappen bare en pil uten tekst øverst til venstre. *Fullfør* er en stor primærknapp med hake rett over KI-boksen. Detaljen har ingen *Lagre*, fordi KI-forslagene lagres med en gang. Når testbrukerne var ferdige med forslagene, var *Fullfør* den tydeligste knappen å trykke på. Snackbaren «Flyttet til Arkiv · Angre» vises etterpå, men T1 og T4 la ikke merke til den.

*Tre mulige rettinger:*
- **A. Tydeligere tilbakeknapp:** pila får teksten «Tilbake» ved siden av seg. Bare utseendet endres. Én e2e-test sjekker knappetekstene i detaljen (`oppgavedetalj.spec.ts:201`) og må oppdateres.
- **B. Mindre framtredende *Fullfør*:** sekundærstil i stedet for primær (`SEKUNDÆR` finnes alt). Ordet beholdes, så ingen tester som finner knappen på navn, endres. Mockupen `key-detalj.html` og DESIGN.md viser *Fullfør* som primærknapp, så endringen bør føres som avvik.
- **C. Nytt ord**, for eksempel «Marker som fullført» (testbrukerne foreslo «Arkiver», men oppgaven er fullført, ikke bare arkivert). Krever endring i EXPERIENCE.md (linje 34 og 104), mockupen og om lag ti linjer i fire e2e-filer (`avhuking`, `arkiv`, `oppgavedetalj`, `sletting`). Knappen i dialogen «Fullføre likevel?» heter også *Fullfør* og bør stå.

Forslag: A og B sammen. De er små, endrer ikke ord eller logikk og treffer det testbrukerne sa (lite synlig tilbakeknapp, *Fullfør* forvekslet med å gå videre). C er mer arbeid og risiko rett før fristen.

*Ekstra funn:* T2 foreslo at *Lagre* i «Ny oppgave» står nederst. DESIGN.md sier faktisk «**Lagre** som primærknapp nederst», mens mockupen og koden har den øverst ved siden av tittelen. UX-dokumentene er altså uenige med seg selv. Forslag: rett DESIGN.md til «øverst» så den stemmer med mockupen og koden, eller før det som avvik.

Beslutning: Gruppa er enig i forslaget: A og B sammen, altså teksten «Tilbake» ved siden av tilbakepila og *Fullfør* som sekundærknapp. Endringen føres som avvik fra mockupen og DESIGN.md. C (nytt ord) gjøres ikke. Ekstra funn: DESIGN.md rettes til at *Lagre* står øverst, slik mockupen og koden har det, som del av samme jobb. Ferdig innen 13.12. Hvem: Abhira

**1d. Fargeskille mellom hendelser og oppgaver i Kalender** (ønske fra én testbruker).
Forslag: før som idé til v2.
Beslutning: Gruppa er enig i forslaget: føres som idé til v2.

## 2. Funn fra retrospektivet for Epic 4 og 6

Se [epic-4-retro-2026-12-10.md](../stories/epic-4-retro-2026-12-10.md) og [epic-6-retro-2026-12-10.md](../stories/epic-6-retro-2026-12-10.md).

**2a. «✦» vises på sammendrag studenten har skrevet selv** (`deferred-work.md`, gjennomgang av 4.6). Rettingen krever en ny skjemaversjon.
Forslag: godta for v1 og før det som avvik i `prd-avvik.md`.
Beslutning: Gruppa er enig i forslaget: godtatt for v1 og ført som avvik 28 i `prd-avvik.md`.

**2b. OpenRouter (story 4.11, PR #12).** Lena bygget den 8.12 med `bmad-build` (1364 Vitest grønne), og et ekte kall med en gratismodell ga KI-forslag. README får et valgfritt oppsett, så sensor kan prøve den lokalt med egen gratis nøkkel. Står som utkast til brukertesten er ferdig, slik gruppa vedtok.
Gjenstår: Stine går gjennom PR-en, og Lena slår den sammen senest 12.12. README, `deferred-work.md` og `sprint-status.yaml` er endret i både PR #12 og PR #16, så den som slås sammen sist, må løse konflikter. Forslag: slå sammen PR #16 først, så oppdaterer Lena `feat/openrouter` fra `main` før gjennomgangen. Vurder også et kort opptak eller skjermbilde av et ekte forslag fra OpenRouter i repoet, for sensorer som ikke lager egen nøkkel.
Beslutning: Bare oppsettet i README. Sensor kan lage egen gratis nøkkel, så det legges ikke inn opptak eller skjermbilde. PR #12 ble slått sammen 11.12, så punktet om rekkefølgen for sammenslåing er ferdig. Hvem: –

## 3. Eldre punkter som venter på gruppa

**3a. Regelen for prioritet i KI-testsettet** ([README for KI-testsettet](../../tests/ki-testsett/README.md), «Prioritet: regelen som fasiten følger»). Oppgave 6 og 7 passer ikke regelen. Godtas begge, står reservemålingen fortsatt på 15 av 20.
Forslag: godta regelen og endre begge til Høy, eller la fasiten stå og skrive at regelen ikke ble vedtatt.
Beslutning: Regelen godtas, og oppgave 6 og 7 endres til Høy i `testsett.json`. Reserveløsningen er målt på nytt: fortsatt 19 av 20 etiketter og 15 av 20 prioriteringer (oppgave 6 ble treff, oppgave 7 bom).

**3b. Tiltakene fra retrospektivene** (`action_items` i `docs/stories/sprint-status.yaml`). Sju eldre tiltak er ikke ferdige, blant annet to småting i 5.7 (Stine) og nye tekster i EXPERIENCE.md. I tillegg kommer de nye tiltakene fra Epic 4 og 6.
Forslag: gå raskt gjennom dem. Det som ikke rekkes før 15.12, merkes som utsatt til v2.
Beslutning: Gruppa følger forslaget. Lukket: #20, #21, #23 og #26 (avgjort i dag). #19 og #24 er lukket av Lena i PR #19 etter beslutningene i 1a og 1b. Ferdig innen 13.12: #15 og #16 (Stine) og #22 PRD-revisjonen (Abhira). Utsatt til v2: 2.2-delen av #8 (Abhira) og #5. Prosesstiltakene #4, #9, #10 og #18 lukkes som tatt med i refleksjonsrapporten. Status er ført i `sprint-status.yaml`.

**3c. Fiktive data.** Bekreft at v1 bare brukes med test- eller fiktive data (NFR-11), slik at spørsmålene om behandlingsansvarlig og TIA kan stå som trukket.
Beslutning: Gruppa bekrefter at v1 bare brukes med test- eller fiktive data (NFR-11). Spørsmålene om behandlingsansvarlig og TIA står som trukket.

## 4. Repoet før fristen

**4a. Slette 13 grener på GitHub** som er slått sammen med `main` (PR #1–#11, #13 og #14). Ingenting går tapt, fordi alt ligger i `main`:
`docs/ad-14-mockverdier`, `docs/brukertest-10-12`, `docs/nattevakt-kollisjon`, `docs/prompter-abhira`, `docs/prompter-lena`, `docs/prompter-sabrina`, `docs/prompter-stine`, `docs/retro-lister-og-deferred`, `docs/rydd-issues-abhira`, `retro/epic-5`, `review/5-7-godkjent`, `status/5-7-fr43-epic5`, `status/retro-tiltak-17`.
Forslag: ja, Abhira sletter dem etter møtet.
Beslutning: Gruppa bekrefter. Abhira sletter de 13 grenene over og tre til som er slått sammen etter at agendaen ble skrevet (`docs/agenda-5b-lena`, `feat/openrouter` og `logg/stine-gjennomgang-4-11`), 16 i alt, etter møtet. `docs/logger-abhira` har commits som ikke er i `main` og slettes ikke før den er slått sammen.

**4b. PR #16 (brukertest, retrospektiv og logger)** venter på gjennomgang av Lena. Forslag: slås sammen i dag.
Beslutning: Ferdig: PR #16 ble slått sammen 10.12.

**4c. PRD-oppdateringen.** Utkastet er klart: status for suksesskriteriene, lenke til `prd-avvik.md` og Å-7 lukket. Mangler bare beslutningen fra 1b.
Beslutning: Gruppa er enig: PRD-revisjonen gjøres ferdig. Samtykket fra 1b står alt i PRD-en (Lena, PR #19). Det som gjenstår, er status for de andre suksesskriteriene, lenke til `prd-avvik.md` med avvikene 27 og 28, og å lukke Å-7. Kravene endres ikke. Abhira gjør den innen 13.12 (tiltak #22).

## 5. Refleksjonsrapporten (del 2, 30 %)

**5a.** Student-ID-er for Lena, Sabrina og Stine, og lenke til repoet.
Beslutning: Lenken til repoet står i rapporten. Student-ID-ene står bare i versjonen som leveres i WISEflow, fordi repoet er offentlig. I `docs/rapport/refleksjonsrapport.md` står `[Student-ID]`.
**5b.** Hvem skriver hvilke ✏️-avsnitt, og når er de ferdige? Hver skriver sin egen refleksjon i 7.4. ✏️

*Forslag fra Lena:* fordelt etter omtrent like mye skriving (poeng etter hvor mange spørsmål avsnittet i malen har). Bygger på ✏️-lista i Abhiras logg (4.3, 4.4, 5.1, 5.3, 5.4, 7.1, 7.2, 2.4 og brukertesten). Abhira sjekker at lista er komplett.

| Hvem | Avsnitt | Poeng |
|---|---|---|
| Lena | Refleksjon om brukertesten (2.4) · bekrefte svarene i 2.4 · 7.2 Hva ville vi gjort annerledes | 6 |
| Abhira | 4.3 Med og uten KI · 4.4 Samlet vurdering | 5 |
| Sabrina | 5.1 Ansvar og eierskap · 5.3 Læring og kompetanse | 6 |
| Stine | 5.4 Arbeidsmarkedet · 7.1 Viktigste lærdommer | 6 |
| Alle | 7.4 Egen refleksjon | – |

- Malen har plass til tre medlemmer i seksjon 1 og 7.4. Vi er fire, så det må legges til en linje begge steder.
- Rapporten er på om lag 4 500 ord (grense 3000–5000), så hvert ✏️-avsnitt bør være kort, rundt 100–200 ord.
- Finnes det flere ✏️-avsnitt (for eksempel i kapittel 3, 5.2, 5.5 eller 6), går de først til Abhira, deretter Sabrina eller Stine.

Beslutning: Gruppa følger Lenas forslag med Abhiras tillegg for avsnittene som manglet (fordelt etter regelen over). Rapporten skrives bare i `docs/rapport/refleksjonsrapport.md`. Frist: søndag 13.12 kl. 18, så Sabrina kan lese over søndag kveld og resten korte ned 14.12 (se sak 6). Resultatene fra brukertesten i 2.4 er alt lagt inn.

| Hvem | Avsnitt |
|---|---|
| Lena | 2.4 (bekrefte svarene om FR-58 og utvidelsen) og 7.2 |
| Abhira | 4.1, 4.2, 4.3 og 4.4 |
| Sabrina | 3.2, 5.1 og 5.3 |
| Stine | 5.4, 6.1, 6.3 og 7.1 |
| Alle | 7.4 Egen refleksjon |

**5c.** Skal rapporten ligge i repoet eller bare i WISEflow? Hvem fyller ut KI-erklæringen?
Beslutning: Rapporten ligger i repoet som `docs/rapport/refleksjonsrapport.md`, og alle skriver der. Abhira pusher grenen `docs/refleksjonsrapport` etter møtet og lager en pull request. Den ferdige versjonen leveres i WISEflow med student-ID-ene. Stine fyller ut KI-erklæringen.
**5d.** Er det en ordgrense? Rapporten har nå om lag 4 500 ord.
Beslutning: Grensen er 3000–5000 ord, og rapporten har om lag 4 570 ord etter at brukertesten ble lagt inn. Gruppa ser på lengden helt til slutt, når alle avsnittene er skrevet. Endret 11.12 etter møtet (Abhira): lengden tas søndag 13.12 om kvelden, etter skrivefristen kl. 18, ikke mandag.

## 6. Plan fram til 15.12

Beslutning: Gruppa leverer **mandag 14.12 ettermiddag eller kveld**, én dag før fristen. Sabrina kan ikke være med mandag ettermiddag eller kveld, så hennes del er ferdig søndag kveld.

| Dag | Hva | Hvem |
|---|---|---|
| Lør 12.12 | 1c: «Tilbake» ved tilbakepila, *Fullfør* som sekundærknapp, DESIGN.md rettet til *Lagre* øverst | Abhira |
| Lør 12.12 | PRD-revisjonen (#22) | Abhira |
| Lør 12.12 | #15 og #16: tekstene i EXPERIENCE.md og de to småfeilene i 5.7 | Stine |
| Lør 12.12 | Gjennomgang av 1c | Lena |
| Søn 13.12 | ✏️-avsnittene i rapporten og egen refleksjon i 7.4, frist kl. 18 | Alle |
| Søn 13.12 | Gjennomgang av #15 og #16 | Sabrina |
| Søn 13.12 | Leser over hele rapporten (kveld) | Sabrina |
| Søn 13.12 kveld | Ordgrensen (5d): korte ned og fjerne alle ✏️-merker | Abhira, Lena og Stine |
| Man 14.12 | Full testkjøring, og README følges fra start på en ren maskin | Abhira, Lena og Stine |
| Man 14.12 | Slå sammen alle åpne PR-er, også `docs/logger-abhira`, rapporten og referatet | Abhira |
| Man 14.12 kveld | Innlevering i WISEflow: rapporten med student-ID-er, og KI-erklæringen (Stine) | Abhira, Lena og Stine |
