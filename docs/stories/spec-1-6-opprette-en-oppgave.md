---
title: 'Story 1.6: Opprette en oppgave'
type: 'feature'
created: '2026-11-28'
status: 'done'
baseline_commit: '0e19bdc6f62c1c118b0febc110116149f6394291'
route: 'dispatch'
story_key: '1-6-opprette-en-oppgave'
review_loop_iteration: 0
context:
  - '{project-root}/docs/stories/epic-1-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Det finnes ingen måte å legge inn en oppgave på i appen. Lista fra 1.5 kan bare vise data som allerede ligger i lageret (FR-1–5).

**Approach:** Lag en ren regel i `kjerne/oppgave.ts` som gjør et utkast fra skjemaet om til en `Oppgave`, og kommandoen `opprettOppgave` i butikken. Bygg skjemaet på `?ny=oppgave` (AD-15, UX-DR9/10): egen side med tilbakepil under `lg`, og panel til høyre fra `lg`. Det åpnes fra den flytende knappen «+ Ny oppgave» (under `lg`) og fra skrivefeltet (fra `lg`).

## Boundaries & Constraints

**Always:**
- **Felt:** Tekst (påkrevd, ledetekst «Oppgave *»), Frist (`<input type="date">`, kan tømmes), Prosjekt (fritekst med forslag fra `prosjektnavn`), Etikett, Prioritet og Notater. Rett under tekstfeltet står hjelpeteksten «Bare oppgaveteksten er påkrevd. Resten kan stå tomt.».
- **Etikett:** Privat / Skole / Jobb som knapper med `aria-pressed`. Trykk på valgt verdi fjerner den, og ingen valgt betyr `null`.
- **Prioritet:** Lav / Middels / Høy, tre like brede knapper med `aria-pressed`. Standard er Middels. Piltaster flytter både valget og fokuset. Valgt knapp har pastellfyll og 2 px kant i `accent-ink` (`priority-selector`).
- **Lagring:** Alle tekstfelt trimmes. Tom tekst etter trimming gir `null` (FR-3). `opprettOppgave` lager `id` med `crypto.randomUUID()` og setter `createdAt` til `nå`. `sammendrag`, `fullført`, `forslag` og `ventendeKall` er `null`, og `skjultForKi` er `false`.
- **Tom tekst:** Lagre med tom tekst (også bare mellomrom) viser «Skriv inn hva du skal gjøre» under feltet i `warn`, setter `aria-invalid` og flytter fokus til feltet. Alt annet innhold beholdes.
- **Etter Lagre:** Appen går til `/` med `router.replace`, så nettleserens tilbakeknapp ikke åpner skjemaet igjen. Oppgaven står da i riktig smart liste.
- **Lukke skjemaet:** Tilbakepil, og Esc i skjemaet, lukker det på samme måte. Er skjemaet ulikt et tomt skjema (tekst fra skrivefeltet teller som endring), spør appen først i en `<dialog>`: «Forkaste endringene?» med *Avbryt* (standardfokus, også ved Esc) og *Forkast*.
- **Skrivefeltet (fra `lg`):** Ligger i glødsonen under hilsenen, med plassholderen «+ Ny oppgave … skriv med egne ord». Enter åpner panelet med teksten ferdig utfylt og tømmer feltet. «N» fokuserer feltet når fokus ikke står i et felt og ingen modifikatortast er nede.
- **Fokus:** Tekstfeltet får fokus når skjemaet åpnes. Når skjemaet lukkes, går fokuset til skrivefeltet (fra `lg`) eller den flytende knappen (under `lg`).
- **Utkast (beslutning, Stine 2026-11-28):** Nettleserens tilbakeknapp og tilbake-sveip lukker skjemaet uten å spørre, men utkastet ligger igjen i butikkens `visning.utkast`. Det er bare i minnet og skrives aldri til lagringsdokumentet. Åpnes skjemaet igjen via «+ Ny oppgave» eller adressen, står utkastet der. Lagre og *Forkast* tømmer utkastet, og det gjør også omlasting. Enter i skrivefeltet starter et nytt utkast med bare den teksten.
- **Tom app:** Ved siden av tomteksten fra 1.5 står en pil (`aria-hidden`) som peker mot «+ Ny oppgave».
- **Generelt:** Skjemaet står på opak flate, ikke på gløden. Trykkflater er minst 44 px, all tekst er norsk i du-form, og det er ingen axe-brudd.

