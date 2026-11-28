---
title: 'Story 2.3: Arkiv med nedtelling'
type: 'feature'
created: '2026-11-29'
status: 'done'
baseline_commit: '50d17ee89e0aee192e9117725e26d8ae4dff086b'
route: 'dispatch'
story_key: '2-3-arkiv-med-nedtelling'
review_loop_iteration: 0
context:
  - '{project-root}/docs/stories/epic-2-context.md'
  - '{project-root}/docs/stories/spec-2-2-huke-av-en-oppgave-og-angre.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Avhukede oppgaver forsvinner fra lista, men `/arkiv` viser bare «Fullførte oppgaver kommer snart.». Studenten kan ikke se dem, hente dem tilbake etter snackbaren, eller stole på at de slettes etter 7 dager.

**Approach:** Ren arkivregel i `kjerne/arkiv.ts` som både teller ned og rydder (samme funksjon), kommandoen `vedlikehold(nå)` ved oppstart og hver time, og Arkiv-siden med rader, nedtelling og en «…»-meny med *Gjenopprett*.

## Boundaries & Constraints

**Always:** FR-29–32, AD-1, AD-4 (sletting tar øktene med `oppgaveId` samtidig; gjenoppretting endrer aldri øktene), AD-5 (7 × 24 timer fra `fullført`, regnet av én kjernefunksjon; `vedlikehold` ved oppstart og hver time; Playwright bare med `page.clock`) og UX-DR16. Nedtellingen: N = antall påbegynte døgn igjen (avrundet opp), klemt til 1–7, og medgått tid regnes som minst 0 (`fullført` kan ligge litt foran `nå`, som bare oppdateres hvert minutt); N ≥ 2 gir «Slettes om N dager» i `text-muted`, N = 1 gir «Slettes i morgen» i `warn`. Oppgaver som er utløpt, men ikke ryddet ennå, vises ikke. Rekkefølge: sist fullført øverst. Raden (`archive-row`): fylt ring (dekor), tittel med strek over, nedtellingen, og «…»-menyknapp til høyre med navnet «Mer for <oppgavetekst>». Menyen følger menyknapp-mønsteret (`aria-haspopup="menu"`, `aria-expanded`, `role="menu"`/`menuitem`, piltaster, Esc lukker og gir fokus tilbake). *Gjenopprett* bruker `gjenopprett(id)` fra 2.2 og annonseres «Gjenopprettet» i en live-region (`role="status"`); fokus går til neste rads menyknapp, ellers forrige, ellers overskriften (`h1` med `tabIndex={-1}`). Menyen: Enter, Space og ↓ åpner og fokuserer første valg; ↑/↓, Home/End flytter; Esc lukker og gir fokus til knappen; Tab og klikk utenfor lukker. Tomt arkiv: «Ingen fullførte oppgaver ennå – hold på! 💪». Forklaringen og overskriften står i glødsonen i `text-on-glow`; lista ligger på `bg-surface-base`, så `warn` aldri står på gløden.

**Forklaringstekst (besluttet av Abhira 2026-11-29):** «Fullførte oppgaver ligger her i 7 dager. Så slettes de automatisk.» — legges ordrett i EXPERIENCE.md under Tilstander → Arkiv.

**Never:** Ingen *Slett nå* i menyen (2.4 — ingen døde knapper), ingen detalj fra Arkiv, ingen søk (2.6), ingen økter i UI (6.x), ingen forkasting av øktforslag i `vedlikehold` (6.6).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Rett etter avhuking | `fullført` = nå | «Slettes om 7 dager» | N/A |
| Midt i | `fullført` = nå − 3 døgn − 1 t | «Slettes om 4 dager» | N/A |
| Siste døgn | `fullført` = nå − 6 døgn − 1 min | «Slettes i morgen» i `warn` | N/A |
| Grensen | `fullført` = nå − 7 × 24 t | `ryddArkiv` sletter oppgaven og øktene dens; vises ikke | N/A |
| Like før | `fullført` = nå − 7 × 24 t + 1 ms | Ikke slettet; «Slettes i morgen» | N/A |
| Sommertid | `fullført` 2026-10-24 12:00 lokal (10:00Z), nå 2026-10-31 11:59 lokal (10:59Z) | Utløpt og slettes (7 døgn + 59 min i ms), selv om kalenderen sier 1 min igjen | N/A |
| Klokke foran | `fullført` = nå + 30 s (gammel `nå` eller annen fane) | «Slettes om 7 dager», aldri 8 | N/A |
| Fullført på nytt | Gjenopprettet og fullført igjen | Tiden regnes fra siste `fullført` | N/A |
| Gjenopprett | «…» → *Gjenopprett* | `fullført: null`, oppgaven i smart liste etter frist, raden borte, fokus som i Boundaries | N/A |
| Tomt | Ingen fullførte | Tomteksten, ingen liste | N/A |
| Hver time | Appen står åpen, `page.clock` 1 t frem forbi grensen | Oppgaven slettes uten omlasting | N/A |
| Sperret skriving | `skrivingSperret` | `vedlikehold` og *Gjenopprett* endrer ingenting | Banneret forklarer |

