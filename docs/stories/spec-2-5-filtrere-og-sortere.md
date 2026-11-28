---
title: 'Story 2.5: Filtrere og sortere'
type: 'feature'
created: '2026-11-28'
status: 'ready-for-dev'
route: 'dispatch'
story_key: '2-5-filtrere-og-sortere'
review_loop_iteration: 0
context:
  - '{project-root}/docs/stories/epic-2-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** På Oppgaver vises alle aktive oppgaver i fast rekkefølge (FR-24). Studenten kan ikke snevre inn lista på etikett, prioritet, frist eller prosjekt, og hun kan ikke se det viktigste først (FR-25, FR-26).

**Approach:** Lag rene filter- og sorteringsregler i `kjerne/filter.ts`, legg filteret i en ny del `visning` i butikken som ikke lagres (AD-17), og bygg filterknapper, filterark, aktive filterknapper, sorteringsmeny og tomt filter i Oppgaver etter UX-DR11.

## Boundaries & Constraints

**Always:**
- Etikett: Alle / Skole / Jobb / Privat, én om gangen. Valgt knapp har pastellfyll (`accent`), 2 px kant i `accent-ink`, hake foran teksten og `aria-pressed` (DESIGN `filter-chip`). Oppgaver uten etikett vises bare under Alle.
- Filterarket har prioritet (Høy/Middels/Lav), frist (Forfalt / I dag / Denne uken / Senere / Ingen frist) og prosjekt. Fristvalgene bruker `listeFor`, så de betyr det samme som de smarte listene. Prosjektvalgene er `prosjektnavn` av de aktive oppgavene. Ulike kategorier kombineres med OG.
- Aktive valg fra arket vises som filterknapper med «×» (tilgjengelig navn «Fjern filter: <verdi>»). Arket kommer nedenfra på mobil (`rounded.xl`) og som nedtrekk under «☰ Filter» på PC. Esc lukker, og fokus går tilbake til knappen.
- Ingen treff: «Ingen oppgaver med dette filteret.» og *Fjern filter*, som nullstiller etikett og alle valg fra arket.
- Sortering: «⇅ <valgt>» åpner en meny med Frist / Prioritet / Nyeste. Sorteringen er lokal tilstand i `Oppgaveliste` og starter på Frist hver gang lista vises. Frist er `sammenlignOppgaver`. Prioritet: Høy → Lav, så frist og resten som Frist. Nyeste: `createdAt` nyeste først, så `id`.
- Filter og sortering er rene funksjoner i `kjerne/` med `nå` som parameter. `visning` skrives aldri til lagringsdokumentet, og filteret nullstilles ved omlasting.
- Trykkflater ≥ 44 px, farge er aldri eneste signal, all tekst er norsk og i du-form.

**Beslutninger (Stine, 2026-11-28):**
- Frist viser de fem gruppene som i dag. Prioritet og Nyeste viser én flat liste uten gruppeoverskrifter, med fristmerkelapp på kortet og forfalt-markering på forfalte oppgaver, så Høy havner øverst i hele lista.
- Filterarket har ett valg per kategori. Et nytt valg erstatter det forrige, slik etikettknappene virker. Trykk på valgt verdi fjerner den.

**Never:**
- Ikke søk (2.6), ikke Kalender (5.6), og ikke økter eller hendelser (Epic 5 og 6). `visning` får bare filterdelen nå.
- Ikke endre `kjerne/skjema.ts`, lagringsformatet eller `smarteLister`.
- Ingen nye pakker.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Etikett | Skole valgt | Bare oppgaver med etikett Skole | N/A |
| Kombinert | Skole + prioritet Høy + frist I dag | Bare oppgaver som oppfyller alle tre | N/A |
| Uten etikett/prosjekt | `etikett: null`, prosjektfilter satt | Oppgaven vises ikke | N/A |
| Tomt filter | Ingen aktive oppgaver passer | Tomtekst og *Fjern filter*, ingen grupper | N/A |
| Ingen aktive oppgaver | Tom app | Dagens tomtekst, ingen filterlinje | N/A |
| Prosjekt forsvinner | Valgt prosjekt finnes ikke lenger på aktive oppgaver | Valget blir stående som aktiv filterknapp og kan fjernes | N/A |
| Sortering Prioritet | Høy uten frist, Lav med frist i dag | Én flat liste, Høy før Lav, ingen gruppeoverskrifter | N/A |
| Sortering Nyeste | To oppgaver | Sist opprettet først | N/A |
| Ny visning | Prioritet valgt, gå til Arkiv og tilbake | Sortering Frist, filteret beholdes i økta | N/A |

