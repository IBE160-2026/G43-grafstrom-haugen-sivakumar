---
title: 'Story 6.5: KI foreslår økter'
type: 'feature'
created: '2026-12-01'
status: 'done'
baseline_commit: 'e95966e487026f28a837a025ac6247591ebaf211'
route: 'dispatch'
story_key: '6-5-ki-foreslår-økter'
review_loop_iteration: 0
context:
  - '{project-root}/docs/stories/epic-6-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** KI-veien fra Epic 4 kan bare foreslå etikett, prioritet og sammendrag. `ønsker.økter` er alltid `false`, serveren sjekker øktene bare for form, og `mottaKiSvar` kaster `svar.økter` (FR-8, FR-13, FR-14, FR-62).

**Approach:** Utløsertabellen i `kjerne/ki-trigger.ts` setter `ønsker.økter` etter reglene i epics.md, i det samme `forslag`-kallet (AD-13). Serveren forkaster økter som bryter FR-49 én og én med `kontrollerØktforslag` fra 6.4. `mottaKiSvar` lagrer de godkjente i `oppgave.forslag.økter`, men forkaster dem hvis fristen er endret siden kallet startet. Ingen UI: forslagene vises og godtas i 6.6.

## Boundaries & Constraints

**Always:**
- **Når økter ønskes** (bare når `kanSendes` og `kanSpørreOmØkter(frist, nå)` er sanne):
  - første lagring med frist
  - frist lagt til på en oppgave uten frist og uten godtatte økter
  - ny tekst eller ny frist når oppgaven har frist og verken godtatte økter eller ubesvarte øktforslag

  Ellers er `økter: false`. Felt følger tabellen fra 4.5 som før.
- **Endret eller fjernet frist** forkaster ubesvarte øktforslag ved lagring, uten melding, og nye hentes ikke. Det gjelder også når teksten endres i samme lagring.
- **Godtatte økter:** en oppgave som har dem, får aldri øktforslag.
- **Ett kall:** én lagring gir høyst ett `forslag`-kall. Ingen nye kall, ruter, samlinger eller skjemaversjon.
- **Kontroll på serveren:** etter `kontrollerModellsvar` kjøres `kontrollerØktforslag` med konteksten fra utdraget:
  - `hendelser`, også nattevakter fra i går med `dato` før `periode.fra`
  - `opptatt` som godtatte økter
  - `oppgave.frist`

  Bare de 5 første gyldige beholdes. Blir svaret tomt, gjelder regelen fra 4.2 (`reserve: tomt`).
- **Mottak:** `mottaKiSvar` gir hver økt fra `svar.økter` en ny id fra butikken (`nyId`) og lagrer dem i `forslag.økter`. Har fristen på oppgaven endret seg siden `kall.utdrag.oppgave.frist`, forkastes øktene, men feltene brukes som før.
- **Reserveløsningen** gir aldri økter (FR-17, `RESERVETABELL`).
- Reglene ligger i `kjerne/` som rene funksjoner. «Nå» og id-er sendes inn.

**Never:**
- Ingen visning eller godtak av øktforslag. KI-boksen, ✦-prikken og *Godta alle* hører til 6.6. `kiBoks` og `visPrikk` teller fortsatt bare feltforslag.
- Ingen `nyTid` (6.9) og ingen merker (6.8).
- Ingen endring i `kjerne/reserve.ts` eller i formen på `utdrag`. Ingen betalte kall.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Ny med frist | ny oppgave, frist om 3 dager | `ønsker: { felt: alle, økter: true }` | N/A |
| Ny uten frist | ny oppgave, frist `null` | `økter: false` | N/A |
| Frist lagt til | frist `null` → dato, ingen godtatte økter | `{ felt: [], økter: true }` | N/A |
| Frist lagt til, godtatte økter | som over, men 1 godtatt økt | ingen kall | N/A |
| Ny tekst, har frist | ingen økter eller forslag | felt og `økter: true` | N/A |
| Ny tekst, ubesvarte øktforslag | 2 øktforslag | felt, `økter: false`, forslagene står | N/A |
| Ny frist, ubesvarte øktforslag | 2 øktforslag, frist endret (også med ny tekst) | øktforslagene fjernes; `økter: false` | N/A |
| Frist fjernet | øktforslag finnes | øktforslagene fjernes, ingen økter ønskes | N/A |
| Frist passert | frist i går, ny tekst | `økter: false` (4.5) | N/A |
| Svar med økter | `okter-gyldig` mot planleggingscase 1 | alle 3 økter i `forslag.økter` med nye id-er | N/A |
| FR-49-brudd | `okter-bryter-fr49` mot case 2 | bare onsdagsøkta forkastet (`etter-nattevakt`) | forkastes stille |
| Frist endret under kallet | svar kommer etter ny frist | øktene forkastes, feltene brukes | N/A |
| Reserve | `tidsavbrudd` på kall med økter | ingen økter, felt etter `RESERVETABELL` | N/A |
| Overlappende forslag | to forslag 14:00–16:00 og 15:00–17:00 samme dag | det andre forkastes (`overlapp-økt`) | forkastes stille |
| Passert forslag | øktforslag i går, `vedlikehold(nå)` | forslaget fjernes, `forslag` blir `null` hvis tomt | N/A |

