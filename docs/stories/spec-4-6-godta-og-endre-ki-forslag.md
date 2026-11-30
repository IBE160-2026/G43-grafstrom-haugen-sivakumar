---
title: 'Story 4.6: Godta og endre KI-forslag'
type: 'feature'
created: '2026-11-30'
status: 'done'
baseline_commit: '751bd7e730308576244b6b568e78dd742c859395'
route: 'dispatch'
story_key: '4-6-godta-og-endre-ki-forslag'
review_loop_iteration: 0
context:
  - '{project-root}/docs/stories/epic-4-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Siden 4.5 lagres KI-svaret i `oppgave.forslag`, men studenten ser det ikke og kan ikke svare på det. Hun vet heller ikke at forslag er på vei, og kortet viser ikke at noe er ubesvart (FR-9–FR-13, UX-DR14).

**Approach:** Vis KI-boksen i oppgavedetaljen med en rad per foreslått felt, *Godta*, *Endre* og *Godta alle*, og en skeleton mens `ventendeKall` står. Ren kjernelogikk avgjør hva boksen viser og hva et svar gjør med oppgaven. Butikken får kommandoer for å godta og besvare, og kortet får ✦-prikken.

## Boundaries & Constraints

**Always:**
- **Kjerne (ren, testbar):** `kjerne/ki-forslag.ts` gir det boksen trenger: radene (felt, foreslått verdi, nåværende verdi) i fast rekkefølge (etikett, prioritet, sammendrag), om skeletonen vises, om prikken vises, og teksten «N KI-forslag klare». Den gir også det nye dokumentet når et felt godtas, når alle godtas, og når et felt besvares uten å godtas. Et besvart felt fjernes fra `forslag.felt`, og `forslag` blir `null` når `felt` er tomt og `økter` er tom (AD-12). Godta setter verdien på oppgaven. Ingen KI-kall startes av å godta eller besvare.
- **Synlighet:** boks, skeleton og prikk vises bare når `kanSendes(oppgave, dokument)` er sann. Med KI av eller 🔒 vises ingenting (FR-19, FR-38), men `forslag` blir liggende.
- **Skeleton:** «✦ Lager forslag …» når `ventendeKall?.type === "forslag"`. Pulseringen stopper ved `prefers-reduced-motion`. Oppgaven står allerede i lista (FR-2).
- **Boksen** (`ai-suggestion-box`): bakgrunn `color-mix(in srgb, var(--accent) var(--ai-box-mix), var(--surface-raised))`, «✦ KI-forslag» i `accent-ink`, *Godta alle* øverst til høyre, én rad per felt med *Godta* (primær) og *Endre* (sekundær), og «Frist: ingen foreslått – legg til selv» nederst. All tekst i `text-primary` eller `accent-ink`. Knappene heter for eksempel «Godta foreslått etikett: Skole» og «Endre foreslått etikett». Trykkflater er minst 44 px. Faste tekster ligger i `kjerne/tekster.ts`.
- **`aria-live="polite"`:** når forslagene kommer mens detaljen er åpen (fra skeleton til boks), annonseres «N KI-forslag klare», der N er antall rader.
- **Kortet:** ✦-prikken (`unanswered-dot`, 8 px, `accent-ink`) ved tittelen så lenge oppgaven har ubesvarte feltforslag. Kortets tilgjengelige navn sier «Ubesvarte KI-forslag».
- **Godtatt verdi** vises som før i detaljen, uten merket «KI-forslag» (FR-11).

**Beslutninger (Sabrina, 2026-11-30):**
- **1 → A: *Endre* på en forslagsrad åpner Endre-skjemaet** i samme flate, med fokus på det feltet og den nåværende verdien. Forslaget for feltet fjernes (`besvarFelt`) først når skjemaet lagres, også når verdien er uendret. *Forkast* eller tilbake lar forslaget stå. Begrunnelse: FR-10 sier «lar studenten velge eller skrive en annen verdi», og skjemaet har allerede velgere, tekstfelt og validering for alle tre felt. Hun mister ikke forslaget ved et feiltrykk, og det lages ikke ny UI. Lagres skjemaet med endret tekst, gir 4.5 et nytt kall som uansett erstatter forslagene.
- **2 → A: «(nå: …)» vises** når feltet har en annen verdi enn standardverdien (etikett satt, sammendrag satt, eller prioritet ulik «Middels»), og den verdien er ulik forslaget. Eksempel: «Prioritet: Høy (nå: Lav)». Begrunnelse: FR-12 sier at standardverdiene betyr at studenten ikke har valgt noe, og mockupen av en ny oppgave viser ikke «(nå: …)». Dokumentet sier ikke om forslaget kom etter en tekstendring, så regelen bygger på verdien.
- **Lengde: specen holdes samlet** (ca. 2 700 tokens). Begrunnelse: boksen, kommandoene og prikken er én leveranse som akseptkriteriene i `epics.md` binder sammen.

