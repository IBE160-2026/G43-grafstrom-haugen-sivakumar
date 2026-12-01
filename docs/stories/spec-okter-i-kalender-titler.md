---
title: 'Økter i Kalender: frist bak «+n til» og kuttede økttitler'
type: 'bugfix'
created: '2026-12-01'
status: 'done'
baseline_commit: '7afae6f8d0d3be448e87e2b267e357b066c7a0de'
route: 'oneshot'
review_loop_iteration: 0
context:
  - '{project-root}/docs/stories/spec-okter-i-kalender-rutenett.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Lena fant to ting i gjennomgangen av økter i Kalender, del 1 (2026-12-01, `deferred-work.md`), begge i rutenettet fra `md`:
1. En oppgavefrist kan havne bak «+n til», fordi hendelser og økter står foran oppgavene (beslutning 1B) og bare 3 titler vises. En dag med tre økter viser ikke fristen.
2. Økttitlene «09:00 Økt 1/3 – Levere rapport» kuttes før oppgavenavnet, så det bare står «09:00 Økt 1/…».

**Approach:** (1) Når dagen har flere elementer enn det er plass til og minst én oppgave, holdes siste plass av til den første oppgaven (forfalt eller ikke); rekkefølgen ellers er uendret (1B), og «+n til» teller resten. (2) Økttittelen i cellen blir «09:00 Levere rapport 1/3»: tid, oppgavenavn, n/N. Dagslista, øktkortene og teksten for skjermleser er uendret. Utvalget og tittelen avgjøres av rene funksjoner i `kjerne/kalender.ts` med Vitest. Abhira ba om å rette begge 2026-12-01; rettingene følger forslagene fra Lena (holde av plass til fristen, og oppgavenavnet foran n/N).

</frozen-after-approval>

## Implementation Notes

- `kjerne/kalender.ts`: `synligeIDag(elementer, maks)` holder av siste plass til den første oppgaven når dagen er full og ingen oppgave er blant de første; `celletittel(e)` gir «09:00 Levere rapport 1/3» for økter, «12:00 Møte» for hendelser og teksten for oppgaver.
- `components/kalender.tsx`: `Dag` bruker begge, og titlene har `title` med hele teksten, så n/N kan leses ved hover når et langt navn kuttes. Kommentaren oppdatert.
- Verifisert: Vitest 1151/1151, typesjekk og lint uten feil, full e2e 839 grønne og 46 hoppet over.
- Tester: 6 nye i `tests/kjerne/kalender.test.ts`, én ny e2e («fra md holdes siste plass av til fristen når dagen er full»), og titlene i fire e2e-tester endret til den nye formen.
- `deferred-work.md`: Lenas to punkter er merket løst.
- Spec for del 1 (`spec-okter-i-kalender-rutenett.md`) beskriver den gamle tittelformen i den frosne delen; den er ikke endret, og denne specen er stedet som sier hva som gjelder nå.

## Review Triage Log

Blind Hunter (11 funn):

| # | Funn | Vurdering | Begrunnelse | Utfall |
|---|---|---|---|---|
| 1 | Specen mangler oppgaver og akseptkriterier | false | Oneshot-malen; notatene står over | avvist |
| 2 | Kommentaren på `Dag` beskriver gammel tittel | low | Stemmer | patch |
| 3 | E2e-testnavn med gammel tittel | low | Stemmer | patch |
| 4 | Del 1-spec og EXPERIENCE.md sier «Økt n/N – <oppgave>» | low | EXPERIENCE.md:80 gjelder øktkortet, som er uendret. Del 1-specens frosne del endres ikke; notert over | avvist |
| 5 | Tittelformen ligger ikke i `kjerne/tekster.ts` | low | Det er en sammensetning av tid, navn og tall, uten nye ord; `tekster.test.ts` sjekker ordlyd | avvist |
| 6 | Langt oppgavenavn kutter n/N | low | Stemmer: avveiningen fra Lenas forslag (navnet er viktigst) | patch: `title` med hele tittelen |
| 7 | `synligeIDag` med `maks` 0 gir mer enn `maks` | false | `MAKS_I_DAG` er fast 3; tilstanden kan ikke nås | avvist |
| 8 | Mangler enhetstester for flere oppgaver og `maks = 1`; unødvendig `as` | low | `as` stemmer og er rettet; «første oppgave» følger rekkefølgen fra `elementerEtterDag`, som er testet | patch (`as`), resten avvist |
| 9 | E2e sjekker ikke dagslista etter «+2 til» eller varselfarge | low | Begge er dekket av andre tester («+n til fra md teller økter med», forfalt-testene) | avvist |
| 10 | Linjenumre i `deferred-work.md` | low | Lenas tekst; punktene er merket løst | avvist |
| 11 | Importrekkefølgen i testen | low | Stemmer | patch |

