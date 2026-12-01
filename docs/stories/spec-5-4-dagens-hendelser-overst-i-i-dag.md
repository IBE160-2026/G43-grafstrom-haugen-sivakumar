---
title: 'Story 5.4: Dagens hendelser øverst i «I dag»'
type: 'feature'
created: '2026-11-30'
status: 'done'
baseline_commit: '7fa99748883de6a16226dceae490729c82db8f62'
route: 'dispatch'
story_key: '5-4-dagens-hendelser-øverst-i-i-dag'
review_loop_iteration: 0
context:
  - '{project-root}/docs/stories/epic-5-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Hendelser kan legges inn (5.3), men vises ingen steder. Studenten ser derfor ikke hva dagen inneholder (FR-48).

**Approach:** `smarteLister` får dagens hendelser fra `dagensHendelser` (5.2) og legger dem øverst i «I dag» uten å telle dem. Oppgavelista viser dem som hendelsesrader (`event-row`) med tid først.

## Boundaries & Constraints

**Always:**
- **Hvilke hendelser:** bare dem `dagensHendelser(hendelser, nå)` gir. Det er dagens hendelser som ikke er over, pluss nattevakter fra i går som ikke er over, sortert etter start. Regelen lages ikke på nytt i UI. Raden forsvinner når `nå` går forbi slutten, uten omlasting (klokka tikker hvert minutt).
- **Plassering og telling:** hendelsene står før oppgavene i «I dag». `antall` i «I DAG · n» teller bare oppgaver (og senere økter), aldri hendelser.
- **Filter:** filteret gjelder ikke hendelser. Med filter vises «I dag» når den har hendelser, selv om ingen oppgaver passerer.
- **Raden:** kortflate (`surface-raised`), kant i `border-subtle`, `rounded-lg`, ingen avkrysningsring. Først klokkeslettet i `text-meta` med `visTid` (f.eks. «21:00 – 07:30 (+1 dag)»), så tittelen. Med `skjulTittelForKi` vises `LåsIkon` i `text-muted` med skjermlesertekst «Skjult for KI», som på oppgavekortet. Raden står i lista som `<li>` i samme `<ul>` som oppgavene.
- **Raden er ikke klikkbar i 5.4.** Detaljen på `?hendelse=<id>` kommer i 5.5.
- Hendelser vises ikke i søketreffene (2.6) og ikke i Arkiv.
- Trykkflater og kontrast følger DESIGN.md, og axe gir ingen brudd i lys og mørk modus.

**Beslutninger (Stine, 2026-11-30):**
- **Sortering på Prioritet eller Nyeste → A:** dagens hendelser står øverst, over den flate lista, i samme rekkefølge som i «I dag». Hendelser er alltid synlige, som ved filter.
- **Ingen aktive oppgaver, men hendelser i dag → A:** hendelsene vises over velkomstteksten «Skriv inn det første du må huske».
- **«I dag» med hendelser, men ingen oppgaver → A:** «I DAG · 0» med hendelsene, uten «Alt unna i dag 🎉 Nyt kvelden!». Heiingen vises bare når «I dag» verken har oppgaver eller hendelser.
- **Lengde → behold samlet** (ca. 2 000 tokens). Kjerneregelen, raden og lista er én leveranse, og ingen av delene kan testes alene.

**Never:**
- Ikke hendelsesdetalj, Endre eller Slett (5.5), Kalender (5.6) eller gjentakelse (5.7).
- Ikke endre `kjerne/hendelser.ts`, `kjerne/skjema.ts` eller lagringsformatet. Ingen nye pakker.
- Ikke vis hendelser fra andre dager i Oppgaver.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| To i dag | 18:00–20:00 og 08:00–10:00, nå 07:00 | Begge øverst i «I dag», 08:00 først. Antallet uendret | N/A |
| Over | 08:00–10:00, nå 10:00 | Ikke vist. Uten omlasting forsvinner den når klokka tikker forbi 10:00 | N/A |
| Nattevakt fra i går | i går 21:00–07:30, nå 06:00 | Vist med «21:00 – 07:30 (+1 dag)» | N/A |
| Andre dager | hendelse i morgen | Ikke vist i Oppgaver | N/A |
| 🔒 | `skjulTittelForKi: true` | Låsikon med «Skjult for KI» | N/A |
| Filter | etikett Skole, ingen Skole-oppgaver i dag, én hendelse i dag | «I dag» vises med hendelsen, antall 0 | N/A |
| Telling | 2 oppgaver og 1 hendelse i dag | «I DAG · 2» | N/A |
| Bare hendelser i dag | 1 hendelse, oppgaver bare i andre lister | «I DAG · 0» med hendelsen, uten «Alt unna i dag …» | N/A |
| Sortering Prioritet | 1 hendelse i dag, sortering Prioritet | Hendelsen øverst, over den flate lista | N/A |
| Ingen aktive oppgaver | 1 hendelse i dag, ingen aktive oppgaver | Hendelsen over velkomstteksten | N/A |

