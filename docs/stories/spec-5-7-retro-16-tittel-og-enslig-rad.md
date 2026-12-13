---
title: 'Retro-tiltak #16: Esc og Lagre likt for tittelen, og enslig rad mister serien'
type: 'bugfix'
created: '2026-12-11'
status: 'done'
baseline_commit: 'adec98af02a375ec541a833dddd1f8d3f30baffe'
route: 'dispatch'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** To småfeil fra retrospektivet for Epic 5 (`epic-5-retro-item-16`, `docs/stories/epic-5-retro-2026-12-04.md`). (1) I «Endre hendelse» trimmer Lagre tittelen før sammenligningen, mens Esc og tilbakepil (`endret()`) ikke gjør det. Et mellomrom bakerst gir derfor «Forkaste endringene?» ved Esc, mens Lagre lukker uten endring. (2) Når «Denne og alle senere» ved sletting lar bare én rad i serien stå igjen, beholder den raden `seriesId` og `gjentakelse`. Detaljen viser da «Gjentas», og valgdialogen kommer for det som nå er en enkelt hendelse.

**Approach:** (1) Én ren funksjon i `kjerne/hendelsesutkast.ts` avgjør om Endre-skjemaet er uendret med trimmet tittel, og både `lagre()` og `endret()` i `EndreHendelsesskjema` bruker den. (2) Etter `endreSerie` og `slettSerie` løsnes hver serie som ble berørt og nå har nøyaktig én rad igjen (`seriesId` og `gjentakelse` blir `null`, som for «Bare denne» ved endring).

**Beslutning (Stine 2026-12-11):** alternativ B. Regelen gjelder alle endringer og slettinger i en serie, ikke bare sletting med «Denne og alle senere»: også «Bare denne» ved sletting og endring i en serie med to rader, og begge delene etter en deling med «Denne og alle senere» ved endring.

## Boundaries & Constraints

**Always:**
- Reglene er rene funksjoner i `kjerne/`. Komponenten og butikken kaller dem, men har ingen egen logikk for dette.
- En løsnet rad beholder id, dato, tittel, tider, 🔒 og `createdAt`. Den får `seriesId: null` og `gjentakelse: null`, som en enkelthendelse (regelen «en rad hører til en serie bare når både `seriesId` og `gjentakelse` er satt», spec 5.7).
- Hver retting har en enhetstest, og (1) har også en e2e-test.

**Never:**
- Ingen endring i «Ny hendelse» eller «Endre oppgave». Der teller mellomrom fortsatt som endring (`likeHendelsesutkast`, `likeUtkast`).
- Ingen endring i `foldUt`. En ny serie med sluttdato = dato er fortsatt én rad med `seriesId` (matrisen i spec 5.7).
- Ingen ny skjemaversjon og ingen migrering av rader som alt er lagret.
- Ingen nye tekster.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Mellomrom bakerst, Esc | Endre «Trening», tittel «Trening » | Esc lukker uten «Forkaste endringene?» | N/A |
| Mellomrom foran, Esc | tittel « Trening» | Esc lukker uten spørsmål | N/A |
| Ekte endring, Esc | tittel «Trening 2» | Esc spør som før | N/A |
| Halvt skrevet klokkeslett | tittel uendret, Start «1» | Esc spør som før (`ufullstendig()`) | N/A |
| Senere gir én rad igjen | S = 3., 10., 17., 24. des, slett 10. med Senere | 3. des står igjen med `seriesId: null`, `gjentakelse: null` | N/A |
| Senere gir flere rader igjen | slett 17. med Senere | 3. og 10. beholder serien med sluttdato 16. des (som før) | N/A |
| Senere på første | slett 3. med Senere | hele serien slettes (som før) | N/A |
| Bare denne, slett, to rader | serie 3. og 10., slett 10. med Bare denne | 3. står igjen løsnet | N/A |
| Bare denne, endre, to rader | serie 3. og 10., endre 10. med Bare denne | begge rader løsnet | N/A |
| Senere, endre, deler 1 + 3 | S, endre 10. med Senere | 3. løsnet; 10., 17., 24. med ny felles `seriesId` og `gjentakelse` uendret | N/A |
| Senere, endre på siste | S, endre 24. med Senere | 3., 10., 17. med sluttdato 23. des; 24. løsnet | N/A |
| Andre serier rundt | en annen serie med én rad som ikke ble berørt | uendret (bare berørte serier løsnes) | N/A |

