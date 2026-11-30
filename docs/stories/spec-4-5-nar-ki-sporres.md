---
title: 'Story 4.5: Når KI spørres'
type: 'feature'
created: '2026-11-29'
status: 'done'
baseline_commit: 'fcea178958cc7167f56f45d1ec3f9c057d76ec3d'
route: 'dispatch'
story_key: '4-5-når-ki-spørres'
review_loop_iteration: 1
context:
  - '{project-root}/docs/stories/epic-4-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Klienten (4.4) kan spørre KI, men ingenting avgjør *når* den skal gjøre det, eller hva som skjer med et svar som kommer for sent. Uten én regel kan appen spørre ved oppstart eller import, sende flere kall for én lagring, eller skrive et gammelt svar over nyere data (AD-13).

**Approach:** Lag `kjerne/ki-trigger.ts` med én ren tabell som gir `ønsker` for en lagring (eller ingen kall), og en ren `mottaKiSvar` som avgjør om et svar skal brukes. Butikken starter kallet fra `opprettOppgave` og `endreOppgave`, lagrer `ventendeKall` og leverer svaret til `mottaKiSvar`. `ventendeKall` settes til `null` ved oppstart.

## Boundaries & Constraints

**Always:**
- Tabellen i `kjerne/ki-trigger.ts` er eneste sted som avgjør `ønsker` (AD-13). Ny oppgave, eller endret `tekst` (trimmet), gir `felt: ["etikett","prioritet","sammendrag"]` (FR-8, FR-13). Bare endret frist gir ingen feltforslag (FR-62, første rad). Andre endringer (etikett, prioritet, prosjekt, notater, sammendrag, 🔒) gir ikke kall. `ønsker.økter` er alltid `false` i 4.5, men raden finnes som eget felt i tabellen, så Epic 6 bare fyller den.
- Ingen kall når `kiErPå` eller `kanSendes` er usann (FR-19, FR-38), når oppgaven er fullført, eller når `lagUtdrag` gir `null`. Bruk `kiErPå`/`kanSendes` fra `kjerne/samtykke.ts`, aldri egen logikk (AD-12).
- Kall startes bare i `opprettOppgave` og `endreOppgave`, etter at lagringen er gjort, aldri ved oppstart, `lastPåNytt`, import eller visning. Én lagring gir høyst ett kall, og lagringen venter aldri på svaret (FR-2).
- Kommandoen lagrer `ventendeKall = { id: crypto.randomUUID(), type: "forslag" }` i samme `set` som oppgaven. Et nytt kall erstatter det gamle.
- `mottaKiSvar(dokument, oppgaveId, id, svar)` i kjernen forkaster uten melding (gir samme dokument) når oppgaven er borte eller `ventendeKall?.id !== id`. Er id-en riktig men `kanSendes` usann, brukes ikke svaret, men `ventendeKall` settes til `null` (beslutning 3). Ellers settes `ventendeKall` til `null`. Ved `ok` lagres `forslag.felt` med `kilde: "ki"` for feltene som har verdi (eksisterende `forslag.økter` beholdes). Ved `reserve` endres bare `ventendeKall`.
- `ventendeKall` settes til `null` for alle oppgaver når `lastInn` leser et dokument (AD-13). `lastPåNytt` endrer det ikke, siden kallet kan tilhøre en annen fane.
- Butikken får `spørKi` som valgfri avhengighet i `lagButikk` (standard: `spørKi` fra `lib/ki/klient`), så testene kan bytte den ut.

