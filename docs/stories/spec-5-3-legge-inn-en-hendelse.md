---
title: 'Story 5.3: Legge inn en hendelse'
type: 'feature'
created: '2026-11-29'
status: 'done'
baseline_commit: 'cab1807d3d6174ba81ec2ef186e7471edeee370c'
route: 'dispatch'
story_key: '5-3-legge-inn-en-hendelse'
review_loop_iteration: 0
context:
  - '{project-root}/docs/stories/epic-5-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Studenten kan ikke legge inn jobbvakter, kamper eller andre avtaler. `dokument.hendelser` finnes, men ingen skjema eller kommando skriver til den (FR-44, FR-45, FR-37, FR-38, FR-58).

**Approach:** Legg velgeren [Oppgave | Hendelse] øverst i skjemaet Ny, og bygg hendelsesfeltene med validering fra `validerHendelse` (5.2), «🔒 Skjul tittel for KI» og KI-påminnelser. Legg også til kommandoen `opprettHendelse` i butikken og bryteren «Send hendelsestitler til KI» i Personvern og data.

## Boundaries & Constraints

**Always:**
- **Velgeren** er en `segmented-toggle` med Oppgave valgt som standard, og den vises bare i Ny. Valget skrives til adressen med `router.replace`: `?ny=oppgave` eller `?ny=hendelse`. Å åpne `/?ny=hendelse` direkte gir hendelsesskjemaet.
- Når studenten bytter, flyttes oppgaveteksten over til tittelen og tilbake. De andre feltene i hver modus beholdes, men følger ikke med over.
- **Felt:** Tittel *, Dato * (`<input type="date">`), Start * og Slutt * (`<input type="time">`). Validering skjer ved Lagre med `validerHendelse`. Feilen står ved feltet med `aria-invalid`, fokus går til første ugyldige felt, og innholdet beholdes. `lik-start` gir «Slutt må være etter start». Slutt før start er lov og betyr neste dag.
- **🔒** er `<Bryter etikett={LÅS_VALG.hendelse}>` nederst i skjemaet. Når den er på, vises hjelpeteksten «KI får bare vite at du er opptatt kl. <start>–<slutt>, ikke hva du skal.» med hendelsens egne klokkeslett i formatet `HH:mm`. Teksten vises først når både start og slutt er gyldige.
- **KI-påminnelsen** står under tittelen, bare når `kiErPå`. Den viser `KI_PÅMINNELSER.hendelse` (tekst og advarsel), eller `hendelseLåst` («KI ser bare at du er opptatt.») når 🔒 er på eller `sendHendelsestitler` er av.
- **`opprettHendelse(utkast): string | null`** bruker `redigerbart()` og `nå`. Den trimmer tittelen, lager `id` med `crypto.randomUUID()` og setter `createdAt` til `nå`, `seriesId` og `gjentakelse` til `null` og `skjulTittelForKi` fra bryteren. Den sjekker hendelsen med `hendelseSkjema` før lagring, og gir `null` ved ugyldige verdier eller sperret skriving.
- **Utkastet** ligger i `visning.utkast`, og oppførselen er som i 1.6: tilbakeknappen lukker uten å spørre og beholder utkastet, mens Lagre og *Forkast* tømmer det. Lukking, Esc, «Forkaste endringene?» og fokus virker som i oppgaveskjemaet. «Endret» måles mot et tomt skjema i den modusen som vises.
- **Personvern og data** får `<Bryter>` for `PERSONVERN_VALG.sendHendelsestitler` med hjelpetekst, rett etter «Send aldri notater til KI». Standard er på, og kommandoen `settSendHendelsestitler` endrer verdien.
- Nye tekster legges i `kjerne/tekster.ts`. All tekst er norsk i du-form, trykkflatene er minst 44 px, og axe gir ingen brudd.

**Beslutninger (Stine, 2026-11-29):**
- **Etter Lagre → A:** appen går til `/` med `router.replace`, som for oppgaver, og uten melding. Hendelsen synes ikke før 5.4 viser hendelser i «I dag».
- **Feiltekster → A:** tom tittel gir «Skriv inn hva du skal gjøre» (samme som for oppgave). Ugyldig eller manglende dato gir «Skriv inn en gyldig dato». Manglende eller ugyldig start eller slutt gir «Skriv inn et klokkeslett» (ny tekst). `lik-start` gir «Slutt må være etter start».
- **Lengde → behold hele spec-en** (ca. 2 900 tokens). Skjema, butikk og bryteren i Personvern og data er én leveranse, og bryteren står i akseptansekriteriene.

