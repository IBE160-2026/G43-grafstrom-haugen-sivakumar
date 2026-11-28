---
title: 'Story 1.7: Se og redigere en oppgave'
type: 'feature'
created: '2026-11-28'
status: 'done'
baseline_commit: 'ddba858174ee02726173674c427e23117bb8af37'
route: 'dispatch'
story_key: '1-7-se-og-redigere-en-oppgave'
review_loop_iteration: 0
context:
  - '{project-root}/docs/stories/epic-1-context.md'
  - '{project-root}/docs/stories/spec-1-6-opprette-en-oppgave.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Studenten ser oppgavene i lista, men kan ikke åpne en oppgave, se alle feltene eller rette noe. En frist som endrer seg, kan ikke flyttes.

**Approach:** Oppgavedetaljen på `/?oppgave=<id>` (egen side under `lg`, panel til høyre fra `lg`), åpnet ved å trykke på kortet, med *Endre* som gjenbruker skjemaet fra 1.6 ferdig utfylt og lagrer via en ny kommando `endreOppgave`.

## Boundaries & Constraints

**Always:** FR-6, FR-23, AD-2, AD-15 og UX-DR13/UX-DR26. Detaljen viser tittel (`h1`, som skjemaet i 1.6 — samme DOM på alle bredder), frist, prosjekt, etikett, prioritet, sammendrag og notater som ledetekst/verdi, med *Endre* øverst og låsikon («Skjult for KI») når `skjultForKi`. Tomme felt vises som «–» med `sr-only` «ingen». Endre-skjemaet har alle feltene fra 1.6 pluss Sammendrag, er utfylt med oppgavens verdier, har tittelen «Endre oppgave» og ingen velger [Oppgave | Hendelse]. Fristen kan fjernes helt. Feilene fra 1.6 («Skriv inn hva du skal gjøre», «Skriv inn en gyldig dato») gjelder også her. «Forkaste endringene?» vises bare når skjemaet er ulikt oppgaven. `endreOppgave` beholder `id`, `createdAt`, `fullført`, `skjultForKi`, `forslag` og `ventendeKall`. Hele kortet er klikkbart som én strukket lenke på tittelen (`scroll={false}`), fokusringen synlig på kortet, `aria-current` på lenken; ringen er fortsatt dekor. «✦» står ved alle sammendrag, også selvskrevne (beslutning fra 1.2).

**Besluttet av Abhira 2026-11-28:** Sammendrag kan skrives og endres i Endre-skjemaet, ikke i Ny-skjemaet (KI foreslår det etter lagring, FR-8).