**Beslutninger (Sabrina, 2026-11-29):**
- **Økter og `nyTid` når fristen er passert → A: de spørres aldri.** `kanSpørreOmØkter(frist, nå)` i `kjerne/ki-trigger.ts` er sann bare når fristen finnes og er i dag eller senere (lokal dato fra `nå`). Tabellen setter `ønsker.økter` til `false`, og `nyTid` startes ikke, når den er usann. Et kall som da ikke ønsker noen felt, sendes ikke. Feltforslag påvirkes ikke. Begrunnelse: når fristen er passert, gir `lagUtdrag` ingen `periode` og tomme `hendelser`/`opptatt`. Modellen har da ingen dager å legge økter i, så kallet ville koste uten å gi noe (NFR-12). Kontrollen i FR-49 (`etter-frist`) står igjen som ekstra sikring, og prompten trenger ingen ny linje (funnet fra 4.3 lukkes). Regelen bygges og testes i 4.5, men brukes først når 6.5/6.9 fyller økt-radene. Om «Foreslå ny tid» skjules eller gir «KI svarte ikke …», avgjøres i 6.9.
- **Beslutning 3 (gjennomgang 1) → A: `ventendeKall` nullstilles når svaret forkastes fordi `kanSendes` er usann.** Svaret brukes ikke. Begrunnelse: ellers peker `ventendeKall` på et kall som er ferdig. Slås 🔒 av igjen uten ny tekst, kommer det ikke noe nytt kall, og skeletonen i 4.6 ville hengt til omlasting. Koden fra første runde beholdes og rettes (ingen ny utledning).
- **Lengde: specen holdes samlet** (ca. 2 500 tokens). Begrunnelse: tabellen, forkastingen og koblingen til butikken er én leveranse. Akseptkriteriene i `epics.md` binder dem sammen, og ingen av delene kan leveres og testes for seg.

**Never:**
- Ingen KI-boks, skeleton, `aria-live` eller ✦-prikk (4.6). Ingen reserveforslag fra nøkkelord ved `reserve` eller `forkastet` (4.7). Ingen øktrader, `nyTid` eller fristsjekk for øktforslag (Epic 6).
- Ikke endre `lib/ki/`, `server/`, `app/api/`, `kjerne/ki-kontrakt.ts`, `kjerne/utdrag.ts`, `kjerne/reserve.ts`, `kjerne/samtykke.ts`, `kjerne/import.ts` eller skjemaet. Ingen ny skjemaversjon.
- Ingen nye forsøk, ingen kø, ingen nye pakker, ingen `console.*` i kjernen.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Ny oppgave | KI på, ikke 🔒 | ett kall med alle tre felt, `ventendeKall` satt | N/A |
| Endret tekst | `tekst` endret | ett kall med alle tre felt | N/A |
| Bare frist endret | `frist` endret | ingen kall | N/A |
| Annen endring | f.eks. prioritet, notater eller 🔒 | ingen kall | N/A |
| Tekst og frist endret | begge | ett kall med alle tre felt | N/A |
| KI av / 🔒 / fullført | `kiErPå` usann, `skjultForKi`, `fullført` satt | ingen kall, `ventendeKall` uendret | N/A |
| Svar stemmer | `ventendeKall.id` lik, `ok` | `forslag.felt` med `kilde: "ki"`, `ventendeKall: null` | N/A |
| Reserve | `ventendeKall.id` lik, `reserve` | `ventendeKall: null`, `forslag` uendret | N/A |
| Oppgaven slettet | id finnes ikke | dokumentet uendret | stille |
| Nyere kall | `ventendeKall.id` er en annen | dokumentet uendret | stille |
| 🔒 eller KI av etter start | `kanSendes` usann ved svar, id stemmer | `ventendeKall: null`, `forslag` uendret | stille |
| Frist passert | `frist` før i dag (lokal dato), tekst endret | kall med alle tre felt, `ønsker.økter: false`; `kanSpørreOmØkter` usann | N/A |
| Frist i dag / ingen frist | `frist` = i dag / `null` | `kanSpørreOmØkter` sann / usann | N/A |
| Oppstart | lagret `ventendeKall` ≠ `null` | `null` etter `lastInn`, ingen kall | N/A |

</frozen-after-approval>

## Code Map

