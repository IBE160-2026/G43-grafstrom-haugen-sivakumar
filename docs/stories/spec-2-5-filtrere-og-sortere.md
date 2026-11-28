---
title: 'Story 2.5: Filtrere og sortere'
type: 'feature'
created: '2026-11-28'
status: 'done'
route: 'dispatch'
story_key: '2-5-filtrere-og-sortere'
review_loop_iteration: 0
baseline_commit: '9a24713142b3621087be6571c7fd5622cd6ea798'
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
- [x] `kjerne/filter.ts` -- typen `Filter` (`etikett | null`, prioritet, frist, prosjekt), `TOMT_FILTER`, `passerFilter(oppgave, filter, nå)`, `erTomt(filter)`, `Sortering = "Frist" | "Prioritet" | "Nyeste"` og `sammenligning(sortering)`. Rene regler etter AD-1.
- [x] `kjerne/filter.ts` (samme fil) -- `flatListe(oppgaver, sortering)`: aktive oppgaver sortert etter Prioritet eller Nyeste, til den flate lista.
- [x] `tests/kjerne/filter.test.ts` -- én test per rad i matrisen som gjelder kjernen, og fristfilteret på grensene til `listeFor` (søndag, i går og i dag).
- [x] `lib/store/index.ts` + `tests/lib/butikk.test.ts` -- `visning.filter`, `settFilter` og `nullstillFilter`. Test at en endring i filteret ikke kaller `lagring.skriv`.
- [x] `components/filterlinje.tsx` (ny) og `components/oppgaveliste.tsx` -- etikettknapper, «☰ Filter» med ark eller nedtrekk, aktive filterknapper med «×», sorteringsmeny, grupper ved Frist og flat liste ved Prioritet/Nyeste, tomt filter og *Fjern filter*.
- [x] `tests/e2e/filter.spec.ts` -- Flyt 6 uten søk: etikett med `aria-pressed`, Høy i arket gir en aktiv knapp som kan fjernes, tomt filter og *Fjern filter*, Prioritet tilbakestilles til Frist etter navigasjon, og axe med arket åpent i mobil- og PC-bredde.

**Acceptance Criteria:**
- Gitt filterknappene, når studenten velger Jobb, så vises bare Jobb-oppgaver, og bare Jobb har `aria-pressed="true"`, hake og kant.
- Gitt filterarket på mobil (390 px), når det åpnes, så ligger det nederst på skjermen. På PC (1280 px) ligger det som nedtrekk under «☰ Filter».
- Gitt `npm test`, `npm run lint`, `npm run typecheck` og `npx playwright test`, når de kjøres, så går de uten feil.

## Implementation Notes

## Spec Change Log

## Review Triage Log

| # | Kilde | Funn | Vurdering | Rute | Begrunnelse |
|---|-------|------|-----------|------|-------------|
| 1 | blind | Status i spec (`in-review`) og `sprint-status.yaml` (`in-progress`) avviker | false | avvist | Steg 5 i Build setter sprint-status til `review` sammen med `done`; mellomtilstanden er tilsiktet. |
| 2 | blind | Implementation Notes/Change Log/Verification står tomme, egne valg udokumenterte | low | avvist | Rettingen er å redigere denne specen; valgene står i oppsummeringen til brukeren. |
| 3 | blind | PC-nedtrekket lukkes ikke når Tab tar fokus ut | medium | patch | Ikke-modal `show()` har ingen fokusfelle eller `focusout`; nedtrekket blir liggende over lista. |
| 4 | blind | Esc virker ikke på PC-nedtrekket når fokus står utenfor det | medium | patch | `onKeyDown` sitter bare på `<dialog>`; fokus på «☰ Filter» gir ingen Esc. Samme rot som #3 og #16–17. |
| 5 | blind | Bytte over brytepunktet lukker arket uten å flytte fokus | low | patch | `lukk(false)` med fokus inne i dialogen gir fokus på `body`. Samme rot som #18. Direkte retting. |
| 6 | blind | Ingen skjermleserbeskjed når treffene endres | low | avvist | Ikke krav i specen; en pålitelig live-region krever ny struktur, ikke en direkte retting. |
| 7 | blind | `ETIKETTER`/`PRIORITETER` kopierer skjemaet | low | avvist | Visningsrekkefølgen (Skole/Jobb/Privat) avviker fra skjemaets, og typene fanger fjernede verdier. |
| 8 | blind | Lukking ved klikk utenfor, bakteppe og Ferdig er utestet | low | defer | Samme som #15 (verification-gap, defer). |
| 9 | blind | Nyeste sjekkes bare delvis i e2e | false | avvist | `id`-rekkefølgen er dekket i `tests/kjerne/filter.test.ts` («Nyeste: sist opprettet først, så id»). |
| 10 | blind | Butikktesten «ny butikk starter med tomt filter» kan ikke feile | low | patch | Den er sann per konstruksjon; e2e-testen for omlasting dekker kravet. Slettes. |
| 11 | blind | Testnavnet «tomt filter: ingen aktive oppgaver passer» forveksles med `TOMT_FILTER` | low | patch | Direkte navnebytte. |
| 12 | blind | `flatListe` filtrerer fullførte på nytt og godtar Frist | false | avvist | Specen sier «aktive oppgaver sortert»; filtreringen er i tråd med den og ufarlig. |
| 13 | blind | «☰ Filter» mangler `aria-controls` | low | patch | Direkte tillegg, i tråd med sorteringsknappen. |
| 14 | verification-gap | Prosjektvalg testes ikke mot fullførte oppgaver med prosjekt | medium | patch | Ingen fikstur har fullført oppgave med prosjekt; `prosjektnavn(oppgaver)` ville gått gjennom alle tester. |
| 15 | verification-gap | Lukking ved klikk utenfor/bakteppe/brytepunkt og fokus etter fjernet knapp er utestet | low | defer | Ekstra lukkeveier utover Esc; spesifisert atferd (Esc og fokus) er testet. |
| 16 | edge | Tab ut av PC-nedtrekket lar det stå åpent | medium | patch | Samme rot som #3. |
| 17 | edge | Esc på «☰ Filter» lukker ikke åpent nedtrekk | medium | patch | Samme rot som #4. |
| 18 | edge | Brytepunktbytte med fokus i arket gir fokus på `body` | low | patch | Samme rot som #5. |
| 19 | edge | Tab i sorteringsmenyen fjerner elementet med fokus | maybe-false | avvist | Nettleserne fortsetter fra fokusnavigasjonens startpunkt; ville uansett bare vært low. |
| 20 | edge | Prosjekt med navn «Høy» eller «I dag» gir to like knappenavn | low | avvist | Lite sannsynlig, og retting bryter navnet «Fjern filter: <verdi>» som specen fastsetter. |
| 21 | edge | `settFilter({ prioritet: undefined })` gjør feltet `undefined` | false | avvist | Ingen kaller sender `undefined`; alle bruker verdi eller `null`. |
| 22 | edge | Skjult aktivt filter når siste aktive oppgave forsvinner | false | avvist | Når en ny oppgave kommer, vises filterlinja igjen med tomtekst og *Fjern filter*; ingenting skjules. |

## Verification

**Commands:**
- `npm test` -- forventet: alle grønne, også `tests/kjerne/filter.test.ts`
- `npm run lint` og `npm run typecheck` -- forventet: ingen feil
- `npx playwright test tests/e2e/filter.spec.ts tests/e2e/oppgaveliste.spec.ts` -- forventet: grønne, ingen axe-brudd
