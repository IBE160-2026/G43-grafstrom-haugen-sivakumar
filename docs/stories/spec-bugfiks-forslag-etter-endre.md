---
title: 'Bugfiks: KI-forslaget forsvinner når feltet endres med Endre'
type: 'bugfix'
created: '2026-12-01'
status: 'done'
route: 'oneshot'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Endrer studenten etikett, prioritet eller sammendrag med den vanlige *Endre*-knappen i oppgavedetaljen, blir KI-forslaget for feltet stående. Boksen viser det gamle forslaget, og *Godta* overskriver verdien hun valgte selv. *Endre* på en rad i KI-boksen fjerner forslaget (beslutning 1A i 4.6), men vanlig *Endre* gjør det ikke (`endretOppgave` i `kjerne/oppgave.ts:133` kopierer `forslag` uendret). Testmanuset for brukertest 4.9 godtar «endre feltet selv», så testbrukerne kan møte dette.

**Approach:** Når oppgaven lagres med `endreOppgave`, fjernes feltforslaget for hvert av feltene etikett, prioritet og sammendrag der den lagrede verdien er endret. Forslag for felt som ikke er endret, og øktforslag, blir stående. Logikken ligger i kjernen (`kjerne/ki-forslag.ts`) og testes med Vitest og én e2e-test. Bestilt av Abhira 2026-12-01 før brukertest 4.9; Sabrina eier KI-sporet og informeres.

</frozen-after-approval>

## Implementation Notes

- Kjernen: ny funksjon i `kjerne/ki-forslag.ts` som tar gammel og ny oppgave og fjerner feltforslag for endrede felt; `forslag` blir `null` når verken felt- eller øktforslag står igjen (samme regel som `besvar`). Kalles i `endreOppgave` (`lib/store/index.ts`) etter `endretOppgave` og `utenØktforslagVedFristendring`, før sjekken «ingenting endret».
- *Endre* fra en rad i KI-boksen kaller fortsatt `besvarForslag` etter lagring (beslutning 1A), så forslaget fjernes også når verdien ikke endres der. Uendret.
- Utenfor: et forslag som kommer fra et kall som pågikk mens studenten endret feltet. Det er sjeldent (svaret kommer innen sekunder) og fantes før denne rettingen.
- Endret: `kjerne/ki-forslag.ts` (`utenForslagForEndredeFelt`), `lib/store/index.ts` (`endreOppgave` og kommentaren), kommentarer i `kjerne/oppgave.ts` og `components/oppgaveskjema.tsx`.
- Tester: 9 nye i `tests/kjerne/ki-forslag.test.ts`, 2 nye i `tests/lib/butikk.test.ts` (den gamle `besvarForslag`-testen bruker nå uendret verdi, beslutning 1A), og én e2e i `tests/e2e/ki-forslag.spec.ts` (vanlig Endre, så *Godta alle*).
- Verifisert: `npx vitest run` 1069/1069, typesjekk og lint uten feil, full e2e 750 grønne og 38 hoppet over. To tidsavbrudd under belastning (`ki-forslag.spec.ts:122` treg-10s, `oppgavedetalj.spec.ts:434`) var grønne kjørt hver for seg. `ki-forslag.spec.ts` var grønn (25/25) etter rettingene fra gjennomgangen.

## Review Triage Log

Blind Hunter (11 funn):

| # | Funn | Vurdering | Begrunnelse | Utfall |
|---|---|---|---|---|
| 1 | Pågående kall legger forslaget tilbake | medium | Stemmer: `mottaKiSvar` erstatter feltforslagene. Fantes før rettingen og står som «Utenfor» i Implementation Notes. | defer (`deferred-work.md`) |
| 2 | Endret tekst og felt i samme lagring gir nytt forslag med «(nå: …)» | false | Ny tekst gir nye forslag etter FR-13/FR-62. Det er ønsket, og «(nå: …)» viser verdien hun valgte. | avvist |
| 3 | Kommentaren til `endreOppgave` og `endretOppgave` er utdatert | low | Stemmer. | patch |
| 4 | Kommentaren i `EndreOppgaveskjema` sier ikke at `besvarForslag` gir `false` ved endret verdi | low | Stemmer. | patch |
| 5 | E2e sjekker ikke resultatet av *Godta alle* | low | Stemmer. | patch: sjekker skjerm og lagret oppgave |
| 6 | Regelen «`forslag` blir `null`» står fire steder | low | Bare stil. Logikken er én linje og testet. | avvist |
| 7 | Specen mangler akseptkriterier og Verification | false | Oneshot-malen sletter seksjonene. Testene står i Implementation Notes. | avvist |
| 8 | Punktet i `deferred-work.md` er ikke lukket | low | Stemmer. | patch |
| 9 | Linjenumre i specen | low | Står i den låste delen, og funksjonsnavnene står også. | avvist |
| 10 | Den omskrevne `besvarForslag`-testen og navnet `FØR_PRIORITET` | low | Testen viser fortsatt at verdien ikke settes. Ny test dekker endret verdi. | patch: navnet rettet |
| 11 | 🔒 i samme lagring lar forslagene ligge | false | AD-12: med 🔒 vises ingenting, men `forslag` blir liggende med vilje. | avvist |

