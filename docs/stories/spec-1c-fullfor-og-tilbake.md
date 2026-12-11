---
title: '1c: tydeligere Tilbake og mindre framtredende Fullfør i oppgavedetaljen'
type: 'bugfix'
created: '2026-12-11'
status: 'done'
baseline_commit: '450afd36e1e5810d6c8309e2f33d36896e409803'
route: 'dispatch'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** I brukertest 4.9 trykket tre av fem testbrukere (T1, T2, T4) på *Fullfør* i oppgavedetaljen da de ville gå tilbake eller lagre, og oppgaven havnet i Arkiv. Tilbakeknappen er bare en pil uten tekst, mens *Fullfør* er en stor primærknapp rett over KI-boksen (`docs/brukertest/resultater-4-9.md`).

**Approach:** Gruppa vedtok 11.12 (sak 1c i `docs/moter/2026-12-11-gruppemote.md`) A og B: tilbakepila i oppgavedetaljen får den synlige teksten «Tilbake», og *Fullfør* får sekundærstil (`SEKUNDÆR`) med samme ord og hake. B føres som avvik fra mockupen og DESIGN.md i `prd-avvik.md`. I samme jobb rettes DESIGN.md til at *Lagre* i skjemaet Ny/Endre står øverst, slik mockupen og koden har det.

## Boundaries & Constraints

**Always:** Tilgjengelig navn på hver tilbakeknapp er uendret: «Tilbake» på de tre knappene og «Tilbake til Innstillinger» på lenken i Personvern og data, så alle e2e som finner dem på navn, virker. Den synlige teksten er «Tilbake» alle fire steder (navnet på lenken begynner med den synlige teksten, WCAG 2.5.3). Én felles løsning for alle fire, ikke fire varianter. Ordet *Fullfør*, haken og logikken (dialogen ved uferdige økter, 6.3) er uendret. Trykkflaten er minst 44 px. Felles stiler fra `components/knappestil.ts`, ingen nye fargeklasser.

**Beslutninger (Abhira 2026-12-11):** (1) «Tilbake» med tekst gjelder alle fire sidene med tilbakepil, så appen har én tilbakeknapp: oppgavedetaljen, hendelsesdetaljen, skjemaet Ny/Endre og Personvern og data. Det går lenger enn vedtaket 11.12 og føres i avviket. (2) *Slett* står som nå med `FARE`, fordi sletting alltid har en bekreftelsesdialog.

**Never:** Nytt ord for *Fullfør* (alternativ C er valgt bort). Ingen endring i stilen på *Slett*. Ingen endring i `kjerne/tekster.ts`, EXPERIENCE.md eller mockupen `key-detalj.html`. Knappen *Fullfør* i dialogen «Fullføre likevel?» beholder `PRIMÆR`.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Aktiv oppgave | Detaljen åpnes | Pil + «Tilbake» øverst til venstre, *Fullfør* i sekundærstil, *Slett* uendret | N/A |
| Fullført oppgave (fra Arkiv/søk) | Detaljen åpnes | Ingen *Fullfør* (som før), «Tilbake» vises | N/A |
| Lang tittel på mobil | Tittel over flere linjer | «Tilbake» og *Endre* står, tittelen brytes | N/A |
| Andre sider med tilbakepil | Hendelsesdetalj, skjema Ny/Endre, Personvern og data | Samme pil + «Tilbake» som i oppgavedetaljen, samme handling som før | N/A |

</frozen-after-approval>

## Code Map

