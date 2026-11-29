---
title: 'Nedre grense for fristen i oppgaveskjemaet'
type: 'bugfix'
created: '2026-11-29'
status: 'done'
baseline_commit: 'b1e4b3f811e9e187f3c688d4f51ddedda364a960'
route: 'dispatch'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Fristfeltet i oppgaveskjemaet (Ny og Endre) godtar år som 0001, siden enhver gyldig `YYYY-MM-DD` slipper gjennom. En skrivefeil i året gir en oppgave med frist langt bak i tid, som havner i Forfalt (utsatt fra 1.6 og 1.7, `deferred-work.md:82`).

**Approach:** En fast tidligste frist i `kjerne/oppgave.ts`, som `sjekkUtkast` håndhever og skjemaet setter som `min` på fristfeltet. En frist før grensen gir samme feil som en ugyldig dato i dag.

## Boundaries & Constraints

**Grensen (besluttet av Abhira 2026-11-29):** `2000-01-01`. Fast, så den fanger skrivefeil som 0001, 0026 og 1026, og en student kan fortsatt føre en frist som allerede er passert.

**Always:** Grensen er én eksportert konstant i `kjerne/oppgave.ts` (ren TypeScript, ingen klokke). `sjekkUtkast` gir `ugyldig-frist` for en utfylt frist før grensen; tom frist er fortsatt greit. Fristfeltet får `min` fra konstanten ved siden av dagens `max="9999-12-31"`. Feilen vises som i dag: «Skriv inn en gyldig dato» ved feltet, `aria-invalid`, fokus på feltet, ingenting lagres. Gjelder både Ny og Endre, siden de deler `Oppgaveskjema`.

**Never:** Ingen endring i `kjerne/skjema.ts` eller `dokumentSkjema`: lagrede eller importerte dokumenter med eldre frister er fortsatt gyldige og vises som før. Ingen ny tekst i `kjerne/tekster.ts`. Ingen grense som avhenger av dagens dato.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Skrivefeil i året | Ny → tekst → frist `0001-11-06` → Lagre | Ingenting lagres | «Skriv inn en gyldig dato», `aria-invalid`, fokus på fristen |
| Akkurat på grensen | frist lik konstanten | Lagres | N/A |
| Dagen før grensen | frist én dag før konstanten | Ingenting lagres | Som skrivefeil |
| Vanlig frist | `2026-12-04` | Lagres | N/A |
| Tom frist | frist tom | Lagres i «Ingen frist» | N/A |
| Gammel lagret frist | Endre en oppgave som har frist før grensen, uten å endre fristen → Lagre | Ingenting lagres | Feilen ved fristen; studenten retter eller tømmer den |

</frozen-after-approval>

## Code Map

- `kjerne/oppgave.ts:70-82` -- `gyldigFrist` og `sjekkUtkast`. Legg grensen her: ISO-datoer kan sammenlignes som strenger (`frist >= TIDLIGSTE_FRIST`).
- `components/oppgaveskjema.tsx:254-267` -- fristfeltet: `type="date"`, `max="9999-12-31"`. Legg `min={TIDLIGSTE_FRIST}`. `lagre` (linje ~160) bruker allerede `sjekkUtkast` for fristfeilen, så ingen ny logikk der. Skjemaet har `noValidate`, så `min` alene stopper ingenting.
- `tests/kjerne/oppgave.test.ts:36-45` -- `it.each` for ugyldige frister og «gyldig eller tom frist er greit»; utvid begge.
- `tests/e2e/ny-oppgave.spec.ts:151-176` -- `max`-testen og løkka «ugyldig frist (…)»; legg til `min` og et tilfelle med `0001`. Hjelpere: `start`, `åpne`, `tekstfelt`, `lagreKnapp`, `lagrede`.
- `docs/stories/deferred-work.md:82` -- punktet lukkes («(Løst …)»-prefiks, som de andre).

## Tasks & Acceptance

**Execution:**
- [x] `kjerne/oppgave.ts` -- eksporter `TIDLIGSTE_FRIST` og la `gyldigFrist` avvise frister før den -- én kilde for grensen
- [x] `tests/kjerne/oppgave.test.ts` -- 0001, dagen før grensen gir `ugyldig-frist`; grensen selv, vanlig og tom frist er `ok`
- [x] `components/oppgaveskjema.tsx` -- `min={TIDLIGSTE_FRIST}` på fristfeltet
- [x] `tests/e2e/ny-oppgave.spec.ts` -- feltet har `min`; frist `0001-11-06` gir feilen og lagrer ingenting
- [x] `tests/e2e/oppgavedetalj.spec.ts` -- Endre av en oppgave med lagret frist før grensen: Lagre gir feilen ved fristen
- [x] `docs/stories/deferred-work.md` -- marker punktet som løst

**Acceptance Criteria:**
- Given et dokument med en lagret frist før grensen, when appen starter, then vises oppgaven som før (i Forfalt), uten feilside
- Given eksisterende e2e for Ny og Endre, when de kjøres, then er de grønne

## Implementation Notes

## Spec Change Log

## Review Triage Log

| # | Lag | Funn | Vurdering | Begrunnelse | Rute |
|---|---|---|---|---|---|
| 1 | blind | Diffen mangler specen og sprint-status | false | Holdt utenfor med vilje; specen er påstandsfila | avvist |
| 2 | blind | Ingen test for at en gammel lagret frist kan rettes eller tømmes | low | Koden virker (`""` er gyldig), men matriseraden «retter eller tømmer den» var utestet; en direkte test | patch |
| 3 | blind | Grensen (`2000-01-01`, `1999-12-31`) testes bare i Vitest, ikke i nettleseren | low | Skjemaet har `noValidate` og bruker bare `sjekkUtkast`, som e2e med `0001` allerede går gjennom; `min` påvirker ikke lagringen | avvist |
| 4 | blind | «Skriv inn en gyldig dato» er misvisende for en ekte dato før grensen | low | Specen sier at feilen vises som i dag og forbyr nye tekster; endring krever ny spec | avvist |
| 5 | blind | Testen av konstanten beviser ingenting | false | Den låser den besluttede verdien; grensetestene bruker konstanten selv og ville ikke merket en endring | avvist |
| 6 | blind | Strengsammenligningen forutsetter firesifret år | false | `safeParse` kommer først med `&&`, så bare firesifrede ISO-datoer når sammenligningen | avvist |
| 7 | blind | Punktet i `deferred-work.md` slutter fortsatt med «Vurder `min` …» | false | Gruppas mønster: «(Løst …)»-prefiks og den opprinnelige teksten uendret | avvist |
| 8 | blind | Testnavnet forklarer bare `max` | low | Direkte omdøping | patch |
| 9 | blind | Ingen enhetstest av at `dokumentSkjema` godtar `0001-11-06` | low | Dekket av e2e: oppgaven lastes og står i Forfalt uten feilside | avvist |
| 10 | edge | Ingen funn | — | — | — |
| 11 | verification | Ingen hull | — | — | — |

## Verification

**Commands:**
- `npx vitest run tests/kjerne/oppgave.test.ts` -- expected: alle grønne
- `npm test`, `npm run lint`, `npm run typecheck` -- expected: ingen feil
- `npx playwright test tests/e2e/ny-oppgave.spec.ts tests/e2e/oppgavedetalj.spec.ts` -- expected: alle grønne
