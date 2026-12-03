---
title: 'Story 6.9 (Bør): Foreslå ny tid'
type: 'feature'
created: '2026-12-02'
status: 'done'
route: 'dispatch'
story_key: '6-9-bør-foreslå-ny-tid'
review_loop_iteration: 0
baseline_commit: '35f67947062d70608d34bd65ce8d577f38a2bd69'
context:
  - '{project-root}/docs/stories/epic-6-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** En økt med merke fra 6.8 («⚠ Kolliderer med <tittel>» eller «⚠ Etter fristen») har bare *Endre tid*. Studenten må selv finne en ledig tid. Kontrakten, serverkontrollen, utdraget og kallgrensen støtter allerede `{ type: "nyTid", øktId, utdrag }`, men ingen sender kallet, svaret forkastes i `mottaKiSvar`, og det finnes ingen knapp (FR-53, UX: Flyt 2 steg 6, Flyt 3 steg 4).

**Approach:** Merket får sekundærknappen *Foreslå ny tid* ved siden av *Endre tid* når `kanSendes` er sann (KI på, ikke 🔒). Knappen sender et `nyTid`-kall gjennom `spørKi` (kallgrensen gjelder). Svaret vises under merket som én rad med *Godta* og *Endre*. *Godta* flytter økta med `endreØktTid`. Uten svar eller med `reserve`: «KI svarte ikke. Flytt økta selv med Endre tid.»

## Boundaries & Constraints

**Always:**
- **Vises når:** økta har minst ett merke, er ikke avhuket, oppgaven er aktiv, `kanSendes(oppgave, dokument)` er sann og `kanSpørreOmØkter(frist, nå)` er sann (beslutning 4). Ellers bare *Endre tid* (FR-54). Gjelder både i detaljen og på øktkortene (beslutning 1).
- **Kallet:** `{ type: "nyTid", øktId, varighet, utdrag }` med `lagUtdrag(oppgave, dokument, nå, { type: "nyTid", øktId })` (AD-9: økta selv står ikke i `opptatt`) og økta sin varighet i minutter (beslutning 3). Ett kall om gangen per økt. Mens det venter, står «✦ Lager forslag …» i stedet for knappen, og et nytt trykk sender ikke.
- **Kallet rører ikke oppgaven:** ikke `oppgave.ventendeKall`, ikke `oppgave.forslag` og ikke `mottaKiSvar`. Et `forslag`-kall som venter, og ubesvarte felt- eller øktforslag står urørt.
- **Svaret forkastes stille** når økta er slettet, avhuket eller har fått ny tid, eller når fristen er endret, mens kallet pågikk (som 6.5, beslutning 1A).
- **Svaret** er `ok` med én økt: raden «Ny tid: Man 2. nov 13:00–15:00» (`øktradtekst`, 6.6) med *Godta* og *Endre*. `reserve` (alle årsaker, også `kallgrense`), tidsavbrudd eller `ok` uten økt: «KI svarte ikke. Flytt økta selv med Endre tid.», `role="status"`.
- ***Godta*** kaller `endreØktTid(øktId, forslaget)`: samme id, `kilde` og `avhuket`. Merket regnes ut på nytt (6.8). ***Endre*** åpner `Oktskjema` utfylt med forslaget. *Lagre* flytter økta til tiden i skjemaet, *Avbryt* lar forslaget stå (som 6.6, beslutning 1A).
- **Forslaget og meldingen** ligger bare i minnet (beslutning 2) og forsvinner når hun godtar, lagrer, trykker *Endre tid*, trykker *Foreslå ny tid* på nytt, lukker detaljen eller laster siden på nytt.
- **Appen flytter aldri en økt selv** (6.8). Godtak er alltid studentens trykk.
- Nye tekster i `kjerne/tekster.ts`, ordrett «Foreslå ny tid» og «KI svarte ikke. Flytt økta selv med Endre tid.». Trykkflater ≥ 44 px, axe uten brudd.

