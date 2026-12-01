---
title: 'Økter i Kalender, del 1: rutenettet'
type: 'feature'
created: '2026-12-01'
status: 'done'
baseline_commit: '80a1f47b4bd585cacaee5881c53e92e36590f600'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/docs/stories/spec-5-6-kalender-med-manedsvisning.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Kalender (5.6) viser oppgaver og hendelser, men ikke øktene studenten har lagt inn eller godtatt. FR-55 og UX-en sier at økter vises i Kalender. Det ble holdt utenfor både 6.1 (beslutning 1B) og 5.6, og avtalt 2026-11-30 som egen liten story etter 5.6.

**Approach:** Del 1 (denne): øktene blir en tredje type element i `kjerne/kalender.ts`, og rutenettet viser dem (hul ring på mobil, «09:00 Økt 1/3 – <oppgave>» på PC) og teller dem i teksten for skjermleser. Del 2 (dagslista med øktkort) er utsatt i `deferred-work.md` (Abhira delte specen 2026-12-01). Abhira eier, og Lena går gjennom.

## Boundaries & Constraints

**Always:**
- **Hvilke økter:** økter i `dokument.økter` vises på sin `dato`, bare for aktive oppgaver som passer filteret uten fristfilteret (som oppgavene i 5.6). `øktVises` avgjør om en avhuket økt står. «n/N» teller alle oppgavens økter.
- **Rekkefølge (beslutning 1B, Abhira):** hendelser og økter flettes etter starttid, deretter oppgavene som før. Dager uten økter er uendret.
- **Forfalt økt (beslutning 2A, Abhira):** en økt på en passert dag som ikke er huket av, vises i varselfarge: ringen i `warn` på mobil, tittelen i `warn` på PC, og «forfalt økt» i `dagTekst`.
- **Mobil (under `md`):** én hul ring (kant, uten fyll) i `accent-ink` når dagen har økter som ikke er forfalt, og én i `warn` når den har forfalte.
- **PC (fra `md`):** «HH:MM Økt n/N – <oppgave>», og økta teller med i «+n til».
- **`dagTekst`:** «Onsdag 11. november, 2 oppgaver, 1 økt, 1 hendelse». Rekkefølgen er oppgaver, forfalte oppgaver, økter, forfalte økter, hendelser. Typer med 0 utelates.
- **Dagslista i del 1:** viser ikke økter ennå (del 2).
- Ingen ny skjemaversjon.

**Never:**
- Øktkort i dagslista (del 2), ubesvarte øktforslag (6.6), kollisjonsmerker (6.8).
- Endring av reglene i `kjerne/okt-liste.ts`, `kjerne/filter.ts` eller oppførselen på Oppgaver.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Økt i måneden | økt 13.11 09:00 på aktiv oppgave, nå 11.11 | 13.11 har økt-elementet «Økt 1/1» | N/A |
| n/N | tre økter 12., 13. og 14.11 | 13.11 har «Økt 2/3» | N/A |
| Fletting | hendelse 10:00, økt 09:00, oppgave samme dag | økt, hendelse, oppgave | N/A |
| Forfalt | økt 9.11, ikke avhuket, nå 11.11 | vises 9.11 med forfalt-merke | N/A |
| Avhuket i går | økt 10.11, avhuket, nå 11.11 | vises ikke | N/A |
| Fullført oppgave | oppgavens `fullført` satt | øktene vises ikke | N/A |
| Filter Skole | økt på Jobb-oppgave | vises ikke | N/A |
| Fristfilter | filter «I dag», økt 20.11 | vises | N/A |

</frozen-after-approval>

## Code Map

- `kjerne/kalender.ts:31` -- `Kalenderelement`: ny variant `{ type: "økt"; økt; oppgave; nummer; av; forfalt }`.
- `kjerne/kalender.ts:142` -- `elementerEtterDag`: `Data` får `økter`; aktive oppgaver som passer `kalenderfilter`; `oppgavensØkter` gir n/N, `øktVises` filtrerer; forfalt = dagen før `lokalDato(nå)` og `avhuket === null`. Flett hendelser og økter etter start (lik start: hendelse først), så oppgaver.
- `kjerne/kalender.ts:200` -- `dagTekst`: nye tellinger med `antall`.
- `kjerne/okt-liste.ts:23,33,41` -- `sammenlignØkter`, `oppgavensØkter`, `øktVises`. Brukes, endres ikke.
- `components/kalender.tsx:85` -- henter `dokument.økter` og sender dem med.
- `components/kalender.tsx:327` -- `Dag`: `data-prikk="økt"` og `"økt-forfalt"` som hul ring; tittel med `øktTittel` fra `kjerne/tekster.ts`; `key` per type.
- `components/kalender.tsx:280` -- dagslista hopper over `type === "økt"` til del 2.
- `tests/kjerne/kalender.test.ts`, `tests/e2e/kalender.spec.ts` -- mønster for testene.

## Tasks & Acceptance

**Execution:**
- [x] `kjerne/kalender.ts` -- økt-varianten, fletting, forfalt og `dagTekst`.
- [x] `tests/kjerne/kalender.test.ts` -- radene i matrisen og `dagTekst` med økter.
- [x] `components/kalender.tsx` -- økter fra butikken, ringen på mobil og titlene på PC; dagslista uendret.
- [x] `tests/e2e/kalender.spec.ts` -- hul ring på mobil, tittel med klokkeslett på PC, «+n til» med økter, skjermlesertekst med økt, og axe med økter.

