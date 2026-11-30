---
title: 'Story 6.2: Endre, slette og huke av en økt'
type: 'feature'
created: '2026-11-30'
status: 'done'
baseline_commit: '4a67070040402bb4478203736ea86853f7aa5471'
route: 'dispatch'
story_key: '6-2-endre-slette-og-huke-av-en-økt'
review_loop_iteration: 0
context:
  - '{project-root}/docs/stories/epic-6-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Etter 6.1 kan studenten legge inn økter, men ikke flytte, slette eller huke dem av. Planen følger ikke det som faktisk skjer, og passerte økter blir stående i «Forfalt» for alltid (FR-56, FR-64).

**Approach:** Hver økt i oppgavedetaljen får en «…»-meny med *Endre tid* (det lille skjemaet fra 6.1, fylt ut med øktas verdier) og *Slett* (bekreftes i slettedialogen). Øktkortet i listene får en avkrysningsring som setter `økt.avhuket`; økta står med strek over til dagen er over, og oppgaven blir ikke fullført.

## Boundaries & Constraints

**Always:**
- **Butikken:** tre nye kommandoer etter mønsteret til `endreHendelse`, `slettHendelse` og `fullfør`: endre tid (validerer med `validerØkt`, endrer bare `dato`, `start` og `slutt` på den ene økta, beholder `id`, `kilde`, `avhuket` og `createdAt`), slette én økt, og huke av (setter `avhuket` til `nå`). Alle går via `redigerbart()` og gir `boolean`; sperret skriving, ukjent økt eller fullført oppgave endrer ingenting. Ingen KI-kall.
- **«…»-menyen** bruker `Meny` (`components/meny.tsx`) på hver økt i detaljen, med navnet «Mer for <økt>». Valgene er *Endre tid* og *Slett*. Den vises bare når oppgaven er aktiv.
- ***Endre tid*** åpner `Oktskjema` på raden, fylt ut med øktas dato, start og slutt, og med et eget navn («Endre økt»). Samme validering og feiltekster som «+ Legg til økt». *Lagre* og *Avbryt* lukker skjemaet og gir fokus tilbake til «…»-knappen.
- ***Slett*** åpner `Slettedialog` med «Slette økta? Det kan ikke angres.» (EXPERIENCE.md:251). *Avbryt* har fokus først. Etter sletting går fokus til neste økt, ellers til «+ Legg til økt».
- **n/N** regnes på nytt av kjernen etter endring og sletting (ingenting lagres).
- **Ringen** står på øktkortet i listene, med navnet «Huk av: Økt n/N – <oppgave>», 44 px trykkflate og samme utseende som på oppgavekortet (fylt med hake når avhuket). En avhuket økt har strek over tittelen og står i lista til dagen er over (`øktVises`); deretter forsvinner den. Den teller ikke lenger i «Forfalt».
- **Detaljen** viser avhukede økter med strek over.
- **Faste tekster** i `kjerne/tekster.ts`, sjekket mot EXPERIENCE.md.

**Beslutninger (Abhira, 2026-11-30):**
- **1 → A: ringen er en bryter.** Trykk på en fylt ring setter `avhuket` tilbake til `null`. Navnet er da «Angre avhuking: Økt n/N – <oppgave>». Ingen snackbar. Begrunnelse: økta står synlig med strek over til dagen er over, så det enkleste er å trykke på ringen igjen.
- **Lengde:** specen holdes samlet (ca. 2 700 tokens), som 6.1.