**Never:**
- Ingen endring i `forslag`-kallets kontrakt, i `passerForespørsel`, i reglene for utdraget, i `mottaKiSvar` for `forslag` eller i Godta/Godta alle fra 6.6.
- Ingen ny skjemaversjon og ingen nye felt i dokumentet (beslutning 2).
- Ingen automatisk flytting, ingen *Avvis*-knapp og ingen ny-tid-forslag på økter uten merke.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Kollisjon, KI på | Økt 2.11 10:00–12:00, «Legetime» 10:30–11:00 | Merket har *Endre tid* og *Foreslå ny tid* | N/A |
| Foreslå, mock `ny-tid` | Trykk | «✦ Lager forslag …», så «Ny tid: Man 2. nov 13:00–15:00» med *Godta* og *Endre* | N/A |
| Godta | Forslaget står | Økta har ny tid, samme id og kilde. Merket er borte | Sperret skriving: ingenting endres |
| Endre, Lagre | Tiden endres til 14:00–16:00 | Økta får 14:00–16:00 | Ugyldig tid: feil i skjemaet som i 6.1 |
| Endre, Avbryt | – | Forslaget står | N/A |
| Reserve / tidsavbrudd | Mock `tomt` eller `tidsavbrudd` | «KI svarte ikke. Flytt økta selv med Endre tid.» | N/A |
| Kallgrensen | 10 kall siste 60 s | Samme melding, ingen forespørsel sendt | N/A |
| Endret under kallet | Økta slettet, avhuket, flyttet eller ny frist | Svaret forkastes stille | N/A |
| Forslag venter | `forslag`-kall eller felt- og øktforslag på oppgaven | Står urørt etter svaret | N/A |
| KI av / 🔒 | Merke finnes | Bare *Endre tid* | N/A |
| Uten merke | Økt uten kollisjon | Ingen knapp | N/A |
| Uten frist | Kollisjonsmerke, `frist: null` | Bare *Endre tid* | N/A |
| Frist passert | Merke, fristen var i går | Bare *Endre tid* | N/A |
| Fra kortet | *Foreslå ny tid* på kortet i Kalender | Detaljen åpnes, kallet sendes én gang, svaret vises i detaljen, `nyTid` er borte fra adressen | Ukjent, avhuket eller umerket økt: detaljen åpnes uten kall |
| Omlasting | Forslag vises, siden lastes på nytt | Forslaget er borte, knappen står | N/A |
| Varighet | Økt 10:00–12:00 | Forespørselen har `varighet: 120` | Uten `varighet`: forespørselen er fortsatt gyldig |
| Flyt 2 (e2e) | Case 1, «Legetime» lagt inn over en godtatt økt | Merke i Kalender, *Foreslå ny tid* på kortet, detaljen viser forslaget, *Godta*, merket borte | N/A |

**Beslutninger (Sabrina 2026-12-02):**
1. **Plassering → A:** *Foreslå ny tid* vises både i detaljen (`Oktliste`) og på øktkortene («I dag», smartlister, Kalender). På kortet er knappen en lenke med engangsbestillingen `?nyTid=<øktId>` (som `?endreOkt=`, 6.8 beslutning 2A): detaljen åpnes, sender kallet og viser svaret der. Bestillingen fjernes fra adressen med `router.replace`, så omlasting eller tilbake ikke sender et nytt kall. Ukjent økt, avhuket økt eller økt uten merke ignoreres stille, og detaljen åpnes som vanlig.
2. **Lagring → A:** forslaget, ventetilstanden og meldingen ligger bare i minnet (butikkens `visning`, per øktId). De forsvinner ved omlasting og når detaljen lukkes. Ingen ny skjemaversjon.
3. **Varighet → A:** `nyTidForespørsel` får det valgfrie feltet `varighet` (heltall minutter, 1–1440). Klienten sender økta sin varighet. Systemprompten sier at den nye tiden skal ha samme varighet, og `PROMPTVERSJON` blir `"2"`. Serveren krever ikke lik varighet. Feltet er valgfritt, så eldre forespørsler uten det er fortsatt gyldige.
4. **Uten frist eller passert frist → A:** *Foreslå ny tid* vises bare når `kanSpørreOmØkter(oppgave.frist, nå)` er sann. Ellers vises bare *Endre tid*, også for et kollisjonsmerke på en oppgave uten frist.
5. **Lengde:** specen beholdes samlet (ca. 4 000 tokens), fordi Flyt 2 trenger både knappen på kortet og svaret i detaljen.

