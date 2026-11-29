---
title: 'Story 2.6: Søke i aktive og fullførte oppgaver'
type: 'feature'
created: '2026-11-29'
status: 'ready-for-dev'
route: 'dispatch'
story_key: '2-6-søke-i-aktive-og-fullførte-oppgaver'
review_loop_iteration: 0
context:
  - '{project-root}/docs/stories/epic-2-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Studenten må bla i lister og Arkiv for å finne en oppgave og se om den er gjort (FR-27, FR-28, Flyt 6).

**Approach:** Et søkefelt ved filterknappene på PC og en lupe øverst på mobil. Søket finner aktive og fullførte oppgaver på tekst, notater, prosjekt og sammendrag, og viser hvert treff som oppgavekort med *Aktiv* eller *Fullført* og fristen.

## Boundaries & Constraints

**Always:** FR-27, FR-28, UX-DR12, AD-1 (søkeregelen er en ren funksjon i `kjerne/`) og AD-4 (søket er visning, lagres aldri). Søket ligger i `visning.søk` i butikken (kommentaren i `lib/store/index.ts` sier det), virker også med sperret skriving, og nullstilles av `startvisning()`. Treff: hvert ord i søket (trimmet, store/små bokstaver likt, `nb`) må finnes som delstreng i tekst, notater, prosjekt eller sammendrag. Fullførte oppgaver er de som står i Arkiv (`arkivet`), ikke utløpte. Treffkortet er `Oppgavekort` med en ny merkelapp *Aktiv* eller *Fullført* foran fristen; et fullført kort har fylt, dekorativ ring (som `arkivrad`) og tittelen gjennomstreket, og trykk på tittelen åpner detaljen som i dag. **PC (`md`+):** søkefeltet `search-field` (pille, lupe, `border-input`, plassholder «Søk i oppgaver») står sist på filterlinja. **Mobil:** lupen står til venstre for ⚙ øverst; trykk gjør at feltet fyller toppen med *Avbryt* til høyre og får fokus. Esc (begge) og *Avbryt* (mobil) lukker søket, tømmer det og gir fokus tilbake til lupen/feltet. Ingen treff: «Fant ingenting på "<ord>". Sjekk stavingen eller prøv et annet ord.» i en live-region. Tekst i glødsonen bruker `text-on-glow`.

**Besluttet av Abhira 2026-11-29:**
- **Søk og filter:** søket ser bort fra filteret, og filterknappene og sorteringen skjules mens søket er aktivt. Filteret står som før når søket lukkes.
- **Rekkefølge:** aktive treff først i Frist-rekkefølge (`sammenlignOppgaver`), så fullførte med sist fullført først (som Arkiv).
- **Lupen på mobil:** bare på Oppgaver (`/`), der treffene vises.

**Never:** Ingen endring i `kjerne/tekster.ts` eller i skjemaet. Ingen søk i hendelser eller økter (Epic 5/6). Ingen fuzzy-søk eller utheving av treff. Ingen endring av Arkiv-siden.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Flyt 6 | Aktiv «Statistikk innlevering», fullført «Statistikkprøve» (frist 4.11) → «statistikk» | To treff; prøven har *Fullført* og «4. nov.» | N/A |
| Felt | «kap» i notater, «IBE160» i prosjekt, ord i sammendrag | Treff på hvert felt | N/A |
| Store bokstaver | «STATISTIKK», «  statistikk  » | Samme treff | N/A |
| Flere ord | «lese kap» | Bare oppgaver med begge ordene | N/A |
| Ingen treff | «xyz» | «Fant ingenting på "xyz". Sjekk stavingen eller prøv et annet ord.» | N/A |
| Tomt søk | feltet tomt eller bare mellomrom | Vanlig liste | N/A |
| Utløpt | fullført for mer enn 7 døgn siden (ikke ryddet ennå) | Ikke treff | N/A |
| Lukke | Esc (PC/mobil) eller *Avbryt* (mobil) | Søket tømt, vanlig liste, fokus på feltet/lupen | N/A |
| Fullført kort | Trykk tittelen | Detaljen for den fullførte oppgaven | N/A |
| Filter på | «Høy» i filteret → søk «statistikk» | Treff uansett prioritet; filterknappene skjult; filteret står igjen etter Esc | N/A |
| Rekkefølge | To aktive og to fullførte treff | Aktive (Frist-rekkefølge), så fullførte (sist fullført først) | N/A |
| Lupe | Mobil på Arkiv eller Kalender | Ingen lupe; på Oppgaver står den før ⚙ | N/A |