**Never:**
- Ingen reserveforslag, «regelbasert»-merke eller reservelinje (4.7). Ingen øktrader (6.5/6.6).
- Ikke endre `kjerne/ki-trigger.ts`, `lib/ki/`, `server/`, `app/api/`, kontrakten eller skjemaet. Ingen ny skjemaversjon.
- Ingen ny rute eller adresse for Endre. Endre-skjemaet åpnes i samme flate som i dag (AD-15).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Venter | KI på, `ventendeKall` satt, `forslag: null` | skeleton, ingen boks | N/A |
| Forslag kommer | `forslag.felt` med 3 felt | boks med 3 rader, «3 KI-forslag klare», prikk på kortet | N/A |
| Godta ett | trykk *Godta* på etikett | `oppgave.etikett` satt, raden borte, 2 rader igjen | N/A |
| Godta siste | siste rad godtas | `forslag: null`, ingen boks, ingen prikk | N/A |
| Godta alle | 3 rader | alle tre verdiene satt, `forslag: null` | N/A |
| Endre lagret | *Endre* på prioritet → Lagre med Lav | `prioritet: "Lav"`, prioritetsraden borte, de andre står | N/A |
| Endre forkastet | *Endre* → Forkast/tilbake | forslaget står uendret | N/A |
| «(nå: …)» | prioritet Lav, forslag Høy / prioritet Middels, forslag Høy | «Prioritet: Høy (nå: Lav)» / «Prioritet: Høy» | N/A |
| KI av / 🔒 | `forslag` satt | ingen boks, skeleton eller prikk; `forslag` uendret | N/A |
| Omlasting | ubesvarte forslag lagret | boksen og prikken vises igjen; oppgaven har standardverdiene (FR-12) | N/A |
| Oppgave borte / sperret | kommando på ukjent id eller med sperret skriving | ingenting endres, gir `false` | N/A |

</frozen-after-approval>

## Code Map

- `components/oppgavedetalj.tsx` -- `Visning` (felt i `<dl>`, Endre øverst), `EndreOppgaveskjema` åpnes via `settEndrer(true)`. KI-boksen og skeletonen settes inn mellom knappene og `<dl>`.
- `components/oppgaveskjema.tsx:156` -- `EndreOppgaveskjema({ oppgave, vedLukk })`, `Oppgavefelt` med `fokusVedStart`. Trenger en valgfri prop for felt som skal ha fokus, og et kall til `besvarForslag` etter vellykket lagring (beslutning 1).
- `components/oppgavekort.tsx` -- kortet med tittel, 🔒 og sammendrag. Prikken legges ved tittelen.
- `kjerne/skjema.ts` -- `oppgaveForslagSkjema` (`felt.{etikett,prioritet,sammendrag}: { verdi, kilde }`, `økter`). Ikke endre.
- `kjerne/reserve.ts:37-40` -- `Feltnavn`, `Feltforslag`. Gjenbruk.
- `kjerne/samtykke.ts` -- `kanSendes`. Gjenbruk.
- `kjerne/tekster.ts` -- faste tekster (`PERSONVERN_VALG`, `LÅS_VALG` …). Legg til `KI_BOKS`.
- `lib/store/index.ts` -- kommandoer bruker `redigerbart()` og gir `boolean`, som `fullfør`. Ny: `godtaForslag(id, felt)`, `godtaAlleForslag(id)`, `besvarForslag(id, felt)`.
- `app/globals.css:33-35,112,132` -- `--ai-box-mix` (35 % lys, 18 % mørk).
- `docs/ux-designs/…/mockups/key-detalj.html` -- første mobilbilde viser boksen.
- `tests/e2e/ki-trigger.spec.ts` -- mønster for e2e med KI på og mock `gyldig`. `x-ki-mock: treg-10s` settes med `page.setExtraHTTPHeaders`.