</frozen-after-approval>

## Code Map

- `kjerne/hendelser.ts:104` -- `dagensHendelser(hendelser, nå)` og `visTid` (:74). Ferdige regler fra 5.2. Gjenbruk og ikke endre.
- `kjerne/smarte-lister.ts` -- `Listeelement` (:19, kommentaren sier at 5.4 legger hendelser i «I dag» uten å telle), `smarteLister({ oppgaver }, nå)` (:70, tar et objekt med vilje). Legg til `hendelser` og `{ type: "hendelse"; hendelse: Hendelse }`. `antall` teller bare oppgaver.
- `tests/kjerne/smarte-lister.test.ts` -- eksisterende tester for listene. Utvid med hendelser.
- `components/oppgaveliste.tsx` -- `Oppgaveliste`: henter `oppgaver`, `nå` og `filter` fra butikken, `lister` (:56), filteret på gruppene (:172, «tomme grupper skjules unntatt I dag uten filter»), `Kort` (:197), tomtilstander (:96 helt tom, :145 tomt filter, :180 «Alt unna i dag»), flat liste (:160), søk (:148). Hent også `dokument.hendelser`. Hendelsene skal ikke filtreres.
- `components/oppgavekort.tsx:163–168` -- mønsteret for `LåsIkon` med «Skjult for KI». Ny `components/hendelsesrad.tsx` følger det.
- `app/globals.css:21,103` -- `--border-subtle` finnes i lys og mørk.
- `docs/ux-designs/…/mockups/key-oppgaver.html:126` -- hendelsen øverst i «I dag», tid først (`task ev`).
- `tests/e2e/oppgaveliste.spec.ts` (gruppene, «tom I dag») og `tests/e2e/ny-hendelse.spec.ts` (`start` med `page.clock`, `ONSDAG`). Gjenbruk mønstrene.

## Tasks & Acceptance

**Execution:**
- [x] `kjerne/smarte-lister.ts` + `tests/kjerne/smarte-lister.test.ts` -- `hendelser` i `smarteLister` og hendelseselementer først i «I dag», `antall` uten hendelser. Test radene i matrisen som gjelder kjernen.
- [x] `components/hendelsesrad.tsx` (ny) -- raden med tid, tittel og låsikon.
- [x] `components/oppgaveliste.tsx` -- vis hendelsesradene i «I dag», også med filter, og følg beslutningene: øverst over den flate lista, over velkomstteksten, og uten «Alt unna i dag» når det finnes hendelser.
- [x] `tests/e2e/dagens-hendelser.spec.ts` (ny) -- radene for appen i matrisen, at raden forsvinner med `page.clock`, og axe i `mobil` og `pc`, lys og mørk.

**Acceptance Criteria:**
- Given hendelser i dag, when Oppgaver vises, then står de øverst i «I dag» i rekkefølge etter start, som rader uten ring med tid først.
- Given en hendelse i dag, when studenten søker, then vises den ikke i søketreffene.
- Given `npm test`, `npm run lint`, `npm run typecheck` og `npx playwright test`, when de kjøres, then går de uten feil.

### Review Findings