**Never:**
- Ikke velgeren [Oppgave | Hendelse] (5.3), «🔒 Ikke send til KI» eller KI-påminnelsen (3.5), redigering eller detalj (1.7) eller KI-kall (Epic 4).
- Ikke endre `kjerne/skjema.ts` eller lagringsformatet. Ingen nye pakker, og ingen parallel eller intercepting routes.
- Ikke spørre «Forkaste endringene?» når skjemaet er tomt.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Bare tekst | «Lese kap. 4», resten tomt | Oppgave med prioritet Middels, alle andre felt `null`, i «Ingen frist» | N/A |
| Alle felt | Frist i dag, prosjekt, Skole, Høy, notater | Lagret med verdiene trimmet, i «I dag» | N/A |
| Tom tekst | «   » + frist satt | Ingen oppgave. Feilteksten vises, og fristen står igjen | Feil ved feltet |
| Tomme valgfrie felt | Prosjekt «  », notater «» | `prosjekt: null`, `notater: null` | N/A |
| Sperret skriving | `skrivingSperret` | `opprettOppgave` gir `null`, og skjemaet står åpent med innholdet | Banneret fra 1.3 forklarer |
| Uendret skjema | Tomt skjema, Esc | Lukkes uten dialog | N/A |
| Endret skjema | Noe skrevet, tilbakepil | Dialogen vises. *Avbryt* beholder innholdet, *Forkast* lukker | N/A |
| Omlasting | Oppgave lagret, siden lastes på nytt | Oppgaven er der | N/A |
| Tilbakeknapp | Noe skrevet, nettleserens tilbake, så «+ Ny oppgave» | Skjemaet lukkes uten dialog og åpner igjen med det som var skrevet. Ingenting er lagret i lageret | N/A |

</frozen-after-approval>

## Code Map

- `kjerne/skjema.ts` -- `oppgaveSkjema`, `Oppgave`, `etikettSkjema`, `prioritetSkjema`. Bare les, ikke endre.
- `kjerne/prosjekter.ts` -- `prosjektnavn(oppgaver)` til forslagslista (`<datalist>`) for Prosjekt.
- `lib/store/index.ts` -- `visning` fra 2.5 (AD-17). Abonnementet ser bare på `dokument`, så `visning.utkast` lagres aldri. `redigerbart()` (gir `null` før innlasting og ved sperret skriving), mønsteret i `slettProsjekt`, `nå` i tilstanden. Lagringen skjer i abonnementet, så kommandoen bare setter `dokument`.
- `app/page.tsx` -- serverside. Les `searchParams` som i `app/oppstart/page.tsx` (`await`, en liste gir første verdi), og send `ny === "oppgave"` videre til en klientkomponent.
- `components/oppgaveliste.tsx` -- tomtilstanden (`aktive.length === 0`) får pila. Resten skal ikke endres.
- `components/ramme.tsx` -- bunnmenyen er `fixed`, `min-h-14` + safe area, og `main` har `pb-24`. Den flytende knappen må ligge over bunnmenyen, og lista må fortsatt kunne rulles fri av den.
- `components/innstillinger.tsx:183–294` -- mønsteret for `<dialog>` med `showModal` og knappestilene `KNAPP`/`SEKUNDÆR`/`FARE`. `components/oppstart.tsx:14` har `PRIMÆR`.
- `components/filterlinje.tsx` -- `Filterknapp`/`CHIP_PÅ` viser stilen for valgt knapp (pastell, `border-2 border-accent-ink`, `aria-pressed`). Gjenbruk stilen, ikke komponenten.
- `components/ikoner.tsx` -- legg til en venstrepil til tilbakepila her.
- `app/globals.css` -- `w-panel` (340 px), `shadow-dialog`, `border-input`, `warn`, `accent`, `accent-ink`, `text-on-pastel`, `text-on-glow`.
- `tests/e2e/oppgaveliste.spec.ts` -- hjelperne `oppgave()` og `start()` med `page.clock` og `besvart`. Prosjektene `mobil` og `pc` i Playwright-oppsettet.
- `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-search-params.md` og `use-router.md` -- les før navigasjonskoden skrives.