**Never:** Ingen *Fullfør* eller *Slett* i detaljen (2.2/2.4 — ingen døde knapper), ingen KI-boks (4.6), ingen økter (6.1), ingen 🔒-bryter (3.5). Ingen nye søkeparametre: Endre er tilstand i detaljen, ikke en egen adresse. Ingen endring i hvordan Ny lagrer (lista etter Lagre, som i 1.6).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Åpne mobil | < 1024 px, trykk på kort | `?oppgave=<id>`, detaljen som egen side med tilbakepil, lista skjult | N/A |
| Åpne PC | ≥ 1024 px, trykk eller Enter på kort | Detaljpanel til høyre, lista synlig; valgt kort har `aria-current="true"` | N/A |
| Ukjent id | `?oppgave=finnes-ikke`, eller oppgaven slettes i en annen fane | Lista uten detalj, ingen feilmelding | N/A |
| Endre | *Endre* → alle felt utfylt → endre prosjekt → Lagre | Feltet er endret, `createdAt` uendret, detaljen vises igjen | N/A |
| Ny frist | Frist fra fredag til i dag → Lagre | Oppgaven står straks i «I dag» | N/A |
| Fjern frist | Tøm fristfeltet → Lagre | `frist: null`, oppgaven i «Ingen frist» | N/A |
| Tom tekst | Tøm teksten → Lagre | «Skriv inn hva du skal gjøre», ingenting lagret | N/A |
| Uendret | *Endre* → Esc / tilbakepil | Tilbake til detaljen uten spørsmål | N/A |
| Endret | Endre noe → Esc / tilbakepil | «Forkaste endringene?»; *Forkast* gir detaljen med gamle verdier | N/A |
| Lukk detalj | Detalj (ikke Endre) → Esc (PC) eller tilbakepil | Lista uten detalj; fokus tilbake på kortet | N/A |
| Sperret skriving | `skrivingSperret` → Lagre i Endre | Ingenting endret, skjemaet står åpent | Banneret forklarer |
| Ny-utkast bevares | Utkast i Ny → lukk med nettleserens tilbake → åpne en oppgave → Endre → Forkast → åpne Ny | Ny-utkastet står der fortsatt | N/A |
| Bort fra Endre (PC) | Endre med endringer → trykk på et annet kort eller Enter i skrivefeltet | Det andre kortet/skjemaet vises; endringene i Endre forkastes uten spørsmål (som nettleserens tilbake) | N/A |
| A → B → Esc (PC) | Åpne A, så B fra lista, så Esc | Lista uten detalj (ikke tilbake til A) | N/A |
| Uendret lagring | Endre → Lagre uten endring | Ingenting skrives, detaljen vises | N/A |

</frozen-after-approval>

## Code Map

- `app/page.tsx` -- `lesNy(searchParams)` og `generateMetadata`; legg til lesing av `oppgave` (første verdi ved liste). `?ny=oppgave` vinner over `?oppgave=`. Tittel «Oppgave – dueNext» når detaljen er åpen (serveren kjenner ikke teksten)
- `components/oppgaver.tsx` -- Stines oppsett med `ny`, panel (`lg:w-panel lg:sticky`), FAB og skrivefelt; detaljen bruker samme panelplass og samme mønster som skjemaet
- `components/oppgaveskjema.tsx` -- Ny-skjemaet; leser/skriver `visning.utkast`, `lukk()` = `router.replace("/")`, Esc-handler på beholderen, forkaste-`<dialog>`, feiltekstene og `max="9999-12-31"`. Gjør det gjenbrukbart for Endre (modus, startverdier, tittel, Sammendrag-felt, lagre-/lukk-handling) uten å endre Ny-oppførselen
- `kjerne/oppgave.ts` -- `Utkast`, `TOMT_UTKAST`, `erTomtUtkast`, `sjekkUtkast` (gir `tom-tekst`/`ugyldig-frist`), `nyOppgave`; legg til `sammendrag` i utkastet (tomt i Ny), `utkastFra(oppgave)` og `endretOppgave(oppgave, utkast)`
- `lib/store/index.ts` -- `redigerbart()`, `opprettOppgave`; legg `endreOppgave(id, utkast)` ved siden av (gir `boolean`)
- `components/oppgavekort.tsx`, `components/oppgaveliste.tsx` -- kortet er ikke-interaktivt i dag; gjør det til lenke `/?oppgave=<id>` og send valgt id ned for `aria-current`
- `kjerne/smarte-lister.ts`, `kjerne/tid.ts` -- `fristMerkelapp`, `ukedag`, `dagnummer`, månedsforkortelsene; detaljen trenger full frist «Fredag 13. nov» (med år når det er et annet år)
- `tests/e2e/ny-oppgave.spec.ts` -- hjelpere `start`, `åpne`, `lagrede`; gjenbruk mønsteret

## Tasks & Acceptance