## Tasks & Acceptance

**Execution:**
- [x] `kjerne/ki-forslag.ts` -- rader, synlighet, annonseringstekst, `godtaFelt`, `godtaAlle`, `besvarFelt` (rene funksjoner).
- [x] `kjerne/tekster.ts` -- `KI_BOKS`: «✦ KI-forslag», «Godta alle», «Frist: ingen foreslått – legg til selv», «✦ Lager forslag …», knappenavn, «N KI-forslag klare».
- [x] `lib/store/index.ts` -- `godtaForslag`, `godtaAlleForslag`, `besvarForslag` via `redigerbart()`.
- [x] `components/ki-boks.tsx` -- boks, rader, skeleton og `aria-live`.
- [x] `components/oppgavedetalj.tsx`, `components/oppgaveskjema.tsx` -- sett inn boksen, og koble *Endre* etter beslutning 1 (fokus på feltet, `besvarForslag` etter Lagre).
- [x] `components/oppgavekort.tsx` -- ✦-prikken og navnet.
- [x] `tests/kjerne/ki-forslag.test.ts` -- hver rad i matrisen og «(nå: …)»-regelen.
- [x] `tests/lib/butikk.test.ts` -- kommandoene, også ukjent id og sperret skriving.
- [x] `tests/e2e/ki-forslag.spec.ts` -- mobil og PC: skeleton → boks med mock `gyldig`, Godta, Godta alle, Endre, omlasting med ubesvarte forslag, KI av / 🔒 uten boks, `treg-10s` med oppgaven i lista innen 1 s, og axe i lys og mørk modus.

**Acceptance Criteria:**
- Given en oppgave lagres med KI på og mock `treg-10s`, when hun trykker «Lagre», then står oppgaven i lista innen 1 sekund og detaljen viser skeletonen (FR-2, NFR-5).
- Given forslagene kommer, when detaljen er åpen, then annonseres «3 KI-forslag klare», og boksen har tekst bare i `text-primary` eller `accent-ink`, med axe uten brudd.
- Given `npm test`, `npm run lint`, `npm run typecheck` og `npm run test:e2e`, when de kjøres, then går de uten feil.

### Review Findings

Kodegjennomgang 2026-11-30 av Stine (`bmad-code-review` med Blind Hunter (B), Edge Case Hunter (E), Verification Gap (V) og Acceptance Auditor (A)) mot commit `e27eaca` (diff `4120fdf..e27eaca`, uten 5.4/5.5 som kom inn mellom baseline og commit). Ingen akseptkriterier er brutt i koden, og ingen funn er kritiske.

- [x] [Review][Decision] **1 s-kravet er ikke målt på mobil (V3+A1+B8)** — Akseptkriterium 1 sier at oppgaven står i lista innen 1 s. På mobil gir `tests/e2e/ki-forslag.spec.ts:997` kortet 5 s, og Implementation Notes sier at det bør måles mot `next build` i gjennomgangen. Avviket er ikke ført noe sted, så det kan bli borte når 4.6 settes til `done`. Valg: måle mot `next build` nå, eller godta avviket og føre det i `deferred-work.md`.
  - Besluttet av Stine: målt nå. Midlertidig konfig med `next build` + `next start` (KI_MOCK virker ikke i produksjon, så KI-kallet ble holdt igjen med `page.route` i stedet for `treg-10s`), og testen strammet til 1 s også på mobil: 10/10 grønne (5 mobil, 5 PC). Akseptkriterium 1 holder i produksjonsbygget. 5 s på mobil i testen skyldes `next dev` og beholdes. Ingen kodeendring.