## Tasks & Acceptance

**Execution:**
- [x] `kjerne/oppgave.ts` -- typen `Utkast` (råverdiene fra skjemaet), `sjekkUtkast(utkast)` som gir `{ ok: true }` eller `{ ok: false, feil: "tom-tekst" }`, og `nyOppgave(utkast, id, nå)` som trimmer, gjør tomme felt til `null` og gir en `Oppgave`. Etter AD-1: ingen klokke og ingen `crypto` her.
- [x] `tests/kjerne/oppgave.test.ts` -- radene i matrisen som gjelder kjernen. Sjekk også at resultatet av `nyOppgave` består `oppgaveSkjema.parse`.
- [x] `lib/store/index.ts` + `tests/lib/butikk.test.ts` -- `opprettOppgave(utkast): string | null` via `redigerbart()` og `nå`. Den gir `id` ved suksess og `null` ved tom tekst, sperret skriving eller manglende `nå`. Test at en vellykket oppretting skrives til lageret, og at sperret skriving ikke endrer noe. Legg også til `visning.utkast` med `settUtkast(utkast | null)`. `opprettOppgave` tømmer utkastet ved suksess. Test at en endring i utkastet ikke kaller `lagring.skriv`.
- [x] `components/oppgaveskjema.tsx` (ny) -- skjemaet med topplinja «← Ny oppgave» og *Lagre*, feltene, feilteksten, forkast-dialogen, Esc og fokus. Feltene leses fra og skrives til `visning.utkast`, og *Forkast* tømmer det.
- [x] `components/oppgaver.tsx` (ny) + `app/page.tsx` -- oppsettet: under `lg` viser `?ny=oppgave` bare skjemaet (ikke hilsen eller liste), og ellers vises lista med den flytende knappen. Fra `lg` står lista med skrivefeltet til venstre og panelet (`w-panel`) til høyre når `?ny=oppgave`. Oppsettet styres med CSS-brytepunkt, ikke med `matchMedia`. «N»-snarveien ligger også her.
- [x] `components/oppgaveliste.tsx` -- pila i tomtilstanden.
- [x] `tests/e2e/ny-oppgave.spec.ts` -- radene i matrisen som gjelder appen, og akseptansekriteriene under. Axe med skjemaet åpent og med forkast-dialogen åpen, i både `mobil` og `pc`.

**Acceptance Criteria:**
- Gitt Oppgaver på mobil (390 px), når studenten trykker «+ Ny oppgave», så er adressen `/?ny=oppgave`, skjemaet fyller siden med tilbakepil, og lista vises ikke.
- Gitt Oppgaver på PC (1280 px), når studenten trykker «N», skriver «Statistikkprøve» og trykker Enter, så står skjemaet i panelet til høyre for lista med «Statistikkprøve» i tekstfeltet.
- Gitt prioritetsvelgeren med Middels valgt, når studenten trykker høyre piltast, så har Høy `aria-pressed="true"`, fokus og 2 px kant, og Middels har `aria-pressed="false"`.
- Gitt `npm test`, `npm run typecheck`, `npx eslint components kjerne lib tests app` og `npx playwright test`, når de kjøres, så går de uten feil.

### Review Findings

Kodegjennomgang av Abhira 2026-11-28 (commit `9a0ff47`, fire lag: blind, grensetilfeller, verifiseringshull, akseptanse).

- [x] [Review][Patch] Ugyldig frist gir taus Lagre (besluttet av Abhira 2026-11-28: feiltekst «Skriv inn en gyldig dato») [components/oppgaveskjema.tsx, kjerne/oppgave.ts] — feltet har `max="9999-12-31"`; `sjekkUtkast` gir `ugyldig-frist`; halvt utfylt dato (`validity.badInput`) gir samme feil og teller som endring ved lukking; teksten står i EXPERIENCE.md (Tilstander → Skjemafeil)
- [x] [Review][Patch] Etikettene står hardkodet i skjemaet i stedet for å bruke `etikettSkjema.options` [components/oppgaveskjema.tsx:11]
- [x] [Review][Patch] Piltaster med Alt/Ctrl/Meta i prioritetsvelgeren endrer prioritet i stedet for å slippe gjennom (Alt+venstre er «tilbake» i nettleseren) [components/oppgaveskjema.tsx]
- [x] [Review][Defer] År med færre enn fire «ekte» sifre, som 0001, kan skrives inn og godtas som frist [components/oppgaveskjema.tsx] — deferred: gyldig dato etter skjemaet; vurder `min` på feltet sammen med 1.7

