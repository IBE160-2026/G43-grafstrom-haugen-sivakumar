---
title: 'Story 4.8: Måle KI-forslagene mot testsettet'
type: 'chore'
created: '2026-11-30'
status: 'done'
baseline_commit: '141b7f96b46d6ed5562c00041a9dfcc908be75e3'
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
- [x] Gjennomgang av fasiten -- forventet etikett og prioritet for hver av de 20 vurderes etter reglene i README; forslagene til endring legges fram for Abhira og gruppa, og `testsett.json` endres bare der gruppa er enig -- fasiten er grunnlaget for all måling
- [x] `tests/ki-testsett/README.md` -- del om 4.8: begrensningen, referanse til reservemålingen og resultatet av fasitgjennomgangen
- [ ] `tests/kjerne/reserve.test.ts` -- bare hvis fasiten endres: nye låste tall, samme som i README -- ikke aktuelt: fasiten er ikke endret

**Acceptance Criteria:**
- Given README for testsettet, when den leses, then står det at KI-forslagene ikke er målt, hvorfor, og hvilke tall den regelbaserte løsningen har.
- Given `npm test`, `npm run lint` og `npm run typecheck`, when de kjøres, then går de uten feil.

## Implementation Notes

- **README (2026-11-30):** ny del «Story 4.8: KI-forslagene er ikke målt» i `tests/ki-testsett/README.md` med begrensningen (ingen kreditt, faglærer 2026-11-30, `req_011ChY17U8FtykCdGvy8iBxQ`, lenke til spec 4.3), reservemålingen som referanse og fasitgjennomgangen. «Slik vurderes svarene» viser til delen, og «kjør på nytt» gjelder først med kreditt.
- **Fasitgjennomgang:** etikettene følger regelen for alle 20 (19, studielån, er vurdert og står som Privat). Prioritet har ingen skriftlig regel i README eller PRD (bare FR-4: standard Middels). Agentens første forslag (oppgave 11 Lav → Middels og oppgave 12 Lav → Middels) ble tatt ut etter Abhiras kritiske gjennomgang: begge oppgavene er små uten konsekvens, og forslaget for oppgave 11 ville økt reservetreffet. README foreslår nå en regel etter konsekvens hvis fristen glipper (Høy: varig konsekvens for karakter eller eksamen, lønn eller penger, eller en søknad eller påmelding som går tapt; Lav: liten oppgave uten konsekvens; Middels: resten). Den forklarer 18 av 20. Oppgave 7 og 6 (Middels, Høy etter regelen) legges fram for gruppa, med virkningen på reservemålingen (7: −1, 6: +1) vist for åpenhet. Forslagene for 6 og 7 er lagt fram for gruppa og venter på gruppas beslutning; begge står som «ikke avgjort». Godtas begge, blir prioriteringene fortsatt 15 av 20.
- **`testsett.json` og `reserve.test.ts` er ikke endret**, siden gruppa ikke har tatt stilling ennå. Reservemålingen er kjørt på nytt 2026-11-30: fortsatt 19/20 og 15/20, med samme bommer som i README. Godtas forslagene, må reservemålingen kjøres på nytt, og tallene og linja «Bommene …» oppdateres.
- **Verifisering (2026-11-30):** `npm test` (906/906), `npm run lint` og `npm run typecheck` gikk uten feil.

## Spec Change Log

- 2026-12-12, etter at storyen var ferdig: det finnes nå et måleskript, `tests/ki-testsett/openrouter.maling.ts` (PR #35, venter på godkjenning fra Lena). Beslutning 1A (ingen måleskript) bygde på at skriptet bare kunne prøves med mock. Gratismodellen fra 4.11 gjorde en ekte måling mulig uten betalte kall. Beslutningen er ikke endret, og Claude er fortsatt ikke målt.

## Review Triage Log

Gjennomgang 1 (2026-11-30): Blind Hunter (B), Edge Case Hunter (E), Verification Gap (V).

| # | Kilde | Funn | Vurdering | Begrunnelse | Rute |
|---|---|---|---|---|---|
| 1 | B, E | Høy-regelen («frist som ikke kan flyttes») gjør også 9, 18 og 15 til Høy, så «18 av 20» stemmer ikke | medium | Stemmer etter ordlyden. Gruppa ville vurdert 6 og 7 og trodd resten var konsekvent. | patch |
| 2 | B | Begrunnelsen for 7 bruker tid («samme uke»), mens regelen sier konsekvens; samlet virkning av begge forslag mangler | low | Stemmer. Direkte retting. | patch |
| 3 | E | Oppdateringsnotatet sier ikke at linja «Bommene …» også må skrives om | low | Stemmer. Én setning. | patch |
| 4 | E | Ny kjøring 2026-11-30 står ikke i tabellen for reserveløsningen | low | Stemmer. Én rad. | patch |
| 5 | B | Begrensningen nevner ikke at sammendragene heller ikke er vurdert | low | Stemmer. «Slik vurderes svarene» har et kriterium for sammendrag. | patch |
| 6 | B | «Planleggingscaser» i README sier at 4.8 måler øktforslag | low | Stemmer etter beslutning 1A. Direkte retting. | patch |
| 7 | B, V | Kommentaren for 4.8 i sprint-status sier fortsatt «venter på at 4.3 er godkjent, krever ANTHROPIC_API_KEY» | low | Stemmer og strider mot samme linje. | patch |
| 8 | B | Oppgave 3 er krysset av selv om den ikke var aktuell; AC 2 er ikke ført; etikettene B og C i notatene er udefinerte | low | Stemmer. Direkte retting av notatene. | patch |
| 9 | B, E | Gruppas beslutning om 6 og 7 har ingen eier eller oppfølging | low | Stemmer. Føres som åpent punkt hos Abhira. | patch |
| 10 | B | Kjente svakheter i nøkkelordlista ble overført til 4.8 (`.logs/stine-olsen/issues.md:8`) | low | Stemmer, men den låste delen forbyr endring av `kjerne/reserve.ts`. Nevnes i README og utsettes. | defer |
| 11 | B | `docs/epics.md:1430` (Epic 6) sier at skriptet fra 4.8 kjøres med planleggingscasene | medium | Stemmer etter 1A. Rettingen endrer akseptkriterier i en annen epic. | defer |
| 12 | B, V, E | Spec `in-review` mot sprint-status `in-progress` | false | Arbeidsflyten synker sprint-status til `review` når gjennomgangen er ferdig. | avvist |
| 13 | B | `baseline_commit` satt uten at gjennomgang har startet | false | Settes av arbeidsflyten før implementering. | avvist |
| 14 | B | `docs/epics.md:595` og storyteksten for 4.8 beskriver en KI-måling | low | Planleggingsteksten beskriver opprinnelig plan; avviket står i specen og README. | avvist |
| 15 | B | README-lenkene er ikke ført som sjekket | low | Lenkene er korte og sjekkes i gjennomgangen av Lena. | avvist |
| 16 | V | Ingen hull i testdekningen | – | `reserve.test.ts` låser 19 og 15. | – |

## Verification

**Commands:**
- `npx vitest run tests/kjerne/reserve.test.ts tests/ki-testsett --silent=false` -- forventet: grønne, og tallene i konsollen er de samme som i README
- `npm test`, `npm run lint`, `npm run typecheck` -- forventet: ingen feil