**Akseptkriteriet med testsettet (epics.md, 3. kriterium):** Kriteriet krever «skriptet fra 4.8 og en ekte nøkkel». Det kan ikke kjøres, fordi 4.8 ikke lager noe skript (beslutning 1A) og faglærer har sagt nei til betalte kall (2026-11-30). Det erstattes av Vitest:
- begge mock-svarene kjøres mot sin planleggingscase gjennom serverkontrollen
- alle fem casene kjøres gjennom kontrollen med eksempeløktene fra README

At KI-forslagene ikke er målt, dokumenteres som begrensning. Dette følger beslutningen som allerede er tatt.

**Beslutninger (Sabrina 2026-12-01):**
1. **Fristendring under kallet → A:** `mottaKiSvar` sammenligner `oppgave.frist` med `kall.utdrag.oppgave.frist`. Er de ulike, forkastes øktene, men feltene brukes. Ingen ny skjemaversjon.
2. **«Nå» i serverkontrollen → A:** `utdrag.nå`, ikke serverklokka. Samme «nå» som i kjernen, og `page.clock` virker i e2e.
3. **Overlapp mellom forslagene → A:** forslag som beholdes, regnes som opptatt for de neste i samme svar, så overlapp gir `overlapp-økt`. Lukker punktet fra 4.2.
4. **Passerte øktforslag → A:** en ren kjernefunksjon fjerner øktforslag som har startet, og `vedlikehold(nå)` kaller den ved oppstart og hver time.
5. **Lengde:** specen beholdes samlet (ca. 3 400 tokens), fordi utløsere, kontroll og mottak hører til samme kall.

</frozen-after-approval>

## Code Map

- `kjerne/ki-trigger.ts` -- `TABELL` (alle `økter: false`, :29), `endringer`, `ønskerVedLagring` (:60–72), `kanSpørreOmØkter` (:40), `mottaKiSvar(dokument, oppgaveId, id, kall, svar)` og `nyeFeltforslag` (4.7). Regelen for økter avhenger av tilstand, ikke bare av endringstype. Tabellen for felt beholdes.
- `kjerne/okter.ts` -- `kontrollerØktforslag(forslag, { hendelser, godtatteØkter, frist, nå })` (:130) og `sjekkØktforslag` (:79). `MAKS_ØKTER`. Sjekker ikke overlapp mellom forslagene. Det legges til etter beslutning 3: beholdte forslag regnes som opptatt.
- `kjerne/ki-kontroll.ts` -- `kontrollerModellsvar` (:48). Sjekker øktene bare for form, gir `reserve: tomt` når ingenting gjenstår, og `passerForespørsel`. Her kobles FR-49-kontrollen inn.
- `kjerne/ki-kontrakt.ts` -- `utdragSkjema` med `oppgave.frist`, `nå` (`YYYY-MM-DDTHH:mm`), `periode`, `hendelser` og `opptatt`. `kiSvarSkjema.økter` er uten id. Ikke endre.
- `kjerne/utdrag.ts` -- `lagUtdrag` tar med hendelser (også nattevakt fra i går) og godtatte økter når `kall.økter` er sann. Ikke endre.
- `kjerne/skjema.ts` -- `forslag.økter: ØktForslag[]` (`{ id, dato, start, slutt }`), `ventendeKall { id, type }`. Ikke endre.
- `lib/store/index.ts` -- `sendKall` (:335) kaller `mottaKiSvar(..., forespørsel, svar)`. `opprettOppgave` (:482) og `endreOppgave` (:592) bruker `ønskerVedLagring` og `crypto.randomUUID()`. `vedlikehold` (:685) kaller bare `ryddArkiv`. Øktforslagene fjernes ved fristendring i `endreOppgave`.
- `app/api/ki/route.ts` -- `kontrollerModellsvar(forespørsel.data, resultat.svar)` (:76). Ingen endring hvis kontrollen ligger i `ki-kontroll.ts`.
- `server/mock.ts` -- `MOCKVALG` mangler `okter-gyldig` og `okter-bryter-fr49`. Legg dem til for rutetesten.
- `tests/ki-testsett/planleggingscaser.json`, `mock/okter-*.json`, `README.md` -- testdata. Mock-svarene hører til case 1 og 2.
- `tests/kjerne/ki-trigger.test.ts`, `ki-kontroll.test.ts`, `okter.test.ts`, `tests/lib/butikk.test.ts`, `tests/server/ki-rute.test.ts` -- utvides.