**Acceptance Criteria:**
- Given en økt i måneden, when Kalender vises på mobil, then har dagen en hul ring, og navnet på dagen nevner økta.
- Given en økt i måneden, when Kalender vises på PC, then står «HH:MM Økt n/N – <oppgave>» i dagen.
- Given `npm test`, `npm run lint`, `npm run typecheck` og `npm run test:e2e`, when de kjøres, then går de uten feil.

## Implementation Notes

- Implementert av en subagent som stoppet mens den ventet på full e2e. Koden og testene var ferdige; verifikasjonen ble kjørt på nytt i hovedøkta.
- `kjerne/kalender.ts`: økt-varianten, `etterStartFlettet` (lik start: hendelse først, så `etterStart`/`sammenlignØkter`), forfalt = `dato < lokalDato(nå)` og ikke avhuket, `dagTekst` med økter og forfalte økter.
- `components/kalender.tsx`: `dokument.økter` fra butikken, hul ring (`data-prikk="økt"` / `"økt-forfalt"`), titler «HH:MM Økt n/N – tekst» (varselfarge når forfalt), og dagslista filtrerer bort økter til del 2.
- Tester: 11 nye i `tests/kjerne/kalender.test.ts`, 5 nye i `tests/e2e/kalender.spec.ts` (ring, tittel og skjermlesertekst, dagslista uten økter, etikettfilteret, «+n til», axe i lys og mørk modus).
- Verifisert: `npx vitest run` 1122/1122, typesjekk og lint uten feil, `kalender.spec.ts` 61 grønne og 4 hoppet over.
- Etter gjennomgangen: en dag med bare økter har tom dagsliste uten «Fri dag 🙌» til del 2. Utvalget bygger på `øktelementer`, avhuket økt i dag har strek over fra `md`, og prikkene står i samme rekkefølge som `dagTekst`.
- Verifisert etter rettingene: Vitest 1122/1122, typesjekk og lint uten feil, `kalender.spec.ts` 64 grønne og 5 hoppet over, full e2e 814 grønne og 43 hoppet over.

## Spec Change Log

## Review Triage Log

Gjennomgang 1 (2026-12-01): Blind Hunter (13), Edge Case Hunter (4), Verification Gap (1). Implementeringsagenten kunne ikke brukes igjen, så rettingene ble gjort i hovedøkta.

| # | Lag | Funn | Vurdering | Begrunnelse | Rute |
|---|---|---|---|---|---|
| 1 | Edge, Blind | Avhuket økt i dag ser ut som en ugjort økt i rutenettet | low | Stemmer. FR-56: avhuket økt står med strek over til dagen er over | patch: `line-through` på tittelen fra `md`, e2e-test |
| 2 | Edge, Blind | `dagTekst` teller en avhuket økt som «økt» | low | Stemmer, men krever en ny tekst («avhuket økt») og en ny gren. Sjeldent: gjelder bare dagens dato | avvist |
| 3 | Edge, Verif., Blind | «Fri dag 🙌» på en dag med bare økter, mens rutenettet sier «1 økt»; måned med bare økter ikke testet | medium | Stemmer: `dagens` filtrerer økter, `kart` har dem | patch: «Fri dag» bare når dagen er helt tom; ny e2e for måned med bare økter |
| 4 | Edge, Blind | Rekkefølgen på prikkene er ulik `dagTekst` | low | Stemmer, og rettingen er bare å flytte linjer | patch: oppgave, forfalt, økt, forfalt økt, hendelse |
| 5 | Blind | Utvalget av økter er skrevet på nytt i stedet for `øktelementer`, og lokal type med samme navn | low | Reglene kan gli fra listene (`okt-liste.ts`) | patch: bygger på `øktelementer`, typen heter `Kalenderøkt` |
| 6 | Blind | O(oppgaver × økter) og kommentaren «én gang per måned» | false | Samme kompleksitet som `øktelementer` i listene; dokumentene er små. Kommentaren gjelder rutenettet, ikke hver dag | avvist |
| 7 | Blind | To regler for forfalt; `avhuket === null` er overflødig | low | Overflødig, men riktig | patch (med #5): forfalt er bare datoen, med kommentar |
| 8 | Blind | Storyen står ikke i `sprint-status.yaml` | low | Stemmer; AGENTS.md-rutinen leser filen | patch: kommentar på 6-1 |
| 9 | Blind | Linjenumre i Code Map er utdaterte | low | Retting er å endre denne specen | avvist |
| 10 | Blind | Matrisen mangler tilfeller | low | Retting er å endre denne specen; tilfellene er testet | avvist |
| 11 | Blind | Ingen enhetstest for flere dager og nabomåneder | low | `elementerEtterDag` med hele måneden er testet fra 5.6, og n/N kommer fra `øktelementer` | avvist |
| 12 | Blind | `økter: []` i alle gamle tester og kopiert `økt()`-fabrikk | low | Bare støy i testene | avvist |
| 13 | Blind | Kontrasten på den hule ringen er ikke sjekket | false | Samme farge (`accent-ink`) og størrelse som oppgaveprikken fra 5.6 på samme bakgrunn | avvist |
| 14 | Blind | `evidence` i `deferred-work.md` har en beslutning, og nevner ikke testen del 2 må endre | low | Stemmer | patch |

## Verification

**Commands:**
- `npx vitest run tests/kjerne/kalender.test.ts` -- forventet: grønne
- `npx playwright test tests/e2e/kalender.spec.ts` -- forventet: grønne
- `npm test`, `npm run lint`, `npm run typecheck`, `npm run test:e2e` -- forventet: ingen feil