- [x] [Review][Patch] **Test: `aria-live` nullstilles og annonserer på nytt ved ny overgang fra skeleton til rader (V1)** [tests/e2e/ki-forslag.spec.ts] — Rettingen B1+E1+E2 fra gjennomgang 1 er ikke testet. Går koden tilbake til å aldri tømme meldingen, feiler ingen test. Legg til: Endre teksten og Lagre med `holdKi`, live-regionen er `""` under skeletonen, og «N KI-forslag klare» igjen etter `slipp()`.
- [x] [Review][Patch] **Test: Lagre som feiler valideringen fra *Endre* på en rad lar forslaget stå (V2+B7)** [tests/e2e/ki-forslag.spec.ts] — Flyttes `besvarForslag` foran `valider()`, mister hun forslaget ved en mislykket Lagre uten at noen test feiler (beslutning 1A).
- [x] [Review][Patch] **Fokus etter *Godta* går til første *Godta*, ikke neste (B1+E5)** [components/ki-boks.tsx:47-53] — `flyttFokus` velger første `[data-ki-godta]`. Godtar hun prioritetsraden, hopper fokus tilbake til etikett, mens Implementation Notes sier «neste *Godta*». Fokuser knappen som tok radens plass (samme indeks, ellers den siste), og test med midterste rad.
- [x] [Review][Patch] **«N KI-forslag klare» blir stående i live-regionen etter at radene er besvart (E1)** [components/ki-boks.tsx:39-61] — Meldingen tømmes bare når skeletonen kommer. Etter *Godta alle* er boksen borte, men den skjulte teksten «3 KI-forslag klare» kan fortsatt leses med skjermleseren. Tøm meldingen etter et vellykket svar.

Alle fire patch-funnene er rettet av Stine 2026-11-30. `etterSvar(indeks)` i `components/ki-boks.tsx` tømmer meldingen og gir fokus til *Godta* på samme plass (ellers den siste). Nye e2e i `tests/e2e/ki-forslag.spec.ts`: «Godta på midterste rad …», «ny overgang fra skeleton til rader …», et steg med mislykket Lagre i Endre-testen og en sjekk av tom live-region etter *Godta alle*. Testene for fokus og live-regionen feiler uten rettingen. Verifisering: `npm test` 906 grønne, lint og typecheck uten feil, e2e for `ki-forslag` og `oppgavedetalj` 64 grønne og 5 hoppet over med vilje. 4.6 er godkjent.

**Avvist (16), kort:**
- **A2** *Godta* bruker `text-on-pastel`, ikke `text-primary`/`accent-ink` — low: samme vurdering som E7 i gjennomgang 1. Knappen følger `button-primary`, og axe går uten brudd i lys og mørk modus.
- **A3** Godtatt sammendrag vises med ✦ — allerede utsatt som B3 i `deferred-work.md` (fantes før 4.6).
- **A4+B2** Kortet har prikk mens detaljen viser skeleton (gamle forslag + nytt kall) — low: varer bare til svaret kommer, og begge deler stemmer (forslagene er ubesvarte, et nytt kall venter). Matrisen sier ikke noe om tilfellet.
- **A5** Akseptkriterium 2 er ikke testet som ett scenario — low: annonsering, farger og axe er testet hver for seg. V1-testen dekker overgangen.
- **A6** Kommandoene i butikken sjekker ikke `kanSendes` — avvist før som B8+E4. Ingen vei i appen når hit.
- **E2+B3** Forslag som kommer mens Endre-skjemaet er åpent, annonseres ikke — low: kallet starter når Lagre lukker skjemaet, så boksen er montert med skeletonen før svaret kommer. Bare hvis hun åpner Endre på nytt mens kallet venter. Rettingen krever at live-regionen flyttes ut av `Visning`.
- **E3** Lagre med 🔒 slått på fra *Endre* fjerner forslaget — false: beslutning 1A sier at forslaget for feltet fjernes ved Lagre. «`forslag` blir liggende» gjelder synligheten med KI av eller 🔒, ikke et felt hun har besvart.
- **E4** Testene har `tekstversjon: 1` hardkodet — low: samme mønster i hele testsettet (`fikstur.ts`, `ki-trigger.test.ts`, `utdrag.test.ts`). En ny samtykkeversjon må oppdatere alle uansett.
- **B4** Ingen bekreftelse for skjermleser etter *Godta* — low: står ikke i specen. Fokus flyttes, og verdien står i detaljen.
- **B5** Endre-skjemaet viser ikke det foreslåtte — beslutning 1A (Sabrina): skjemaet åpnes med nåværende verdi.
- **B6** En rad der forslaget er lik nåverdien, må fortsatt besvares — low: *Godta* virker og er ufarlig. Sjeldent.
- **B7b** Ingen test av Endre med endret tekst som starter et nytt kall — low: begrunnelsen i B4+E5 holder ved lesing av koden (skeletonen skjuler radene mens kallet venter).
- **B9** ✦ leses opp av skjermleseren — low: rettingen krever at tekstene i `KI_BOKS` deles opp, og de er testet mot EXPERIENCE.md.
- **B10** Langt tilgjengelig navn på *Godta* for sammendrag — specen gir mønsteret «Godta foreslått etikett: Skole».
- **B11** Ikke-null-påstander i `besvarFelt` — ingen konkret skade. Filteret over gjør dem trygge, og feltene er låst av skjemaet.
- **B12** DESIGN.md-stien i `tekster.test.ts` er avledet fra EXPERIENCE.md — low: filene ligger i samme mappe. Flyttes de, feiler testen tydelig.