</frozen-after-approval>

## Code Map

- `kjerne/filter.ts` -- mønster for rene regler (`passerFilter`, `flatListe`). Ny ren `søk(oppgaver, ord, nå)` i `kjerne/sok.ts` (aktive + `arkivet(…)` fra `kjerne/arkiv.ts:51`, ordene fra `normalize("NFC").toLocaleLowerCase("nb")` som `tilOrd` i `kjerne/reserve.ts:189`, som ikke er eksportert; ikke endre `reserve.ts`).
- `kjerne/smarte-lister.ts:101` -- `fristMerkelapp(frist, nå)`; `kjerne/filter.ts:83` -- `flatMerkelapp` (gir «i dag»). Bruk den til fristen på treffkortet.
- `lib/store/index.ts:47-63, 156` -- `visning` og `startvisning()`. Legg `søk: string` og `settSøk`. Ikke `redigerbart()`.
- `components/filterlinje.tsx:102-116` -- første rad (Alle, etiketter, «☰ Filter»). PC-feltet sist i raden (`md:flex` / `ml-auto`).
- `components/oppgaveliste.tsx:39-111` -- aktive (:39), tomt filter (:84-97), flat liste (:98-111) som mal for trefflista; ny gren når `søk` ikke er tom.
- `components/oppgavekort.tsx:47-148` -- props, merkelapper (:86-94), ringen (:109-124, kaller alltid `hukAv`), tittellenken. Legg en valgfri `status`-prop; for fullført: ring som `components/arkivrad.tsx:32-37` (dekorativ, `aria-hidden`), ingen avhuking.
- `components/ramme.tsx:111-123` -- mobiltoppen (logo, ⚙). Lupen før ⚙; `erAktiv` for ruta.
- `components/ikoner.tsx:4` -- `Ikon`-omslaget; legg `LupeIkon`.
- `tests/e2e/filter.spec.ts:5-53` -- hjelpere (`oppgave`, `start`, `ONSDAG`, `titler`), `timezoneId`, axe, `info.project.name`.

## Tasks & Acceptance

**Execution:**
- [ ] `kjerne/sok.ts`, `tests/kjerne/sok.test.ts` -- `søk(...)`: matrisens kjerneregler (felt, ord, store bokstaver, tomt, utløpt, rekkefølge)
- [ ] `lib/store/index.ts`, `tests/lib/butikk.test.ts` -- `visning.søk`, `settSøk`; ikke lagret, virker med sperret skriving, nullstilt av `startvisning()`
- [ ] `components/ikoner.tsx` -- `LupeIkon`
- [ ] `components/oppgavekort.tsx` -- `status` (*Aktiv*/*Fullført*) og fullført-utseende uten avhuking
- [ ] `components/sokefelt.tsx` (ny), `components/filterlinje.tsx`, `components/ramme.tsx` -- feltet på PC, lupen og toppfeltet på mobil, Esc/*Avbryt*, fokus
- [ ] `components/oppgaveliste.tsx` -- trefflista og ingen-treff-teksten
- [ ] `tests/e2e/sok.spec.ts` -- Flyt 6 på PC og mobil, matrisens UI-rader, axe med søk åpent i lys og mørk modus

**Acceptance Criteria:**
- Given søket, when det endres, then kalles ikke `lagring.skriv`
- Given eksisterende e2e for filter, oppgaveliste og arkiv, when de kjøres, then er de grønne

## Implementation Notes

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `npm test`, `npm run lint`, `npm run typecheck` -- expected: ingen feil
- `npm run test:e2e` -- expected: alle grønne