**Execution:**
- [x] `kjerne/oppgave.ts` -- `sammendrag` i `Utkast` (tom streng i `TOMT_UTKAST`, så Ny er uendret), `utkastFra(oppgave)`, `endretOppgave(oppgave, utkast)` som trimmer og gjør tomme felt til `null` og beholder resten; tester i `tests/kjerne/oppgave.test.ts`
- [x] `kjerne/smarte-lister.ts` -- `fristTekst(frist, nå)` → «Fredag 13. nov» (stor forbokstav, år når annet år), med tester
- [x] `lib/store/index.ts` -- `endreOppgave(id, utkast)`: `false` ved ukjent id, ugyldig utkast eller sperret skriving; `true` uten å skrive når resultatet er likt oppgaven (4.5 sammenligner gammel og ny her for FR-13/FR-62); sjekker resultatet med `oppgaveSkjema.safeParse`; rører ikke `visning.utkast`. Flagget `visning.åpnetFraListe` (ikke lagret) settes når et kort åpner detaljen. Tester i `tests/lib/butikk.test.ts`
- [x] `components/oppgaveskjema.tsx` -- gjør skjemaet kontrollert med props `verdi`, `settVerdi`, `startverdi`, `vedLagre`, `vedLukk`, `tittel` og `medSammendrag`; `gjeldende()`/`endre()`/`forkast()` rører ikke butikken direkte. Ny-innpakningen kobler til `visning.utkast` og `opprettOppgave` som før; Endre-innpakningen bruker lokal tilstand fra `utkastFra(oppgave)` og `endreOppgave`, og rører aldri `visning.utkast`. `likeUtkast(a, b)` i kjernen; `erTomtUtkast` = `likeUtkast(u, TOMT_UTKAST)`. Ny uendret
- [x] `components/oppgavedetalj.tsx` -- `'use client'`, rendres med `key={id}`; tilbakepil (navn «Tilbake»), tittel som `h1` med `tabIndex={-1}` som får fokus når detaljen åpnes, *Endre*, felt som `<dl>`, låsikon; åpner Endre i samme flate. Esc lytter på dokumentet og lukker detaljen bare når Endre og dialogen ikke er åpne (én Esc lukker aldri både Endre og detaljen)
- [x] `components/oppgaver.tsx` + `app/page.tsx` -- `?oppgave=<id>`: under `lg` erstatter detaljen lista, fra `lg` står den i panelet. Ukjent id gir lista og `router.replace("/")` når butikken er klar. Navigasjon: `push` fra lista til detalj, `replace` fra detalj til en annen detalj. Lukking: `router.back()` når `visning.åpnetFraListe` er satt, ellers `router.replace("/")`; fokus tilbake på kortet, eller på skrivefeltet/FAB-en når kortet ikke finnes
- [x] `components/oppgavekort.tsx`, `components/oppgaveliste.tsx` -- strukket lenke på tittelen (`after:absolute after:inset-0`, `scroll={false}`), fokusring på kortet med `has-[a:focus-visible]:`, `aria-current="true"` på lenken til valgt kort. Låsens «Skjult for KI» blir en del av lenkenavnet. Ringen må få `relative z-10` når den blir klikkbar i 2.2
- [x] `tests/e2e/oppgavedetalj.spec.ts` -- alle rader i matrisen på mobil og PC, tastatur (Tab, Enter, Esc) og axe på detalj og Endre

**Acceptance Criteria:**
- Given en endret oppgave, when siden lastes på nytt, then står endringen der og oppgaven i riktig liste
- Given Ny-skjemaet fra 1.6, when det åpnes, then er det uendret (ingen Sammendrag-felt) og alle testene i `tests/e2e/ny-oppgave.spec.ts` er grønne

## Design Notes

Endre er lokal tilstand i detaljen fordi AD-15 bare har `?oppgave=`; nettleserens tilbakeknapp fra Endre, et klikk på et annet kort og Enter i skrivefeltet forkaster derfor endringene uten spørsmål.

Kjent fra 1.6-gjennomgangen og fortsatt utsatt: fristfeltet får ingen `min` (år som 0001 godtas). Åpent for 4.6: endres etikett, prioritet eller sammendrag i Endre mens det står et ubesvart forslag, blir `forslag` stående. Detaljen viser ikke Fullfør/Slett før 2.2/2.4 legger dem til. Fra lista til panelet (PC) er det samme adresse som egen side (mobil), styrt med CSS-brytepunkt som i 1.6.