## Implementation Notes

- **Kjernen:** `kjerne/ki-forslag.ts` har `forslagsrader`, `kiBoks`, `visPrikk`, `radtekst` (regelen for «(nå: …)», beslutning 2), `annonsering`, `godtaFelt`, `godtaAlle` og `besvarFelt`. Alt vises bare når `kanSendes` er sann.
- **Tekster:** faste tekster i `KI_BOKS`. Tekstene som tar en verdi, er egne eksporter (`godtaForslagNavn`, `endreForslagNavn`, `kiForslagKlare`), fordi tekstsjekken kjører `structuredClone` på hver eksport. `tests/kjerne/tekster.test.ts` er oppdatert.
- **Butikken:** `godtaForslag`, `godtaAlleForslag` og `besvarForslag` går via `redigerbart()` og starter ingen KI-kall.
- **UI:** `components/ki-boks.tsx` har boksen, skeletonen og en `aria-live`-region som alltid er rendret. Etter *Godta* går fokus til neste *Godta*, eller til tittelen. `EndreOppgaveskjema` tar `forslagsfelt`, setter fokus på feltet og kaller `besvarForslag` bare etter vellykket Lagre (beslutning 1). Kortet har ✦-prikken og «Ubesvarte KI-forslag» i navnet. `@utility ki-boks` ligger i `app/globals.css`.
- **Avvik på 1 s (mobil):** På PC sjekker e2e at kortet står i lista innen 1 s med `treg-10s`. På mobil kommer lista først etter navigering tilbake til `/`, og i `next dev` med to arbeidere tok det iblant over 1 s på serveren. Testen krever derfor at oppgaven er lagret innen 1 s, men gir kortet 5 s på mobil. Lagringen venter aldri på KI (FR-2), så forsinkelsen kommer fra utviklingsserveren og ikke fra 4.6. Bør måles mot `next build` i gjennomgangen.
- **Verifisering 2026-11-30:** `npm test` 888/888, `npm run lint` og `npm run typecheck` uten feil. Full `npm run test:e2e` med `--workers=2` ga 591 grønne og 35 hoppet over med vilje, uten feil, på 13,4 min. `tests/e2e/ki-forslag.spec.ts` alene ga 18/18 etter rettingene.
- **Status:** `in-review` i specen og `review` i sprint-status. 4.6 settes til `done` når Stine har gått gjennom og godkjent den.

## Spec Change Log

## Review Triage Log

Gjennomgang 1 (2026-11-30): Blind Hunter (B), Edge Case Hunter (E) og Verification Gap (V). Diffen er laget mot `baseline_commit` uten loggene, specen og sprint-status.