Kodegjennomgang 2026-12-01 av Sabrina (`bmad-code-review` med Blind Hunter, Edge Case Hunter, Verification Gap og Acceptance Auditor) mot commit `7e80e78`.
- **Akseptkriteriene:** alle tre er oppfylt, og det er ingen brudd på Always- eller Never-reglene. Matrisen og de tre beslutningene stemmer med koden.
- **Tester på `main`:**
  - `npm test` 995/995, og lint og typesjekk uten feil.
  - E2e for `dagens-hendelser`, `oppgaveliste`, `hendelsesdetalj`, `filter`, `sok` og `okter` ga 178 grønne og 7 hoppet over.
  - Full e2e samme dag ga 745 grønne. Fire tidsavbrudd på mobil under belastning ble grønne kjørt hver for seg.
- **Avhengigheter:** 5.5 (`df199a9`) og 6.1 (`0508172`) bygger videre på 5.4 uten å bryte den.

Funn 1–2 sendes tilbake til Stine og må rettes før 5.4 kan godkjennes. 5.5 og 5.6 venter på at 5.4 blir `done`.

- [x] [Review][Patch] **Den flate lista og grenen uten aktive oppgaver er ikke testet mot feil utvalg og rekkefølge** [tests/e2e/dagens-hendelser.spec.ts; components/oppgaveliste.tsx:81]
  - Med sortering Prioritet/Nyeste og når det ikke finnes aktive oppgaver, henter `Oppgaveliste` hendelsene selv (`dagens = dagensHendelser(hendelser, nå)`) og ikke via `smarteLister`.
  - Testene for begge grenene («sortering Prioritet …», «… med filter uten treff» og «uten aktive oppgaver står hendelsen over velkomstteksten») legger bare inn én hendelse i dag som ikke er over.
  - Bytter en av grenene til alle hendelser eller en usortert kopi, feiler ingen test. Da ville hendelser fra andre dager eller hendelser som er over, vises i strid med Never-regelen «Ikke vis hendelser fra andre dager i Oppgaver» og beslutning A («i samme rekkefølge som i «I dag»»).
  - Rett slik: legg inn en hendelse i morgen, en hendelse som er over (f.eks. 08:00–10:00 når klokka er 12:00) og to av dagens hendelser i omvendt rekkefølge i testen for Prioritet og testen uten aktive oppgaver. Sjekk at radene er nøyaktig dagens hendelser som ikke er over, sortert etter start.
  - **Rettet av Stine 2026-12-01:** testene for Prioritet og uten aktive oppgaver bruker nå `BLANDET`: to av dagens hendelser i omvendt rekkefølge, én som er over kl. 12:00 og én i morgen. Testene krever nøyaktig `13:00 Forelesning, 18:00 Fotballkamp`. Kontrollert med to mutasjoner i `components/oppgaveliste.tsx`: alle hendelser i stedet for `dagensHendelser`, og `dagensHendelser(...).reverse()`. Begge ga 4 røde tester (2 tester på PC og mobil). `dagens-hendelser.spec.ts` har 31 grønne.
- [x] [Review][Dokumentasjon] **Kommentaren for 5.4 i `sprint-status.yaml` stemmer ikke** [docs/stories/sprint-status.yaml]
  - Den sa «1 funn rettet, 13 avvist», men Review Triage Log har 12 avviste (E1–E3, B1–B4, B6–B10).
  - Den sa også «venter på 5.3», men 5.3 er `done`.
  - Kommentaren er oppdatert i denne gjennomgangen. Stine skriver hva som er rettet når hun leverer 5.4 til ny review. **Gjort 2026-12-01.**

**Gjennomgang 2 (2026-12-01, Sabrina): godkjent.**
- Funn 1 er rettet i `1313acf`. Tre mutasjoner i `components/oppgaveliste.tsx` ga alle rød test: alle hendelser i grenen uten aktive oppgaver, omvendt rekkefølge i den flate lista, og alle hendelser i den flate lista.
- Funn 2 er rettet. Kommentaren i sprint-status er oppdatert.
- `npm test` 1058/1058, og lint og typesjekk uten feil. E2e for `dagens-hendelser`, `oppgaveliste`, `hendelsesdetalj`, `filter`, `sok` og `okter` ga 178 grønne og 7 hoppet over (mobil og PC).
- Ingen nye funn. 5.5 og 5.6 kan nå godkjennes når gjennomgangen deres er ferdig.

