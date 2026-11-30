---
title: 'Story 4.8: Måle KI-forslagene mot testsettet'
type: 'chore'
created: '2026-11-30'
status: 'ready-for-dev'
route: 'dispatch'
story_key: '4-8-måle-ki-forslagene-mot-testsettet'
review_loop_iteration: 0
context:
  - '{project-root}/docs/stories/epic-4-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** 4.8 skulle måle Claudes forslag mot de 20 tekstene i KI-testsettet (minst 16/20 etiketter og 14/20 prioriteringer). Faglærer sa 2026-11-30 at gruppa ikke skal betale for API-kall, og kontoen har ikke kreditt, så målingen kan ikke kjøres. Den regelbaserte løsningen er allerede målt i 2.1 (19/20 og 15/20, låst i `tests/kjerne/reserve.test.ts`).

**Approach:** Dokumenter i testsettets README at KI-forslagene ikke er målt, med begrunnelse, og at den regelbaserte løsningen er det appen faktisk viser. Gå gjennom de forventede svarene i `testsett.json`, slik at fasiten er riktig for den målingen som finnes og for en eventuell senere KI-måling.

## Boundaries & Constraints

**Always:**
- **Begrensningen** står i `tests/ki-testsett/README.md`, i en egen del om 4.8: KI-forslagene er ikke målt fordi kontoen ikke har kreditt og faglærer (2026-11-30) sa at gruppa ikke skal betale; det eneste ekte kallet (2026-11-29, `req_011ChY17U8FtykCdGvy8iBxQ`) ga `api-feil`; suksesskriteriene 16/20 og 14/20 er derfor ikke vurdert. Lenke til Implementation Notes i spec 4.3.
- **Reservemålingen** er referansen som finnes: tallene i README og i `tests/kjerne/reserve.test.ts` er alltid de samme, og de oppdateres sammen.
- **Fasiten** vurderes ut fra reglene i README (gruppearbeid i studiet er Skole osv.) og PRD-en, ikke ut fra hva reserveløsningen gir.

**Beslutninger (Abhira, 2026-11-30):**
- **1 → A: ingen måleskript for KI.** 4.8 leverer dokumentasjon og gjennomgang av fasiten. Begrunnelse: faglærer har sagt at gruppa ikke skal betale, og et skript som bare kan prøves med mock, gir ingen tall. Får gruppa kreditt senere, lages skriptet da.
- **2 → A: Abhira går gjennom fasiten og foreslår endringer**, og en forventet verdi i `testsett.json` endres først når gruppa er enig. Forslagene og hva gruppa bestemte, står i README. Begrunnelse: fasiten er det all måling sammenlignes med.
- **4.8 avhenger ikke lenger av 4.3**, siden det ikke kjøres KI-kall.

**Never:**
- Ingen betalte API-kall og ikke noe måleskript. Ingen endring av `server/`, `app/api/`, `lib/ki/`, `kjerne/reserve.ts` eller systemprompten.
- Ikke endre en forventet verdi for å få bedre tall.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Begrensning | README etter 4.8 | delen om 4.8 sier at KI ikke er målt, hvorfor, og viser til spec 4.3 | N/A |
| Reserve uendret fasit | ingen fasit endret | `reserve.test.ts` gir fortsatt 19/20 og 15/20 | N/A |
| Fasit endret | en forventet verdi rettes etter gjennomgangen | ny reservemåling; README og den låste testen har samme nye tall, med dato | N/A |

</frozen-after-approval>

## Code Map

- `tests/ki-testsett/testsett.json` -- 20 oppgaver, `forventet.{etikett, prioritet, sammendrag, tidsrom}`; id 1–8 Skole, 9–13 Jobb, 14–20 Privat. Planleggingscasene ligger i `planleggingscaser.json` og hører ikke til denne storyen.
- `tests/ki-testsett/README.md:22,36,38-46` -- målet 16/20 og 14/20, «kjør på nytt når prompten endres», og delen «Reserveløsningen» med tabellen (2026-11-27: 19/20, 15/20) og bommene.
- `tests/kjerne/reserve.test.ts:236-263` -- `describe("KI-testsettet")` kjører `nøkkelordforslag` over de 20 tekstene og låser `etiketter` 19 og `prioriteter` 15. Kjør med `npx vitest run tests/kjerne/reserve.test.ts --silent=false` for å se bommene.
- `docs/stories/spec-4-3-claude-kallet.md` (Implementation Notes) -- det ekte kallet og begrensningen.
- `docs/prds/prd-G43-grafstrom-haugen-sivakumar-2026-11-02/prd.md:275-276,280` -- KI-målene og kriteriet for reserveløsningen (bare at appen virker uten nøkkel; ingen treffgrense).

## Tasks & Acceptance

**Execution:**
- [ ] Gjennomgang av fasiten -- forventet etikett og prioritet for hver av de 20 vurderes etter reglene i README; forslagene til endring legges fram for Abhira og gruppa, og `testsett.json` endres bare der gruppa er enig -- fasiten er grunnlaget for all måling
- [ ] `tests/ki-testsett/README.md` -- del om 4.8: begrensningen, referanse til reservemålingen og resultatet av fasitgjennomgangen
- [ ] `tests/kjerne/reserve.test.ts` -- bare hvis fasiten endres: nye låste tall, samme som i README

**Acceptance Criteria:**
- Given README for testsettet, when den leses, then står det at KI-forslagene ikke er målt, hvorfor, og hvilke tall den regelbaserte løsningen har.
- Given `npm test`, `npm run lint` og `npm run typecheck`, when de kjøres, then går de uten feil.

## Implementation Notes

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `npx vitest run tests/kjerne/reserve.test.ts tests/ki-testsett --silent=false` -- forventet: grønne, og tallene i konsollen er de samme som i README
- `npm test`, `npm run lint`, `npm run typecheck` -- forventet: ingen feil
