---
title: 'Story 6.3: Fullføre og slette oppgaver med økter'
type: 'feature'
created: '2026-11-30'
status: 'ready-for-dev'
route: 'dispatch'
story_key: '6-3-fullføre-og-slette-oppgaver-med-økter'
review_loop_iteration: 0
context:
  - '{project-root}/docs/stories/epic-6-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** En oppgave med uferdige økter kan hukes av uten at studenten blir minnet på øktene (FR-57). Det meste av resten virker allerede: øktene skjules når oppgaven er fullført, kommer tilbake ved gjenoppretting, og slettes med oppgaven (manuelt og etter 7 dager), men Flyt 5 med økter er ikke testet.

**Approach:** Før en oppgave med uferdige økter fullføres, fra ringen eller fra *Fullfør* i detaljen, spør appen «Du har n økter igjen. Fullføre likevel?». Ved ja fullføres oppgaven som før; ved *Avbryt* skjer ingenting. E2e dekker Flyt 5 med økter.

## Boundaries & Constraints

**Always:**
- **Uferdige økter** er oppgavens økter med `avhuket === null`, uansett dato (EXPERIENCE.md:249). En ren funksjon ved `antallØkter` (`kjerne/oppgave.ts:163`) teller dem.
- **Dialogen** gjenbruker `Slettedialog` med `bekreftStil` `PRIMÆR`, knappene *Fullfør* og *Avbryt*, og *Avbryt* med fokus først. Teksten er «Du har n økter igjen. Fullføre likevel?», og «Du har 1 økt igjen. Fullføre likevel?» i entall. Tekstene ligger i `kjerne/tekster.ts`.
- **Begge veier:** ringen på oppgavekortet spør før animasjonen starter (også med `prefers-reduced-motion`), og *Fullfør* i detaljen spør før detaljen lukkes. Uten uferdige økter fullføres oppgaven som før, uten dialog.
- **Ved ja** fullføres oppgaven med `fullfør` som før: snackbaren «Flyttet til Arkiv» med *Angre* vises, og fokus flyttes som i 2.2. Øktene endres ikke (AD-4).
- **Ved *Avbryt*** endres ingenting: ringen er tom, kortet står, og fokus går tilbake til ringen eller *Fullfør*.

**Never:**
- Ikke endre `fullfør`, `gjenopprett`, `slettOppgave`, `ryddArkiv` eller `utenOppgaver`; de gjør allerede det AC-ene krever.
- Ingen visning av økter i Arkiv. Ingen endring av skjemaet.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| To uferdige | 2 uferdige og 1 avhuket økt, trykk ringen | dialog «Du har 2 økter igjen. Fullføre likevel?» | N/A |
| Én uferdig | 1 uferdig økt, *Fullfør* i detaljen | «Du har 1 økt igjen. Fullføre likevel?» | N/A |
| Ja | *Fullfør* i dialogen | oppgaven til Arkiv med snackbar; øktene uendret og vises ikke i listene | N/A |
| Avbryt | *Avbryt* eller Esc | ingenting endres; fokus tilbake | N/A |
| Ingen uferdige | bare avhukede økter eller ingen økter | fullføres uten dialog, som før | N/A |
| Gjenopprett | gjenopprettet fra Arkiv | øktene vises igjen; passert uferdig økt står i «Forfalt» | N/A |
| 7 dager | oppgaven ryddes fra Arkiv | øktene er borte fra dokumentet | N/A |

</frozen-after-approval>

## Code Map

- `components/oppgavekort.tsx:23-37,83-98` -- `fullførOgFlyttFokus` og `hukAv` (gren for redusert bevegelse på 85-88, ellers `startAvhuking` på 91). Dialogen må komme før begge.
- `components/oppgavedetalj.tsx:148-152` og `components/oppgaver.tsx:90-98` -- *Fullfør* kaller `vedFullfør` → `fullførFraDetalj`, som lukker detaljen og kaller `fullfør`. Dialogen må komme før `lukkDetalj`, helst i `Visning` før `vedFullfør`.
- `components/bekreftelsesdialog.tsx:21-39,55,77-83` -- `Slettedialog({ åpen, tittel, tekst, vedSlett, vedLukk, bekreft, bekreftStil })`; *Avbryt* har fokus først, og fokus går tilbake til knappen som åpnet den før `vedSlett` kalles. `PRIMÆR` brukes alt i `components/oppgaveskjema.tsx:40`.
- `kjerne/oppgave.ts:163,182-185` -- `antallØkter`, `slettebekreftelse` (mønster for tekst med n).
- `kjerne/okt-liste.ts:41,56` -- `øktVises` og `øktelementer` (hopper over fullførte oppgaver).
- `lib/store/index.ts:550-593` -- `startAvhuking`, `fullfør` (setter snackbar), `gjenopprett`. `kjerne/arkiv.ts:75-79` -- `ryddArkiv` → `utenOppgaver` (`kjerne/oppgave.ts:152-161`).
- `docs/ux-designs/ux-G43-grafstrom-haugen-sivakumar-2026-11-09/EXPERIENCE.md:111,249,435` -- dialogen, livsløp rad 4, Flyt 5 steg 3.
- `tests/e2e/arkiv.spec.ts:19,36,57-71,83-113,132,143` -- Flyt 5, hjelpere (`oppgave`, `økt`, `start`, `lagret`), rydding ved oppstart og hver time. `tests/e2e/avhuking.spec.ts:46-62,94,128-131,158,273` -- avhuking, klokke, redusert bevegelse, *Fullfør* fra detaljen.

## Tasks & Acceptance

**Execution:**
- [ ] `kjerne/oppgave.ts` (eller `kjerne/okt-liste.ts`) -- `antallUferdigeØkter(dokument, oppgaveId)` med test
- [ ] `kjerne/tekster.ts`, `tests/kjerne/tekster.test.ts` -- teksten i entall og flertall og knappen *Fullfør*, sjekket mot EXPERIENCE.md
- [ ] `components/oppgavekort.tsx` -- dialogen før avhuking når oppgaven har uferdige økter
- [ ] `components/oppgavedetalj.tsx` -- dialogen før *Fullfør*
- [ ] `tests/e2e/arkiv.spec.ts` og/eller `tests/e2e/avhuking.spec.ts` -- mobil og PC: hver rad i matrisen, Flyt 5 med økter, redusert bevegelse, axe med dialogen åpen i lys og mørk modus

**Acceptance Criteria:**
- Given Playwright, when Flyt 5 kjøres med en oppgave som har økter, then spør appen, oppgaven havner i Arkiv, gjenoppretting gir øktene tilbake, og passerte uferdige står i «Forfalt».
- Given `npm test`, `npm run lint`, `npm run typecheck` og `npm run test:e2e`, when de kjøres, then går de uten feil.

## Implementation Notes

## Spec Change Log

## Review Triage Log

## Design Notes

- **Knappene og entall** står ikke i EXPERIENCE. *Fullfør* og *Avbryt* følger knappen i detaljen og dialogene ellers; entall er vanlig norsk.
- **Uferdig uansett dato:** også en passert økt som ikke er huket av, er uferdig. Det er den samme økta som står i «Forfalt».

## Verification

**Commands:**
- `npm test`, `npm run lint`, `npm run typecheck` -- forventet: ingen feil
- `npx playwright test tests/e2e/arkiv.spec.ts tests/e2e/avhuking.spec.ts tests/e2e/okter.spec.ts` -- forventet: grønne
- `npm run test:e2e` -- forventet: ingen feil