</frozen-after-approval>

## Code Map

- `kjerne/hendelsesutkast.ts` -- `likeHendelsesutkast` (mellomrom teller, brukes av Ny), `utkastFraHendelse`, `endretHendelse`/`hendelsesfelter` (trimmer tittelen). Ny funksjon her for «Endre er uendret».
- `components/oppgaveskjema.tsx:261-289` -- `EndreHendelsesskjema`: `lagre()` (linje 271) trimmer via `endretHendelse`, `endret` (linje 287) bruker `likeHendelsesutkast(verdi, start)` direkte. Begge skal bruke den nye funksjonen. `|| felt.current?.ufullstendig()` beholdes.
- `kjerne/hendelser.ts:220-286` -- `iSammeSerie`, `avsluttFør`, `endreSerie`, `slettSerie`. Løsningen av enslige rader legges her.
- `lib/store/index.ts:614,624` -- kaller `endreSerie`/`slettSerie`. Skal ikke endres.
- `tests/kjerne/hendelser.test.ts:373-487` -- `serieS()`, `ENKEL`, `felter()`, `rad()`, `teller()`. Gjenbruk.
- `tests/kjerne/hendelsesutkast.test.ts` -- tester for `likeHendelsesutkast`.
- `tests/e2e/hendelsesdetalj.spec.ts:193-230, 457-472, 556-590` -- `start`, `endreISerie`, `felt`, `forkastDialog`, `lagret`, `S`, `KAMP`, `avsluttet`. Gjenbruk.

## Tasks & Acceptance

**Execution:**
- [x] `kjerne/hendelsesutkast.ts` -- legg til `uendretHendelse(hendelse, utkast)`: sann når `utkastFraHendelse(endretHendelse(hendelse, utkast))` er lik `utkastFraHendelse(hendelse)` -- én regel for Lagre og Esc.
- [x] `components/oppgaveskjema.tsx` -- bruk `uendretHendelse` i `lagre()` og i `endret`; oppdater kommentarene.
- [x] `kjerne/hendelser.ts` -- én privat hjelper som løsner enslige rader i de berørte seriene (den gamle `seriesId`, og den nye ved deling), brukt i alle serie-grenene i `endreSerie` og `slettSerie`; oppdater doc-kommentarene.
- [x] `tests/kjerne/hendelsesutkast.test.ts` -- tester for `uendretHendelse` etter matrisen.
- [x] `tests/kjerne/hendelser.test.ts` -- tester for enslig rad etter matrisen, og at tilfellene med flere rader er uendret.
- [x] `tests/e2e/hendelsesdetalj.spec.ts` -- Esc med mellomrom bakerst lukker uten spørsmål; Slett → Denne og alle senere på andre rad i en serie lar første rad stå som enkelthendelse uten «Gjentas».

**Acceptance Criteria:**
- Given «Endre hendelse» der bare mellomrom er lagt til foran eller bak tittelen, when studenten trykker Esc eller tilbakepila, then lukkes Endre uten «Forkaste endringene?» og uten skriving.
- Given en serie der «Denne og alle senere» ved sletting lar én rad stå igjen, when detaljen for den raden åpnes, then vises ikke «Gjentas», og Slett viser vanlig slettedialog uten valget.

## Implementation Notes