</frozen-after-approval>

## Code Map

- `lib/store/index.ts` -- `gjenopprett(id)` (2.2, lukker snackbaren for samme oppgave), `redigerbart()`; legg `vedlikehold(nå)` her
- `lib/klokke.ts` -- `startKlokke(settNå)` (hvert minutt og ved synlighet); legg til en timetakt for `vedlikehold`, kun `setInterval`/`setTimeout`
- `components/app-tilstand.tsx` -- kaller `lastInn()`, `startKlokke`, `lyttEtterEndringer`; kjør `vedlikehold` etter `lastInn` og start timetakten her
- `app/arkiv/page.tsx` -- plassholder; blir serverside med `metadata` og en klientkomponent
- `components/oppgaveliste.tsx`, `components/oppgavekort.tsx` -- mønster for liste på `bg-surface-base`, ring og strukket lenke (arkivraden har ingen lenke)
- `components/fokus.ts` -- `fokuser`, `fokuserKort`; gjenbruk for fokus etter *Gjenopprett*
- `kjerne/smarte-lister.ts`, `kjerne/tid.ts` -- mønster for rene tidsregler og tester med fast «nå»
- `tests/e2e/avhuking.spec.ts` -- hjelpere for `page.clock`, `sperrSkriving` og å legge inn dokument

## Tasks & Acceptance

**Execution:**
- [x] `kjerne/arkiv.ts` -- `SLETTES_ETTER_MS`, `dagerIgjen(fullført: string, nå: Date): number` (1–7), `erUtløpt(oppgave, nå)`, `arkivet(oppgaver, nå)` (fullførte, ikke utløpte, sist fullført først, `id` ved likhet), `slettesTekst(dager)` og `ryddArkiv(dokument, nå)` (gir samme objekt når ingenting er utløpt). Felles `utenOppgaver(dokument, ids)` i kjernen fjerner oppgaver og øktene deres (AD-4), så `slettOppgave` i 2.4 kan bruke samme regel. Tester i `tests/kjerne/arkiv.test.ts` for alle tidsrader i matrisen
- [x] `lib/store/index.ts` -- `vedlikehold(nå)` via `redigerbart()` som bare setter dokumentet når `ryddArkiv` endret noe; tester i `tests/lib/butikk.test.ts`
- [x] `lib/klokke.ts`, `components/app-tilstand.tsx` -- `startVedlikehold(kjør)` i `lib/klokke.ts` gir `new Date()` til `kjør` straks, hver time og ved `visibilitychange` → synlig, og returnerer stoppfunksjon; kalles etter `lastInn()` (dobbelt kjøring under StrictMode er ufarlig). Test i `tests/lib/klokke.test.ts`
- [x] `components/meny.tsx` -- gjenbrukbar menyknapp + meny etter mønsteret i Boundaries (brukes av 2.4 og 6.2)
- [x] `components/arkivliste.tsx`, `components/arkivrad.tsx` -- rader, nedtelling, `Meny` med *Gjenopprett*, «Gjenopprettet» i live-region, fokus etter gjenoppretting, tomtilstand
- [x] `app/arkiv/page.tsx` -- overskrift, forklaringstekst og `<Arkivliste />`
- [x] `docs/ux-designs/.../EXPERIENCE.md` -- forklaringsteksten ordrett i Tilstander → Arkiv
- [x] `tests/e2e/arkiv.spec.ts` -- `page.clock.install()` før `goto`, tid fram med `runFor`/`fastForward`; Flyt 5 (avhuk → Arkiv → «Slettes om 7 dager» → *Gjenopprett* → tilbake i riktig liste), «Slettes i morgen» i `warn`, timetakt sletter, meny med tastatur (Enter, piltaster, Esc), tomt arkiv, axe i lys og mørk modus

**Acceptance Criteria:**
- Given `kjerne/arkiv.ts`, when man søker etter `Date.now`, `new Date()` uten argument og `window`, then finnes ingen av dem
- Given en oppgave med økter, when `ryddArkiv` sletter den, then er alle økter med samme `oppgaveId` borte, og andre økter står igjen

## Design Notes