| # | Funn | Dom | Begrunnelse | Rute |
|---|------|-----|-------------|------|
| B1+E1+E2 | `aria-live`-meldingen nullstilles aldri. En ny overgang fra skeleton til rader med samme antall gir samme tekst, så skjermleseren sier ingenting. En skeleton som ender uten rader, lar «N KI-forslag klare» bli stående | medium | Stemmer (`components/ki-boks.tsx:60-65`). Skjer når hun endrer teksten mens detaljen er åpen og får nye forslag. | patch (rettet) |
| V1+B10 | Ingen test trykker «Endre foreslått etikett», så fokusgrenen for etikett i `Oppgavefelt` er ikke testet | medium | Stemmer. Bare radene for prioritet og sammendrag er testet i `tests/e2e/ki-forslag.spec.ts`. | patch (rettet) |
| B12 | En JSDoc-linje i `components/oppgavekort.tsx` er ikke brutt | low | Stemmer. Rettes direkte. | patch (rettet) |
| B3 | Et sammendrag hun har skrevet selv i Endre, vises med ✦ som om det kom fra KI | low | Stemmer, men fantes før 4.6. Endre-skjemaet har hatt Sammendrag siden 1.7, og detaljen viser alltid ✦. Rettingen krever at dokumentet lagrer hvor verdien kom fra. | defer |
| B2 | «Frist: ingen foreslått – legg til selv» vises også når oppgaven har frist | false | Bevisst valg i Design Notes: linja sier at KI aldri foreslår frist (FR-5), og akseptkriteriet krever den uten vilkår. | avvist |
| B4+E5 | `besvarForslag` etter *Endre* kan fjerne et nyere forslag hun aldri har sett | false | Mens et kall venter, viser boksen skeletonen og ingen rader, så *Endre* på en rad kan ikke trykkes da. Ved Lagre med ny tekst fjernes det gamle feltet før det nye svaret kommer, og svaret erstatter uansett alle feltforslagene. | avvist |
| B5 | Lagre fra *Endre* skriver to ganger, og det er ikke atomisk | low | Skrivingen kan bare bli sperret ved innlasting (`skrivingSperret`), ikke mellom to kall i samme hendelse. Ingen konkret skade. | avvist |
| B6 | *Godta* gir ingen tilbakemelding når skriving er sperret | low | Samme mønster som `fullfør` og de andre kommandoene. Lagringsbanneret forklarer at skriving er sperret. | avvist |
| B7+E3 | Fullførte oppgaver får boks og ✦-prikk | low | Stemmer bare når et svar kom etter at oppgaven ble fullført (avvist som sjeldent i 4.5, E4). Forslagene er da nyttige hvis oppgaven gjenopprettes. Rettingen gir ny gren. | avvist |
| B8+E4 | Kommandoene i butikken sjekker ikke `kanSendes` | low | UI viser ingen knapper uten `kanSendes`, og `forslag` skal bli liggende (Design Notes). Ingen vei i appen når hit. | avvist |
| B9 | Knappenavnene bruker den interne nøkkelen i stedet for ledeteksten | low | Nøklene er de samme norske ordene, og tekstene er testet mot EXPERIENCE.md. Ingen avvik i dag. | avvist |
| B11 | `annonsering` bare sender videre til `kiForslagKlare` | low | Ingen skade. Kjernen eier regelen, og tekster eier teksten. | avvist |
| E6 | Fokus for prioritet faller tilbake til tekstfeltet når ingen knapp er valgt | false | Prioritet har alltid en verdi (Lav, Middels eller Høy), så én knapp er alltid valgt. | avvist |
| E7 | Fargesjekken hopper over knappene, og *Godta* bruker `text-on-pastel` i mørk modus | low | *Godta* er primærknapp og følger `button-primary` (`text-on-pastel` på pastell). Kravet gjelder teksten i boksen, og axe går uten brudd i lys og mørk modus. | avvist |

## Design Notes

- **Sammendrag har *Endre* også:** Mockupen viser bare *Godta* på sammendraget, mens FR-9 og akseptkriteriet i `epics.md` sier *Godta* og *Endre* på hver rad. PRD-en gjelder ved konflikt om hva appen skal gjøre.
- **«Frist: ingen foreslått – legg til selv»** står alltid nederst i boksen. KI foreslår aldri frist (FR-5), uansett om oppgaven har frist.
- **Forslag med KI av:** `forslag` slettes ikke når KI slås av. Slår hun KI på igjen, vises de på nytt. `kanSendes` er eneste sted som avgjør synligheten (AD-12).

## Verification

**Commands:**
- `npx vitest run tests/kjerne/ki-forslag.test.ts tests/lib/butikk.test.ts` -- forventet: alle grønne
- `npx playwright test tests/e2e/ki-forslag.spec.ts tests/e2e/ki-trigger.spec.ts tests/e2e/oppgavedetalj.spec.ts` -- forventet: alle grønne
- `npm test`, `npm run lint`, `npm run typecheck`, `npm run test:e2e` -- forventet: ingen feil
