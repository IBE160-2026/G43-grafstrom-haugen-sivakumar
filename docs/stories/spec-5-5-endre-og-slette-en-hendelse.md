---
title: 'Story 5.5: Endre og slette en hendelse'
type: 'feature'
created: '2026-11-30'
status: 'done'
baseline_commit: '5ae62fd8980859ac97aebd82472a4b408c4971b4'
route: 'dispatch'
story_key: '5-5-endre-og-slette-en-hendelse'
review_loop_iteration: 0
context:
  - '{project-root}/docs/stories/epic-5-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** En hendelse kan legges inn (5.3) og vises i «I dag» (5.4), men den kan ikke åpnes, endres eller slettes. Når planene endres, blir lista feil (FR-64).

**Approach:** Hendelsesraden blir en lenke til `?hendelse=<id>`, som åpner hendelsesdetaljen. *Endre* åpner hendelsesskjemaet med feltene utfylt, og *Slett* bekreftes i den eksisterende `Slettedialog`. Butikken får kommandoene `endreHendelse` og `slettHendelse`. Detaljen følger oppgavedetaljen (1.7, 2.4) så tett som mulig.

## Boundaries & Constraints

**Always:**
- **Adresse:** `?hendelse=<id>` åpner detaljen, som egen side under `lg` og i panelet til høyre fra `lg`. `?ny=` vinner over `?hendelse=`, og `?hendelse=` vinner over `?oppgave=`. Sidetittelen er «Hendelse – dueNext». En ukjent id (eller en hendelse slettet i en annen fane) gir lista uten detalj, med `router.replace("/")` og uten feilmelding, som for oppgaver.
- **Raden:** `Hendelsesrad` blir en lenke som dekker hele raden, med `aria-current` når den er åpen, og samme regler for `erstatt` og `settÅpnetFraListe` som `Oppgavekort`. Lukking går tilbake i historikken når raden åpnet detaljen, ellers `router.replace("/")`.
- **Detaljen:** tilbakepil, tittelen som `h1` (med fokus ved åpning og når Endre lukkes) og *Endre* øverst til høyre. Under står låsikonet med «Skjult for KI» når 🔒 er på, og feltene Dato (`fristTekst`, f.eks. «Onsdag 4. nov») og Tid (`visTid`, med «(+1 dag)»). *Slett* (fare) står nederst. Esc lukker detaljen når verken Endre eller en dialog er åpen.
- **Endre:** «Endre hendelse» bruker `Skjemaramme` og `Hendelsesfelt` fra 5.3, uten velger. Feltene er fylt ut med hendelsens verdier, og endringene står i lokal tilstand, ikke i `visning.hendelsesutkast`. «Endret» måles mot hendelsen slik den var. Lagre validerer som i 5.3 og går tilbake til detaljen. Esc og tilbakepil spør «Forkaste endringene?» når noe er endret.
- **`endreHendelse(id, utkast): boolean`** bruker `redigerbart()`, trimmer tittelen og beholder `id`, `createdAt`, `seriesId` og `gjentakelse`. Den sjekker med `validerHendelse` og `hendelseSkjema` og gir `false` ved ukjent id, ugyldig utkast eller sperret skriving. Ingenting endret gir `true` uten skriving.
- **`slettHendelse(id): boolean`** bruker `redigerbart()` og gir `false` ved ukjent id eller sperret skriving.
- **Slett:** *Slett* åpner `Slettedialog` med *Avbryt* som standardfokus. Bekreftet sletting lukker detaljen først og sletter så, som `slettFraDetalj` for oppgaver. Med sperret skriving skjer ingenting.
- Ingen KI-kall for hendelser. Nye tekster legges i `kjerne/tekster.ts`. Trykkflatene er minst 44 px, og axe gir ingen brudd.

**Beslutninger (Stine, 2026-11-30):**
- **Teksten i slettedialogen → A:** tittel «Er du sikker?» og tekst «Hendelsen kan ikke gjenopprettes.», samme mønster som for oppgaver (`SLETT_OPPGAVE`).
- **Lengde → behold samlet** (ca. 2 300 tokens). Detaljen, Endre og Slett hører sammen i akseptansekriteriene.