- `kjerne/skjema.ts` -- `ventendeKallSkjema`, `oppgaveForslagSkjema`, `Oppgave`. Formen finnes allerede, ingen skjemaendring.
- `kjerne/samtykke.ts` -- `kiErPå`, `kanSendes`. Gjenbruk.
- `kjerne/utdrag.ts` -- `lagUtdrag(oppgave, dokument, nå, { type: "forslag", økter })`. Gir `null` ved `kanSendes` usann. Ikke endre.
- `kjerne/ki-kontrakt.ts` -- `Forespørsel`, `KiSvar`, `FELTNAVN`. Ikke endre.
- `kjerne/oppgave.ts` -- `nyOppgave`, `endretOppgave` (beholder `forslag` og `ventendeKall`). Ikke endre.
- `kjerne/import.ts:19` -- nullstiller allerede `ventendeKall` ved import. Ikke endre.
- `lib/ki/klient.ts` -- `spørKi(forespørsel): Promise<KiSvar>`, avviser aldri. Ikke endre.
- `lib/store/index.ts` -- `lagButikk({ lagring })`, `opprettOppgave`, `endreOppgave` (kommentaren «4.5 sammenligner gammel og ny her»), `lastInn`/`anvend`, `redigerbart()`. `nå` ligger i tilstanden.
- `tests/lib/butikk.test.ts` -- lager butikken med `lagButikk({ lagring })`. Nye tester sender med en falsk `spørKi`.
- `playwright.config.ts` -- `KI_MOCK=1`, så e2e får mock-svaret `gyldig` når en oppgave lagres med KI på.

## Tasks & Acceptance

**Execution:**
- [x] `kjerne/ki-trigger.ts` -- `ønskerVedLagring(gammel: Oppgave | null, ny: Oppgave, dokument, nå): Forespørsel | null` (tabell + `lagUtdrag`), `mottaKiSvar(dokument, oppgaveId, id, svar): Dokument`, `utenVentendeKall(dokument): Dokument`, `kanSpørreOmØkter(frist, nå): boolean` (beslutning A).
- [x] `lib/store/index.ts` -- `spørKi` i `lagButikk`, kall fra `opprettOppgave`/`endreOppgave` etter `set`, `mottaKiSvar` via `redigerbart()`, `utenVentendeKall` i `lastInn`.
- [x] `tests/kjerne/ki-trigger.test.ts` -- hver rad i matrisen og hver forkasting.
- [x] `tests/lib/butikk.test.ts` -- ett kall per lagring, ingen kall ved oppstart, `lastPåNytt`, import og uendret lagring, og at et svar etter sletting eller ny lagring forkastes.

**Acceptance Criteria:**
- Given `kjerne/ki-trigger.ts`, when en oppgave lagres, then avgjør én tabell `ønsker`, og tabellen har et eget felt for `ønsker.økter` som Epic 6 fyller.
- Given appen startes, importerer eller viser oppgaver, when ingenting lagres, then sendes ingen kall (AD-13, NFR-12).
- Given `npm test`, `npm run lint`, `npm run typecheck` og `npm run test:e2e`, when de kjøres, then går de uten feil.

### Review Findings

Gjennomgang 2 (Stine, 2026-11-30) med `bmad-code-review`, commit `2768700`. Lagene var Blind Hunter (B), Edge Case Hunter (E), Verification Gap (V) og Acceptance Auditor (A). Funn som ble vurdert i gjennomgang 1 (se Review Triage Log), har fått samme vurdering som da.

- [x] [Review][Patch] Butikktesten sier at `ventendeKall` står etter at 🔒 slås på, men ingenting sjekker det. Legg til `expect(oppgaveMed(butikk, "a").ventendeKall).not.toBeNull()` etter linje 1541 [tests/lib/butikk.test.ts:1539]
- [x] [Review][Patch] Doc-kommentaren til `mottaKiSvar` har en linje som er for lang og uklar: «Ved `ok` erstatter feltene med verdi de ubesvarte feltforslagene». Bryt linja og skriv den om, og si rett ut at `forkastet` og `svar.økter` ikke brukes i 4.5 [kjerne/ki-trigger.ts:87]
- [x] [Review][Defer] `kanSpørreOmØkter` blir aldri kalt fra `ønskerVedLagring`, fordi alle radene i tabellen har `økter: false`. Testen «frist passert» ville derfor bestått uten regelen [kjerne/ki-trigger.ts:73] — utsatt: kan ikke testes før en rad ønsker økter. 6.5/6.9 må legge til tester av `ønskerVedLagring` for passert frist, frist i dag og bare frist med passert frist (V, B)

