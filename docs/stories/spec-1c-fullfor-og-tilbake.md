---
title: '1c: tydeligere Tilbake og mindre framtredende Fullfør i oppgavedetaljen'
type: 'bugfix'
created: '2026-12-11'
status: 'ready-for-dev'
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
- [ ] `components/oppgavedetalj.tsx` -- tilbakeknappen får pil + synlig «Tilbake» (tekstknapp med `KNAPP`-form eller tilsvarende, minst 44 px); *Fullfør* får `SEKUNDÆR` -- vedtak 1c A og B
- [ ] `components/hendelsesdetalj.tsx`, `components/oppgaveskjema.tsx`, `components/personvern.tsx` -- samme tilbakeknapp med synlig «Tilbake» -- beslutning 1B
- [ ] `tests/e2e/oppgavedetalj.spec.ts` -- oppdater forventningen på linje 201, og legg til en sjekk av at *Fullfør* ikke har primærstil (for eksempel at den ikke har `bg-accent`) og at «Tilbake» er synlig -- testen skal bli rød hvis endringen tas bort
- [ ] `tests/e2e/hendelsesdetalj.spec.ts`, `tests/e2e/ny-oppgave.spec.ts` og `tests/e2e/personvern.spec.ts` -- én kort sjekk hver av at teksten «Tilbake» er synlig på tilbakeknappen -- beslutning 1B
- [ ] `DESIGN.md` -- linje 454: *Lagre* øverst ved tittelen -- ekstra funn i 1c
- [ ] `prd-avvik.md` -- avvik 29: «Tilbake» med tekst på alle fire sidene med tilbakepil og *Fullfør* som sekundærknapp i oppgavedetaljen, med begrunnelse fra brukertesten og vedtaket 11.12; berørt: DESIGN.md (`detail-panel`) og `key-detalj.html`, ikke PRD-en -- vedtak 1c
- [ ] `deferred-work.md` -- merk funnet om *Fullfør* som løst med henvisning til denne specen

**Acceptance Criteria:**
- Given en aktiv oppgave i detaljen, when siden vises på mobil og PC, then står pila med teksten «Tilbake» øverst til venstre, og *Fullfør* har samme stil som *Endre*.
- Given detaljen, when brukeren trykker «Tilbake», then lukkes detaljen som før.
- Given hendelsesdetaljen, skjemaet Ny/Endre eller Personvern og data, when siden vises, then har tilbakepila den samme synlige teksten «Tilbake» og gjør det samme som før.
- Given axe-sjekkene i e2e, when de kjøres på detaljen, then gir de ingen nye brudd.

## Implementation Notes

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `npm run lint` -- ingen feil
- `npm run typecheck` -- ingen feil
- `npm test` -- alle grønne
- `npm run test:e2e` -- hele e2e grønn på mobil og pc (tilbakeknappen brukes i mange filer)

**Manual checks (if no CLI):**
- Åpne en oppgave, en hendelse, skjemaet Ny oppgave og Personvern og data på mobilbredde (360 px) og PC: «Tilbake» får plass ved en lang tittel, og *Fullfør* ser ut som *Endre*.