- `components/oppgavedetalj.tsx:241-248` -- tilbakeknappen: `aria-label="Tilbake"`, `size-11`, bare `PilVenstreIkon`. Får synlig tekst. `aria-label` fjernes eller beholdes med samme verdi, så navnet er «Tilbake».
- `components/oppgavedetalj.tsx:264-270` -- *Fullfør* med `PRIMÆR` → `SEKUNDÆR`. Behold `flex items-center gap-2` og `HakeIkon`.
- `components/oppgavedetalj.tsx:283-289` -- dialogen «Fullføre likevel?» med `bekreftStil={PRIMÆR}`: endres ikke.
- `components/hendelsesdetalj.tsx:85-92`, `components/oppgaveskjema.tsx:370-377` -- samme tilbakeknapp (`aria-label="Tilbake"`, bare pil). Får samme synlige tekst.
- `components/personvern.tsx:131-137` -- `Link` til `/innstillinger` med `aria-label="Tilbake til Innstillinger"`, bare pil. Får synlig «Tilbake», navnet beholdes.
- `components/knappestil.ts` -- `SEKUNDÆR` gjenbrukes. En felles klasse for tilbakeknappen kan legges her (for eksempel `TILBAKE`), så de fire ikke dupliserer klassene.
- `tests/e2e/oppgavedetalj.spec.ts:201` -- forventer knappetekstene `["", "Endre", "Fullfør", "Slett", "+ Legg til økt"]`. Den første blir «Tilbake».
- `docs/ux-designs/ux-G43-grafstrom-haugen-sivakumar-2026-11-09/DESIGN.md:454` -- «**Lagre** som primærknapp nederst» → øverst ved tittelen. Linje 467 («*Fullfør* (primær) og *Slett* (fare) nederst») endres ikke; avviket føres i prd-avvik.md.
- `docs/ux-designs/ux-G43-grafstrom-haugen-sivakumar-2026-11-09/prd-avvik.md` -- nytt avvik 29 under «Godtatte avvik fra PRD i det som er bygget», etter 28.
- `docs/stories/deferred-work.md` -- funnet om *Fullfør* under «Funn fra brukertest 4.9 og 6.7»: legg til at A og B er gjort.

## Tasks & Acceptance

**Execution:**
- [x] `components/oppgavedetalj.tsx` -- tilbakeknappen får pil + synlig «Tilbake» (tekstknapp med `KNAPP`-form eller tilsvarende, minst 44 px); *Fullfør* får `SEKUNDÆR` -- vedtak 1c A og B
- [x] `components/hendelsesdetalj.tsx`, `components/oppgaveskjema.tsx`, `components/personvern.tsx` -- samme tilbakeknapp med synlig «Tilbake» -- beslutning 1B
- [x] `tests/e2e/oppgavedetalj.spec.ts` -- oppdater forventningen på linje 201, og legg til en sjekk av at *Fullfør* ikke har primærstil (for eksempel at den ikke har `bg-accent`) og at «Tilbake» er synlig -- testen skal bli rød hvis endringen tas bort
- [x] `tests/e2e/hendelsesdetalj.spec.ts`, `tests/e2e/ny-oppgave.spec.ts` og `tests/e2e/personvern.spec.ts` -- én kort sjekk hver av at teksten «Tilbake» er synlig på tilbakeknappen -- beslutning 1B
- [x] `DESIGN.md` -- linje 454: *Lagre* øverst ved tittelen -- ekstra funn i 1c
- [x] `prd-avvik.md` -- avvik 29: «Tilbake» med tekst på alle fire sidene med tilbakepil og *Fullfør* som sekundærknapp i oppgavedetaljen, med begrunnelse fra brukertesten og vedtaket 11.12; berørt: DESIGN.md (`detail-panel`) og `key-detalj.html`, ikke PRD-en -- vedtak 1c
- [x] `deferred-work.md` -- merk funnet om *Fullfør* som løst med henvisning til denne specen

**Acceptance Criteria:**
- Given en aktiv oppgave i detaljen, when siden vises på mobil og PC, then står pila med teksten «Tilbake» øverst til venstre, og *Fullfør* har samme stil som *Endre*.
- Given detaljen, when brukeren trykker «Tilbake», then lukkes detaljen som før.
- Given hendelsesdetaljen, skjemaet Ny/Endre eller Personvern og data, when siden vises, then har tilbakepila den samme synlige teksten «Tilbake» og gjør det samme som før.
- Given axe-sjekkene i e2e, when de kjøres på detaljen, then gir de ingen nye brudd.

## Implementation Notes

- 2026-12-11: ny felles klasse `TILBAKE` i `components/knappestil.ts` (minst 44 px, uten fyll og ramme, `-ml-2.5` så pila står i linje som før). Brukt i `oppgavedetalj.tsx`, `hendelsesdetalj.tsx`, `oppgaveskjema.tsx` og `personvern.tsx`. På de tre knappene er `aria-label` fjernet, så navnet kommer fra den synlige teksten «Tilbake». Lenken i Personvern beholder «Tilbake til Innstillinger».
- *Fullfør* i detaljen bruker `SEKUNDÆR`. Dialogen «Fullføre likevel?» og *Slett* er uendret.
- Matrisetest: to nye e2e i `oppgavedetalj.spec.ts`, «en fullført oppgave har «Tilbake», men ingen Fullfør» og «lang tittel brytes, og «Tilbake» og Endre står innenfor skjermen» (radene 2 og 3 i matrisen).
- E2e kan ikke kjøres i repo-mappa mens `next dev` står på port 3000 (låsen i `.next`). Testene ble kjørt i en midlertidig git-worktree med egen `npm ci`. En `node_modules`-lenke (junction) fungerer ikke med Turbopack.
- Verifisert: lint, typesjekk og `npm test` (1364) grønne. Hele e2e (underagent): 937 grønne, 52 hoppet over, 2 røde i den nye klassesjekken, som deretter ble skrevet om med `toContainClass`. Berørte filer etter rettingen og de nye matrisetestene (oppgavedetalj, hendelsesdetalj, ny-oppgave, personvern): 182 grønne, 11 hoppet over. Tilbakestilt `PRIMÆR` på *Fullfør* gir rød test på mobil og PC.

