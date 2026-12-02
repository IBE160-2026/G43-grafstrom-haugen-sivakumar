---
title: 'Story 6.6: Godta øktforslag'
type: 'feature'
created: '2026-12-01'
status: 'done'
baseline_commit: '3ec660287d63e12ad0a129cdf9fa33cbb986790f'
route: 'dispatch'
story_key: '6-6-godta-øktforslag'
review_loop_iteration: 0
context:
  - '{project-root}/docs/stories/epic-6-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** 6.5 lagrer kontrollerte øktforslag i `oppgave.forslag.økter`, men ingen ser dem. KI-boksen viser bare feltforslag, og ingenting gjør et forslag til en økt (FR-9, FR-12, FR-50, FR-54).

**Approach:** KI-boksen får delen «✦ Foreslåtte økter» med én rad per forslag (dag, dato og tid, *Godta* og *Endre*, UX-DR23). *Godta* og *Godta alle* flytter forslaget til `dokument.økter` med `kilde: "ki"`. Reglene ligger som rene funksjoner i `kjerne/ki-forslag.ts`, og butikken bruker samme skrivevei som feltforslagene (4.6).

## Boundaries & Constraints

**Always:**
- **Visning:** KI-boksen vises når oppgaven har feltforslag *eller* øktforslag. Øktforslagene står under overskriften «✦ Foreslåtte økter», etter feltradene, sortert etter dato og start.
- **✦-prikken** på kortet vises til alle forslag er besvart, også øktforslag (EXPERIENCE: «til alle forslag er besvart»).
- **Godta** på én rad: forslaget fjernes fra `forslag.økter`, og en økt med samme `dato`, `start` og `slutt`, `kilde: "ki"`, `avhuket: null`, `createdAt` = nå og ny id legges i `dokument.økter`, i én skriving. Forslaget godtas også når det kolliderer (FR-50). Merket «⚠ Kolliderer med <tittel>» kommer fra 6.8 (`øktmerker`), som regner det ut ved visning.
- **Godta alle** godtar alle feltforslag (som i 4.6) og alle øktforslag i samme skriving.
- **Passerte forslag:** et forslag som har startet ved «nå», vises ikke og kan ikke godtas (samme grense som `utenPasserteØktforslag`). `vedlikehold` fjerner dem som før (6.5). Står ingen forslag igjen, vises ikke boksen, bare «+ Legg til økt» (FR-12).
- **`forslag`** blir `null` når både felt og økter er besvart (AD-13).
- **KI av eller 🔒:** ingen øktforslag og ingen boks, bare «+ Legg til økt» (FR-54). `kiBoks` sjekker allerede `kanSendes`.
- **FR-50:** lister og Kalender leser bare `dokument.økter`, så forslag vises ikke der før de er godtatt. En test skal vise det.
- Nye tekster i `kjerne/tekster.ts`. Fokus etter svar går til neste *Godta*, ellers som `vedTom` i dag. Trykkflater ≥ 44 px, axe uten brudd.