**Avvist:**
- B, E: `sendKall` mangler `.catch`. false, som B2+E1: `spørKi` avviser aldri.
- B, E, A: svaret kastes når `redigerbart()` er `null`. low, som B3+E2.
- B, E: `endreOppgave` uten `nå` gir ikke kall, og et gammelt `ventendeKall` blir stående. false/low, som E6 og B4+E5.
- E: tekstendring med KI av eller 🔒 beholder `ventendeKall`, så et gammelt svar kan havne på ny tekst hvis 🔒 slås av før svaret kommer. low, samme sak som B4+E5: krever to lagringer i løpet av de få sekundene kallet tar.
- B, E: `mottaKiSvar` sjekker ikke `fullført`. low, som E4+V-b.
- B, E, A: oppstarten nullstiller `ventendeKall` bare i minnet, så lageret og eksporten er ulike. low, som B5+E7. Det gamle kallet i lageret leses bare av `lastInn`, som nullstiller det, og eksporten uten kallet er det importen uansett ville gjort.
- B: testoppsettene bruker `lastPåNytt` for å få `ventendeKall` tilbake. low, som B6.
- B: `mottaKiSvar` erstatter alle feltforslag uten å vite hvilke felt som ble spurt om. false i 4.5, der `felt` alltid er alle tre eller ingen. Gjelder Epic 6 sammen med E8, som er utsatt.
- B: e2e-testen viser ikke at oppgaven lagres før svaret kommer. false: butikktestene sjekker at lagringen og `ventendeKall` skjer i samme `set` før `spørKi` svarer.
- B: ingen e2e-test for oppstart med et ventende kall. false: dekket av butikktestene for `lastInn`.
- B: ingen test for at `lagUtdrag` gir `null`. false: grenen kan ikke nås, fordi `kanSendes` sjekkes først.
- B: `kiErPå` er overflødig ved siden av `kanSendes`. false: ingen skade, og spec-en sier at begge skal brukes.
- B: `dokument` har typen `Parameters<typeof lagUtdrag>[1]`. false, som B9.
- B: forslag som er lik verdien oppgaven har, filtreres ikke bort. false, som B8: hører til visningen i 4.6.
- A: kallet startes selv om skrivingen til lageret feiler (`lagringFeilet`). low: banneret viser feilen, og svaret skrives med neste lagring som lykkes. Å rette det krever en ny gren.
- A: AC3 ble ikke bekreftet med én hel e2e-kjøring. false: den hele kjøringen 2026-11-30 (etter at 4.5 og 5.3 var slått sammen på `main`) ga 573 grønne og 35 hoppet over, og `npm test` ga 855/855.

## Implementation Notes

- `lastInn` nullstiller `ventendeKall` via `utenVentendeKall`, men skriver ikke ved oppstart: det rensede dokumentet blir `sistLest`, så nullstillingen lagres med neste endring. Eksisterende butikktester (1.7, 2.2) som sjekker at kommandoer beholder `ventendeKall`, kaller nå `lastPåNytt` etter `lastInn` for å hente det tilbake.
- `ok` uten noen feltverdier og uten økter gir `forslag: null` (alt besvart). Fullstendig forkastede felt får reserveforslag i 4.7.
- `tests/e2e/eksport-import.spec.ts:98` er rettet: eksporten har dokumentet i minnet, der `ventendeKall` er `null` etter oppstart, mens lageret fortsatt har det lagrede kallet.
- ~~Når 🔒 slås på mens et kall venter, blir `ventendeKall` stående til neste oppstart.~~ Endret etter gjennomgang 1 (beslutning 3): `mottaKiSvar` setter da `ventendeKall` til `null` uten å bruke svaret.
- E2e-testen `tests/e2e/ki-trigger.spec.ts` kjører hele veien med KI på: lagring, `/api/ki` med mock (`gyldig`) og lagret forslag. Den teller også kallene, så bare endret frist gir 0 kall. Første kall kompilerer ruta i `next dev`, så testen venter opptil 20 s.