- `uendretHendelse` i `kjerne/hendelsesutkast.ts` trimmer tittelen på begge sider og brukes av `lagre()`, `endret()` og butikkens `endreHendelse` (én regel).
- `løsnEnslige` i `kjerne/hendelser.ts` kjøres i alle serie-grenene i `endreSerie` (gammel serie, og ny ved deling) og `slettSerie`.
- To eksisterende tester er endret etter beslutning B: «Senere etter Bare denne-sletting» i `tests/kjerne/hendelser.test.ts`, og Kalender-testen for Slett → Denne og alle senere, som nå sletter fra tredje rad så både sluttdato og serie sjekkes.
- Kjent begrensning (utenfor intensjonen): rader som alt er lagret som enslige seriesrader, rettes ikke, og en ny serie med sluttdato = dato viser fortsatt «Gjentas».
- Verifisert 2026-12-11: `npm test` 1376/1376, lint og `tsc --noEmit` grønne, `hendelsesdetalj.spec.ts` og `kalender.spec.ts` 141 grønne og 8 hoppet over (mobil og PC).

## Spec Change Log

## Review Triage Log

Runde 1 (blind-hunter B1–B10, edge-case-hunter E1–E4, verification-gap: ingen hull).

| # | Funn | Vurdering | Begrunnelse | Rute |
|---|---|---|---|---|
| E1/E2 | Lagret tittel med mellomrom (fra import) gir «endret» i et urørt Endre-skjema | low | `hendelseSkjema.tittel` er bare `min(1)`, så import kan gi « X». Rettingen er direkte: trim begge sider i `uendretHendelse`. | patch |
| E3 | Halv rad (`seriesId` uten `gjentakelse`) i samme serie beholder `seriesId` | false | En halv rad er en enkelthendelse etter regelen i spec 5.7 (`iSerie`), og den vises og slettes uten valget. Ingen synlig feil. | avvist |
| E4/B3 | `endret()` bruker `hendelse`-propen, mens Forkast bruker `start`-kopien | low | Skjer bare hvis hendelsen endres i en annen fane mens Endre står åpent. `lagre()` brukte alt propen før denne endringen. Rettingen krever ny tilstand. | avvist (sjelden, ikke direkte retting) |
| B1 | Butikken har egen kopi av «uendret»-regelen | low | `lib/store/index.ts:611` gjentar regelen. Etter E1 ville de to ha skilt lag. | patch |
| B2 | Doc-kommentarene i butikken nevner ikke at enslige rader løsnes | low | Gjelder `endreHendelse` og `slettHendelse`. Direkte retting av kommentarene. | patch |
| B4 | Lagre med mellomrom foran har ingen egen test | false | `lagre()` kaller `uendretHendelse`, og den har enhetstest for mellomrom foran. | avvist |
| B5 | Rader som alt er lagret som enslige seriesrader, rettes ikke | low | Intensjonen utelukker migrering («Never»). | avvist (utenfor intensjonen) |
| B6 | En ny serie med sluttdato = dato har fortsatt `seriesId` | low | Intensjonen beholder `foldUt` uendret («Never»). | avvist (utenfor intensjonen) |
| B7 | Kalender-testen sjekker ikke lenger sluttdato D − 1 | low | Etter B løsnes den ene raden, så `avsluttFør` testes ikke gjennom Kalender. Direkte retting: slett fra tredje rad. | patch |
| B8 | Ingen e2e for enslig rad ved endring | false | Visningen avhenger bare av `iSerie`, som e2e-testen for sletting dekker. Alle grenene i endring har enhetstester. | avvist |
| B9 | `sprint-status.yaml` og specens linjenumre er ikke oppdatert | low | Status oppdateres når tiltaket er ferdig. Linjenumrene står i specen, og funn som retter specen avvises. | avvist |
| B10 | Testen «endret dato, tid eller 🔒» bruker `start: "1"` | low | Et halvt klokkeslett går gjennom `ufullstendig()`. Direkte retting: bruk 19:00. | patch |

## Verification

**Commands:**
- `npm test` -- expected: alle grønne
- `npm run lint` og `npx tsc --noEmit` -- expected: ingen feil
- `npx playwright test tests/e2e/hendelsesdetalj.spec.ts` -- expected: alle grønne på mobil og PC