**Never:**
- Ingen ny skjemaversjon og ingen endring i `kjerne/skjema.ts`, `kjerne/ki-trigger.ts` (6.5), `kjerne/okt-merker.ts` (6.8) eller serverkontrollen.
- Ingen *Avvis*-knapp. Et forslag forsvinner ved godtak, når tiden passerer, ved ny frist eller ved et nytt KI-svar (6.5).
- Ingen `nyTid` (6.9).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Bare øktforslag | `forslag = { felt: {}, økter: [2] }` | Boksen viser bare «✦ Foreslåtte økter» med 2 rader, for eksempel «Man 7. des 08:00–10:00». Prikken vises | N/A |
| Felt og økter | 2 felt, 3 økter | Feltrader først, så øktdelen | N/A |
| Godta én | 3 forslag, godta det andre | 1 økt i `økter` med `kilde: "ki"`. 2 forslag igjen. Fokus til neste *Godta* | N/A |
| Godta siste | 1 forslag, ingen felt | `forslag: null`, boksen borte, prikken borte | N/A |
| Godta alle | 2 felt, 3 økter | Feltene satt og 3 økter lagt til i én skriving. `forslag: null` | N/A |
| Kolliderer | Forslaget overlapper en hendelse lagt inn etter kallet | Godtas. Økta får «⚠ Kolliderer med <tittel>» (6.8) | N/A |
| Passert | Forslag i dag 08:00, nå 09:00 | Raden vises ikke. *Godta alle* tar det ikke med | N/A |
| KI av / 🔒 | Forslag finnes | Ingen boks, bare «+ Legg til økt» | N/A |
| Ikke i lister | 2 ubesvarte forslag | Ingen økter i «I dag», Oppgaver eller Kalender før godtak | N/A |
| Endre, Lagre | Forslag man. 08:00–10:00, endret til 09:00–11:00 | Økt 09:00–11:00 med `kilde: "ki"`, forslaget borte | Ugyldig tid: feil i skjemaet som i 6.1 |
| Endre, Avbryt | Som over, Avbryt | Ingenting endres, forslaget står | N/A |
| Samme ukedag to ganger | Forslag man. 7. og man. 14. des | To rader som skiller seg på datoen | N/A |
| Økt lagt til selv | 2 forslag, «+ Legg til økt» | Begge forslagene står | N/A |
| Overlapper egen økt | Forslag overlapper en økt hun la til under kallet | Godtas uten merke eller melding | N/A |
| Sperret skriving | Godta | Ingenting endres | Som i 4.6 |
| Flyt 1 (e2e) | Mock `okter-gyldig`, klokka låst til case 1 | Tre rader. Godta én, *Endre* én, *Godta alle*. Øktene i lista | N/A |

**Beslutninger (Sabrina 2026-12-02):**
1. **Endre på et øktforslag → A:** åpner øktskjemaet (`Oktskjema`) utfylt med forslagets dato og tid. *Lagre* godtar forslaget med tiden fra skjemaet (`kilde: "ki"`), og forslaget fjernes. *Avbryt* lar forslaget stå. Samme mønster som *Endre* på et feltforslag (4.6, beslutning 1A).
2. **Økt lagt til selv → A:** ubesvarte øktforslag står når hun legger til en økt med «+ Legg til økt», og *Godta* på ett forslag fjerner ikke de andre.
3. **Dagen på raden → B:** «Man 7. des 08:00–10:00»: kort ukedag med stor forbokstav, dag og forkortet måned (som `fristTekst`), og tid med tankestrek uten mellomrom. Året vises bare når det er et annet år. Avviket fra UX-eksempelet «Man 08:00–10:00» skyldes at perioden er 14 dager, så samme ukedag kan komme to ganger.
4. **Kollisjon med en annen økt → A:** som 6.8. Et forslag som overlapper en annen økt, godtas uten merke eller melding. Bare kollisjon med en hendelse gir merket «⚠ Kolliderer med <tittel>».
5. **Lengde:** specen beholdes samlet (ca. 3 300 tokens), fordi visning, godtak og *Endre* hører til samme boks.

</frozen-after-approval>

## Code Map