**Never:**
- Ikke Gjenta eller serier (5.7), visning av hendelser i «I dag» (5.4), hendelsesdetalj, Endre eller Slett (5.5), Kalender eller «+ Ny» med dag (5.6), og ingen KI-kall for hendelser.
- Ikke endre `kjerne/skjema.ts`, lagringsformatet, `kjerne/hendelser.ts` eller `kjerne/utdrag.ts`. Ingen nye pakker, og ingen parallel eller intercepting routes.
- Velgeren skal ikke vises i `EndreOppgaveskjema`.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Gyldig | «  Håndballkamp », ons, 18:00–20:00 | Lagret med tittelen trimmet, `skjulTittelForKi: false`, `seriesId`/`gjentakelse` `null` | N/A |
| Nattevakt | 21:00–07:30 | Lagret som gyldig hendelse | N/A |
| Lik start og slutt | 14:00–14:00 | Ingen hendelse, og «Slutt må være etter start» står ved Slutt | Feil ved feltet |
| Mangler felt | Tittel «   », ingen start | Ingen hendelse, og feilen står ved hvert felt som mangler. Datoen beholdes | Feil ved feltene |
| Bytte modus | Tekst «Vakt» i Oppgave, bytt til Hendelse og tilbake | Tittelen er «Vakt», og teksten er «Vakt» igjen etterpå | N/A |
| 🔒 på | 16:00–22:00, 🔒 slått på | Hjelpeteksten viser «kl. 16:00–22:00», og hendelsen lagres med `skjulTittelForKi: true` | N/A |
| Påminnelse | KI på, titler av | «KI ser bare at du er opptatt.» under tittelen | N/A |
| KI av | Samtykke nei | Ingen påminnelse | N/A |
| Sperret skriving | `skrivingSperret` | `null`, og skjemaet står åpent med innholdet | Banneret fra 1.3 |
| Bryter i Personvern | Slås av, siden lastes på nytt | `innstillinger.sendHendelsestitler: false` er lagret | N/A |

</frozen-after-approval>

## Code Map

- `components/oppgaveskjema.tsx` -- `NyOppgaveskjema` (:40), `EndreOppgaveskjema` (:63) og det felles `Oppgaveskjema` (:85). Lukking og dialog (`beOmLukking` :144, `forkast` :154), Esc på wrapperen (:176), fokus ved oppstart (:139) og feilmønsteret for frist (:250–273, `aria-invalid`/`aria-describedby`/`border-2 border-warn`, `validity.badInput`). Gjenbruk mønstrene. Velgeren hører hjemme i Ny-wrapperen, ikke i Endre.
- `components/bryter.tsx` -- `Bryter` (`role="switch"`, `etikett`, `hjelpetekst?`, `på`, `vedEndring`). Brukes både for 🔒 og i Personvern og data.
- `components/ki-paminnelse.tsx:13` -- `useKiPåminnelse(låst)` gjelder bare oppgaver. Lag en tilsvarende for hendelser med `kiErPå`, `sendHendelsestitler` og 🔒.
- `components/oppgaver.tsx` -- `NY_OPPGAVE` (:14), panelet `<section aria-label="Ny oppgave">` (:191–197), den flytende knappen (`data-ny-knapp`, :209) og fokus tilbake (:114–134). `app/page.tsx` `lesÅpent` (:15) godtar i dag bare `ny === "oppgave"`. Den skal godta `hendelse`, og sidetittelen skal følge modusen.
- `kjerne/oppgave.ts:9–90` -- `Utkast`, `TOMT_UTKAST`, `likeUtkast`. `visning.utkast` i `lib/store/index.ts` (:55–63, `settUtkast` :316) må kunne holde utkast for begge modusene. Ikke endre lagringsformatet.
- `lib/store/index.ts` -- `opprettOppgave` (:320) er mønsteret for `opprettHendelse`, og `settSendAldriNotater` (:269) er mønsteret for `settSendHendelsestitler`. `redigerbart()` står på :205.
- `kjerne/hendelser.ts` -- `validerHendelse` (:46, `Hendelsesutkast`, koder `påkrevd`/`ugyldig`/`lik-start`). Trimmer ikke tittelen. Ikke endre fila.
- `kjerne/tekster.ts` -- `LÅS_VALG.hendelse` (:23), `KI_PÅMINNELSER.hendelse` (:85–87), `hendelseLåst` (:92) og `PERSONVERN_VALG.sendHendelsestitler` (:106–109). Mangler: hjelpeteksten for 🔒 (en funksjon av start og slutt) og «Slutt må være etter start». `tests/kjerne/tekster.test.ts` sammenligner tekstene med EXPERIENCE.md.
- `components/personvern.tsx:160–179` -- lista med brytere. JSDoc på :85 sier at bryteren kommer med 5.3. `tests/e2e/personvern.spec.ts:68–69` forventer i dag at bryteren ikke finnes, så den testen må endres.
- `tests/e2e/ny-oppgave.spec.ts` (`start`, `åpne`, `lagrede`, `erMobil`) og `tests/e2e/las-og-paminnelser.spec.ts` (`start(page, dokument, sti)`, låsen `getByRole("switch")`, `form [data-ki-paminnelse]`, axe i lys og mørk). Gjenbruk mønstrene.

