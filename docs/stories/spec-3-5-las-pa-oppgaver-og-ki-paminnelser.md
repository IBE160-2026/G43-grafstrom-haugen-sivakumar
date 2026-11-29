---
title: 'Story 3.5: 🔒 på oppgaver og KI-påminnelser'
type: 'feature'
created: '2026-11-29'
status: 'done'
baseline_commit: 'cae14ffe0c2bf7de915cd9c304880f281e3e488b'
route: 'dispatch'
story_key: '3-5-på-oppgaver-og-ki-påminnelser'
review_loop_iteration: 0
context:
  - '{project-root}/docs/stories/epic-3-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Studenten kan ikke holde en oppgave utenfor KI, og ser ikke hva som sendes mens hun skriver. Feltet `skjultForKi` finnes, men kan ikke settes.

**Approach:** Bryteren «🔒 Ikke send til KI» nederst i oppgaveskjemaet (Ny og Endre) lagrer `skjultForKi`, og KI-påminnelsen vises under oppgaveteksten i skjemaet og under skrivefeltet på PC når KI er på.

## Boundaries & Constraints

**Always:** FR-37, FR-38, UX-DR3, UX-DR21, AD-12 (bare `kiErPå`/`kanSendes` avgjør; ingen sammenligning av `samtykke` i komponenter). Bryteren er `Bryter` fra 3.4 med etiketten `LÅS_VALG.oppgave` («🔒 Ikke send til KI»), står nederst i skjemaet under Notater, og vises også når KI er av (så oppgaven kan låses før KI slås på). Den er en del av utkastet: `skjultForKi` følger *Lagre*, teller som endring for «Forkaste endringene?» og forkastes med resten. Påminnelsen (`ai-reminder`, `meta`, `text-muted`) står under oppgavefeltet og er med i feltets `aria-describedby`: `oppgavePåminnelse(innstillinger.sendAldriNotater)` fra `kjerne/tekster.ts`, eller `KI_PÅMINNELSER.oppgaveLåst` («Sendes ikke til KI.») når 🔒 er på i utkastet. Under skrivefeltet på PC (fra `lg`) står `oppgavePåminnelse(...)` i `text-on-glow`. Med KI av vises ingen påminnelse noe sted. Låsikonet med «Skjult for KI» på kortet og i detaljen finnes fra 1.5/1.7 og skal bare verifiseres. Alle tekster fra `kjerne/tekster.ts`, som ikke endres.

**Never:** Ingen hendelser eller «🔒 Skjul tittel for KI» (Epic 5), ingen endring av forslag eller ventende kall når 🔒 slås på (Epic 4), ingen påminnelse på mobil uten skrivefelt, ingen skjemaendring eller ny `schemaVersion` (`skjultForKi` finnes).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Lås ny oppgave | Ny → tekst → 🔒 på → *Lagre* | Oppgaven har `skjultForKi: true`; låsikon på kortet og i detaljen | N/A |
| Lås opp | Endre en låst oppgave → 🔒 av → *Lagre* | `skjultForKi: false`; ikonet borte | N/A |
| Forkast | Endre → bare 🔒 snudd → tilbakepil | «Forkaste endringene?» vises; *Forkast* lar `skjultForKi` stå | N/A |
| KI på | Skjemaet åpent | «Teksten og notatene sendes til KI (Claude) for å lage forslag.» under feltet | N/A |
| Notater av | KI på, `sendAldriNotater: true` | «Teksten sendes til KI (Claude) for å lage forslag.» | N/A |
| 🔒 på | KI på, 🔒 slått på i skjemaet | «Sendes ikke til KI.» | N/A |
| KI av | `kiErPå` usann | Ingen påminnelse i skjemaet eller under skrivefeltet; bryteren vises | N/A |
| Skrivefelt PC | KI på, `lg` | Påminnelsen under skrivefeltet i `text-on-glow` | N/A |

</frozen-after-approval>

## Code Map

- `kjerne/oppgave.ts` -- `Utkast`, `TOMT_UTKAST`, `likeUtkast`, `utkastFra`, `nyOppgave` (setter i dag `skjultForKi: false`), `endretOppgave`. Legg `skjultForKi: boolean` i `Utkast` (standard `false`) og følg det i alle fem; `likeUtkast` må ta det med (notert i 1.7)
- `lib/store/index.ts:325` -- `endreOppgave` bruker `likeUtkast(utkastFra(gammel), utkastFra(ny))`; virker når de over følger feltet
- `components/oppgaveskjema.tsx` -- `Oppgaveskjema` (felles for Ny og Endre): `endre(felt)`, oppgavefeltet (linje ~212–237, `aria-describedby={beskrivelse}` med `hjelpId`), Notater nederst (linje ~352). Legg påminnelsen under oppgavefeltet og `Bryter` etter Notater
- `components/bryter.tsx` -- `Bryter` (3.4): `etikett`, `hjelpetekst`, `på`, `vedEndring`
- `components/oppgaver.tsx:167` -- skrivefeltet (`data-skrivefelt`, `hidden … lg:block`); påminnelsen rett under, også `lg`-only
- `kjerne/samtykke.ts` -- `kiErPå(dokument)`
- `kjerne/tekster.ts` -- `LÅS_VALG.oppgave`, `KI_PÅMINNELSER.oppgaveLåst`, `oppgavePåminnelse(utenNotater)`. Ikke endre
- `components/oppgavekort.tsx:141`, `components/oppgavedetalj.tsx:124` -- låsikon og «Skjult for KI» finnes
- `tests/kjerne/oppgave.test.ts` -- `utkast(felt)`-hjelperen bygger på `TOMT_UTKAST`; nye tester for feltet
- `tests/e2e/ny-oppgave.spec.ts`, `tests/e2e/oppgavedetalj.spec.ts` -- mønster for skjemaet; `fikstur.ts` (`SVART` er «nei»; KI på krever `{ svar: "ja", tekstversjon: GJELDENDE_SAMTYKKEVERSJON }`)