## Implementation Notes

- `Oppgaveskjema` er nå et kontrollert skjema bak to innpakninger: `NyOppgaveskjema` (`visning.utkast` + `opprettOppgave`, uendret oppførsel) og `EndreOppgaveskjema` (lokal tilstand fra `utkastFra` + `endreOppgave`). Ny-innpakningen lagrer et tomt skjema som `utkast: null`.
- `visning.åpnetFraListe` settes i kortets `onClick` bare når ingen panel står åpent (og ikke ved Ctrl/Meta/Shift/Alt-klikk). Det nullstilles når detaljen lukkes og når Oppgaver avmonteres, så lukking etter en tur innom en annen side ikke går tilbake dit.
- Esc i detaljen ignoreres når hendelsen alt er `defaultPrevented` (skjemaet tok den) eller en `<dialog>` står åpen.
- Fra Ny-panelet (PC) erstatter et kort adressen, så lukking gir lista og ikke Ny igjen.

## Spec Change Log

## Review Triage Log

| # | Kilde | Funn | Verdikt | Evidens / rute |
|---|---|---|---|---|
| 1 | blind+edge | Fristen vises som «–» når `nå` er `null` | false | `AppTilstand` viser skjelett til `nå` er satt, så detaljen rendres aldri uten `nå` |
| 2 | blind+edge | Endre overskriver endringer fra en annen fane | low | AD-3: siste skriving vinner → avvist |
| 3 | blind+edge | Ulagrede endringer i Endre forsvinner når oppgaven slettes i en annen fane | low | Svært sjeldent; oppgaven finnes ikke lenger → avvist |
| 4 | blind | Lagre i Endre kan gi taus `false` fra `safeParse` | false | `sjekkUtkast` dekker tekst og frist; øvrige felt er enum eller trimmet `min(1)`/`null` |
| 5 | blind | Ukjent id blir stående når innlastingen ikke blir `klar` | false | Da vises feilsiden, ikke lista |
| 6 | blind | Ingen lastetilstand for direktelenke på mobil | false | Skjelettet vises til butikken er klar, deretter finnes oppgaven straks |
| 7 | blind | Ventende KI-forslag kan overskrive endringer | low | Notert i Design Notes for 4.6 → avvist her |
| 8 | blind | `erTomtUtkast` brukes bare i tester | low | Alias for `likeUtkast` etter specen → avvist |
| 9 | blind | `sammendrag` i `Utkast` også for Ny | low | Besluttet i specen (tom i Ny) → avvist |
| 10 | gap+blind | At lukking går tilbake i historikken (`router.back()`) er ikke testet | medium | `replace("/")` gir samme sluttilstand i alle tester → patch |
| 11 | gap+blind | At `?ny=oppgave` vinner over `?oppgave=` er ikke testet | low | Billig test → patch |
| 12 | blind | `Oppgavekort` mangler `"use client"` | low | Bruker `onClick` og butikken → patch |
| 13 | blind | Skjøre e2e-selektorer | low | Ingen feil i dag → avvist |
| 14 | blind | Specen mangler i diffen | false | Utelatt med vilje; specen er påstandsfila |
| 15 | edge | Enter i skrivefeltet med detalj åpen gjør `push`, så tilbake åpner gammel detalj | low | Historikken får `?oppgave=` mellom → patch (`replace`) |
| 16 | edge | Ny lagrer `null` når skjemaet er lik et tomt skjema | low | `null` betyr «ingen utkast», samme oppførsel for brukeren → avvist |

## Verification

**Commands:**
- `npm test` -- expected: alle grønne
- `npm run lint`, `npm run typecheck`, `npm run build` -- expected: ingen feil
- `npx playwright test --workers=1` -- expected: alle grønne