</frozen-after-approval>

## Code Map

- `kjerne/ki-kontrakt.ts` -- `nyTidForespørsel` (:72): legg til valgfri `varighet` (beslutning 3). `kiSvarSkjema` (:134) og `passerForespørsel` (:170: tomme `felt`/`forkastet`, høyst én økt) endres ikke.
- `kjerne/ki-kontroll.ts` (:86–110) -- `innenforGrensene` og `slice(0, 1)` for `nyTid`. Uten frist beholdes ingen økter. Ikke endre.
- `server/systemprompt.ts` -- linja «ved øktId gir du felt {} og høyst én økt» (:31) får «med samme varighet som `varighet`», og beskrivelsen av feltet legges til ved `øktId` (:17). `PROMPTVERSJON` (:8) blir `"2"`. `server/claude.ts:47` stripper bare `type`, så `varighet` følger med.
- `server/mock.ts` -- `MOCKVALG` (:24). Legg til `ny-tid` med `tests/ki-testsett/mock/ny-tid.json` (én økt på en ledig tid i case 1). Oppdater listen over mock-valg i AD-14 i `docs/epics.md` (utsatt punkt fra 6.5).
- `lib/ki/klient.ts` (`spørKi`, :56) og `lib/ki/kallgrense.ts` -- kallgrensen deles med `forslag`. Ikke endre.
- `kjerne/utdrag.ts` -- `lagUtdrag(…, { type: "nyTid", øktId })` (:62, :111). Gir `null` med KI av eller 🔒. Ikke endre.
- `kjerne/ki-trigger.ts` -- `kanSpørreOmØkter` (:41, beslutning 4), `mottaKiSvar` (:126, røres ikke). Legg en ren funksjon for svaret (gyldig eller forkastet, se «Svaret forkastes stille») her eller i en ny `kjerne/ny-tid.ts`, med tester.
- `lib/store/index.ts` -- `endreØktTid` (:573, brukes av *Godta* og *Endre*), `sendKall` (:363). Legg til en kommando `foreslåNyTid(øktId)` og tilstand per økt i `visning` (venter, forslag, ingen svar).
- `kjerne/okt-merker.ts` (`øktmerker`) -- ikke endre. `components/oktmerke.tsx` (`Oktmerke({ merker, endre })`, `ENDRE_TID`) -- utvides med en plass til *Foreslå ny tid* og til svaret.
- `components/oppgavedetalj.tsx` -- `Oktliste` (:294+), merket med *Endre tid* (:362–380), `Oktskjema` (:381). Engangsbestillingen `endreOkt` (:69–80, :138) er mønsteret for `nyTid` (beslutning 1), sammen med `components/detaljpanel.tsx:153–185` (`Detaljpanelet`, rydding av adressen) og `nymodus.ts:38–50` (lesing av parameteren). Sidene som sender `endreOkt` videre (`app/page.tsx`, `app/kalender/page.tsx`, `components/oppgaver.tsx`, `components/kalender.tsx`), må sende `nyTid` på samme måte.
- `components/oktkort.tsx` (:134–148) -- *Endre tid* som `Link` med `medParameter`. *Foreslå ny tid* blir en tilsvarende `Link` med `nyTid` (beslutning 1). Brukes i `oppgaveliste.tsx` og `kalender.tsx`.
- `kjerne/ki-forslag.ts` -- `øktradtekst` (:127) til raden. `kjerne/tekster.ts` -- `ØKTER` (:236), `KI_BOKS.lagerForslag`.
- Tester: `tests/kjerne/`, `tests/lib/butikk.test.ts`, `tests/lib/ki-klient.test.ts` (kallgrensen), ny `tests/e2e/ny-tid.spec.ts` etter mønsteret i `okt-forslag.spec.ts` (`start()`, låst klokke, case 1, `x-ki-mock`) og `okt-merker.spec.ts:276` (Legetime).

## Tasks & Acceptance