- **Verifisering 2026-11-30:**
  - `npm test` 788/788, `npm run lint` og `npm run typecheck` uten feil, og grep-sjekken for `spørKi` gir ingen treff.
  - Full e2e (562 tester) ble kjørt i deler, fordi maskinen var nesten tom for minne. Den første hele kjøringen ble stoppet av Claude Code ved test 512. Før det feilet 6 tester: 4 gikk ut på tid etter 30 s, og 2 feilet på `toHaveURL`/`toHaveText`. Alle 6 gikk grønt da de ble kjørt alene med én arbeider (33/33). De 58 testene som ikke ble kjørt eller ikke ble ferdige, gikk grønt etterpå (113 grønne, 3 hoppet over med vilje).
  - `las-og-paminnelser.spec.ts:85` (lås opp) feilet 2 av 8 ganger én gang under minnepress, men gikk 8/8 grønt både med butikken fra før 4.5 og med 4.5 da maskinen var mindre belastet. Testen kjører med KI av, så 4.5 starter ingen kall der. Feilen skyldes belastningen, ikke 4.5.
  - Alle akseptkriteriene er oppfylt.
- **Status:** `in-review` i specen og `review` i sprint-status. Etter arbeidsmetoden i `epics.md` settes 4.5 til `done` først når Stine har gått gjennom og godkjent den.

## Spec Change Log

- **Gjennomgang 1 (2026-11-29), funn B1+E3+V-a:** Den frosne regelen sa at `mottaKiSvar` skulle gi samme dokument når `kanSendes` er usann. Da ble `ventendeKall` stående og pekte på et kall som var ferdig, og skeletonen i 4.6 ville hengt til omlasting. Sabrina valgte A (beslutning 3): `ventendeKall` settes til `null`, og svaret brukes ikke. Always-punktet og matriseraden «🔒 eller KI av etter start» er endret. Koden ble ikke bygget på nytt, men rettet. KEEP: tabellen, `kanSpørreOmØkter`, nullstilling bare i minnet ved `lastInn`, og at `lastPåNytt` ikke nullstiller.

## Review Triage Log

Gjennomgang 1 (2026-11-29): Blind Hunter (B), Edge Case Hunter (E) og Verification Gap (V). Diffen er laget mot `baseline_commit` uten loggene, specen og sprint-status.