**Never:**
- Ingen Kalender-visning av økter: 5.6 er ikke ferdig, så den blir en egen liten story (avtale med Lena 2026-11-30).
- Ingen fullføre-dialog eller økter i Arkiv (6.3), ingen øktvarsler (6.8), ingen *Foreslå ny tid* (6.9).
- Ingen endring av skjemaet, `kjerne/okter.ts`, `server/`, `app/api/` eller `lib/ki/`.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Endre tid | økt 4.12 10–12 → 5.12 14–15 | bare den økta endres; `avhuket`, `kilde`, `id` uendret; n/N og plass i lista følger ny dato | N/A |
| Endre ugyldig | slutt før start | ingenting lagres | «Slutt må være etter start» ved feltet; innholdet beholdes |
| Slett | tre økter, slett 2/3 | dialogen, så er økta borte, og de to andre er 1/2 og 2/2 | N/A |
| Slett avbrutt | *Avbryt* i dialogen | ingenting endres | N/A |
| Huk av i dag | økt i dag, ikke avhuket | `avhuket` satt; strek over; står i «I dag»; oppgaven er ikke fullført | N/A |
| Angre | trykk på fylt ring | `avhuket` blir `null`; streken forsvinner; en passert økt står igjen i «Forfalt» | N/A |
| Huk av forfalt | økt i går i «Forfalt» | forsvinner fra lista | N/A |
| Dagen er over | avhuket økt fra i går | vises ikke i lista; vises med strek i detaljen | N/A |
| Fullført oppgave | oppgaven er fullført | ingen «…»-meny; kommandoene gir `false` | N/A |
| Sperret skriving | lagring blokkert | ingenting endres, kommandoene gir `false` | N/A |

</frozen-after-approval>

## Code Map

- `components/oktskjema.tsx:25-44,104,110-115` -- `Oktskjema({ start?, vedLagre, vedAvbryt })`: kan fylles ut via `start`; navnet er hardkodet til `ØKTER.skjema` («Ny økt») på linje 104 og trenger en prop; fokus på Dato ved start; Esc er *Avbryt*.
- `components/oppgavedetalj.tsx:198-250` -- `Oktliste` med `skjemaÅpent` og `lukk()` (fokus tilbake med `requestAnimationFrame`); radene er `<li data-okt-id>` med dato og tid (222-227), uten meny. `aktiv` (205).
- `components/oktkort.tsx:9-10,154-204` -- kortet er en `div` med lenke over hele kortet (`after:inset-0`, 190). Ringen settes før `<p>` på linje 179 i en `flex items-start gap-3`, og knappen trenger `relative z-10` for å ligge over lenken. Brukes i `components/oppgaveliste.tsx:193,274`.
- `components/oppgavekort.tsx:83-96,137-155` -- mønster for ringen (`aria-label`, 44 px, `data-ring`, `bg-accent`, `HakeIkon`, `line-through`). Økter trenger ikke animasjon, `visning.avhukes` eller snackbar.
- `components/meny.tsx:13,19,55-58` -- `Meny({ navn, valg, menynavn?, knappData?, children })`, laget for gjenbruk i 6.2; tastatur og fokus er ferdig. Brukes i `components/arkivrad.tsx:42-53`.
- `components/bekreftelsesdialog.tsx:8,21-39` -- `Slettedialog({ åpen, tittel, tekst, vedSlett, vedLukk })`, laget for gjenbruk i 6.2. Brukt i `components/hendelsesdetalj.tsx:113-116` med `SLETT_HENDELSE` (`kjerne/tekster.ts:196-199`).
- `kjerne/okt-utkast.ts:39,60` -- `validerØkt`, `nyØkt`. Trenger en hjelper som lager et utkast fra en økt.
- `kjerne/okt-liste.ts:33,41,50` -- `oppgavensØkter`, `øktVises` (avhuket økt vises til dagen er over), `øktelementer` (n/N, ingenting lagret).
- `lib/store/index.ts:294-298,482-500,502-512,560` -- `redigerbart()`, `endreHendelse`, `slettHendelse`, `leggTilØkt`, `fullfør`.
- `kjerne/tekster.ts:207-221` -- `ØKTER`, `øktTittel`. EXPERIENCE.md:83, :247, :251 og DESIGN.md:443, :446 -- avhuket økt, forfalt til den hukes av, livsløp rad 6, ring.
- `tests/e2e/okter.spec.ts:10-87` -- hjelpere (`oppgave`, `økt`, `start`, `detalj`, `øktkort`, `detaljøkter`, `fyllUt`, `tilLista`) og fast klokke `FREDAG` 2026-12-04.

## Tasks & Acceptance