**Execution:**
- [x] `server/mock.ts`, `tests/ki-testsett/mock/ny-tid.json`, `docs/epics.md` (AD-14) -- mock `ny-tid`.
- [x] `kjerne/` -- ren regel for når knappen vises, og for om et svar skal brukes eller forkastes. Tester for hver rad i matrisen som ikke er UI.
- [x] `lib/store/index.ts` -- `foreslåNyTid` og tilstanden i `visning`. Tester i `tests/lib/butikk.test.ts`: kallet sendes én gang, kallgrensen, forkastet svar, at `forslag` og `ventendeKall` står urørt, og sperret skriving.
- [x] `kjerne/ki-kontrakt.ts`, `server/systemprompt.ts` -- valgfri `varighet` og `PROMPTVERSJON` 2, med tester i `tests/kjerne/ki-kontrakt.test.ts` (med og uten `varighet`, ugyldig verdi).
- [x] `kjerne/tekster.ts`, `components/oktmerke.tsx`, `components/oppgavedetalj.tsx` -- knappen, ventetekst, svarraden med *Godta* og *Endre*, meldingen og fokus.
- [x] `components/oktkort.tsx`, `components/detaljpanel.tsx`, `components/nymodus.ts` og sidene som sender `endreOkt` -- lenken og engangsbestillingen `nyTid` (beslutning 1).
- [x] `tests/e2e/ny-tid.spec.ts` -- Flyt 2 fra Kalender med `x-ki-mock: ny-tid` og låst klokke, *Foreslå ny tid* i detaljen, reserve, KI av, 🔒, uten frist, uten merke, omlasting og axe lys/mørk.
- [x] `docs/stories/deferred-work.md` -- marker punktene for 6.9 som løst eller avklart (varighet, frist, mock-listen).

**Acceptance Criteria:**
- Given en økt med merke, KI på og oppgave uten 🔒, when studenten trykker *Foreslå ny tid*, then sendes et `nyTid`-kall med utdraget fra AD-9 som teller i kallgrensen, og KI foreslår én tid innenfor FR-49 som hun kan godta eller endre.
- Given et forslag, when hun trykker *Godta*, then har økta den nye tiden med samme id, og merket er regnet ut på nytt.
- Given at KI ikke svarer, gir `reserve` eller kallgrensen er nådd, when resultatet kommer, then står «KI svarte ikke. Flytt økta selv med Endre tid.».
- Given KI av eller 🔒, when merket vises, then vises bare *Endre tid*.
- Given ubesvarte forslag eller et `forslag`-kall på oppgaven, when `nyTid`-svaret kommer, then er de urørt.
- Given et merke på et øktkort, when hun trykker *Foreslå ny tid* på kortet, then åpnes detaljen, kallet sendes én gang og svaret vises der.
- Given en oppgave uten frist eller med passert frist, when merket vises, then vises bare *Endre tid*.
- Given `npm test`, lint, typecheck og `npx playwright test`, when de kjøres, then går de uten feil, med Flyt 2 med mock-KI.

## Implementation Notes

- **Kjernen:** `kjerne/ny-tid.ts` har `visForeslåNyTid` (når knappen vises), `varighet`, `nyTidKall` (forespørselen og det kallet gjelder) og `nyTidSvar` (`forslag`, `ingen` eller `forkast`). Ut over listen i «Svaret forkastes stille» forkastes svaret også når oppgaven er fullført eller slettet, eller når KI er slått av eller oppgaven har fått 🔒 mens kallet pågikk (samme regel som `mottaKiSvar`, beslutning 3 i 4.5).
- **Butikken:** `visning.nyTid` per øktId (`venter` med kall-id, `forslag` eller `ingen`), og kommandoene `foreslåNyTid`, `godtaNyTid` og `glemNyTid`. Et svar brukes bare når økta fortsatt venter på samme kall-id. `endreØktTid` glemmer forslaget når den lykkes, så både *Godta*, *Endre* → *Lagre* og vanlig *Endre tid* → *Lagre* fjerner det. `foreslåNyTid` krever at skrivingen ikke er sperret (forslaget kan uansett ikke godtas da).
- **Glemmes når detaljen lukkes:** gjort ved at `Oppgavedetalj` glemmer alle forslag når den åpnes (én gang per detalj, med en ref som tåler StrictMode), før en `?nyTid=`-bestilling sendes. Et svar som kommer etter at detaljen er lukket, havner derfor i minnet til neste detalj åpnes, men vises ikke noe sted.
- **Fokus:** *Foreslå ny tid* → ventelinjen (`role="status"`, `tabIndex=-1`). Kommer svaret mens fokus er borte, går det til *Godta*, eller til *Endre tid* ved meldingen. *Godta* → «…»-knappen. *Endre* → *Avbryt* → tilbake til *Endre*.
- **Mock:** `ny-tid.json` har også `beskrivelse`, så den har egen formsjekk i `tests/ki-testsett/planleggingscaser.test.ts`. E2e bruker en økt onsdag 4. nov 09:00–11:00 og Legetime 09:30–10:00, fordi forelesningen i case 1 (man. 10:15–12:00) ellers ville gitt merket først.