## Spec Change Log

## Review Triage Log

| # | Lag | Funn | Vurdering | Begrunnelse | Rute |
|---|-----|------|-----------|-------------|------|
| 1 | verification-gap | Ingen test sjekker at tilbakeknappen er minst 44 px | low | Riktig, `min-h-11` kunne falle bort uten rød test | patch: `knapphøyde >= 44` i testen med lang tittel |
| 2 | edge-case | Overskriften i skjemaet mangler `break-words` | false | Overskriften er fast tekst («Ny oppgave», «Endre hendelse») uten lange ord | avvist |
| 3 | edge-case | h1 i Personvern mangler `min-w-0` og `break-words` | low | Bred «Tilbake» tar plass, og h1 kunne i teorien flyte over; rettingen er to klasser | patch |
| 4 | edge-case | Testen med lang tittel måler mot skjermen, ikke detaljpanelet på PC | low | Riktig, på PC er detaljen et panel | patch: måler mot `detalj`-boksen |
| 5 | edge-case, blind | Skjemaet er bare testet på mobil «Ny», ikke Endre eller smal bredde for Lagre | low | Endre og Ny bruker samme `Skjemaramme`; Lagre var ikke sjekket | patch: Lagre innenfor skjermen i mobiltesten |
| 6 | blind | DESIGN.md linje 467 sier fortsatt «*Fullfør* (primær)» | false | Bevisst: specen fører det som avvik 29, som er repoets måte å skille design fra kode | avvist |
| 7 | blind | DESIGN.md-endringen om Lagre hører ikke til 1c | false | Specen har den som eget punkt (vedtatt på møtet, sak 3b) | avvist |
| 8 | blind | `TILBAKE` bygger ikke på `KNAPP` | low | Bygd på `KNAPP` ville gi motstridende `px-5` og `pl-2.5`; lite å vinne | avvist |
| 9 | blind | `TILBAKE` mangler hover- og fokusstil | false | Fokus kommer fra den globale `:focus-visible` i `globals.css`; ingen knappestiler har hover | avvist |
| 10 | blind | Testen med lang tittel kan passere uten brytning | false | Én linje `text-title` er lavere enn 44 px, så høyere enn knappen betyr minst to linjer | avvist |
| 11 | blind | Fullfør sammenlignes ikke direkte med Endre | low | Klassesjekken går rødt ved `PRIMÆR`, som er det vedtaket handler om | avvist |
| 12 | blind | Ikonet kan bli del av det tilgjengelige navnet | false | `Ikon` setter `aria-hidden="true"` (`components/ikoner.tsx:15`) | avvist |
| 13 | blind | Løst-merket i `deferred-work.md` er vanskelig å se | low | Summary leste fortsatt som åpent | patch: «(Løst 2026-12-11 i 1c …)» først i summary |
| 14 | blind | Implementation Notes har kjøredetaljer | – | Retting ville endret specen selv | avvist |

Etter rettingene: oppgavedetalj, ny-oppgave og personvern i e2e 116 grønne, 9 hoppet over; lint og typesjekk grønne.

## Verification

**Commands:**
- `npm run lint` -- ingen feil
- `npm run typecheck` -- ingen feil
- `npm test` -- alle grønne
- `npm run test:e2e` -- hele e2e grønn på mobil og pc (tilbakeknappen brukes i mange filer)

**Manual checks (if no CLI):**
- Åpne en oppgave, en hendelse, skjemaet Ny oppgave og Personvern og data på mobilbredde (360 px) og PC: «Tilbake» får plass ved en lang tittel, og *Fullfør* ser ut som *Endre*.