## Tasks & Acceptance

**Execution:**
- [x] `kjerne/tekster.ts` + `tests/kjerne/tekster.test.ts` -- hjelpeteksten for 🔒 (funksjon av start og slutt), «Slutt må være etter start» og «Skriv inn et klokkeslett» (se Beslutninger). `tekster.test.ts` sammenligner med EXPERIENCE.md. «Skriv inn et klokkeslett» står ikke der, så testen må unnta den eller føre den opp som egen tekst.
- [x] `lib/store/index.ts` + `tests/lib/butikk.test.ts` -- `opprettHendelse` og `settSendHendelsestitler`, og utkast for begge modusene. Test radene for butikken i matrisen, og at sperret skriving ikke endrer noe.
- [x] `components/hendelsesfelt.tsx` (ny) og `components/ki-paminnelse.tsx` -- feltene, feil, 🔒 med hjelpetekst og påminnelsen for hendelser.
- [x] `components/oppgaveskjema.tsx`, `components/oppgaver.tsx`, `app/page.tsx` -- velgeren i Ny, `?ny=hendelse`, Lagre for hendelse og sidetittel etter modus.
- [x] `components/personvern.tsx` -- bryteren «Send hendelsestitler til KI».
- [x] `tests/e2e/ny-hendelse.spec.ts` (ny) + `tests/e2e/personvern.spec.ts` -- radene for appen i matrisen og akseptansekriteriene. Axe med hendelsesskjemaet åpent, i `mobil` og `pc`.

**Acceptance Criteria:**
- Given skjemaet Ny, when studenten velger Hendelse, then er adressen `/?ny=hendelse`, feltene tittel, dato, start og slutt vises, og velgeren har `aria-pressed`/`aria-checked` på valgt modus.
- Given en lagret oppgave, when studenten trykker Endre i detaljen, then vises ingen velger.
- Given `npm test`, `npm run lint`, `npm run typecheck` og `npx playwright test`, when de kjøres, then går de uten feil.

### Review Findings

Kodegjennomgang 2026-11-30 av Sabrina (`bmad-code-review` med Blind Hunter, Edge Case Hunter, Verification Gap og Acceptance Auditor) mot commit `cb6c501`. Alle tre akseptkriteriene er oppfylt, og det er ingen kritiske feil. Ved gjennomgangen ga `npm test` 893/893, lint og typesjekk var uten feil, og e2e for `ny-hendelse`, `ny-oppgave`, `personvern` og `oppgavedetalj` ga 153 grønne og 10 hoppet over. Funn 1–3 sendes tilbake til Stine og må rettes før 5.3 kan godkjennes.

- [x] [Review][Patch] **Bytte av modus kan slette hendelsestittelen** [components/oppgaveskjema.tsx:73-74]
  - `bytt()` kopierer teksten mellom modusene også når kilden er tom.
  - Slik skjer det:
    1. Hun skriver «Vakt» i «Ny hendelse» og lukker med nettleserens tilbakeknapp. Utkastet blir liggende.
    2. Hun åpner «+ Ny», som starter i Oppgave med tomt tekstfelt.
    3. Hun velger Hendelse, og tittelen «Vakt» blir erstattet med en tom tekst uten beskjed. Dato og tid blir stående.
  - Forslag: kopier bare når kilden ikke er tom.
  - Stine avgjør selv hvordan synkroniseringen skal virke når hun tømmer teksten med vilje.
  - Legg til en e2e-test for tilfellet.
  - Rettet 2026-11-30 (Stine): `bytt()` kopierer bare når kilden ikke er tom (etter `trim`), i begge retninger. Tømmer hun teksten med vilje og bytter, beholder den andre modusen sin tekst. Ny e2e «bytte modus med tomt felt» i `ny-hendelse.spec.ts`, som feiler uten rettingen.