## Tasks & Acceptance

**Execution:**
- [x] `kjerne/oppgave.ts`, `tests/kjerne/oppgave.test.ts` -- `skjultForKi` i `Utkast` og funksjonene; Vitest for `likeUtkast`, `utkastFra`, `nyOppgave` og `endretOppgave` med feltet
- [x] `components/oppgaveskjema.tsx` -- bryteren nederst og påminnelsen under oppgavefeltet etter Boundaries
- [x] `components/oppgaver.tsx` -- påminnelsen under skrivefeltet på PC
- [x] `tests/e2e/las-og-paminnelser.spec.ts` -- matrisen på mobil og PC (skrivefeltet bare PC), `kanSendes`-effekten via lagret `skjultForKi`, låsikon og «Skjult for KI» på kort og i detalj, axe med påminnelse i lys og mørk modus

**Acceptance Criteria:**
- Given hele `components/`, when man søker etter `samtykke.svar` og `tekstversjon`, then finnes ingen sammenligninger; påminnelsene avgjøres av `kiErPå`
- Given eksisterende e2e for Ny og Endre, when de kjøres, then er de grønne

## Implementation Notes

- Implementert direkte i hovedsesjonen.
- `kjerne/oppgave.ts`: `skjultForKi` i `Utkast` (standard `false`) og i `TOMT_UTKAST`, `likeUtkast`, `utkastFra`, `nyOppgave` og `endretOppgave`. `endretOppgave` beholder fortsatt `forslag` og `ventendeKall` (Vitest). `endreOppgave` i butikken trengte ingen endring.
- `components/ki-paminnelse.tsx` (ny): `useKiPåminnelse(låst)` gir teksten eller `null` når KI er av, bare via `kiErPå` (AD-12). Brukes av skjemaet og skrivefeltet.
- `components/oppgaveskjema.tsx`: påminnelsen (`data-ki-paminnelse`) står under hjelpeteksten til oppgavefeltet og er med i feltets `aria-describedby`; `Bryter` med `LÅS_VALG.oppgave` står etter Notater og endrer utkastet (så «Forkaste endringene?» og Lagre gjelder den som andre felt).
- `components/oppgaver.tsx`: påminnelsen under skrivefeltet er `hidden lg:block` i `text-on-glow` og beskriver skrivefeltet. En ny oppgave fra skrivefeltet er aldri låst, så den viser alltid teksten om hva som sendes.
- Låsikon og «Skjult for KI» på kortet og i detaljen var bygget før; e2e verifiserer dem.
- Etter gjennomgangen: panelet «Ny oppgave» har ingen `aria-describedby` (påminnelsen står bare på feltene); påminnelsen under skrivefeltet bruker `useId()`. Nye e2e for Endre av en låst oppgave og for panelet, og strammere Forkast-test.

## Spec Change Log

## Review Triage Log

| # | Kilde | Funn | Verdikt | Evidens / rute |
|---|---|---|---|---|
| 1 | blind+edge+gap | Panelet «Ny oppgave» fikk `aria-describedby` til påminnelsen under skrivefeltet; den sier «sendes» selv med 🔒 på, og leses opp på mobil der den er skjult | medium | Erstatningen traff også `aria-label="Ny oppgave"` på `<section>` → patch: fjernet; e2e «panelet … ingen egen beskrivelse» feiler med feilen (sjekket) |
| 2 | blind | Påminnelsen under skrivefeltet har en hardkodet global id | low | Direkte retting → patch: `useId()` og `data-skrivefelt-paminnelse` som testvelger |
| 3 | blind | Forkast-testen sjekker bare lageret | low | Lageret er uendret uansett → patch: sjekker også «Skjult for KI» i detaljen og 🔒 på i Endre |
| 4 | blind | Påminnelsen i Endre for en låst oppgave er ikke testet | low | Matrisen gjelder «skjemaet», ikke bare Ny → patch: ny e2e |
| 5 | blind | Beskrivelsen av feltet er ikke sjekket med 🔒 på | low | Direkte tillegg → patch |
| 6 | edge | Enter i skrivefeltet mens Ny-utkastet har 🔒 nullstiller 🔒 | false | Skrivefeltet starter alltid en ny oppgave fra `TOMT_UTKAST` og forkaster det gamle utkastet (1.6/1.7, e2e «Enter i skrivefeltet forkaster uten spørsmål»); gjelder alle felt, ikke bare 🔒 |
| 7 | blind+edge+gap | E2e dekker ikke `kanSendes` selv om oppgaven er krysset av | false | `kanSendes` med `skjultForKi: true` er testet i `tests/kjerne/samtykke.test.ts`, og e2e sjekker det lagrede feltet `kanSendes` leser |
| 8 | blind | Bryteren har ingen hjelpetekst | low | Ikke i DESIGN.md for oppgaver (bare for hendelser) → avvist |
| 9 | blind | `useKiPåminnelse(false)` skjuler en dobbel negasjon | low | Kommentaren forklarer; ingen skade → avvist |
| 10 | blind+gap+edge | Specen sier `in-review`, sprint-status `in-progress` | false | Gruppas flyt: sprint-status settes til `review` ved presentasjon |
| 11 | blind | Specen har ingen logg over kjørte sjekker | false | Resultatene føres i Implementation Notes og sesjonsloggen etter full verifisering |

## Verification

**Commands:**
- `npm test` -- expected: alle grønne
- `npm run lint`, `npm run typecheck`, `npm run build` -- expected: ingen feil
- `npx playwright test --workers=1` -- expected: alle grønne (lukk Chrome først)