## Review Findings

**Kodegjennomgang 2026-12-03 av Stine** (`bmad-code-review` av `e81312c`, med Blind Hunter, Edge Case Hunter, Verification Gap og Acceptance Auditor).

- **Akseptkriteriene:** Acceptance Auditor fant ingen brudd på akseptkriteriene eller Always/Never. Avvikene den fant, er beskrevet i Implementation Notes eller avvist i runde 1.
- **Tester på `main` (med 5.7-rettingene):** `npm test` 1325/1325. E2e for `ny-tid`, `okt-merker`, `okt-forslag` og `okter`: 109 grønne og 4 hoppet over.
- **Resultat:** 32 funn. 1 beslutning (avgjort av Stine: 1), 5 retting, ingen utsatt, 23 avvist. Alt er rettet av Stine 2026-12-03, og 6.9 er **godkjent**.
- **Etter rettingene:** typesjekk og lint uten feil, `npm test` 1325/1325. E2e for `ny-tid`, `okt-merker`, `okt-forslag`, `okter` og `kalender`: 184 grønne og 11 hoppet over.

- [x] [Review][Decision] **Svaret etter lenken på kortet blir ikke lest opp på PC** [components/oppgavedetalj.tsx:378–395, :495–556] — Når kallet starter fra `?nyTid=` på kortet, står fokus igjen på lenken på kortet ved `lg`. Fokusregelen gjør da ingenting (`aktivt !== document.body`). Ventelinjen «✦ Lager forslag …» settes inn sammen med `role="status"` og leses ofte ikke opp. Raden «Ny tid: …» har ingen live-region. En skjermleserbruker får derfor ikke vite at forslaget kom. I tillegg er kommentaren «Statusområdet står alltid» ikke riktig, fordi området bare vises når `kanForeslå && åpent === null`. Funnet av Blind Hunter. **Beslutning (Stine 2026-12-03): 1.** Statusområdet (`data-ny-tid-status`) melder både «KI svarte ikke …» og «Ny tid: …», og «Ny tid» er bare for skjermlesere. Ventelinjen har ikke lenger `role="status"`, fordi den får fokus når hun trykker i detaljen. Kommentarene er rettet. Testen «PC med detaljen åpen …» sjekker meldingen og blir rød uten den.
- [x] [Review][Patch] **Systemprompten gir ingen regler for hvor en ny tid kan ligge** [server/systemprompt.ts:31] — «i perioden uten å overlappe hendelser eller opptatt tid» hører bare til `ellers`-delen. For `øktId` får modellen ikke vite om perioden, hendelsene eller `opptatt`, og heller ikke hva den skal gjøre når `varighet` mangler. Serverkontrollen (FR-49) forkaster da gale svar, og studenten ser «KI svarte ikke …» oftere enn nødvendig. Rett slik: «ved øktId gir du felt {} og høyst én økt, i perioden uten å overlappe hendelser eller opptatt tid, og med samme varighet som varighet når den finnes». `PROMPTVERSJON` står på 2, fordi 2 ikke er tatt i bruk ennå. Funnet av Blind Hunter. **Rettet (Stine 2026-12-03)** slik.
- [x] [Review][Patch] **Prompttesten sjekker ikke instruksen for `nyTid`** [tests/server/claude.test.ts:340] — `toContain("varighet")` er sann allerede på grunn av feltlista («- varighet: lengden …»), så testen står grønn selv om setningen for `øktId` fjernes. Rett slik: sjekk selve setningen for `øktId`. Funnet av Blind Hunter. **Rettet (Stine 2026-12-03):** testen henter setningen for `øktId` og sjekker perioden, hendelsene, `opptatt` og varigheten. Den blir rød med den gamle prompten.
- [x] [Review][Patch] **Ingen test for *Foreslå ny tid* på kortet mens detaljen står åpen (PC)** [components/oppgavedetalj.tsx:105–113] — Alle testene når `nyTid` ved en ny montering. Blokken som tar imot en ny `nyTid`-prop, kan fjernes uten at noen test blir rød. Rett slik: en PC-test som i `okt-merker.spec.ts:142` («PC med detaljen åpen …»). Start på `/kalender?dag=2026-11-04&oppgave=a` med `x-ki-mock: ny-tid` og klikk lenken på kortet: ett kall og raden vises. Godta eller Endre tid, klikk igjen: to kall. Funnet av Verification Gap. **Rettet (Stine 2026-12-03):** testen går på `/?oppgave=a`, fordi Kalender ikke viser dagslista ved siden av detaljen. Den blir rød når blokken fjernes.
- [x] [Review][Patch] **Rettingen fra runde 1 (#3, fokus bare når svaret er kommet) har ingen test** [components/oppgavedetalj.tsx:389] — Fjernes `nå === undefined ||`, blir ingen test rød. Rett slik: hold `/api/ki` igjen med `page.route`, trykk *Foreslå ny tid*, gå Tilbake og åpne oppgaven igjen i appen. Overskriften i detaljen skal ha fokus, ikke *Endre tid*. Slipp svaret og sjekk at ingen rad vises. Funnet av Verification Gap. **Rettet (Stine 2026-12-03)** med testen «detaljen åpnes igjen mens kallet venter …». Merk: den blir ikke rød når `nå === undefined ||` fjernes. Overskriften har alt fokus når forslaget glemmes, så regelen hopper over før vakten. Vakten slår bare til når fokus står på `body`, og jeg fant ingen vei dit i appen. Testen sjekker det brukeren ser: fokus på overskriften og ingen rad.
- [x] [Review][Patch] **Ingen e2e for lenken på kortet i Oppgaver** [app/page.tsx, components/oppgaver.tsx] — Bare lenken fra Kalender er testet. At `/` sender `nyTid` videre og rydder adressen, er ikke sjekket. Rett slik: en kort test fra kortet i «I dag» med ett kall og ren adresse etterpå. Funnet av Blind Hunter. **Rettet (Stine 2026-12-03):** «fra kortet i Oppgaver …».

**Avvist:**
- Kortet viser *Foreslå ny tid* og ikke «✦ Lager forslag …» mens kallet venter (AA, BH). Low: et nytt trykk sender ikke (`foreslåNyTid` gir `false`). Rettingen ville gi kortet et nytt abonnement på `visning.nyTid`.
- Forslaget glemmes når neste detalj åpnes, ikke når detaljen lukkes (AA). False for brukeren: ingenting vises i mellomtiden (Implementation Notes).
- Svaret forkastes i flere tilfeller enn specen nevner (AA). Bevisst, samme regel som `mottaKiSvar` (Implementation Notes).
- Forslaget blir stående i `visning.nyTid` ved avhuking, sletting, KI av og tap av merket, og kan komme tilbake (AA, EC ×2). Low, samme vurdering som #9 i runde 1.
- E2e bruker en annen økt enn matrisen (AA). Begrunnet i Implementation Notes. Flyt 2 er dekket.
- Knappen vises ved sperret skriving (AA). Low, samme vurdering som #12 i runde 1.
- *Godta* og svaret sjekkes ikke mot nye hendelser eller økter (EC, BH). Low: krever en ny hendelse i løpet av sekundene kallet tar, og merket fra 6.8 vises etter godtak (som #10 i runde 1).
- Fristen endres mens forslaget står (EC). Low og sjelden: merket «Etter fristen» vises etter godtak. Rettingen gir en ny vakt.
- Forslaget har passert når hun trykker *Godta* (EC). Samme vurdering som #10 i runde 1.
- `godtaNyTid` godtar når KI er av eller oppgaven har 🔒 (EC). False: UI-en skjuler raden, og det finnes ingen annen vei til kommandoen.
- KI foreslår samme tid som økta har (EC). Low: modellen blir bedt om en ny tid, og rettingen gir en ny regel.
- Varigheten i svaret sjekkes ikke (EC). Beslutning 3A: serveren krever ikke lik varighet.
- Navnet på skjemaet skifter hvis forslaget forsvinner mens *Endre* står åpent (EC). Low: `Oktskjema` tar startverdien bare én gang, og *Avbryt* faller tilbake til «…»-knappen.
- `?nyTid=` før dokumentet er lest (EC). False: `AppTilstand` viser sidene bare når status er `klar`.
- `Oktmerke` viser ikke `children` uten merker (BH). False for brukeren: uten merke er `kanForeslå` usann, så raden ville uansett ikke vist.
- Statusen er `done` i specen og `review` i sprint-status (BH). Low, prosess. Ryddes ved godkjenning.
- Hvert kort regnes ut på nytt hvert minutt (BH). Low: klokka tikker hvert 60. sekund (`TAKT_MS`).
- Ingen test for `ok` med flere økter (BH). False: serverkontrollen gir høyst én økt for `nyTid` (`slice(0, 1)`).
- Grensene 1–1440 står to steder (BH). Low: rettingen er en omskriving, og en glipp gir bare et kall uten `varighet`, som er gyldig.

## Spec Change Log

## Review Triage Log

Runde 1 (2026-12-02): Blind Hunter (BH), Edge Case Hunter (EC), Verification Gap (VG).

| # | Kilde | Funn | Vurdering | Utfall |
|---|---|---|---|---|
| 1 | VG, BH | E2e-testen for «lukket detalj glemmer forslaget» åpner oppgaven igjen med `page.goto`, som tømmer butikken uansett. Fjernes `glemNyTid()` i `Oppgavedetalj`, blir ingen test rød | Testhull (VG, forhåndsverifisert) | Rettet (patch): åpnes igjen med klikk i appen |
| 2 | VG | Fokus til *Endre tid* når svaret er «KI svarte ikke» er ikke sjekket | Testhull (VG, forhåndsverifisert) | Rettet (patch): `toBeFocused` i reservetestene |
| 3 | EC | Fokusregelen flytter fokus også når en `venter` fjernes (`glemNyTid` ved åpning, *Endre tid*, forkastet svar), for eksempel når samme oppgave åpnes igjen mens kallet pågår | low, men retting er en direkte endring av betingelsen | Rettet (patch): flytter bare ved `forslag` eller `ingen` |
| 4 | BH | «KI svarte ikke …» settes inn sammen med `role="status"`, så skjermlesere melder den ofte ikke, og fokus går til *Endre tid*, som ikke beskriver meldingen | medium. Skjermleserbrukere får ikke vite at KI ikke svarte. Prosjektet holder live-regioner i DOM-en (`snackbar.tsx`, `eksport-import.tsx`) | Rettet (patch): statuselementet står alltid når knappen vises, og bare teksten skifter |
| 5 | BH | `vi.unstubAllGlobals()` kjøres bare når testen for kallgrensen går grønt, så falsk `fetch` lekker ved feil | low, men retting er direkte | Rettet (patch): `try/finally` |
| 6 | BH | Andre `svar` med `tidsavbrudd` i testen «står urørt» løser et løfte som alt er løst, og tester ingenting | low, direkte sletting | Rettet (patch): steget er fjernet |
| 7 | BH | Ingen test sjekker at `SYSTEMPROMPT` nevner `varighet` og at `PROMPTVERSJON` er 2 | low, direkte | Rettet (patch): ny test |
| 8 | BH | AD-14-punktet i `deferred-work.md` er merket løst, men `epic-4-context.md` og arkitekturen viser fortsatt den gamle mock-lista | low, dokumentasjon. Retting er utenfor denne storyens filer | Utsatt: nytt punkt i `deferred-work.md` |
| 9 | BH, EC | Forslaget i `visning.nyTid` blir stående ved avhuking, sletting, KI av/på og 🔒, og kan komme tilbake når knappen vises igjen | low. Krever at økta hukes av og på igjen eller at KI veksles mens detaljen står åpen, og tiden på økta er den samme som da forslaget kom. Retting gir nye vakter i flere kommandoer | Avvist |
| 10 | BH, EC | *Godta* sjekker ikke forslaget på nytt (startet, ny frist, ny hendelse) | low. Godtak skjer uansett (FR-50, som 6.6), og merket fra 6.8 vises ved visning. Et forslag som har startet, krever at detaljen står åpen over starttiden (som 6.6 triage #2). Retting gir ny regel | Avvist |
| 11 | BH | Varigheten sjekkes ikke i svaret, og `varighet()` gir `undefined` over midnatt | false. Beslutning 3A sier at serveren ikke krever lik varighet, og `validerØkt` krever slutt etter start, så en lagret økt har alltid varighet | Avvist |
| 12 | BH | Knappen vises ved sperret skriving, men trykket gjør ingenting | low. Banneret forklarer sperret skriving, og samme mønster gjelder *Endre tid* og *Godta* (6.6 triage #1) | Avvist |
| 13 | BH, EC | `?nyTid=` ignoreres mens oppgaveskjemaet står åpent, og adressen ryddes | low. Samme regel som `endreOkt` (6.8), sjelden på `lg` | Avvist |
| 14 | BH | Ingen regel for både `?endreOkt=` og `?nyTid=` i adressen | low. Lenkene i appen lager aldri begge, bare en håndskrevet adresse | Avvist |
| 15 | BH | Fokusregelen kan ta fokus når `activeElement` er `body`, og løkka stopper ved første endrede økt | low. Etter lenken fra kortet er ønsket fokus nettopp *Godta*. Flere samtidige kall på samme oppgave er sjeldne | Avvist |
| 16 | EC | Fokus faller til `body` når knappen forsvinner mens ventelinjen har fokus (hendelsen slettes, fristen passerer) | low. Krever endring av hendelser eller klokke under kallet. Retting gir ny fokusregel | Avvist |
| 17 | BH | Statusen er `in-review` i specen og `in-progress` i sprint-status | false. Steg 5 i `bmad-build` setter begge | Avvist |
| 18 | BH | Punktet om prompten og tom `periode` er merket avklart uten at prompten er endret | false. Beslutning 4A gjør at `nyTid` aldri sendes uten `periode`, så prompten trenger ikke endres | Avvist |
| 19 | BH | 4.8-målingene hører til en eldre promptversjon, og det finnes ingen ekte `nyTid`-case | false. 4.8 har ingen målinger (beslutning 1A i 4.8), og måling med ekte Claude står allerede i `deferred-work.md` (v2) | Avvist |
| 20 | BH | Lenken på kortet glemmer et forslag som står, og sender et nytt kall | false. Samme oppgave får ikke ny `key`, så glemmingen kjører ikke. En ny bestilling mens kallet venter, sender ikke (`foreslåNyTid` gir `false`), og et nytt trykk når forslaget står, er ment å gi nytt forslag (Boundaries) | Avvist |

## Design Notes

**Egen tilstand for kallet.** `oppgave.ventendeKall` har plass til ett kall per oppgave, og `mottaKiSvar` tømmer feltforslagene ved et `nyTid`-svar (`RESERVETABELL.nyTid` er «ingen»). Derfor går `nyTid` utenom begge, slik at et pågående `forslag`-kall og ubesvarte forslag ikke går tapt.

**Varigheten** sendes som et eget felt i forespørselen, ikke i utdraget, fordi utdraget er felles for `forslag` og `nyTid` og AD-9 ikke skal endres.

**Godta = flytt.** Et godtatt forslag flytter den eksisterende økta (`endreØktTid`) i stedet for å lage en ny. Dermed beholdes id, kilde og avhuking, og engangsbestillinger og lenker til økta virker fortsatt.

## Verification

**Commands:**
- `npm run typecheck && npm run lint && npm test` -- alt grønt
- `npx playwright test tests/e2e/ny-tid.spec.ts tests/e2e/okt-merker.spec.ts tests/e2e/okt-forslag.spec.ts tests/e2e/kalender.spec.ts --workers=2` -- grønt, axe uten brudd
