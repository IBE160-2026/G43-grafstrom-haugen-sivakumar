---
title: 'Story 2.6: Søke i aktive og fullførte oppgaver'
type: 'feature'
created: '2026-11-29'
status: 'done'
baseline_commit: '43d315316ad923ffa90bb5a7226fa48d4bfb20c4'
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
- [x] `kjerne/sok.ts`, `tests/kjerne/sok.test.ts` -- `søk(...)`: matrisens kjerneregler (felt, ord, store bokstaver, tomt, utløpt, rekkefølge)
- [x] `lib/store/index.ts`, `tests/lib/butikk.test.ts` -- `visning.søk`, `settSøk`; ikke lagret, virker med sperret skriving, nullstilt av `startvisning()`
- [x] `components/ikoner.tsx` -- `LupeIkon`
- [x] `components/oppgavekort.tsx` -- `status` (*Aktiv*/*Fullført*) og fullført-utseende uten avhuking
- [x] `components/sokefelt.tsx` (ny), `components/filterlinje.tsx`, `components/ramme.tsx` -- feltet på PC, lupen og toppfeltet på mobil, Esc/*Avbryt*, fokus
- [x] `components/oppgaveliste.tsx` -- trefflista og ingen-treff-teksten
- [x] `tests/e2e/sok.spec.ts` -- Flyt 6 på PC og mobil, matrisens UI-rader, axe med søk åpent i lys og mørk modus

**Acceptance Criteria:**
- Given søket, when det endres, then kalles ikke `lagring.skriv`
- Given eksisterende e2e for filter, oppgaveliste og arkiv, when de kjøres, then er de grønne

## Implementation Notes

- `kjerne/sok.ts`: `søkeord`, `erAktivtSøk` og `søk(oppgaver, tekst, nå)` som gir `{ oppgave, status }`. Feltene slås sammen med linjeskift, så et ord ikke treffer på tvers av to felt; ulike ord kan treffe i ulike felt.
- Søket er «aktivt» når det har minst ett ord (`erAktivtSøk`); da skjules filterknappene, «☰ Filter», aktive filtre og sorteringen. Søkefeltet på PC står på samme plass i treet hele tiden, så det beholder fokus.
- Mobil: toppfeltet står åpent så lenge `visning.søk` ikke er tom (også etter navigering tilbake til `/`), ellers lupe + ⚙. På andre ruter vises logo + ⚙ som før.
- Fristen på treffkortet bruker `flatMerkelapp` («i dag», «i morgen», ukedag eller «4. nov» uten punktum – formatet fra `fristMerkelapp`). Varselkanten for forfalt gjelder bare aktive treff.
- Uten aktive oppgaver vises filterlinja ikke; da står søkefeltet (PC) over tomteksten når Arkiv har oppgaver, så fullførte fortsatt kan søkes i.
- Teksten «Fant ingenting …» og «Søk i oppgaver» ligger i `components/sokefelt.tsx` (ikke i `kjerne/tekster.ts`, som specen sier ikke skal endres).
- `tests/e2e/ramme.spec.ts`: testen «ingen … lupe …» fra før 2.6 er endret, siden lupen nå finnes på mobil (én knapp i toppen på mobil, ingen på PC).

## Spec Change Log

## Review Triage Log

| # | Kilde | Funn | Vurdering | Begrunnelse | Rute |
|---|---|---|---|---|---|
| 1 | blind + edge | Et treff som hukes av i trefflista blir usynlig | medium | `kollapser` blir stående `true` fordi kortet kommer tilbake som *Fullført* med samme `key` (`oppgave.id`) og samme instans (`oppgavekort.tsx:112`). | patch |
| 2 | blind | Live-regionen settes inn samtidig med «Fant ingenting …» | medium | `aria-live` ligger bare i `trefflista`, som bare vises når `søker`; regionen finnes ikke før første ord, og mange skjermlesere leser ikke opp en ny region. | patch |
| 3 | blind + edge | Esc i tomt søkefelt hindrer at detaljen lukkes | low | `vedTast` kaller alltid `preventDefault`, og `oppgavedetalj.tsx:41` ser bort fra `defaultPrevented`. Rettes direkte. | patch |
| 4 | edge | Mobil: feltet lukkes midt i skrivingen når søket slettes etter navigering tilbake | medium | `åpnet` starter `false` når `Mobilsøk` monteres på nytt; `åpen` holdes bare av `søk !== ""`, så feltet avmonteres og fokus går til `body`. | patch |
| 5 | edge | «Fant ingenting» viser mellomrom inne i søket som de står | low | `søk.trim()` beholder flere mellomrom etter hverandre; rettes direkte med ord skilt av ett mellomrom. | patch |
| 6 | verification-gap | Varselkanten på treffkort er ikke testet | gap | Forhåndsverifisert: ingen test leser kanten i trefflista. | patch (test) |
| 7 | verification-gap + blind | Mobilfeltet åpent etter navigering er ikke testet | gap | Forhåndsverifisert; samme oppførsel som funn 4. | patch (test) |
| 8 | blind | Fokus i PC-feltet når filterknappene forsvinner er ikke testet | low | Hovedtesten bruker `fill` uten `toBeFocused`; en enkel påstand mangler. | patch (test) |
| 9 | blind | NFC-normaliseringen er ikke testet | low | Ingen enhetstest med dekomponert «å»; enkel test. | patch (test) |
| 10 | blind | Ingen opplesning av antall treff | low | Specen ber bare om live-region for ingen treff; ny opplesning er mer enn en direkte retting. | avvist |
| 11 | blind + edge | PC-feltet mister fokus når lista bytter gren (0 ↔ 1 aktiv, arkivet tømmes) | low | Skjer bare når siste aktive hukes av eller siste arkivoppgave utløper mens feltet har fokus; retting krever omstrukturering. | avvist |
| 12 | blind | `stinavn === "/"` i stedet for `erAktiv` | false | `erAktiv(stinavn, "/")` er nøyaktig `stinavn === "/"` (`ramme.tsx:30`). | avvist |
| 13 | blind | Lupen vises på mobil selv uten noe å søke i | false | Specen sier lupen står før ⚙ på Oppgaver uten vilkår; PC-feltet følger filterlinja som før. | avvist |
| 14 | blind | Status ulik i spec og sprint-status | false | Arbeidsflyten synker sprint-status når gjennomgangen er ferdig. | avvist |
| 15 | blind | `harArkiv` regnes ut ved hvert klokketikk | low | Neglisjerbar kostnad, ingen merkbar skade. | avvist |
| 16 | edge | Esc under IME-komponering tømmer søket | low | Lite sannsynlig for norske brukere, og rettingen er en ny vakt. | avvist |

## Verification

**Commands:**
- `npm test`, `npm run lint`, `npm run typecheck` -- expected: ingen feil
- `npm run test:e2e` -- expected: alle grønne
- Etter rettingene: `npm test` 752 grønne, lint og typecheck uten feil, `npm run test:e2e` 522 grønne og 34 hoppet over. To tester i filer 2.6 ikke rører (`avhuking.spec.ts:474` mørk, `eksport-import.spec.ts:206` PC) feilet under full last og var grønne ved ny kjøring av filene (71 grønne).