- [x] [Review][Patch] **Test: en endring av Start skal fjerne «Slutt må være etter start» ved Slutt** [tests/e2e/ny-hendelse.spec.ts:208-226]
  - Logikken er i `components/hendelsesfelt.tsx:92-95`. Testen «lik start og slutt» retter bare Slutt, så hvis grenen for Start brytes, blir en gammel feil stående ved Slutt uten at noen test oppdager det.
  - Legg til steget: etter feilen fyller Start inn `13:00`, og Slutt har ikke `aria-invalid="true"`.
  - Rettet 2026-11-30 (Stine): steget er lagt til i «lik start og slutt».
- [x] [Review][Patch] **Test: hjelpeteksten for 🔒 skal skjules når start og slutt er like** [tests/e2e/ny-hendelse.spec.ts:275-292]
  - Hjelpeteksten styres av `gyldigTidsrom` (`components/hendelsesfelt.tsx:135`). Ingen test setter like tider, så teksten kunne vist «kl. 16:00–16:00» om et tidsrom som ikke kan lagres.
  - Legg til steget: med 🔒 på og Slutt lik Start finnes ingen tekst «KI får bare vite». Fyll deretter inn 22:00 som i dag.
  - Rettet 2026-11-30 (Stine): steget er lagt til i «🔒 på».
- [ ] [Review][Spørsmål til gruppa] **Skal hjelpeteksten for 🔒 vise «(+1 dag)» ved nattevakt?** [kjerne/tekster.ts:119-121]
  - Ved 21:00–07:30 står det «KI får bare vite at du er opptatt kl. 21:00–07:30, ikke hva du skal.» uten at det kommer fram at vakta slutter neste dag. Resten av epicen viser «21:00 – 07:30 (+1 dag)».
  - Teksten følger specen og EXPERIENCE.md, så en endring er en tekstbeslutning for gruppa og ikke en feil i 5.3. Den stopper ikke godkjenningen.
- [x] [Review][Dokumentasjon] **Kommentaren for 5.3 i `sprint-status.yaml` er utdatert** [docs/stories/sprint-status.yaml:86]
  - Den sa fortsatt «kan starte nå». Kommentaren er oppdatert i denne gjennomgangen.
  - Stine skriver i kommentaren hva som er rettet, når hun leverer 5.3 til ny review.
- [x] [Review][Defer] **`epic-5-context.md` mangler detaljer som Epic 6 trenger** [docs/stories/epic-5-context.md] — utsatt
  - 5.3 skrev om konteksten, og FR-49-grensene og at mock-svarene fra 5.1 brukes i Epic 6, falt ut.
  - Begge står fortsatt i `docs/epics.md`. Ført i `deferred-work.md`.

Gjennomgang 2 (2026-12-01, Sabrina) mot rettecommiten `52557e0`:
- Funn 1–3 er rettet som foreslått, og den nye e2e-testen for bytte av modus dekker scenarioet fra funnet. Ingen nye funn.
- `npm test` ga 995/995, og lint og typesjekk gikk uten feil. E2e for 5.3 og hendelsene ga 221 grønne og 12 hoppet over.
- Hele e2e-suiten ga 745 grønne og 38 hoppet over. Fire tester feilet med tidsavbrudd på mobil under belastning, og alle fire ble grønne kjørt hver for seg.
- **Godkjent av Sabrina 2026-12-01.** Spørsmålet om «(+1 dag)» står åpent hos gruppa og er ikke en del av 5.3.

**Avvist (20), kort:**
- **Kan bare rettes ved å endre specen:**
  - Status, `review_loop_iteration` og Code Map.
  - At hendelsesutkastet ligger i `visning.hendelsesutkast`, som er godtatt i B1/B2.
- **Ingen konkret skade:**
  - Navnet `Hendelsesfelt` brukes både om komponent og type.
  - Filnavnet `oppgaveskjema.tsx`.
  - Modusene står både i `page.tsx` og `nymodus.ts`.
  - Påminnelsen sammenlignes med objektidentitet.
  - Det finnes en gren i `valider()` som aldri nås.
  - Hardkodede ledetekster. Det følger samme praksis som oppgaveskjemaet, og `tekster.ts` har tekstene fra EXPERIENCE.md.
