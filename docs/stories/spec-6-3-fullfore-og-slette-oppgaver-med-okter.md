---
title: 'Story 6.3: Fullføre og slette oppgaver med økter'
type: 'feature'
created: '2026-11-30'
status: 'done'
baseline_commit: '44c6fbb97b355bfff9980cf9919a95ad95b81b62'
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
- [x] `kjerne/oppgave.ts` (eller `kjerne/okt-liste.ts`) -- `antallUferdigeØkter(dokument, oppgaveId)` med test
- [x] `kjerne/tekster.ts`, `tests/kjerne/tekster.test.ts` -- teksten i entall og flertall og knappen *Fullfør*, sjekket mot EXPERIENCE.md
- [x] `components/oppgavekort.tsx` -- dialogen før avhuking når oppgaven har uferdige økter
- [x] `components/oppgavedetalj.tsx` -- dialogen før *Fullfør*
- [x] `tests/e2e/arkiv.spec.ts` og/eller `tests/e2e/avhuking.spec.ts` -- mobil og PC: hver rad i matrisen, Flyt 5 med økter, redusert bevegelse, axe med dialogen åpen i lys og mørk modus

**Acceptance Criteria:**
- Given Playwright, when Flyt 5 kjøres med en oppgave som har økter, then spør appen, oppgaven havner i Arkiv, gjenoppretting gir øktene tilbake, og passerte uferdige står i «Forfalt».
- Given `npm test`, `npm run lint`, `npm run typecheck` og `npm run test:e2e`, when de kjøres, then går de uten feil.

## Implementation Notes

- `antallUferdigeØkter` ligger i `kjerne/oppgave.ts` ved `antallØkter`. Tekstene er `FULLFØR_MED_ØKTER` og `fullførMedØkter(n)` i `kjerne/tekster.ts`; tittelen er «Du har n økter igjen.» og teksten «Fullføre likevel?», slik at de til sammen gir setningen i EXPERIENCE.md (samme oppdeling som `SLETT_ØKT`).
- Ringen spør i `vedRing` før `hukAv` (som begge grenene for bevegelse går gjennom). Sperret skriving eller en oppgave som alt er på vei ut gir ingen dialog, som før. Dialogen monteres bare når den er åpen, så det ikke står én `<dialog>` per kort.
- `fullførOgFlyttFokus` hopper nå over ringene til oppgavens egne økter når neste fokus velges. Uten dette fikk økta under kortet fokus og forsvant straks (fokus endte på `body`). Gjelder all avhuking av oppgaver med synlige økter, ikke bare etter dialogen.
- E2e i `tests/e2e/arkiv.spec.ts`: Flyt 5 med økter, Avbryt/Esc og ja med tastatur, ingen uferdige, redusert bevegelse, detaljen (entall, Esc lukker bare dialogen), axe i lys og mørk modus. Rydding etter 7 dager med økter var dekket fra før.

- **Etter gjennomgangen:** nye e2e for sperret skriving med uferdige økter, fokus etter *Fullfør* fra detaljen og *Fullfør* uten uferdige økter fra detaljen; kommentarer oppdatert. Ingen endring i komponentlogikken.
- **Verifisering:** `npm test` 995 grønne, lint og typecheck uten feil. Hel e2e før rettingene: 745 grønne, 38 hoppet over, ingen feil. Etter rettingene: `arkiv`, `avhuking` og `okter` 136 grønne og 1 feil på mobil i `arkiv.spec.ts:411` (`toBeVisible`); testen ga 10 av 10 grønne ved ny kjøring.

## Spec Change Log

## Review Triage Log

Gjennomgang 1 (2026-11-30): Blind Hunter (B), Edge Case Hunter (E), Verification Gap (V).

| # | Kilde | Funn | Vurdering | Begrunnelse | Rute |
|---|---|---|---|---|---|
| 1 | V | «Ingen dialog ved sperret skriving» er ikke testet med en oppgave som har økter | medium | Forhåndsverifisert: testene for sperret skriving i `avhuking.spec.ts` har ingen økter. | patch |
| 2 | B | Fokus etter *Fullfør* fra detaljen er ikke testet | low | Stemmer; specen sier «fokus flyttes som i 2.2». Én påstand. | patch |
| 3 | B | «Ingen uferdige» er bare testet fra ringen, ikke fra *Fullfør* i detaljen | low | Stemmer; én test. | patch |
| 4 | B | Kommentaren i `Slettedialog` nevner ikke at 6.3 bruker den til fullføring; kommentaren ved `UTENFOR_SEKSJONEN` mangler `FULLFØR_MED_ØKTER` | low | Stemmer; direkte retting. | patch |
| 5 | V | Vakten mot ny dialog under animasjonen (`visning.avhukes`) er ikke testet med økter | low | Dobbeltklikk er testet uten økter; sjeldent. | avvist |
| 6 | B | `FULLFØR_MED_ØKTER.avbryt` vises ikke, fordi `Slettedialog` har «Avbryt» fast | low | Konstanten er den samme teksten (`AVBRYT`), så det som vises, er riktig. | avvist |
| 7 | B | `Slettedialog`/`vedSlett` brukes til fullføring; logikken er kopiert i kort og detalj | low | Ingen feil i dag; navnebytte og felles hook er omstrukturering. | avvist |
| 8 | B | Detaljen sjekker ikke `visning.avhukes` som kortet gjør | low | Detaljen har ingen animasjon; *Fullfør* lukker detaljen med en gang. | avvist |
| 9 | B, E | Antallet i dialogen er et øyeblikksbilde; en annen fane kan endre øktene eller fullføre oppgaven mens dialogen er åpen | low | Krever to faner samtidig; ingen data går tapt. | avvist |
| 10 | E | Fokus kan gå til en øktring på en annen oppgave som er midt i animasjonen | low | Krever to avhukinger innen et halvt sekund. | avvist |
| 11 | B | Raden for 7 dager peker ikke på en bestemt test | low | Rettingen er å endre specen; dekket av `arkiv.spec.ts` (rydding ved oppstart og hver time). | avvist |
| 12 | B | «Ringen er tom» sjekkes bare med hakeikonet | low | Ikonet vises bare når ringen er fylt; godt nok. | avvist |
| 13 | B | `last_updated` i sprint-status gikk bakover | false | Diffen mot baseline endrer bare 6.3-linja; ingen endringer fra Lena er borte. | avvist |
| 14 | B | Spec `in-review` mot sprint-status `in-progress` | false | Arbeidsflyten oppdaterer sprint-status når gjennomgangen er ferdig. | avvist |

## Design Notes

- **Knappene og entall** står ikke i EXPERIENCE. *Fullfør* og *Avbryt* følger knappen i detaljen og dialogene ellers; entall er vanlig norsk.
- **Uferdig uansett dato:** også en passert økt som ikke er huket av, er uferdig. Det er den samme økta som står i «Forfalt».

## Verification

**Commands:**
- `npm test`, `npm run lint`, `npm run typecheck` -- forventet: ingen feil
- `npx playwright test tests/e2e/arkiv.spec.ts tests/e2e/avhuking.spec.ts tests/e2e/okter.spec.ts` -- forventet: grønne
- `npm run test:e2e` -- forventet: ingen feil