</frozen-after-approval>

## Code Map

- `kjerne/smarte-lister.ts` -- `listeFor(frist, nå)`, `sammenlignOppgaver`, `PRIORITETSRANG` (ikke eksportert ennå; eksporter den i stedet for å lage en kopi), `smarteLister({ oppgaver }, nå)`. Gjenbruk `listeFor` til fristfilteret og `fristMerkelapp` i den flate lista. `smarteLister` brukes uendret for Frist, på oppgaver som allerede er filtrert.
- `kjerne/prosjekter.ts` -- `prosjektnavn(oppgaver)` (sortert på norsk, uten faste etiketter). Kall den med de aktive oppgavene.
- `kjerne/skjema.ts` -- `etikettSkjema`, `prioritetSkjema` og `Oppgave`. Bare les, ikke endre.
- `lib/store/index.ts` -- `Tilstand`, `lagButikk`. Legg til `visning: { filter }` og kommandoene `settFilter`/`nullstillFilter`. Abonnementet reagerer bare på `dokument`, så `visning` lagres aldri. Ikke bruk `redigerbart()`, for filteret skal også virke med sperret skriving.
- `components/oppgaveliste.tsx` -- bruker `smarteLister` og den tomme tilstanden. Legg filterlinja og sorteringen her, eller i en ny `components/filterlinje.tsx`.
- `components/innstillinger.tsx:184–294` -- mønsteret for `<dialog>` med `showModal`, `rounded-xl bg-surface-raised shadow-dialog` og `SEKUNDÆR`. `components/ikoner.tsx` har `HakeIkon` og `PilNedIkon`.
- `app/globals.css` -- tokens `accent`, `accent-ink`, `surface-raised`, `border-hairline` og `text-on-pastel`.
- `tests/kjerne/fikstur.ts`, `tests/kjerne/smarte-lister.test.ts` -- teststil med fast `nå`. `tests/e2e/oppgaveliste.spec.ts` -- hjelperne `oppgave()` og `start()` med `page.clock` og axe.

## Tasks & Acceptance

**Execution:**
- [ ] `kjerne/filter.ts` -- typen `Filter` (`etikett | null`, prioritet, frist, prosjekt), `TOMT_FILTER`, `passerFilter(oppgave, filter, nå)`, `erTomt(filter)`, `Sortering = "Frist" | "Prioritet" | "Nyeste"` og `sammenligning(sortering)`. Rene regler etter AD-1.
- [ ] `kjerne/filter.ts` (samme fil) -- `flatListe(oppgaver, sortering)`: aktive oppgaver sortert etter Prioritet eller Nyeste, til den flate lista.
- [ ] `tests/kjerne/filter.test.ts` -- én test per rad i matrisen som gjelder kjernen, og fristfilteret på grensene til `listeFor` (søndag, i går og i dag).
- [ ] `lib/store/index.ts` + `tests/lib/butikk.test.ts` -- `visning.filter`, `settFilter` og `nullstillFilter`. Test at en endring i filteret ikke kaller `lagring.skriv`.
- [ ] `components/filterlinje.tsx` (ny) og `components/oppgaveliste.tsx` -- etikettknapper, «☰ Filter» med ark eller nedtrekk, aktive filterknapper med «×», sorteringsmeny, grupper ved Frist og flat liste ved Prioritet/Nyeste, tomt filter og *Fjern filter*.
- [ ] `tests/e2e/filter.spec.ts` -- Flyt 6 uten søk: etikett med `aria-pressed`, Høy i arket gir en aktiv knapp som kan fjernes, tomt filter og *Fjern filter*, Prioritet tilbakestilles til Frist etter navigasjon, og axe med arket åpent i mobil- og PC-bredde.

**Acceptance Criteria:**
- Gitt filterknappene, når studenten velger Jobb, så vises bare Jobb-oppgaver, og bare Jobb har `aria-pressed="true"`, hake og kant.
- Gitt filterarket på mobil (390 px), når det åpnes, så ligger det nederst på skjermen. På PC (1280 px) ligger det som nedtrekk under «☰ Filter».
- Gitt `npm test`, `npm run lint`, `npm run typecheck` og `npx playwright test`, når de kjøres, så går de uten feil.

## Implementation Notes

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `npm test` -- forventet: alle grønne, også `tests/kjerne/filter.test.ts`
- `npm run lint` og `npm run typecheck` -- forventet: ingen feil
- `npx playwright test tests/e2e/filter.spec.ts tests/e2e/oppgaveliste.spec.ts` -- forventet: grønne, ingen axe-brudd