## Tasks & Acceptance

**Execution:**
- [x] `kjerne/ki-trigger.ts` -- regelen for økter etter tilstand. Funksjon som fjerner ubesvarte øktforslag ved fristendring, og en som fjerner passerte øktforslag. `mottaKiSvar` med `nyId` og fristsjekk (beslutning 1).
- [x] `kjerne/ki-kontroll.ts` + `kjerne/okter.ts` -- FR-49-kontrollen mot utdraget, med `utdrag.nå` (beslutning 2). Overlapp mellom forslagene gir `overlapp-økt` (beslutning 3).
- [x] `lib/store/index.ts` -- send `crypto.randomUUID` som `nyId`. Fjern øktforslag ved fristendring i `endreOppgave`. `vedlikehold` kaller funksjonen for passerte øktforslag (beslutning 4).
- [x] `server/mock.ts` -- `okter-gyldig` og `okter-bryter-fr49` i `MOCKVALG`.
- [x] `tests/kjerne/ki-trigger.test.ts` -- hver rad i matrisen som gjelder utløsere, også tekst og frist endret i samme lagring, og passert frist (utsatt fra 4.5).
- [x] `tests/kjerne/ki-kontroll.test.ts` -- planleggingscasene og mock-svarene gjennom kontrollen, overlapp mellom forslagene og nattevakt fra i går.
- [x] `tests/lib/butikk.test.ts`, `tests/server/ki-rute.test.ts` -- mottak med id-er, frist endret under kallet, reserve uten økter, `vedlikehold` fjerner passerte øktforslag, og ruta med de to nye mockvalgene.
- [x] `docs/stories/deferred-work.md` -- marker punktene fra 4.1, 4.2, 4.3, 4.5 (to), 4.8 og 5.3 som løst eller avklart.

**Acceptance Criteria:**
- Given en oppgave lagres, when utløserreglene gjelder, then har forespørselen `ønsker.økter` etter matrisen, og én lagring gir høyst ett kall.
- Given et modellsvar med økter, when serveren kontrollerer det, then er hver økt som bryter FR-49, forkastet for seg, og høyst 5 er igjen.
- Given et svar med økter, when fristen er endret siden kallet startet, then lagres ingen øktforslag, men feltforslagene brukes.
- Given et svar av typen `reserve`, when det tas imot, then får oppgaven ingen øktforslag.
- Given `npm test`, `npm run lint`, `npm run typecheck` og `npx playwright test`, when de kjøres, then går de uten feil.

### Review Findings