- `kjerne/ki-forslag.ts` -- `kiBoks` (:62) og `forslagsrader` (:47) leser bare `forslag.felt`. `visPrikk` (:68) teller bare felt. Privat `besvar` (:97) setter `forslag = null` når felt og økter er tomme. `godtaFelt` (:121), `godtaAlle` (:126, «øktforslag røres ikke»), `besvarFelt` (:151), `utenForslagForEndredeFelt` (:137, beholder øktene). Utvid med øktrader, passert-filter (trenger `nå`), `godtaØktforslag` og økter i `godtaAlle`.
- `kjerne/okt-utkast.ts` -- `nyØkt(oppgaveId, utkast, id, nå)` (:61) setter `kilde: "manuell"`. Gi den `kilde` som parameter (standard `"manuell"`), ikke en kopi.
- `kjerne/tid.ts` (`ukedag`), `kjerne/kalender.ts` (`UKEDAGER_KORT`), `kjerne/smarte-lister.ts` (`MÅNEDER`, `fristTekst`), `kjerne/hendelser.ts` (`visTid` gir «08:00 – 10:00» med mellomrom) -- lag én formatering for raden: «Man 7. des 08:00–10:00» (beslutning 3). Gjenbruk listene, ikke kopier dem.
- `kjerne/okt-merker.ts` (`øktmerker`) og `kjerne/okter.ts` (`sjekkØktforslag`, `overlapper`) -- kollisjonsmerket ved visning. Ikke endre.
- `kjerne/skjema.ts` -- `øktSkjema` (`kilde: "ki" | "manuell"`), `øktForslagSkjema`. Ikke endre.
- `lib/store/index.ts` -- `svarPåForslag` (:354), `godtaForslag`/`godtaAlleForslag`/`besvarForslag` (:614–624), `leggTilØkt` (:542, `nyØkt` og `crypto.randomUUID()`), `vedlikehold` (:699, fjerner passerte forslag allerede). Legg til `godtaØktforslag(oppgaveId, forslagId, utkast?)` med `redigerbart()`, `nå` og `øktSkjema`.
- `components/ki-boks.tsx` -- `KiBoks` (header, *Godta alle*, reservelinje, feltrader, `ingenFrist`). Rendres bare når `rader.length > 0`. `etterSvar` flytter fokus. Legg til øktdelen. Øktradene får aldri «regelbasert», siden reserven aldri gir økter. Knappestilene (`PRIMÆR_LITEN`, `SEKUNDÆR_LITEN`) ligger i `components/knappestil.ts` (retro-tiltak 2).
- `components/oppgavedetalj.tsx` -- `KiBoks` (:241), `Oktliste` (:290+) med `Oktskjema` (`start={utkastFraØkt(…)}`, :380). *Endre* på et forslag åpner `Oktskjema` utfylt med forslaget (beslutning 1). `vedLagre` kaller `godtaØktforslag` med utkastet. Avbryt lukker skjemaet uten endring.
- `kjerne/okt-liste.ts` (`øktelementer`), `kjerne/kalender.ts` (`elementerEtterDag`) -- leser bare `dokument.økter`. Ikke endre.
- `kjerne/tekster.ts` -- `KI_BOKS` (:336) og `godtaForslagNavn`/`endreForslagNavn` (:355/:360, bare feltnavn), `ØKTER.leggTil`. Nye tekster: overskriften og navnene på knappene for en øktrad.
- Tester: `tests/kjerne/ki-forslag.test.ts` (:81 og :165 forventer i dag at økter ignoreres og beholdes, og må endres), `tests/lib/butikk.test.ts` (:1895), `tests/e2e/ki-forslag.spec.ts` (ingen klokke, se `tests/e2e/okt-merker.spec.ts:50` for `page.clock.install`), `tests/ki-testsett/planleggingscaser.json` case 1 og `mock/okter-gyldig.json`.

## Tasks & Acceptance

**Execution:**
- [x] `kjerne/okt-utkast.ts` -- `kilde` som parameter i `nyØkt`.
- [x] `kjerne/ki-forslag.ts` -- øktrader i `kiBoks` og `visPrikk` (uten passerte), `godtaØktforslag(dokument, oppgaveId, forslagId, nå, nyId, utkast?)`, økter i `godtaAlle`, og formateringen av raden (beslutning 3).
- [x] `lib/store/index.ts` -- `godtaØktforslag` og `godtaAlleForslag` med øktene, én skriving.
- [x] `kjerne/tekster.ts`, `components/ki-boks.tsx`, `components/oppgavedetalj.tsx` -- øktdelen, *Godta*, *Endre* med `Oktskjema` (beslutning 1) og fokus.
- [x] `tests/kjerne/ki-forslag.test.ts`, `tests/lib/butikk.test.ts` -- hver rad i matrisen som ikke er UI. Rett :81 og :165.
- [x] `docs/stories/deferred-work.md`, `prd-avvik.md` -- marker de tre punktene fra 6.5 som løst, og før avviket for datoen på raden (Design Notes).
- [x] `tests/e2e/ki-forslag.spec.ts` (eller ny `okt-forslag.spec.ts`) -- Flyt 1 med `x-ki-mock: okter-gyldig` og klokka låst til «nå» i case 1, KI av og 🔒, ikke i lister og Kalender før godtak, og axe.

