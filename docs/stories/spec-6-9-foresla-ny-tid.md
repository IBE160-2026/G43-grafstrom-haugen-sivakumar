---
title: 'Story 6.9 (Bør): Foreslå ny tid'
type: 'feature'
created: '2026-12-02'
status: 'ready-for-dev'
route: 'dispatch'
story_key: '6-9-bør-foreslå-ny-tid'
review_loop_iteration: 0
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
- [ ] `server/mock.ts`, `tests/ki-testsett/mock/ny-tid.json`, `docs/epics.md` (AD-14) -- mock `ny-tid`.
- [ ] `kjerne/` -- ren regel for når knappen vises, og for om et svar skal brukes eller forkastes. Tester for hver rad i matrisen som ikke er UI.
- [ ] `lib/store/index.ts` -- `foreslåNyTid` og tilstanden i `visning`. Tester i `tests/lib/butikk.test.ts`: kallet sendes én gang, kallgrensen, forkastet svar, at `forslag` og `ventendeKall` står urørt, og sperret skriving.
- [ ] `kjerne/ki-kontrakt.ts`, `server/systemprompt.ts` -- valgfri `varighet` og `PROMPTVERSJON` 2, med tester i `tests/kjerne/ki-kontrakt.test.ts` (med og uten `varighet`, ugyldig verdi).
- [ ] `kjerne/tekster.ts`, `components/oktmerke.tsx`, `components/oppgavedetalj.tsx` -- knappen, ventetekst, svarraden med *Godta* og *Endre*, meldingen og fokus.
- [ ] `components/oktkort.tsx`, `components/detaljpanel.tsx`, `components/nymodus.ts` og sidene som sender `endreOkt` -- lenken og engangsbestillingen `nyTid` (beslutning 1).
- [ ] `tests/e2e/ny-tid.spec.ts` -- Flyt 2 fra Kalender med `x-ki-mock: ny-tid` og låst klokke, *Foreslå ny tid* i detaljen, reserve, KI av, 🔒, uten frist, uten merke, omlasting og axe lys/mørk.
- [ ] `docs/stories/deferred-work.md` -- marker punktene for 6.9 som løst eller avklart (varighet, frist, mock-listen).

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

## Spec Change Log

## Review Triage Log

## Design Notes

**Egen tilstand for kallet.** `oppgave.ventendeKall` har plass til ett kall per oppgave, og `mottaKiSvar` tømmer feltforslagene ved et `nyTid`-svar (`RESERVETABELL.nyTid` er «ingen»). Derfor går `nyTid` utenom begge, slik at et pågående `forslag`-kall og ubesvarte forslag ikke går tapt.

**Varigheten** sendes som et eget felt i forespørselen, ikke i utdraget, fordi utdraget er felles for `forslag` og `nyTid` og AD-9 ikke skal endres.

**Godta = flytt.** Et godtatt forslag flytter den eksisterende økta (`endreØktTid`) i stedet for å lage en ny. Dermed beholdes id, kilde og avhuking, og engangsbestillinger og lenker til økta virker fortsatt.

## Verification

**Commands:**
- `npm run typecheck && npm run lint && npm test` -- alt grønt
- `npx playwright test tests/e2e/ny-tid.spec.ts tests/e2e/okt-merker.spec.ts tests/e2e/okt-forslag.spec.ts tests/e2e/kalender.spec.ts --workers=2` -- grønt, axe uten brudd