**Execution:**
- [x] `kjerne/okt-utkast.ts` -- utkast fra en eksisterende økt, og ren endring av tid -- én regel for validering
- [x] `lib/store/index.ts` -- `endreØktTid`, `slettØkt`, `hukAvØkt` (bryter: setter eller fjerner `avhuket`, beslutning 1) via `redigerbart()`
- [x] `kjerne/tekster.ts`, `tests/kjerne/tekster.test.ts` -- «Endre tid», «Slett», «Endre økt», «Slette økta? Det kan ikke angres.», menynavn og ringnavn
- [x] `components/oktskjema.tsx` -- navnet som prop
- [x] `components/oppgavedetalj.tsx` -- «…»-meny per økt, *Endre tid* på raden, slettedialogen, strek over avhukede, fokus
- [x] `components/oktkort.tsx` -- ringen og strek over
- [x] `tests/kjerne/…`, `tests/lib/butikk.test.ts` -- hver rad i matrisen
- [x] `tests/e2e/okter.spec.ts` -- mobil og PC: *Endre tid*, *Slett* med dialog og n/N, ringen og angre med ringen, forfalt som forsvinner, fullført oppgave uten meny, tastatur i menyen, axe i lys og mørk modus

**Acceptance Criteria:**
- Given «…»-menyen på en økt, when studenten velger *Endre tid* og lagrer, then er bare den økta endret, og lista viser ny dato og n/N.
- Given `npm test`, `npm run lint`, `npm run typecheck` og `npm run test:e2e`, when de kjøres, then går de uten feil.

## Implementation Notes

- **Kjerne:** `utkastFraØkt` og `endretØkt` i `kjerne/okt-utkast.ts` (endrer bare `dato`, `start` og `slutt`).
- **Butikken:** `endreØktTid` (validerer, skriver ikke når ingenting er endret), `slettØkt` og `hukAvØkt` (bryter: `avhuket` settes til `nå` eller tilbake til `null`), alle via `redigerbart()` og en felles sjekk `redigerbarØkt()`. Gir `false` ved ukjent økt, fullført oppgave, sperret skriving eller uten `nå`.
- **Tekster:** `ØKTER` har «Endre tid», «Slett», «Endre økt» og «(huket av)»; `SLETT_ØKT` for dialogen; `øktMenyNavn` («Mer for Økt n/N – <oppgave>») og `øktRingNavn` («Huk av: …» / «Angre avhuking: …»). Sjekket mot EXPERIENCE.md.
- **UI:** `Oktskjema` har prop `navn`. I detaljen har hver økt på en aktiv oppgave en «…»-meny; *Endre tid* åpner skjemaet på raden (ett skjema om gangen), *Slett* åpner slettedialogen, og fokus går til neste økts «…» eller «+ Legg til økt». Avhukede økter har strek over og skjult tekst «(huket av)». Øktkortet har ringen (44 px) og strek over, uten animasjon og snackbar.
- **Valg agenten tok:** skjult tekst «(huket av)» i detaljen (står ikke i EXPERIENCE); menynavnet bruker økttittelen; når ringen på en forfalt økt hukes av og kortet forsvinner, går fokus til neste ring, så forrige, så skrivefeltet eller den flytende knappen.
- **Endrede tester:** e2e-hjelperen `detaljtider` leser bare `[data-okt-tid]`, siden raden nå har menyknappen; 6.1-testen «ingen ring ennå» sjekker nå ringens navn.
- **Verifisering:** `npm test` 990 grønne, lint og typecheck uten feil, `tests/e2e/okter.spec.ts` 46 grønne. Hel e2e: 723 grønne, 2 feil på mobil i `oppstart.spec.ts:245` og `personvern.spec.ts:237` (tidsavbrudd); filene ga 126 grønne ved ny kjøring sammen med `oppgavedetalj` og `oppgaveliste`.

- **Etter gjennomgangen:** `ringer()` i `components/fokus.ts` finner både oppgave- og øktringer og brukes av begge kortene (og vakten i `components/oppgaver.tsx`); skjult «(huket av)» på øktkortet; ubrukt gren i `slett` fjernet; nye e2e for fokus fra oppgave til økt, eneste ring og ett skjema om gangen, og butikktest for økt uten oppgave.
- **Verifisering etter rettingene:** `npm test` 991 grønne, lint og typecheck uten feil, hel e2e 731 grønne og 38 hoppet over, ingen feil (12,6 min).