Kodegjennomgang 2026-12-01 av Stine (`bmad-code-review` av `15b0d6f` med Blind Hunter, Edge Case Hunter, Verification Gap og Acceptance Auditor).
- **Akseptkriteriene:** oppfylt. Acceptance Auditor fant ingen blokkerende avvik: utløserne, serverkontrollen med `utdrag.nå`, overlapp mellom forslagene, mottaket med `nyId` og fristsjekk, opprydding og mockvalgene stemmer. Ingen UI, `kiBoks` og `visPrikk` er uendret, og `reserve.ts`, `utdrag` og skjemaversjonen er urørt.
- **Tester på `main`:** `npm test` 1145/1145, lint og typesjekk uten feil. E2e for `ki-trigger`, `ki-forslag`, `reserve` og `lagring` ga 61 grønne.
- **Verification Gap:** fant ingen hull i testene. Hver endring i oppførsel har en test som feiler om den brytes.
- **Etter rettingene:** `npm test` 1146/1146, lint og typesjekk uten feil, e2e for `ki-trigger`, `ki-forslag`, `reserve` og `ki-rute` 47 grønne og 2 hoppet over. 6.5 er godkjent.

- [x] [Review][Patch] **Økter etter `periode.til` slipper gjennom serverkontrollen uten sjekk mot kalenderen** [kjerne/ki-kontroll.ts:45-56] — `innenforGrensene` bruker bare `frist` som øvre grense, mens `lagUtdrag` bare sender hendelser og opptatt tid for 14 dager (`periode.til` = i dag + 13). Er fristen lenger unna, kan modellen foreslå en økt etter `periode.til` som overlapper en hendelse eller økt serveren aldri fikk, og den lagres som forslag. Prompten sier allerede at økter skal ligge «i perioden» (`server/systemprompt.ts:31`). Rett slik: forkast økter med dato etter `utdrag.periode.til` (og alle når `periode` mangler) før `kontrollerØktforslag`, og legg til en test med frist om 20 dager og en økt på dag 15. Funnet av tre lag (B, E, V). **Rettet av Stine 2026-12-01:** `innenforGrensene` forkaster økter etter `periode.til` når perioden finnes. Uten periode (fristen passert) gjelder fristen som før. Ny test «økt etter periode.til forkastes selv om den er før fristen». Uten filteret blir den rød.
- [x] [Review][Patch] **Testtittelen i butikken lover mer enn testen sjekker** [tests/lib/butikk.test.ts:1809] — «endret frist forkaster ubesvarte øktforslag uten nytt kall, også med ny tekst» fjerner fristen sammen med ny tekst, men endrer aldri fristen til en ny dato sammen med ny tekst. Kombinasjonen er dekket i `ki-trigger.test.ts`. Rett slik: legg til tilfellet med ny dato og ny tekst, eller endre tittelen. **Rettet av Stine 2026-12-01:** tilfellet med ny dato og ny tekst er lagt til (forslagene fjernes, ett kall med `økter: false`).
- [x] [Review][Defer] **`nyTid` på en oppgave uten frist blir alltid `reserve: tomt`** [kjerne/ki-kontroll.ts:50] — deferred: `nyTid` bygges i 6.9. Implementation Notes sier det, men punktet for 6.9 i `deferred-work.md` sier bare at kontrollen gjelder `nyTid`, ikke at oppgaver uten frist da ikke kan få ny tid. Manuelle økter er lov på oppgaver uten frist.
- [x] [Review][Defer] **AD-14 viser de gamle verdiene for `x-ki-mock`** [docs/epics.md:146, docs/stories/epic-4-context.md:42] — deferred: `MOCKVALG` har nå også `okter-gyldig` og `okter-bryter-fr49`. Retting endrer andre planleggingsdokumenter, og 6.6 bør vite om valgene når e2e skrives.