**Avvist (kort):**
- **Status i specen:** på disken står det `in-review`, som er riktig.
- **`dagensHendelser` kalles to steder:** samme kjernefunksjon, og B4 avviste det.
- **Ulik markup og listeetikett i de tre grenene:** følger beslutning A. B2 og B3 avviste det.
- **Ingen skilletegn mellom tid og tittel:** de er separate elementer, så skjermlesere leser dem hver for seg.
- **Nyeste er ikke testet separat:** samme gren som Prioritet. Funn 1 dekker grenen.
- **Pågående og kommende hendelse ser like ut:** står ikke i specen.
- **Søketesten:** `isVisible` uten nye forsøk avgjør bare om søkefeltet må åpnes på mobil. Treffliste og hendelser rendres i separate grener.
- **Code Map peker på gamle linjenumre:** kan bare rettes i specen.

## Implementation Notes

- **Verifisering 2026-11-30:** `npm test` 860/860, `npm run lint` og `npm run typecheck` uten feil, full `npx playwright test` 603 grønne og 35 hoppet over (bare tester for ett skjermformat), ingen axe-brudd.

## Spec Change Log

## Review Triage Log

Runde 1 (2026-11-30), lagene blind-hunter (B), edge-case-hunter (E) og verification-gap (V).

| # | Funn | Vurdering | Rute | Begrunnelse |
|---|------|-----------|------|-------------|
| V1/B5 | Sortering på Prioritet med tomt filter og hendelser i dag er ikke testet | medium | patch | Bekreftet av verification-gap. En regresjon til `flat.length > 0` ville skjult hendelsene uten at noen test feiler. Legges til i `dagens-hendelser.spec.ts`. |
| E1 | En lagret hendelse med `start === slutt` vises som «08:00 – 08:00» | low | avvist | Skjemaet stopper det, så bare en importert fil kan gi det. Å rette det krever endring i `kjerne/skjema.ts` eller `kjerne/hendelser.ts`, som spec-en forbyr. |
| E2 | To hendelser med samme id gir like React-nøkler | false | avvist | Id-er lages med `crypto.randomUUID()`, og oppgavene har samme forutsetning fra før. |
| E3 | Klokka tikker hvert 60. sekund uten å følge minuttskiftet, så en hendelse kan bli stående opptil 59 s for lenge | low | avvist | Slik var `lib/klokke.ts` fra før, og gjelder alt som følger klokka. Ikke laget av 5.4. |
| B1 | Diffen mangler `docs/` | false | avvist | De ble holdt utenfor med vilje. |
| B2 | Den flate lista heter «Oppgaver sortert etter …», men har også hendelser | low | avvist | Følger beslutning A (hendelsene øverst i den flate lista). Navnet er fortsatt riktig for oppgavene, og raden leses med klokkeslett først. |
| B3 | Hendelsesraden er ikke merket som hendelse for skjermlesere | low | avvist | DESIGN.md ber ikke om en slik tekst. Klokkeslettet først skiller raden fra et oppgavekort, og raden har ingen ring. |
| B4 | `dagensHendelser` kjøres både i komponenten og i kjernen | false | avvist | Begge kaller samme kjernefunksjon, så de kan ikke gi ulikt resultat. Utvalget er billig. |
| B6 | Ingen test for dagskiftet ved midnatt uten omlasting | low | avvist | Regelen for i dag og i går er testet i 5.2. At lista følger klokka, viser testen «forsvinner når klokka går forbi slutten». |
| B7 | Lange titler kan bli smale på en 320 px mobil når tiden har «(+1 dag)» | low | avvist | Tittelen brytes og er fortsatt lesbar. Gjelder bare nattevakter, og å rette det krever en ny layout. |
| B8 | Ingen enhetstest kaller `smarteLister` uten `hendelser` | false | avvist | `filter.test.ts` og de eksisterende testene i `smarte-lister.test.ts` kaller den uten. |
| B9 | At hendelser ikke vises i Arkiv, er ikke testet | false | avvist | `arkivliste.tsx` er ikke endret og leser ikke `hendelser`. |
| B10 | React-nøklene er ulike i de forskjellige grenene | false | avvist | Lista uten oppgaver har bare hendelser, så nøklene kan ikke kollidere. |

## Verification

**Commands:**
- `npm test`, `npm run lint`, `npm run typecheck` -- forventet: ingen feil
- `npx playwright test` -- forventet: grønne, ingen axe-brudd