**Acceptance Criteria:**
- Given øktforslag på en oppgave, when KI-boksen vises, then står de under «✦ Foreslåtte økter» som rader med dag og tid og *Godta* og *Endre*, og prikken vises til alle forslag er besvart.
- Given et øktforslag, when studenten trykker *Godta*, then ligger det i `økter` med `kilde: "ki"`, også når det kolliderer med en hendelse eller en annen økt, og forslaget er borte.
- Given et øktforslag, when studenten trykker *Endre*, endrer tiden og trykker *Lagre*, then ligger økta i `økter` med den nye tiden og `kilde: "ki"`, og forslaget er borte. Ved *Avbryt* står forslaget.
- Given to forslag på samme ukedag i hver sin uke, when boksen vises, then skiller radene seg på datoen («Man 7. des 08:00–10:00»).
- Given felt- og øktforslag, when studenten trykker *Godta alle*, then er alle godtatt i én skriving, og `forslag` er `null`.
- Given ubesvarte øktforslag, when lister og Kalender vises, then vises ingen av dem der.
- Given et forslag som har startet, when boksen vises, then er raden borte. Står ingen forslag igjen, vises bare «+ Legg til økt».
- Given KI av eller 🔒, when detaljen vises, then vises ingen øktforslag.
- Given `npm test`, lint, typecheck og `npx playwright test`, when de kjøres, then går de uten feil, med Flyt 1 med mock-KI.

### Review Findings

Kodegjennomgang 2026-12-02 av Stine (`bmad-code-review` av `1a2987b` mot `3ec6602`, med Blind Hunter, Edge Case Hunter, Verification Gap og Acceptance Auditor).
- **Akseptkriteriene:** oppfylt. Acceptance Auditor fant ingen blokkerende avvik. Visningen, godtaket med `kilde: "ki"` i én skriving, *Endre* med `Oktskjema`, datoen på raden, passerte forslag, KI av og 🔒 og FR-50 stemmer med specen. Filene specen sier ikke skal endres, er urørt.
- **Verification Gap:** ett hull, se funnet under. Resten av endringene har tester som feiler om de brytes.
- **Etter rettingen:** `npm test` 1181/1181, lint og typesjekk uten feil, e2e for `okt-forslag`, `ki-forslag`, `okter` og `kalender` 153 grønne og 8 hoppet over. 6.6 er godkjent.

- [x] [Review][Patch] **Ingen test for *Godta alle* uten `nå` eller på en fullført oppgave** [kjerne/ki-forslag.ts:203] — kommentaren og butikken lover at øktforslagene ikke røres da («Uten `nå` godtas bare feltene»). Det er bare vakten `!nå || oppgave.fullført !== null` som sørger for det. Fjernes den, gir `øktforslagsrader` `[]`, `medØkter(forslag, [])` setter `forslag` til `null`, og ubesvarte øktforslag forsvinner uten at noen test blir rød. Rett slik: test `godtaAlle` med felt- og øktforslag både med `nå = null` og på en fullført oppgave. Feltene skal være satt, `forslag.økter` uendret og `dokument.økter` tom. Funnet av to lag (V, B). **Rettet av Stine 2026-12-02:** ny test «godta alle uten nå / på en fullført oppgave» i `tests/kjerne/ki-forslag.test.ts`. Uten `!nå` eller uten `oppgave.fullført !== null` i vakten blir den rød.