**Never:**
- Ikke gjentakelse eller spørsmålet «Bare denne / Denne og alle senere» (5.7). Ikke Kalender (5.6).
- Ikke endre `kjerne/skjema.ts`, `kjerne/hendelser.ts` eller lagringsformatet. Ingen nye pakker, og ingen parallel eller intercepting routes.
- Ikke vis velgeren [Oppgave | Hendelse] i Endre.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Åpne | Trykk på raden «Forelesning» | `/?hendelse=<id>`, detaljen viser tittel, dato, tid og *Endre*/*Slett* | N/A |
| 🔒 | `skjulTittelForKi: true` | Låsikon med «Skjult for KI» i detaljen | N/A |
| Endre tid | 13:00–15:00 → 14:00–16:00, Lagre | Lagret, detaljen viser «14:00 – 16:00». Raden i «I dag» oppdatert | N/A |
| Endre ugyldig | Slutt = start, Lagre | Ingen endring, «Slutt må være etter start» ved Slutt | Feil ved feltet |
| Uendret | Endre, så Lagre uten endring | Ingen skriving, tilbake til detaljen | N/A |
| Slett | *Slett* → *Slett* | Hendelsen er borte, detaljen lukket, tilbake på lista | N/A |
| Avbryt | *Slett* → *Avbryt* / Esc | Ingenting slettet, detaljen står | N/A |
| Ukjent id | `/?hendelse=finnes-ikke` | Lista uten detalj, adressen `/` | stille |
| Sperret skriving | `skrivingSperret` | Endre og Slett gir `false` og endrer ingenting | Banneret fra 1.3 |

</frozen-after-approval>

## Code Map

- `components/oppgavedetalj.tsx` -- `Oppgavedetalj` (Esc på dokumentet, `endrer` i lokal tilstand), `Visning` (tilbakepil, `h1` med fokus, *Endre*, låsikon, *Slett* med `Slettedialog`, `Felt`/`dl`). Mønster for ny `components/hendelsesdetalj.tsx`.
- `components/bekreftelsesdialog.tsx:21` -- `Slettedialog({ åpen, tittel, tekst, vedSlett, vedLukk })`. Gjenbruk (kommentaren nevner 5.5).
- `components/oppgaveskjema.tsx` -- `EndreOppgaveskjema` er mønsteret: `Skjemaramme` med lokal `verdi` og `start`, `endret`, `vedLagre`, `vedForkast`. `Skjemaramme` er ikke eksportert ennå. Lag `EndreHendelsesskjema` i samme fil.
- `components/hendelsesfelt.tsx` -- `Hendelsesfelt({ verdi, endre, fokusVedStart, ref })` med `Feltsjekk` fra `components/skjemastil.ts`. Gjenbruk.
- `kjerne/hendelsesutkast.ts` -- `Hendelsesskjemautkast`, `likeHendelsesutkast`, `nyHendelse`. Legg til `utkastFraHendelse` og `endretHendelse`, som `utkastFra` og `endretOppgave` i `kjerne/oppgave.ts`.
- `lib/store/index.ts` -- `opprettHendelse` er mønsteret for `endreHendelse`, og `endreOppgave`/`slettOppgave` (:496) for resten. `redigerbart()`.
- `components/hendelsesrad.tsx` -- blir lenke, som `Oppgavekort` (`components/oppgavekort.tsx:150`: `Link`, `after:absolute after:inset-0`, `aria-current`, `settÅpnetFraListe`).
- `components/oppgaveliste.tsx` -- sender `valgt` og `erstatt` videre til `Hendelsesrad` i alle tre grenene.
- `components/oppgaver.tsx` -- `oppgaveId`, `ukjent` med `router.replace` (:56–61), `lukkDetalj` (:63), `slettFraDetalj` (:89), panelet `<section aria-label="Oppgave">` (:202). Legg til `hendelseId` og `<section aria-label="Hendelse">`.
- `app/page.tsx` -- `lesÅpent` og `generateMetadata`. Legg til `hendelse`.
- `kjerne/tekster.ts` -- teksten i slettedialogen (se Beslutninger).
- `tests/e2e/oppgavedetalj.spec.ts` og `tests/e2e/sletting.spec.ts` -- mønstre for detalj, Endre, sletting og fokus. `tests/e2e/dagens-hendelser.spec.ts` har `start` og `hendelse()`.

## Tasks & Acceptance

**Execution:**
- [x] `kjerne/hendelsesutkast.ts` + `kjerne/tekster.ts` -- `utkastFraHendelse`, `endretHendelse` og teksten i slettedialogen.
- [x] `lib/store/index.ts` + `tests/lib/butikk.test.ts` -- `endreHendelse` og `slettHendelse`. Test radene i matrisen som gjelder butikken, også sperret skriving.
- [x] `components/hendelsesdetalj.tsx` (ny) + `components/oppgaveskjema.tsx` -- detaljen og `EndreHendelsesskjema`.
- [x] `components/hendelsesrad.tsx`, `components/oppgaveliste.tsx`, `components/oppgaver.tsx`, `app/page.tsx` -- lenken, `?hendelse=<id>`, panelet og sidetittelen.
- [x] `tests/e2e/hendelsesdetalj.spec.ts` (ny) -- radene for appen i matrisen, fokus og Esc, og axe med detaljen og Endre åpne, i `mobil` og `pc`.

**Acceptance Criteria:**
- Given en hendelsesrad, when studenten trykker, then åpnes detaljen på `?hendelse=<id>` med tittel, dato, start–slutt, låsikon ved 🔒, *Endre* og *Slett*.
- Given detaljen, when studenten trykker *Endre*, then åpnes skjemaet med feltene utfylt og uten velger.
- Given `npm test`, `npm run lint`, `npm run typecheck` og `npx playwright test`, when de kjøres, then går de uten feil.

### Review Findings

Kodegjennomgang 2026-12-01 av Sabrina (`bmad-code-review` med Blind Hunter, Edge Case Hunter, Verification Gap og Acceptance Auditor) mot commit `df199a9`.
- **Akseptkriteriene:** alle er oppfylt, og det er ingen brudd på Always- eller Never-reglene (Acceptance Auditor). Adresserekkefølgen, raden som lenke, detaljen, Endre, Slett og butikkommandoene stemmer med specen.
- **Tester på `main`** (med 5.4, 6.1, 6.2 og 6.5 oppå):
  - `npm test` 1058/1058, og lint og typesjekk uten feil.
  - E2e for `hendelsesdetalj`, `dagens-hendelser`, `ny-hendelse`, `oppgaveliste`, `sletting` og `okter` ga 207 grønne og 4 hoppet over (mobil og PC).
- **Avhengighet:** 5.4 har bestått gjennomgang 2, men er ikke godkjent ennå. 5.5 kan ikke bli `done` før 5.4 er det.

Funn 1–3 sendes tilbake til Stine og må rettes før 5.5 kan godkjennes. Funn 1 er det viktigste.

- [x] [Review][Patch] **Testene sjekker ikke at detaljen lukkes med `back` og ikke med `replace`** [tests/e2e/hendelsesdetalj.spec.ts; components/oppgaver.tsx:83]
  - `lukkDetalj` skal bruke `router.back()` når detaljen er åpnet fra lista. En `router.replace("/")` legger en ekstra `/` i historikken, så nettleserens tilbakeknapp stopper på lista igjen.
  - Tre tester sjekker bare at adressen blir `/` (og at `goBack` eller `goForward` ikke åpner detaljen igjen). Det klarer de ikke å skille fra `replace`:
    - **Tilbake/Esc etter åpning fra en rad** (den første testen): tas `settÅpnetFraListe(true)` bort fra `onClick` i `Hendelsesrad`, består alle testene.
    - **«PC: fra oppgavedetaljen til en hendelse og Esc gir lista, ikke oppgaven»:** settes nullstillingen tilbake til `if (detaljId === null) settÅpnetFraListe(false)` (`components/oppgaver.tsx:150`), gir Esc `replace` uten at testen feiler. Det er nettopp tilfellet 5.5 rettet.
    - **«Slett → Slett»:** tas `slettet.current = id` bort fra `slettHendelseFraDetalj`, gir sletting både `back` og `replace`, og testen består.
  - Rett slik: bruk `loggNavigasjoner`/`tømNavigasjoner` og `history.length` som i `tests/e2e/sletting.spec.ts:179-187`, og krev `navigasjoner` lik `["back"]` og uendret `history.length` i alle tre testene. Sjekk gjerne med de tre mutasjonene over at testene blir røde. Bare testene endres.
  - **Rettet av Stine 2026-12-01:** `loggNavigasjoner`, `navigasjoner` og `tømNavigasjoner` er flyttet fra `sletting.spec.ts` til `tests/e2e/fikstur.ts`, og begge filene bruker dem. De tre testene krever `["back"]` og uendret `history.length`, og sjekker loggen på nytt når siden har satt seg.
    - Mutasjonen uten `settÅpnetFraListe(true)` i `Hendelsesrad` gir 4 røde tester (testen med tilbakepil og «Slett → Slett», på PC og mobil).
    - Mutasjonen med nullstilling bare ved `detaljId === null` (`components/detaljpanel.tsx`) gir rød PC-test.
    - Mutasjonen uten `slettet.current = id` gir ingen rød test. Loggen viser bare `["back"]`, lengden er uendret og adressen er `/`, så `replace` fra `ukjent` skjer ikke med Next-ruteren i dag. Vakten er derfor forebyggende, og sluttsjekken fanger en sen `replace` om den noen gang kommer.
- [x] [Review][Patch] **Testen «uendret» sjekker ikke fokus etter Lagre** [tests/e2e/hendelsesdetalj.spec.ts]
  - Matrisen sier «Endre, så Lagre uten endring → ingen skriving, tilbake til detaljen». Testen sjekker tittelen og at lageret er uendret, men ikke at fokus står på `h1` i detaljen. Fokus etter Lagre sjekkes bare i testen der noe er endret.
  - Rett slik: legg til at overskriften i detaljen har fokus etter Lagre. **Rettet av Stine 2026-12-01.**
- [x] [Review][Dokumentasjon] **Kommentaren for 5.5 i `sprint-status.yaml` stemmer ikke** [docs/stories/sprint-status.yaml]
  - Den sier «11 avvist», men Review Triage Log har 10 avviste (V2/B6, B1, B3, B5, B7/E3, B8, B9, B10, B11/E2, B12).
  - «venter på 5.4» oppdateres når 5.4 er godkjent. Stine skriver hva som er rettet når hun leverer 5.5 til ny gjennomgang. **Gjort 2026-12-01.**

**Gjennomgang 2 (2026-12-01, Sabrina): godkjent.**
- Funn 1–3 er rettet i `45dbe7f`. Bare testene, `fikstur.ts` og dokumentasjonen er endret.
- Mutasjoner kjørt på nytt (PC):
  - uten `settÅpnetFraListe(true)` i `Hendelsesrad`: 2 røde
  - nullstilling bare ved `detaljId === null` (`components/detaljpanel.tsx`): 3 røde, blant annet «PC: fra oppgavedetaljen til en hendelse og Esc»
  - uten `slettet.current = id` i `slettHendelseFraDetalj`: ingen røde, slik Stine skrev. Kontrollen uten `slettet.current = id` i `slettFraDetalj` gir heller ingen røde i `sletting.spec.ts`. Vakten er derfor forebyggende for både oppgaver og hendelser, og sluttsjekken av navigasjonsloggen fanger en sen `replace`. Ikke et funn.
- `npm test` 1152/1152, og lint og typesjekk uten feil. E2e for `hendelsesdetalj`, `sletting`, `dagens-hendelser`, `oppgaveliste` og `kalender` ga 181 grønne og 8 hoppet over (mobil og PC).
- Ingen nye funn. 5.4 er `done`, så 5.7 kan implementeres.

**Avvist (kort):**
- **Ulagrede endringer forsvinner ved klikk på en annen rad eller Enter i skrivefeltet (PC):** samme oppførsel med vilje som for oppgaver, testet i `oppgavedetalj.spec.ts:459` («forkaster uten spørsmål»).
- **`fristTekst` gir fristtekst for hendelser:** funksjonen formaterer bare ukedag, dato og eventuelt år (`kjerne/smarte-lister.ts:164`).
- **ISO-dato før `nå` er satt:** detaljen vises bare etter innlasting, når `nå` finnes.
- **`slettHendelseFraDetalj` ignorerer svaret fra butikken:** sperret skriving håndteres før, og en hendelse som er borte, lukker detaljen via `ukjent`.
- **Nye tekster står ikke i `kjerne/tekster.ts`:** Code Map nevner bare teksten i slettedialogen. «Endre oppgave» og «Skjult for KI» står også i komponentene.
- **Samspill med øktforslag (6.5):** dekket av punktet fra 6.5 i `deferred-work.md` om at kollisjon sjekkes på nytt ved godtak i 6.6.
- **Ingen melding i detaljen ved sperret skriving:** samme som for oppgaver. Lagringsbanneret viser det.
- **Allerede avvist i runde 1:** dato som flytter hendelsen ut av «I dag» (B5), `Felt`/`FARE`/`SEKUNDÆR` fra oppgavekomponentene (B8).
- **Lav nytte:** ingen test av ctrl-klikk eller Enter på raden (samme vakt som `Oppgavekort`), ingen test av `?ny=hendelse` foran `?hendelse=` (samme kode som `?ny=oppgave`), skjør tekstsammenligning `"14:00 – 16:00Forelesning"`, og `review_loop_iteration` i specen.
- **Akseptkriteriet om testene:** kjørt i denne gjennomgangen (se over).

## Implementation Notes

## Spec Change Log

## Review Triage Log

Runde 1 (2026-11-30), lagene blind-hunter (B), edge-case-hunter (E) og verification-gap (V).

| # | Funn | Vurdering | Rute | Begrunnelse |
|---|------|-----------|------|-------------|
| V1 | Enter i skrivefeltet fra hendelsesdetaljen (`detaljÅpen` → `router.replace`) er ikke testet | medium | patch | Bekreftet av verification-gap. Går `detaljÅpen` tilbake til bare `detaljId`, åpner tilbake detaljen igjen uten at noen test feiler. Test legges til i `hendelsesdetalj.spec.ts`. |
| V2/B6 | `aria-current`/`erstatt` prøves bare i den grupperte lista, ikke i flat sortering eller uten aktive oppgaver | low | avvist | Alle tre kallene sender `valgt` og `erstatt` likt (diffen). Bare et testhull for en markør på PC i sjeldnere visninger. |
| B1 | sprint-status sier `in-progress` mens specen sier `in-review` | false | avvist | Arbeidsflyten setter `review` i sprint-status når gjennomgangen er ferdig (steg 5). |
| B2 | Kommentaren på `UTENFOR_SEKSJONEN` stemmer ikke for `SLETT_HENDELSE`, som ikke står i EXPERIENCE.md | low | patch | Kommentaren sier «tekster fra andre deler av EXPERIENCE.md». Rettes direkte i kommentaren. |
| B3 | `utkastFraHendelse`/`endretHendelse` har ingen egne tester i `tests/kjerne` | low | avvist | Trimming og at `id`, `createdAt`, `seriesId` og `gjentakelse` beholdes, testes i `butikk.test.ts` (5.5-blokken). |
| B4/E4 | Hendelser med `seriesId`/`gjentakelse` endres og slettes som enkelthendelser | medium (ubekreftet) | defer | Intensjonen holder gjentakelse utenfor 5.5 (5.7). Ingen kode lager serier ennå (`nyHendelse` setter `seriesId: null`). Noteres for 5.7. |
| B5 | Flyttes hendelsen bort fra i dag, finnes ikke raden ved lukking | low | avvist | Fokuskoden faller tilbake til skrivefeltet eller knappen (`oppgaver.tsx`), som når et oppgavekort mangler. |
| B7/E3 | En endring i en annen fane mens Endre er åpen, overskrives ved Lagre | low | avvist | Samme sist-vinner-oppførsel som `EndreOppgaveskjema`. Slettes hendelsen i en annen fane, lukkes detaljen via `ukjent`. |
| B8 | `Felt`, `FARE` og `SEKUNDÆR` importeres fra oppgavekomponentene | low | avvist | Ingen konkret skade. Code Map ba om å følge oppgavedetaljen tett. |
| B9 | Esc-lytteren er kopiert fra `Oppgavedetalj` | low | avvist | Ingen konkret skade. Speiler mønsteret med vilje. |
| B10 | Lenkenavnet på raden har ikke klokkeslettet | low | avvist | Samme som `Oppgavekort`, der fristen står utenfor lenken. Tiden leses med raden. |
| B11/E2 | Ukjent `?hendelse=` sammen med gyldig `?oppgave=` gir `/` og ingen oppgavedetalj | false | avvist | Specen sier at `?hendelse=` vinner over `?oppgave=`, og at ukjent id gir `/`. Tittelen rettes når adressen erstattes. |
| B12 | 44 px-testen måler bare raden | low | avvist | Tilbake er `size-11`, Endre/Slett bruker de felles klassene som allerede er sjekket. Raden dekkes av `after:inset-0`. |
| E1 | Dobbel Esc eller dobbeltklikk på Tilbake kan kalle `router.back()` to ganger | low (ubekreftet) | defer | Samme `lukkDetalj` og samme mangel i `Oppgavedetalj` fra før. Rettes best felles i `lukkDetalj`. |

## Verification

**Commands:**
- `npm test`, `npm run lint`, `npm run typecheck` -- forventet: ingen feil
- `npx playwright test` -- forventet: grønne, ingen axe-brudd
