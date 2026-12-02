---
title: 'Story 6.6: Godta øktforslag'
type: 'feature'
created: '2026-12-01'
status: 'ready-for-dev'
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
- [ ] `kjerne/okt-utkast.ts` -- `kilde` som parameter i `nyØkt`.
- [ ] `kjerne/ki-forslag.ts` -- øktrader i `kiBoks` og `visPrikk` (uten passerte), `godtaØktforslag(dokument, oppgaveId, forslagId, nå, nyId, utkast?)`, økter i `godtaAlle`, og formateringen av raden (beslutning 3).
- [ ] `lib/store/index.ts` -- `godtaØktforslag` og `godtaAlleForslag` med øktene, én skriving.
- [ ] `kjerne/tekster.ts`, `components/ki-boks.tsx`, `components/oppgavedetalj.tsx` -- øktdelen, *Godta*, *Endre* med `Oktskjema` (beslutning 1) og fokus.
- [ ] `tests/kjerne/ki-forslag.test.ts`, `tests/lib/butikk.test.ts` -- hver rad i matrisen som ikke er UI. Rett :81 og :165.
- [ ] `docs/stories/deferred-work.md`, `prd-avvik.md` -- marker de tre punktene fra 6.5 som løst, og før avviket for datoen på raden (Design Notes).
- [ ] `tests/e2e/ki-forslag.spec.ts` (eller ny `okt-forslag.spec.ts`) -- Flyt 1 med `x-ki-mock: okter-gyldig` og klokka låst til «nå» i case 1, KI av og 🔒, ikke i lister og Kalender før godtak, og axe.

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

## Implementation Notes

## Spec Change Log

## Review Triage Log

## Design Notes

**Ingen egen kollisjonssjekk lagres.** Godtak skjer uansett (FR-50), og merket fra 6.8 regnes ut ved visning mot dagens hendelser. Dermed fanges også hendelser lagt inn mens kallet pågikk (utsatt fra 6.5). Overlapp med en annen økt gir ikke merke (beslutning 4, som 6.8). Serveren hindret overlapp med godtatte økter da forslaget ble laget, så det skjer bare når hun selv la inn en økt under kallet.

**Avvik fra UX:** raden viser datoen i tillegg til ukedagen (beslutning 3). Føres som avvik i `docs/ux-designs/ux-G43-grafstrom-haugen-sivakumar-2026-11-09/prd-avvik.md`.

**Utsatte punkter som lukkes:** fra 6.5: forslag ved manuell økt (beslutning 2), kollisjon og passerte forslag ved godtak (Design Notes), og låst klokke for `okter-*`-mockene i e2e (Flyt 1). Marker dem i `deferred-work.md`.

**Passerte forslag:** 6.5 fjerner dem bare i `vedlikehold` (oppstart og hver time). Derfor filtrerer visningen og godtak dem også, slik at et forslag som starter om fem minutter, ikke kan godtas etter at det har startet.

## Verification

**Commands:**
- `npm run typecheck && npm run lint && npm test` -- alt grønt
- `npx playwright test tests/e2e/ki-forslag.spec.ts tests/e2e/okter.spec.ts tests/e2e/kalender.spec.ts` -- grønt, axe uten brudd