| # | Funn | Dom | Begrunnelse | Rute |
|---|------|-----|-------------|------|
| B1+E3+V-a | `mottaKiSvar` gir samme dokument når `kanSendes` er usann, så `ventendeKall` blir stående til neste oppstart etter 🔒 eller KI av | medium | Stemmer (`kjerne/ki-trigger.ts:96`). Slås 🔒 av igjen uten endret tekst, startes ikke noe nytt kall, og `ventendeKall` peker på et kall som er ferdig. Da vil skeletonen i 4.6 henge til omlasting. Rettingen krever å endre regelen «gir samme dokument» i den frosne delen. | intent_gap → beslutning 3 (Sabrina): rettet. `mottaKiSvar` nullstiller `ventendeKall` uten å bruke svaret. Kjernetesten og butikktesten er oppdatert |
| V1 | Ingen e2e-test kjører hele veien: lagring med KI på → `/api/ki` (mock) → lagret forslag | medium | Stemmer. Fiksturen har `samtykke: "nei"`, og ingen e2e-test med `"ja"` trykker Lagre. Alle butikktester bytter ut `spørKi`, så en feil standardkobling ville ikke blitt fanget. | patch (rettet: `tests/e2e/ki-trigger.spec.ts`, mobil og PC) |
| B2+E1 | `sendKall` har ingen `.catch`, så en avvist `spørKi` gir uhåndtert avvisning | false | `spørKi` avviser aldri (Always i spec 4.4, testet i `tests/lib/ki-klient.test.ts`). Bare en injisert falsk klient kan avvise. | avvist |
| B3+E2 | Svaret kastes når `redigerbart()` er `null`, og `ventendeKall` blir stående i minnet | low | Med sperret skriving kan ingen kommando starte kall, og ingenting skrives. Bare `slettAlleData` eller en lesefeil midt i kallet når hit, og da er dokumentet nytt eller låst. Lite sannsynlig, og rettingen gir ny gren. | avvist |
| B4+E5+E-claim | Endret tekst uten nytt kall (`nå` er `null`, fullført, eller `lagUtdrag` gir `null`) beholder gammelt `ventendeKall`, så et gammelt svar kan havne på ny tekst | low | `nå` settes synkront rett etter `lastInn` (`components/app-tilstand.tsx:53-54`). `lagUtdrag` gir `null` bare når `kanSendes` er usann, og da forkaster `mottaKiSvar` svaret uansett. Igjen står bare tekstendring på en fullført oppgave mens kallet går, noe som er sjeldent, og rettingen gir ny gren. | avvist |
| E6 | `endreOppgave` hopper over kallet når `nå` er `null` | false | `startKlokke` setter `nå` synkront i samme effekt som `lastInn` (`components/app-tilstand.tsx:53-54`), før skjemaet kan brukes. | avvist |
| E4+V-b | `mottaKiSvar` sjekker ikke `fullført`, så et svar kan lagres på en oppgave som ble fullført mens kallet gikk | low | Stemmer, men forslagene er da bare usynlige i Arkiv, og de er nyttige hvis oppgaven gjenopprettes. Å forkaste svaret ville vært en ny forkastingsregel utenfor specen. | avvist |
| B5+E7 | Oppstart nullstiller `ventendeKall` bare i minnet. En ny fane som skriver, nullstiller derfor et ekte ventende kall i en annen fane | low | Stemmer, men krever to faner og en skriving i den nye fanen i de få sekundene kallet tar. Utfallet er at svaret forkastes uten melding. Å skrive ved oppstart ville brutt «ingen skriving ved oppstart» (AD-10). | avvist |
| B6 | Testene for 1.7 og 2.2 kaller `lastPåNytt` etter `lastInn` for å få `ventendeKall` tilbake | low | Fungerer, og det er bare oppsett i testene. Ingen konkret skade. | avvist |
| B7 | Når 🔒 slås av, spørres ikke KI | false | Tabellen i specen sier at 🔒 ikke gir kall. FR-43 følger samme regel: ingenting sendes før teksten endres. | avvist |
| B8 | Mangler butikktester for tekst+frist, `reserve` med eksisterende `forslag`, og `ok`-verdier lik nåværende | low | Dekket i kjernetestene (`tests/kjerne/ki-trigger.test.ts`). Verdier lik nåværende hører til visningen i 4.6. | avvist |
| B9 | `dokument` har typen `Parameters<typeof lagUtdrag>[1]` i stedet for `Dokument` | false | Den smale typen er med vilje: funksjonen trenger bare de feltene utdraget bruker. Ingen kaller får problemer. | avvist |
| B10 | Diffen mangler specen og sprint-status | false | Med vilje. Specen ble gitt til Edge Case Hunter som påstandsfil. | avvist |
| E8 | `mottaKiSvar` ser bort fra `svar.økter` | low | `ønsker.økter` er alltid `false` i 4.5, og `passerForespørsel` krever da tomme `økter`. Blir aktuelt når 6.5 slår på økter. | defer (ført i `deferred-work.md`) |

## Design Notes

- **Svaret lagres i 4.5:** `mottaKiSvar` er stedet som avgjør om svaret brukes, så den skriver også `forslag.felt` ved `ok`. 4.6 viser det, og 4.7 fyller reserveforslag. Et nytt svar erstatter ubesvarte feltforslag. Den gamle verdien i oppgaven gjelder til hun godtar (FR-13).
- **Fullførte oppgaver** gir ikke kall: forslag på en fullført oppgave har ingen nytte, og `kanSendes` sjekker det ikke.
- **Hvorfor ikke `lastPåNytt`:** en annen fane kan eie kallet. `mottaKiSvar` sammenligner `id` med dokumentet slik det er når svaret kommer, så et svar som ikke hører til, forkastes uansett.

## Verification

**Commands:**
- `npx vitest run tests/kjerne/ki-trigger.test.ts tests/lib/butikk.test.ts` -- forventet: alle grønne
- `npm test`, `npm run lint`, `npm run typecheck`, `npm run test:e2e` -- forventet: ingen feil
- `grep -rn "spørKi" app components lib kjerne | grep -vE "^lib/(ki|store)/"` -- forventet: ingen treff