**Avvist:**
- Ingen kalender i utdraget gir tom kalender i kontrollen (B, E) — low: `lagUtdrag` sender alltid `hendelser` og `opptatt` når økter ønskes, og kontrakten avviser dem ellers. Bare en klient som sender feil skader seg selv. Retting krever en ny vakt.
- Svaret kommer etter at et forslag har startet, og passerte forslag står til neste `vedlikehold` (B, E) — allerede utsatt til 6.6 (triage #4).
- Forslag for ulike oppgaver kan overlappe hverandre (E) — allerede utsatt (triage #5).
- En hendelse lagt til under kallet sjekkes ikke ved mottak (E) — allerede utsatt (triage #3).
- Gamle øktforslag står når oppgaven har fått en økt, og et `reserve`-svar fjerner ikke eksisterende forslag (B, A) — samme tilstand som triage #2 (utsatt til 6.6). Matrisen sier at forslagene står ved ny tekst, så akseptkriteriet om `reserve` gjelder nye forslag.
- Fristen endret og så tilbake (A→B→A) under kallet (B) — false: svaret er laget for frist A, og utdraget og perioden er de samme som da kallet startet. Forslagene gjelder fortsatt.
- `fraLokaltTidspunkt` mangler inndatasjekk og tester for sommertid (B) — low: `utdragSkjema` sjekker formatet på `nå` før kontrollen, og testene i `tid.test.ts:62` dekker vanlige tidspunkt. Avviket ved sommertid er nevnt i kommentaren.
- `fulltDokument()` har både godtatt økt og øktforslag på samme oppgave (B) — low: fiksturen virker, og `lagring.spec.ts` låser klokka med en kommentar.
- Lange kommentarlinjer i `mottaKiSvar` og `nyeØktforslag` (B) — false: ingen navngitt skade.
- Sjekken av økt lagt til under kallet står ikke i den frosne specen (A) — retting betyr å endre specen. Den kom fra triage #1 og følger regelen «godtatte økter → aldri øktforslag».
- Manuelle økter regnes som godtatte (A) — false: epics.md og datamodellen bruker «godtatte økter» om hele samlingen `økter`.
- `etter-nattevakt` sjekkes ikke gjennom serverveien (A) — allerede avvist (triage #10): `okter.test.ts` sjekker årsaken.

## Implementation Notes

- `mottaKiSvar(dokument, oppgaveId, id, kall, svar, nyId)`: `kall` har typen `SendtKall` (`Kall` + `utdrag.oppgave.frist`), og en `Forespørsel` passer. Nye øktforslag erstatter de gamle bare når svaret faktisk har økter; ellers står eksisterende øktforslag (de finnes ikke når økter ble ønsket, etter utløserregelen).
- Utløserregelen for økter ligger i `ønskerØkter` i `kjerne/ki-trigger.ts`: `kanSpørreOmØkter`, ingen godtatte økter på oppgaven, og ingen ubesvarte øktforslag før lagringen (på `gammel`). `TABELL` har `økter: true` på alle rader, og tilstanden avgjør resten.
- Nye rene funksjoner: `utenØktforslagVedFristendring(gammel, ny)` (brukes i `endreOppgave`) og `utenPasserteØktforslag(dokument, nå)` (brukes i `vedlikehold`). Et forslag som starter akkurat ved «nå», står, som `fortid` i FR-49.
- Serverkontrollen gjelder også `nyTid` (konteksten er den samme). Uten frist i utdraget beholdes ingen økter. «Nå» tolkes med `fraLokaltTidspunkt` (ny i `kjerne/tid.ts`).
- Testsettet har seks planleggingscaser, ikke fem; alle seks kjøres gjennom kontrollen.
- E2e: `ki-trigger.spec.ts` endret, fordi frist lagt til nå gir ett kall `{ felt: [], økter: true }`. Testen har fast «nå» med `page.clock.setFixedTime`.

## Spec Change Log

## Review Triage Log

Gjennomgang 2026-12-01, tre lag: Blind Hunter (B), Edge Case Hunter (E) og Verification Gap (V).

| # | Funn | Vurdering | Begrunnelse | Rute |
|---|------|-----------|-------------|------|
| 1 | E1, E7, B4: hvis en økt legges til på oppgaven mens et kall med økter pågår, lagrer `mottaKiSvar` likevel øktforslagene | medium | `nyeØktforslag` sjekker bare fristen, ikke `dokument.økter`. Det bryter regelen «godtatte økter → aldri øktforslag» | patch |
| 2 | E5: `leggTilØkt` på en oppgave med ubesvarte øktforslag lar forslagene stå | maybe-false | Regelen gjelder *nye* forslag. Om forslag som står, skal fjernes når en økt godtas, avgjøres i 6.6, der godtak av ett forslag ikke må fjerne de andre | defer |
| 3 | E2, B5: en hendelse eller en annen økt lagt til mens kallet pågår, sjekkes ikke ved mottak | medium (uverifisert) | Utdraget ble tatt da kallet startet. Epic-6-konteksten sier at kollisjon sjekkes på nytt ved godtak i 6.6, men det står ikke som et åpent punkt | defer |
| 4 | E3, B10: svaret kommer sent og forslag har startet, eller passerte forslag står til neste time | low | `vedlikehold` kjører ved oppstart og hver time. Visningen i 6.6 må skjule eller sjekke passerte forslag på nytt. Å rette det her krever en ny parameter på `mottaKiSvar` | defer |
| 5 | E4: ubesvarte øktforslag på andre oppgaver regnes ikke som opptatt | low | `opptatt` har bare godtatte økter (AD-12, 4.1). To oppgaver kan få forslag i samme tidsrom, og det fanges ved godtak i 6.6 | defer |
| 6 | E6: `fraLokaltTidspunkt` gir feil år for årene 0000–0099 | false | `utdrag.nå` kommer fra klientens klokke, som ikke kan stå på år 0–99. Ikke mulig i praksis | avvist |
| 7 | B1, V: specen sier `in-review`, sprint-status sier `in-progress` | false | Steg 5 setter sprint-status til `review`. Statusene skal ikke være like ennå | avvist |
| 8 | B2: brødteksten sier «fem casene», men testsettet har seks | false | Alle seks er testet, og det står i Implementation Notes. Rettelsen ville vært å endre den frosne specen | avvist |
| 9 | B3: FR-49-kontrollen gjelder også `nyTid`, selv om specen sier «Ingen nyTid» | low | Specen sier at kontrollen kjøres etter `kontrollerModellsvar`, uten unntak. «Ingen nyTid» betyr at funksjonen ikke bygges. Ingen klient sender `nyTid` ennå, men 6.9 må vite at kontrollen allerede gjelder | defer |
| 10 | B6: testene sjekker ikke årsaken `etter-nattevakt` | false | `tests/kjerne/okter.test.ts` (6.4) sjekker `{ forslag: onsdag, årsak: "etter-nattevakt" }` for den samme mocken | avvist |
| 11 | B7: `fraLokaltTidspunkt` har ingen egne enhetstester | low | Den er ny og eksportert. En test som regner tilbake og fram igjen, er en direkte rettelse | patch |
| 12 | B8: ingen e2e lagrer øktforslag gjennom ruta | false | Ruta er testet med begge mockvalgene i `ki-rute.test.ts`, og lagringen er testet i butikken. Akseptkriteriene krever ikke e2e for dette, og det finnes ingen UI før 6.6 | avvist |
| 13 | B9: delene om `nyTid` i punktene fra 4.1 og 4.3 ser lukket ut | low | Teksten sier «`nyTid` hører til 6.9», men punktet er fortsatt åpent | defer (nytt punkt for 6.9) |
| 14 | B11: på butikknivå mangler «frist lagt til med godtatt økt» og «passert frist», og «høyst 5» sjekker ikke `for-mange` | false | Kjernetestene i `ki-trigger.test.ts` dekker radene, og `okter.test.ts` (6.4) sjekker `for-mange` | avvist |
| 15 | V (annet): mock-svarene har faste datoer i november 2026, så alle forkastes i appen med ekte klokke | low | Bare relevant for e2e i 6.6, som må låse klokka og bruke kalenderen fra casen | defer |

## Design Notes

**Hvorfor ingen UI:** Før 6.6 ligger øktforslagene bare i dokumentet. Eksport viser dem, men ingen liste gjør det. Dermed er 6.5 ren datalogikk med Vitest, og 6.6 kan bygge raden «✦ Foreslåtte økter» på data som allerede er kontrollert.

**Utsatte punkter som avklares:**
- 4.1: nattevakt fra i går. Hendelsen er med i kontrollens kontekst.
- 4.3: periode mangler. `kanSpørreOmØkter` hindrer kallet, og FR-49 avviser datoer etter fristen.
- 4.2: overlapp mellom forslagene (beslutning 3).
- 4.5: `mottaKiSvar` og `kanSpørreOmØkter`.
- 4.8: akseptkriteriet (se Intent).
- 5.3: FR-49 i konteksten, som står i `epic-6-context.md`.

## Verification

**Commands:**
- `npm run typecheck && npm run lint && npm test` -- alt grønt
- `npx playwright test tests/e2e/ki-trigger.spec.ts tests/e2e/ki-forslag.spec.ts tests/e2e/reserve.spec.ts` -- grønt (ingen ny UI, men samme kall)