Avvist:
- false — Enter i skrivefeltet overskriver et utkast uten å spørre: specen sier at Enter starter et nytt utkast med bare den teksten (samme som triage #9)
- low — Tekst med bare mellomrom fra skrivefeltet: Lagre viser feilen, ingenting går tapt (samme som triage #14)
- low — Esc for å lukke `datalist` eller datovelger kan åpne forkaste-dialogen: uvisst om nettleseren sender Esc videre; sjekk manuelt i Chrome og Firefox
- low — Esc under IME-komposisjon og gjentatt «N»: sjeldent; samme kategori som utsatt IME-punkt
- low — Prioritetsvelgeren bruker `aria-pressed` og ikke `radiogroup`: AK krever `aria-pressed`
- low — Flere elementer heter «Ny oppgave» og to `h1` fra `lg`: axe gir ingen brudd (samme som triage #17)
- false — `crypto.randomUUID()` mangler utenfor sikker kontekst: appen lytter bare på 127.0.0.1 (AD-11), som er sikker kontekst
- low — `searchParams` i `generateMetadata` gjør ruta dynamisk: lokal server, ingen krav om frakoblet bruk
- low — Enter to ganger før navigasjonen gir dobbel historikk, og `replace("/")` etter `push` gir to like `/`: kosmetisk i historikken
- low — Prosjekt skrevet som «Skole», «Jobb» eller «Privat» skjules fra prosjektlista: sjeldent
- low — FAB-avstanden er hardkodet `3.5rem`: stemmer med bunnmenyen i dag
- low — FAB kan dekke deler av «Personvernerklæring» nederst på mobil: beregnet, ikke sett; sjekk i nettleser ved 390 px
- low — Manglende e2e for direktelenke, `?ny=oppgave&ny=x` og sidetittel etter lukking: dekket av enhetstester og eksisterende e2e

## Implementation Notes

## Spec Change Log

## Review Triage Log

Runde 1 (Blind Hunter, Edge Case Hunter, Verification Gap):

| # | Funn | Dom | Bevis | Rute |
|---|------|-----|-------|------|
| 1 | Frist med femsifret år (`10000-01-01`, gyldig HTML-dato) gir en oppgave som stryker på `z.iso.date()`. Abonnementet nekter da å lagre dokumentet, og alle senere lagringer feiler, mens skjemaet lukkes som om det gikk bra | medium | `opprettOppgave` setter `dokument` uten å validere. `dato = z.iso.date()` krever fire sifre | patch |
| 2 | `opprettOppgave` gir `id` og tømmer utkastet selv om abonnementet avviser dokumentet | medium | Samme rotårsak som 1: et ugyldig dokument kan bare oppstå på den måten | patch (med 1) |
| 3 | `crypto.randomUUID` finnes ikke utenfor sikker kontekst (http over LAN-IP) | low | Stemmer, men localhost og HTTPS er sikre. Å legge til en reserve gir en ny gren | avvist |
| 4 | Lagre gjør ingenting før innlasting eller uten `nå` | false | `components/app-tilstand.tsx:62–83` viser bare et skjelett til `status === "klar"` og `nå` er satt, så skjemaet finnes ikke da | avvist |
| 5 | Dobbel innsending gjør at feilteksten blinker før navigeringen | low | Utkastet er `null` etter første lagring, så andre trykk feiler i sjekken. Det blinker kort, og en vakt gir mer kode | avvist |
| 6 | Esc for å lukke `<datalist>` eller datovelgeren lukker skjemaet | low | Usikkert om tasten når siden. I verste fall vises dialogen med *Avbryt* som standard, så ingenting går tapt | avvist |
| 7 | Esc under IME-skriving lukker skjemaet | low | Sjeldent i en norsk app, og det krever en ny vakt | avvist |
| 8 | Alt+venstre på prioritetsvelgeren endrer prioritet i stedet for å gå tilbake | low | Stemmer, men er sjeldent, og det krever en ny vakt | avvist |
| 9 | Enter i skrivefeltet overskriver et beholdt utkast uten å spørre | false | Specen sier: «Enter i skrivefeltet starter et nytt utkast med bare den teksten» | avvist |
| 10 | Enter i et tomt skrivefelt mens skjemaet er åpent, monterer skjemaet på nytt | low | Utkastet beholdes og fokus går til tekstfeltet. Bare feilteksten nullstilles | avvist |
| 11 | «N» under IME eller ved autorepetisjon | false | Utenfor felt finnes det ingen IME-skriving. Ved autorepetisjon står fokus allerede i feltet, og `iFelt` stopper det | avvist |
| 12 | Prosjekt som heter Skole, Jobb eller Privat blir verken vist eller kan slettes | false | Det er bestemt i `kjerne/prosjekter.ts:10–12` (FR-61) | avvist |
| 13 | Spec og sprint-status har ulik status | false | Steg 5 i arbeidsflyten setter sprint-status til `review` | avvist |
| 14 | Tekst med bare mellomrom fra skrivefeltet erstatter utkastet | low | Panelet åpner med mellomrommene, og Lagre viser feilen. Ingenting går tapt | avvist |
| 15 | Esc virker bare når fokus står i skjemaet | false | Specen sier «Esc i skjemaet» | avvist |
| 16 | Prioritet bruker roving `tabIndex` på `aria-pressed`-knapper, så en skjermleser sier ikke at piltastene virker, og Lav og Høy kan ikke nås med Tab | low | `tabIndex={valgt ? 0 : -1}`. Specen krever bare `aria-pressed` og piltaster. Å fjerne linja løser det | patch |
| 17 | Flere elementer heter «Ny oppgave», og det er to `h1` fra `lg` | low | Axe gir ingen brudd. Overskriftsnivået kan ikke styres med CSS-brytepunkt uten ekstra kode | avvist |
| 18 | `searchParams` gjør `/` dynamisk, så hver åpning går til serveren | false | Code Map ber om å lese `searchParams` på serveren slik `app/oppstart/page.tsx` gjør | avvist |
| 19 | Testen med modifikatortast beviser ingenting | false | Uten vakten ville Ctrl+N fokusert feltet, og `not.toBeFocused` ville feilet. At Shift, Alt og Meta ikke er testet, er en liten mangel | avvist |
| 20 | Flere oppførsler mangler test (tittel etter lukking, `ny` som liste, fokus etter Esc på mobil, «N» under `lg`) | low | Reelle små hull. Hovedflytene er dekket | avvist |
| 21 | Hjelperen `titler()` er avhengig av klasser og XPath | low | Samme mønster som i de eksisterende e2e-testene | avvist |
| 22 | Ingen test sjekker at feilteksten forsvinner når gyldig tekst skrives (VG) | medium | Forhåndsverifisert av VG-laget | patch |
| 23 | Ingen test for at piltastene går rundt eller for opp/ned (VG) | medium | Forhåndsverifisert av VG-laget | patch |
| 24 | Ingen test for IME-vakten på Enter i skrivefeltet (VG) | low | Forhåndsverifisert. Playwright kan ikke simulere IME billig | defer |

## Design Notes

Beslutninger tatt under planleggingen, der kildene var tause:
- **Etter Lagre** går appen tilbake til lista, ikke til detaljen. Detaljen (`?oppgave=`) kommer i 1.7, og der kan dette endres.
- **«Endret»** måles mot et tomt skjema, ikke mot skjemaet slik det åpnet. Ellers ville tekst fra skrivefeltet forsvunnet uten spørsmål.
- **Frist er bare dato**, selv om mockupen viser «· 23:59». Skjemaet lagrer `YYYY-MM-DD`.
- **Notater** har ingen plassholder om KI, fordi KI kan være av. Plassholderen kommer med KI-påminnelsen i 3.5.

## Verification

**Commands:**
- `npm test` -- forventet: alle grønne, også `tests/kjerne/oppgave.test.ts`
- `npm run typecheck` og `npx eslint components kjerne lib tests app` -- forventet: ingen feil (`npm run lint` feiler på den usporede `studieliste/`, som ikke er en del av prosjektet)
- `npx playwright test` -- forventet: grønne, ingen axe-brudd