- **Testet eller dekket på annen måte:**
  - En tittel med bare mellomrom avvises allerede (`kjerne/hendelser.ts:49`).
  - `hendelsesutkast.ts` testes via butikken.
  - Hele e2e er kjørt i gjennomgangen.
- **Bevisste valg:**
  - Velgeren bruker `aria-pressed`, som akseptkriteriet tillater, og ikke `radiogroup`.
  - Kontrollen er ikke en egen `segmented-toggle`-komponent, men kopierer Modusvelgeren.
  - Utkastet til oppgaven beholdes ved Enter med tomt skrivefelt.
- **Sjeldent, og rettingen gir nye grener:**
  - Et halvskrevet tidspunkt eller en halvskrevet dato forsvinner ved bytte av modus, som allerede er vurdert i B3. Esc er utsatt.
  - Datofeltet har ingen nedre grense for år.
  - Lagre gir ingen melding når `nå` mangler.
  - Hjelpeteksten kan vise en tid fra et felt som bare er halvveis tømt.
- **Endringen i `epic-5-context.md` utenfor storyens område:** samme sak som utsettelsen over.

## Implementation Notes

- **Utkast for begge moduser:** `visning.utkast` er uendret (oppgave), og `visning.hendelsesutkast` (ny, type `Hendelsesskjemautkast` i `kjerne/hendelsesutkast.ts`) holder hendelsen. Kommando `settHendelsesutkast`. Lagre (`opprettOppgave`/`opprettHendelse`) og *Forkast* tømmer begge, så teksten som ble kopiert ved bytte ikke blir liggende i den andre modusen.
- **Skjemaet er delt i ramme og felt:** `Skjemaramme` (tilbakepil, overskrift, Lagre, Esc, «Forkaste endringene?») i `components/oppgaveskjema.tsx`, med `Oppgavefelt` og `Hendelsesfelt` som innhold. Begge felt-komponentene gir `valider()`/`ufullstendig()` via `ref`. Slik står velgeren i samme DOM-node ved bytte, og fokus blir på knappen. `NyOppgaveskjema` heter nå `Nyskjema({ modus })`.
- **`components/nymodus.ts`** (uten "use client") holder `Nymodus` og `nyOverskrift`, fordi `app/page.tsx` (server) ikke kan kalle funksjoner fra en klientmodul.
- **`components/skjemastil.ts`** holder `FELT`, `LEDETEKST` og `FELT_FEIL`, delt av begge skjemaene uten sirkulær import.
- **Tekster:** `SKJEMAFEIL` (alle fire feiltekstene; oppgaveskjemaet bruker dem nå også) og `hendelseLåsHjelpetekst(start, slutt)`. `tekster.test.ts` hopper over `SKJEMAFEIL` i seksjonssjekken og sjekker den mot raden «Skjemafeil» i EXPERIENCE.md; «Skriv inn et klokkeslett» sjekkes som egen tekst. Hjelpeteksten sjekkes mot malen med «kl. 14–15».
- Hjelpeteksten for 🔒 vises bare når start og slutt sammen er gyldige (lik start og slutt teller som ugyldig).
- Velgeren er en `role="group"` med navnet «Hva vil du legge inn?» og `aria-pressed`, som Modusvelgeren i Innstillinger.
- Enter i skrivefeltet (PC) mens «Ny hendelse» står åpen, går til `?ny=oppgave` med teksten.

## Spec Change Log

## Review Triage Log

Runde 1 (2026-11-29), lagene blind-hunter (B), edge-case-hunter (E) og verification-gap (V).

