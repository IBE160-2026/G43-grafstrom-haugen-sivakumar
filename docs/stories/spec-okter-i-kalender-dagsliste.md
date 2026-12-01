---
title: 'Økter i Kalender, del 2: øktkort i dagslista'
type: 'feature'
created: '2026-12-01'
status: 'done'
baseline_commit: 'c7818cc5ee4bec094098d321afd7708a00e337c8'
route: 'oneshot'
review_loop_iteration: 0
context:
  - '{project-root}/docs/stories/spec-okter-i-kalender-rutenett.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Etter del 1 (`spec-okter-i-kalender-rutenett.md`, commit `dd20632`) viser rutenettet øktene, men dagslista for valgt dag hopper over dem: en dag med bare økter har tom dagsliste. UX-en sier at øktkort (`session-card`) står i Kalender, at trykk åpner oppgavens detalj, og at ringen huker av (FR-56).

**Approach:** Dagslista viser økt-elementene fra `elementerEtterDag` med `Oktkort`, i samme rekkefølge som i del 1 (hendelser og økter flettet etter start, så oppgaver; beslutning 1B) og med stripe i varselfarge for forfalte økter (2A). `Oktkort` får en valgfri `href` som `Oppgavekort`, så trykk åpner oppgavens detalj over Kalender (`?oppgave=` på Kalender-ruten) og lukking går tilbake til samme dag; listene på Oppgaver er uendret. «Fri dag 🙌» vises igjen bare når dagen er tom. Når detaljen lukkes, går fokus tilbake til øktkortet den ble åpnet fra hvis det står i lista. Testen «økter: dagslista viser dem ikke ennå» skrives om. Abhira eier, og Lena går gjennom.

</frozen-after-approval>

## Implementation Notes

- `components/oktkort.tsx`: valgfri `href` (standard `/?oppgave=<id>`), så listene på Oppgaver er uendret; kommentaren oppdatert.
- `components/kalender.tsx`: dagslista viser `type === "økt"` med `Oktkort` (`dag={null}`, så bare tiden står som merkelapp), i rekkefølgen fra `elementerEtterDag`. «Fri dag 🙌» bare når dagen er tom. Fokus tilbake: `onClickCapture` på lista husker økta når lenken (ikke ringen) trykkes, og lukkingen fokuserer det øktkortet hvis det hører til oppgaven som var åpen; verdien tømmes etter bruk. `valgt`/`erstatt` brukes ikke, fordi dagslista ikke vises mens detaljen er åpen.
- `tests/e2e/kalender.spec.ts`: «dagslista viser dem ikke ennå» er erstattet av tre tester (fletting og forfalt stripe, ringen, detalj og fokus tilbake); «+n til» venter nå fire elementer i dagslista. To tester fra del 1 som ved en feil ble slettet underveis, er lagt tilbake (fanget av gjennomgangen).
- `docs/stories/deferred-work.md` (del 2 løst) og kommentaren på 6-1 i `sprint-status.yaml` er oppdatert.
- Verifisert: Vitest 1122/1122, typesjekk og lint uten feil, full e2e 815 grønne og 42 hoppet over (før rettingene fra gjennomgangen), og `kalender.spec.ts` + `okter.spec.ts` 119 grønne og 6 hoppet over etter rettingene.

## Review Triage Log

Blind Hunter (11 funn):

| # | Funn | Vurdering | Begrunnelse | Utfall |
|---|---|---|---|---|
| 1 | Gammel `fraØkt` kan sende fokus til feil kort | low | Stemmer: verdien ble ikke tømt | patch: tømmes etter bruk |
| 2 | `valgt` og `erstatt` på `Oktkort` gjør ingenting | low | Stemmer: dagslista vises ikke med panelet åpent | patch: fjernet |
| 3 | Klikk på ringen setter `fraØkt` | low | Stemmer | patch: bare lenken |
| 4 | To tester fra del 1 ble slettet | medium | Stemmer: feil ved omskriving | patch: lagt tilbake |
| 5 | Rekkefølgetesten fanger ikke feil fletting | low | Flettingen er dekket av enhetstesten «fletting: hendelser og økter etter start» i `tests/kjerne/kalender.test.ts` | avvist |
| 6 | Avhuking av forfalt økt i dagslista er ikke testet | low | Oppførselen ligger i `Oktkort` og er testet i `okter.spec.ts` | avvist |
| 7 | Fokus tilbake bare testet for én vei | low | Hovedveien er testet; funn 1 og 3 er rettet i koden | avvist |
| 8 | Specen mangler akseptkriterier og notater | false | Oneshot-malen; notatene står her | avvist |
| 9 | `deferred-work.md` og `sprint-status.yaml` ikke oppdatert | low | Stemmer | patch |
| 10 | Utdatert kommentar i `oktkort.tsx` og «(del 2)» i kommentarer | low | Stemmer | patch |
| 11 | Åpning med tastatur er ikke testet | low | Enter på en lenke gir `click` i nettleseren; samme vei som musen | avvist |