## Spec Change Log

## Review Triage Log

Gjennomgang 1 (2026-11-30): Blind Hunter (B), Edge Case Hunter (E), Verification Gap (V).

| # | Kilde | Funn | Vurdering | Begrunnelse | Rute |
|---|---|---|---|---|---|
| 1 | V | Ringen på oppgavekortet hopper over øktringer når fokus flyttes (`ringer()` i `components/fokus.ts` tar bare `data-ring-id`) | medium | Forhåndsverifisert: med oppgave og økt i «I dag» går fokus forbi økta. Øktringen bruker en egen `alleRinger()`. | patch |
| 2 | V, B | Reservene for fokus etter avhuking av forfalt økt (forrige ring, skrivefelt/knapp) er ikke testet | low | Forhåndsverifisert: bare «neste ring» er testet. | patch |
| 3 | V | «Ett skjema om gangen» har ingen test | low | Forhåndsverifisert. | patch |
| 4 | B | Øktkortet i lista sier ikke til skjermleser at økta er huket av | medium | Stemmer: bare streken og navnet på ringen viser det; detaljen har «(huket av)». | patch |
| 5 | B | Grenen `if (skjema === id) settSkjema(null)` i `slett` kan ikke nås | low | Stemmer: menyen er skjult mens radens skjema er åpent, og dialogen er modal. Direkte sletting. | patch |
| 6 | B | Butikken testes ikke for økt der oppgaven er borte | low | Stemmer; én test. | patch |
| 7 | B, E, V | Innhold i et åpent skjema forsvinner uten varsel når et annet skjema åpnes | low | Følger «ett skjema om gangen». Et varsel krever en ny dialog. | avvist |
| 8 | B, E | Ingen melding når kommandoene gir `false` av andre grunner enn validering | low | Samme mønster som resten av appen (4.6 B6, 6.1 #6); banneret forklarer sperret skriving. | avvist |
| 9 | B | Menynavnet regner n/N i komponenten | false | `oppgavensØkter` og `øktelementer` sorterer begge med `sammenlignØkter`, så tallene kan ikke skille lag. | avvist |
| 10 | E | Sletter man siste økt mens «+ Legg til økt»-skjemaet er åpent, faller fokus til `body` | low | Sjeldent, og rettingen gir en ny gren. | avvist |
| 11 | E | Safari fokuserer ikke knapper ved museklikk, så fokus flyttes ikke | low | Gjelder bare mus, der fokus ikke trengs; samme som ringen på oppgavekortet. | avvist |
| 12 | B | Ringen har ikke `aria-pressed` | low | Navnet skifter mellom «Huk av» og «Angre avhuking», som på oppgavekortet (testet uten `aria-pressed` i 2.2). | avvist |
| 13 | B | Agentens valg («(huket av)», menynavnet) står ikke som beslutninger | low | De står i Implementation Notes og vises i gjennomgangen; rettingen er å endre specen. | avvist |
| 14 | B, E | To e2e-feil på mobil er ikke ført som åpent punkt; AC krever hel e2e uten feil | low | Tidsavbrudd under last, grønne ved ny kjøring. Føres i `issues.md` under «følg med på om e2e er stabil». | avvist |
| 15 | B | Spec `in-review` mot sprint-status `in-progress` | false | Arbeidsflyten oppdaterer sprint-status når gjennomgangen er ferdig. | avvist |

## Design Notes

- **Ingen animasjon eller snackbar ved avhuking av økt:** økta blir stående med strek over, så det er ingenting å flytte eller angre fra et annet sted (EXPERIENCE.md:83).
- **Ring bare i listene:** detaljen har menyen; der vises avhuking som strek over. EXPERIENCE nevner ringen for øktkort i listene.
- ***Endre tid* på en avhuket økt** beholder `avhuket`.

## Verification

**Commands:**
- `npm test`, `npm run lint`, `npm run typecheck` -- forventet: ingen feil
- `npx playwright test tests/e2e/okter.spec.ts tests/e2e/oppgavedetalj.spec.ts tests/e2e/oppgaveliste.spec.ts` -- forventet: grønne
- `npm run test:e2e` -- forventet: ingen feil