| # | Funn | Vurdering | Rute | Begrunnelse |
|---|------|-----------|------|-------------|
| B1/E5 | Lagre i én modus tømmer også den andre modusens utkast (f.eks. notater) | false | avvist | Den frosne delen sier at det er ett utkast, og at Lagre og *Forkast* tømmer det. To felt i `visning` er bare hvordan det er lagret. |
| B2/E5 | `endret()` ser bare synlig modus, mens *Forkast* tømmer begge | false | avvist | Den frosne delen sier «Endret måles mot et tomt skjema i den modusen som vises». *Forkast* tømmer utkastet som helhet. |
| B3/E1/E2 | Halvt skrevet dato eller klokkeslett forsvinner ved bytte av modus, eller ved Enter i skrivefeltet | low | avvist | Sjelden i vanlig bruk. Å rette det krever en ny sjekk og en ny dialog ved bytte. |
| B4 | `gyldigTidsrom` kaller `validerHendelse` med tittel og dato som bare er fyll | false | avvist | Det gir ingen feil i dag. Faren gjelder bare en tenkt framtidig datoregel. |
| B5 | Den felles typen `Feltsjekk` er definert i `components/hendelsesfelt.tsx`, så oppgaveskjemaet henter sin egen type fra hendelseskomponenten | low | patch | Typen ligger i feil modul. Å flytte den til `components/skjemastil.ts` er en direkte endring. |
| B6 | Listen over moduser står både i `app/page.tsx` og i `nymodus.ts` | low | avvist | Det finnes bare to moduser, og en typevakt ville gi ny API. |
| B7 | Ingen egen enhetstest for `kjerne/hendelsesutkast.ts` | low | avvist | Butikktestene dekker trimming, `null`-felt og `createdAt` gjennom `opprettHendelse`. |
| B8/V3 | Halvt skrevet dato eller klokkeslett i hendelsesskjemaet: at Esc spør først, er ikke testet | medium | defer | Det samme hullet fantes allerede for Frist i oppgaveskjemaet. Bør testes for begge samtidig. |
| B9 | Testen sjekker at «Skriv inn et klokkeslett» ikke står i EXPERIENCE.md | false | avvist | Testen er ment å feile hvis teksten føres inn der, så den kan flyttes til sjekken mot dokumentet. |
| B10 | Diffen tar ikke med dokumentene i `docs/` | false | avvist | De ble holdt utenfor diffen med vilje. Dette er ikke en feil i koden. |
| B11 | Ingen tekst forklarer at alle feltene er påkrevd | low | avvist | Feltene har `aria-required` og `*`, og spec-en ber ikke om en slik tekst. |
| B12 | Feilen ved tittelen gjenbruker «Skriv inn hva du skal gjøre» | false | avvist | Det er Stines beslutning i spec-en. |
| B13 | «Hva sendes til KI» er ikke oppdatert | false | avvist | `HVA_SENDES_TIL_KI` (`kjerne/tekster.ts:144`) nevner allerede bryteren og 🔒. |
| B14 | Enter i skrivefeltet overskriver oppgaveutkastet | low | avvist | Slik har det vært siden 1.6. 5.3 legger bare til bytte av modus. |
| B15 | «Lagre tømmer utkastet» sjekker ikke Slutt og 🔒 | low | patch | Testen sjekker for lite. Rettes med to ekstra kontroller. |
| E3 | Når nøkkelen telles opp før `router.replace`, flytter fokus kort til Tittel | false | avvist | Testen «PC: Enter … fra Ny hendelse» viser at fokus ender i oppgaveteksten. |
| E4 | Hjelpeteksten for 🔒 viser ikke «(+1 dag)» for nattevakt | false | avvist | Spec-en bestemmer formatet: «kl. <start>–<slutt>» med `HH:mm`. |
| E6 | Datofeltet har ingen `min` | low | avvist | Sjelden. Spec-en forbyr å endre `kjerne/skjema.ts`, som avgjør hvilke datoer som er gyldige. |
| V1 | Ingen test sjekker at `opprettOppgave` tømmer `hendelsesutkast` | medium | patch | Bekreftet av verification-gap. Legges til som enhetstest i `butikk.test.ts`. |
| V2 | Ingen test sjekker at *Forkast* tømmer begge modusene | medium | patch | Bekreftet av verification-gap. Legges til som e2e-test i `ny-hendelse.spec.ts`. |
| V-annet | `halvt`-løkka og fjerningen av `lik-start` i `valider()` gjør det samme som `validerHendelse` allerede gjør | false | avvist | Koden gjør ingen skade og gir samme resultat. |

## Design Notes

- **Ett skjema, to moduser:** velgeren bytter innholdet i samme panel og side. Lukking, dialog og fokus er de samme, slik at oppførselen fra 1.6 gjelder for begge.
- **Hjelpeteksten for 🔒 bruker `HH:mm`** («kl. 16:00–22:00»), selv om EXPERIENCE.md har eksempelet «kl. 14–15». Det er det samme formatet som i `visTid` og resten av appen.

## Verification

**Commands:**
- `npm test` -- forventet: alle grønne
- `npm run lint` og `npm run typecheck` -- forventet: ingen feil
- `npx playwright test` -- forventet: grønne, ingen axe-brudd