**Avvist:**
- Gammel `endrerØkt` når raden forsvinner og kommer tilbake (E, B) — low: krever at KI slås av og på eller 🔒 veksles mens *Endre* er åpent. Id-ene er nye UUID-er per svar (`nyeØktforslag`), så et nytt forslag får ikke samme id. Retting krever ny tilstandsregel.
- Skeletonen fjerner et åpent *Endre*-skjema (E) — low: krever at et nytt forslagskall starter mens skjemaet i boksen er åpent. Sjelden, og retting endrer hele oppsettet i boksen.
- Annonseringen teller ikke økter når `nå` er `null` (E) — false: `nå` settes av klokka ved oppstart (`lib/klokke.ts`) før et forslagskall kan bli ferdig.
- *Endre* godtar en tid som allerede er passert (E) — false: manuelle økter har ingen FR-49-grenser, og beslutning 1A sier at *Lagre* godtar med tiden fra skjemaet (som triage #8).
- Butikken sjekker ikke `kanSendes` ved godtak (E, A) — low: boksen vises ikke med KI av eller 🔒, så ingen knapp kan nås. Samme som feltforslagene i 4.6.
- `harStartet` kopierer regelen i `utenPasserteØktforslag` (B) — low: begge har en kommentar om samme grense. Én felles hjelper krever endring i `kjerne/ki-trigger.ts`, som specen sier ikke skal endres.
- `medØkter` gjentar `medForslag` i `ki-trigger.ts` (B) — low: samme grunn.
- Filteret med `øktSkjema` i `godtaAlle` er dødt eller mister forslag (B) — low: allerede avvist i triage #5.
- `deferred-work.md` kaller kollisjonspunktet løst uten ny sjekk ved godtak (B) — false: punktet sier at forslaget godtas (FR-50) og at 6.8 gir merket ved visning, som er beslutning 4A.
- Feil testhenvisning i punkt 1 i `deferred-work.md` (B) — false: `ki-forslag.test.ts` har «godta én: … de to andre står», og `butikk.test.ts` har testen for manuell økt.
- Ingen enhetstest for *Endre* når det opprinnelige forslaget har startet (B) — low: sjelden (triage #2), og `harStartet` er testet for *Godta*.
- `<section>` med navn gir et ekstra landemerke (B) — low: et navngitt område er tillatt i ARIA, og axe gir ingen brudd.
- `oppgavedetalj.tsx` krysset av uten endring, og ulik status i spec og sprint-status (B, A) — retting betyr å endre specen. Står i Implementation Notes (triage #12).
- DESIGN.md og EXPERIENCE.md viser fortsatt «Man 08:00–10:00» (B) — avviket står i `prd-avvik.md` (#25), som er gruppas sted for avvik (triage #14).
- Ingen e2e for prikken med bare øktforslag på mobil (B) — low: kortet og detaljen står ikke side om side på mobil, og kjernetestene dekker prikken.
- Testen «ugyldig utkast endrer ingenting» sjekker ikke `skrivinger` (B) — false: samme dokument betyr at `set` ikke ble kalt, og lagring skjer bare ved `set`.
- `crypto.randomUUID()` lages før vi vet om godtaket går (B) — low: ingen skade.
- Øktforslag på en fullført oppgave står ikke i den frosne specen (A) — retting betyr å endre specen. Står i Implementation Notes og følger `leggTilØkt` (6.1).
- *Godta alle* mens *Endre* er åpent bruker den opprinnelige tiden (A) — allerede avvist i triage #4, tas opp i brukertesten (6.7).
- *Godta alle* fjerner passerte forslag i stedet for `vedlikehold` (A) — false: matrisen sier at *Godta alle* ikke tar dem med, og AD-13 gir `forslag: null`.
- E2e åpner ikke Oppgaver-lista eller rutenettet i Kalender, kollisjon bare i enhetstest, axe bare i Flyt 1 (A) — low: specen ber om enhetstester for radene uten UI, og kjernetesten dekker FR-50.

## Implementation Notes

- **Kjernen (`kjerne/ki-forslag.ts`):** `øktforslagsrader(oppgave, nå)` gir forslagene som kan godtas (uten passerte, sortert etter dato og start). `kiBoks` og `visPrikk` tar `nå` som tredje parameter, og `KiBoksVisning` har fått `økter`. `godtaØktforslag(dokument, oppgaveId, forslagId, nå, nyId, utkast?)` og `godtaAlle(dokument, id, nå, nyId)` legger til økter med `kilde: "ki"` via `nyØkt(…, "ki")`. `øktradtekst` gir «Man 7. des 08:00–10:00» med `UKEDAGER_KORT` (kalender) og `MÅNEDER` (smarte-lister, nå eksportert).
- **Fullført oppgave:** øktforslag vises ikke og kan ikke godtas på en fullført oppgave, som `leggTilØkt` (6.1). Specen sier ikke dette uttrykkelig.
- **Endre-skjemaet** åpnes på raden inne i `KiBoks` (`components/ki-boks.tsx`), ikke i `Oktliste`, så `oppgavedetalj.tsx` er ikke endret. Skjemaet heter «Endre foreslått økt». *Lagre* gir fokus til neste *Godta* (som *Godta*), *Avbryt* til *Endre* på raden.
- **Fristlinjen** «Frist: ingen foreslått – legg til selv» står bare når det finnes feltrader, så boksen med bare øktforslag viser bare «✦ Foreslåtte økter» (matrisen, rad 1).
- **Uten `nå`** (før klokka er satt) vises ingen øktrader, og `godtaAlleForslag` godtar bare feltene.
- **E2e:** ny fil `tests/e2e/okt-forslag.spec.ts` (Flyt 1 med `okter-gyldig`, klokka låst til case 1, KI av, 🔒 og passert forslag, axe).

## Spec Change Log

## Review Triage Log

Runde 1 (2026-12-02): Blind Hunter (BH), Edge Case Hunter (EC), Verification Gap (VG).

| # | Kilde | Funn | Vurdering | Utfall |
|---|---|---|---|---|
| 1 | EC, BH | *Lagre* i *Endre* gir ingen melding når godtak nektes (sperret, forslaget har startet) | low. `Oktskjema` ignorerer `false` på samme måte som `leggTilØkt` og `endreØktTid` i 6.1/6.8, og sperret skriving har banneret | Avvist: samme mønster som før, sjelden |
| 2 | EC | Endret tid nektes fordi det opprinnelige forslaget har startet | low. Krever at skjemaet står åpent over forslagets startminutt. Raden forsvinner da uansett ved neste tikk | Avvist: sjelden, gruppert med #3 |
| 3 | EC | Klokketikk eller `vedlikehold` fjerner forslaget mens *Endre* er åpent: skjemaet forsvinner, fokus faller til body | low. Samme sjeldne forutsetning som #2. Retting krever ny effekt og fokusregel | Avvist: sjelden, retting gir ny kompleksitet |
| 4 | EC, BH | *Godta* på en annen rad eller *Godta alle* mens *Endre* er åpent lukker skjemaet, og endret tid går tapt (*Godta alle* godtar med opprinnelig tid) | low. Økta lages, og tiden kan endres med «Endre tid» (6.8). Retting (skjule eller sperre knappene) er et UX-valg specen ikke tar | Avvist: tas opp i brukertesten (6.7) |
| 5 | EC, BH | `godtaAlle` filtrerer med `øktSkjema` uten `validerØkt` og forkaster forslag som feiler | false. Forslag er kontrollert av serveren (FR-49, slutt etter start) og av `øktForslagSkjema` ved innlasting, så ingen lagret forslag feiler | Avvist |
| 6 | EC | Fullført oppgave eller `nå = null`: *Godta alle* lar øktforslagene ligge, så `forslag` ikke blir `null` | low. Usynlig tilstand: `øktforslagsrader` gir ingen rader, og `vedlikehold` fjerner dem når de passerer | Avvist |
| 7 | EC | Ugyldig tid i *Endre* skal gi feil i skjemaet | false. `Oktskjema.lagre` viser feilene fra `validerØkt` før `vedLagre` kalles | Avvist |
| 8 | BH | Endret tid sjekkes ikke mot fortid eller FR-49 | false. Manuelle økter har ingen FR-49-grenser (`okt-utkast.ts:11`), og beslutning 1A sier at *Lagre* godtar med tiden fra skjemaet | Avvist |
| 9 | BH | `Oppgavekort` abonnerer på `nå`, så alle kort tegnes på nytt hvert minutt | low, men alle brukere møter det. Direkte retting: velg boolsk verdi i selektoren | Rettet (patch) |
| 10 | BH | Tom `<ul className="hidden">` uten feltrader | low. Direkte retting | Rettet (patch) |
| 11 | VG, BH | Ingen e2e for boks med bare øktforslag, ✦-prikk ved bare øktforslag, live-tellingen med økter og fokus etter *Endre → Lagre* | Testhull (VG, forhåndsverifisert) | Rettet (patch): nye e2e-sjekker |
| 12 | BH | Status ulik i spec og sprint-status, og `oppgavedetalj.tsx` krysset av uten endring | Retting er å endre specen eller statusen, som step 5 gjør | Avvist |
| 13 | BH | Regelen om fullført oppgave og fristlinjen bare med feltrader står ikke i specen | Retting er å endre specen. Står i Implementation Notes | Avvist |
| 14 | BH | DESIGN.md og EXPERIENCE.md viser fortsatt «Man 08:00–10:00» | low. Avviket er ført i `prd-avvik.md` (#25), som gruppa bruker for avvik | Avvist |
| 15 | BH | Kollisjonspunktet i `deferred-work.md` er bare delvis løst (forslag på andre oppgaver) | false. Punktet sier at overlapp med en annen økt ikke gir merke (beslutning 4A), og et godtatt forslag er en økt | Avvist |
| 16 | BH | `&& nå` er overflødig i `ki-boks.tsx` | false. Trengs for at TypeScript skal vite at `nå` ikke er `null` i `øktradtekst` | Avvist |
| 17 | BH | Aliaset `godtattØktforslag` i butikken er lett å lese feil | low, navngiving | Avvist |
| 18 | BH | `teller` i testene er felles for hele fila | low. Ingen test sjekker id-er | Avvist |

## Design Notes

**Ingen egen kollisjonssjekk lagres.** Godtak skjer uansett (FR-50), og merket fra 6.8 regnes ut ved visning mot dagens hendelser. Dermed fanges også hendelser lagt inn mens kallet pågikk (utsatt fra 6.5). Overlapp med en annen økt gir ikke merke (beslutning 4, som 6.8). Serveren hindret overlapp med godtatte økter da forslaget ble laget, så det skjer bare når hun selv la inn en økt under kallet.

**Avvik fra UX:** raden viser datoen i tillegg til ukedagen (beslutning 3). Føres som avvik i `docs/ux-designs/ux-G43-grafstrom-haugen-sivakumar-2026-11-09/prd-avvik.md`.

**Utsatte punkter som lukkes:** fra 6.5: forslag ved manuell økt (beslutning 2), kollisjon og passerte forslag ved godtak (Design Notes), og låst klokke for `okter-*`-mockene i e2e (Flyt 1). Marker dem i `deferred-work.md`.

**Passerte forslag:** 6.5 fjerner dem bare i `vedlikehold` (oppstart og hver time). Derfor filtrerer visningen og godtak dem også, slik at et forslag som starter om fem minutter, ikke kan godtas etter at det har startet.

## Verification

**Commands:**
- `npm run typecheck && npm run lint && npm test` -- alt grønt
- `npx playwright test tests/e2e/ki-forslag.spec.ts tests/e2e/okter.spec.ts tests/e2e/kalender.spec.ts` -- grønt, axe uten brudd