«Slettes om N dager» og `ryddArkiv` bruker samme `dagerIgjen`/`erUtløpt`, så teksten og slettingen aldri er uenige. Mellom to timetakter skjules utløpte oppgaver av `arkivet`, så raden aldri viser «Slettes om 0 dager». Menyen har ett valg til *Slett nå* kommer i 2.4.

## Implementation Notes

- `utenOppgaver(dokument, ids)` ligger i `kjerne/oppgave.ts` og gir samme objekt når ingen av id-ene finnes. Forklaringen og tomteksten er konstantene `ARKIV_FORKLARING` og `TOMT_ARKIV` i `kjerne/arkiv.ts`; en Vitest sjekker at begge står ordrett i EXPERIENCE.md, og en annen at `kjerne/arkiv.ts` ikke inneholder `Date.now`, `new Date()` eller `window`.
- `Meny` (`components/meny.tsx`) tar `navn`, `valg: { tekst, vedValg }[]` og `knappData`. Ved valg lukkes menyen og fokus går til knappen før `vedValg` kjører, så valget kan flytte fokus videre (og fokus blir stående på knappen når valget ikke gjør noe, f.eks. ved sperret skriving).
- Arkivlista kaller `gjenopprett` i `flushSync`, så raden er borte før fokus flyttes. Menyknappene finnes med `button[data-arkiv-meny]`, overskriften med `[data-arkiv-overskrift]`. Live-regionen tømmes og settes igjen etter 50 ms, så «Gjenopprettet» annonseres også to ganger på rad.
- I e2e ligger «like før grensen» 1 min før grensen, fordi klokka går litt før appen starter; 1 ms-grensen er dekket i Vitest.
- `tests/e2e/innstillinger.spec.ts` (prosjektlista): fiksturen har en oppgave fullført 2. nov og gikk på ekte tid, så `vedlikehold` slettet den ved oppstart. Testen låser nå klokka til 4. nov med `page.clock.install`.

## Spec Change Log

## Review Triage Log

| # | Kilde | Funn | Verdikt | Evidens / rute |
|---|---|---|---|---|
| 1 | gap+blind | At «Gjenopprettet» annonseres på nytt ved to gjenopprettinger på rad er ikke testet | medium | Uten tømmingen blir andre gjenoppretting stille, og testene er grønne → patch (test) |
| 2 | edge+blind | `vedValg` kjører før menyen er lukket, i strid med doc-kommentaren | medium | `Arkivliste` skjuler det med egen `flushSync`; 2.4/6.2 får ikke garantien → patch |
| 3 | blind | `Meny` lukkes ikke ved `focusout` | low | Programmatisk fokus eller skjermleser lar `aria-expanded="true"` stå → patch |
| 4 | blind | «Siste døgn» avgjøres to steder ulikt | low | Like i dag pga. klemming, men kan gli fra hverandre → patch (`erSisteDøgn`) |
| 5 | blind | «sperret skriving»-testen sjekker ikke at utløpt rad er skjult | low | Direkte tillegg → patch |
| 6 | blind | Menyens tastaturtester er trivielle med ett valg | low | Får mening når *Slett nå* kommer i 2.4 → defer |
| 7 | edge | Fokus faller til `body` når en rad utløper mens menyen har fokus | low | Krever utløp i samme øyeblikk → avvist |
| 8 | edge | `fullført` dager foran `nå` utsetter slettingen | low | Alle faner på samme maskin har samme klokke → avvist |
| 9 | blind | «Slettes i morgen» med under 24 t igjen kan bety sletting i dag | low | Påbegynte døgn er besluttet i specen; AK sier «Slettes i morgen» siste dag → avvist |
| 10 | blind | Live-regionen sier ikke hvilken oppgave og tømmes ikke | low | EXPERIENCE.md spesifiserer ikke mer → avvist |
| 11 | blind | Gjenoppretting med sperret skriving gir ingen egen melding | low | Banneret forklarer → avvist |
| 12 | blind | Typekonverteringer (`as`, `!`) i stedet for strammere returtype | low | Kosmetisk → avvist |
| 13 | blind | Ryddingen kjører i hver fane og ikke etter `lastPåNytt` | low | AD-3: siste skriving vinner, samme sletting → avvist |
| 14 | blind | EXPERIENCE.md endret for å matche koden | false | Teksten ble besluttet av Abhira 2026-11-29 og står i specen |
| 15 | blind | Specen mangler i diffen | false | Utelatt med vilje; specen er påstandsfila |

## Verification

**Commands:**
- `npm test` -- expected: alle grønne
- `npm run lint`, `npm run typecheck`, `npm run build` -- expected: ingen feil
- `npx playwright test --workers=1` -- expected: alle grønne (lukk Chrome først; trenger 4–5 GB ledig minne)
