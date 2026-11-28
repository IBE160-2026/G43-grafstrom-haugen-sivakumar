---
title: 'Story 1.6: Opprette en oppgave'
type: 'feature'
created: '2026-11-28'
status: 'ready-for-dev'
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
- [ ] `kjerne/oppgave.ts` -- typen `Utkast` (råverdiene fra skjemaet), `sjekkUtkast(utkast)` som gir `{ ok: true }` eller `{ ok: false, feil: "tom-tekst" }`, og `nyOppgave(utkast, id, nå)` som trimmer, gjør tomme felt til `null` og gir en `Oppgave`. Etter AD-1: ingen klokke og ingen `crypto` her.
- [ ] `tests/kjerne/oppgave.test.ts` -- radene i matrisen som gjelder kjernen. Sjekk også at resultatet av `nyOppgave` består `oppgaveSkjema.parse`.
- [ ] `lib/store/index.ts` + `tests/lib/butikk.test.ts` -- `opprettOppgave(utkast): string | null` via `redigerbart()` og `nå`. Den gir `id` ved suksess og `null` ved tom tekst, sperret skriving eller manglende `nå`. Test at en vellykket oppretting skrives til lageret, og at sperret skriving ikke endrer noe. Legg også til `visning.utkast` med `settUtkast(utkast | null)`. `opprettOppgave` tømmer utkastet ved suksess. Test at en endring i utkastet ikke kaller `lagring.skriv`.
- [ ] `components/oppgaveskjema.tsx` (ny) -- skjemaet med topplinja «← Ny oppgave» og *Lagre*, feltene, feilteksten, forkast-dialogen, Esc og fokus. Feltene leses fra og skrives til `visning.utkast`, og *Forkast* tømmer det.
- [ ] `components/oppgaver.tsx` (ny) + `app/page.tsx` -- oppsettet: under `lg` viser `?ny=oppgave` bare skjemaet (ikke hilsen eller liste), og ellers vises lista med den flytende knappen. Fra `lg` står lista med skrivefeltet til venstre og panelet (`w-panel`) til høyre når `?ny=oppgave`. Oppsettet styres med CSS-brytepunkt, ikke med `matchMedia`. «N»-snarveien ligger også her.
- [ ] `components/oppgaveliste.tsx` -- pila i tomtilstanden.
- [ ] `tests/e2e/ny-oppgave.spec.ts` -- radene i matrisen som gjelder appen, og akseptansekriteriene under. Axe med skjemaet åpent og med forkast-dialogen åpen, i både `mobil` og `pc`.

**Acceptance Criteria:**
- Gitt Oppgaver på mobil (390 px), når studenten trykker «+ Ny oppgave», så er adressen `/?ny=oppgave`, skjemaet fyller siden med tilbakepil, og lista vises ikke.
- Gitt Oppgaver på PC (1280 px), når studenten trykker «N», skriver «Statistikkprøve» og trykker Enter, så står skjemaet i panelet til høyre for lista med «Statistikkprøve» i tekstfeltet.
- Gitt prioritetsvelgeren med Middels valgt, når studenten trykker høyre piltast, så har Høy `aria-pressed="true"`, fokus og 2 px kant, og Middels har `aria-pressed="false"`.
- Gitt `npm test`, `npm run typecheck`, `npx eslint components kjerne lib tests app` og `npx playwright test`, når de kjøres, så går de uten feil.

## Implementation Notes

## Spec Change Log

## Review Triage Log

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
