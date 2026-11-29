---
title: 'Story 4.1: KI-kontrakt og utdrag'
type: 'feature'
created: '2026-11-28'
status: 'done'
baseline_commit: '3b4a5f6c8e4bb9e9876a643a85dfe41d25220d7b'
route: 'dispatch'
story_key: '4-1-ki-kontrakt-og-utdrag'
review_loop_iteration: 0
context:
  - '{project-root}/docs/stories/epic-4-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Serverruta (4.2), Claude-kallet (4.3), klienten (4.4) og triggeren (4.5) trenger én felles form for forespørsel og svar, og én regel for hva som sendes til KI. Uten den kan hver del sende mer enn FR-15 tillater, og svaret kan få ulik form fra server og mock.

**Approach:** Lag `kjerne/ki-kontrakt.ts` med zod-skjema for forespørsel, svar og modellsvar etter AD-6, og `kjerne/utdrag.ts` med én ren funksjon som lager utdraget etter FR-15 og AD-9. Den kaller `kanSendes`, så 🔒 og samtykke avgjøres bare der. Begge testes med Vitest og fast «nå».

## Boundaries & Constraints

**Always:**
- Ren TypeScript i `kjerne/` (AD-1). Importer bare fra `kjerne/` og `zod`. «Nå» er en `Date`-parameter (AD-5).
- `årsak` bruker `ÅRSAKER` fra `kjerne/reserve.ts`, og feltnavnene stemmer med typen `Feltnavn` der. Det er én liste, sjekket av TypeScript. Etikett, prioritet og øktformen kommer fra `kjerne/skjema.ts`.
- Utdraget er `null` når `kanSendes(oppgave, dokument)` er usann. Ellers inneholder det oppgavetekst, frist og `nå`, notater bare når de finnes og `sendAldriNotater` er av, og aldri fornavn, prosjekt, etikett, prioritet, sammendrag eller id-er.
- Hendelser og økter tas bare med ved `forslag` med `ønsker.økter` og ved `nyTid`. Perioden er fra i dag til og med i dag + 13 dager (14 kalenderdager), men aldri etter fristdagen. En hendelse eller økt fra i går som slutter i dag (slutt før start), tas også med, slik at nattevaktregelen og overlapp i 6.5 kan sjekkes.
- Hendelser har `dato`, `start` og `slutt`, og `tittel` bare når `sendHendelsestitler` er på og hendelsen ikke har `skjulTittelForKi`. Godtatte økter sendes som `opptatt` med bare tidspunkt, også fra oppgaver med 🔒 (FR-38). Ved `nyTid` er økta som skal flyttes, ikke med.
- Forespørselsskjemaet håndhever AD-9: uten `ønsker.økter` (og ikke `nyTid`) avvises et utdrag med periode, hendelser eller opptatt. Forslagskall må ønske minst ett felt eller økter.
- Modellsvaret har formen til mock-svarene fra 5.1 (`felt` med `etikett`, `prioritet` og `sammendrag` som valgfrie strenger, `økter` med `dato`, `start` og `slutt`). Det er bevisst løst, slik at 4.2 kan forkaste ugyldige felt ett og ett (FR-14). API-svaret er strengt.

**Beslutninger (Sabrina, 2026-11-28):**
- **Spørsmål 1 → A: `passerForespørsel(forespørsel, svar)` i kontrakten** (oppfølging 3a fra 2.1). Et `ok`-svar passer bare når hvert felt i `ønsker.felt` står nøyaktig ett av stedene og ingen andre felt står der (endret fra «høyst ett» 2026-11-29, se Spec Change Log), `økter` er tom uten `ønsker.økter`, og et `nyTid`-svar har tomme `felt` og `forkastet` og høyst én økt. Et `reserve`-svar passer alltid. 4.2 kaller funksjonen og gir `reserve: ugyldig` ved brudd. Da kan reserveløsningen aldri få `forkastet` med felt kallet ikke ba om.
- **Spørsmål 2 → A: `nå` sendes i hvert utdrag** som `YYYY-MM-DDTHH:mm` i lokal tid. KI trenger datoen for å unngå økter i fortiden og for å bedømme hvor nær fristen er. Det er ikke en personopplysning, og «Hva sendes til KI» endres ikke.
- **Lengde:** specen beholdes samlet (ca. 2 500 tokens), fordi akseptansekriteriene i epics.md binder kontrakt og utdrag sammen, og fordi utdraget avhenger av `utdragSkjema`.
- **Rekkefølge:** implementeringen starter først når story 3.1 er godkjent av Stine (`done`), etter arbeidsmetoden i epics.md.

**Never:**
- Ingen serverrute, mock, prompt, Claude-kall, klient eller trigger (4.2–4.5). Ingen kontroll av modellsvaret mot FR-14/FR-49 (4.2, 6.5). Ingen maskering av telefonnumre (4.10).
- Ikke endre `kjerne/reserve.ts`, `kjerne/samtykke.ts`, `kjerne/skjema.ts` eller mock-filene. Ingen nye pakker. Ingen gjentatte hendelser (5.7).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Bare felt | `forslag`, KI på, notater, `sendAldriNotater` av | tekst, frist, notater. Ingen periode, hendelser eller opptatt | N/A |
| Notater av | samme, `sendAldriNotater` på | uten notater | N/A |
| 🔒 | `skjultForKi: true` | `null` | N/A |
| KI av | `samtykke` nei, `null` eller gammel versjon | `null` | N/A |
| Fornavn | `profil.fornavn` «Ida» | «Ida» finnes ikke i utdraget | N/A |
| Med økter | `ønsker.økter`, frist om 5 dager | periode i dag–fristdagen, hendelser og opptatt i perioden | N/A |
| Lang frist | frist om 30 dager | periode i dag–i dag + 13 | N/A |
| Utenfor perioden | hendelse i går (vanlig), dagen etter fristen | ikke med | N/A |
| Nattevakt i går | i går 21:00–07:30 | med | N/A |
| Titler av | `sendHendelsestitler` av | ingen `tittel` | N/A |
| Hendelse 🔒 | `skjulTittelForKi: true`, titler på | uten `tittel` | N/A |
| Opptatt fra 🔒-oppgave | godtatt økt på en annen oppgave med 🔒 | med som opptatt | N/A |
| `nyTid` | øktId for en godtatt økt | periode med, økta selv ikke i opptatt | N/A |
| Ugyldig forespørsel | `forslag` uten `ønsker.økter`, men med hendelser | `safeParse` feiler | Ruta (4.2) avviser |
| Mock-svar | `okter-gyldig.json`, `okter-bryter-fr49.json` | `svar` passer modellsvaret | N/A |
| «Nå» | «nå» 2026-11-03 09:05 | `nå: "2026-11-03T09:05"` | N/A |
| Svar passer | `forslag` ønsker etikett og prioritet, `ok` med etikett og `forkastet: ["prioritet"]` | `passerForespørsel` sann | N/A |
| Uønsket felt | `forslag` ønsker bare økter, `ok` med `forkastet: ["etikett"]` | usann | 4.2 gir `reserve: ugyldig` |
| Felt to steder | `felt.etikett` og `forkastet: ["etikett"]` | usann | 4.2 gir `reserve: ugyldig` |
| Ønsket felt mangler | `forslag` ønsker etikett og prioritet, `ok` med bare etikett | usann | 4.2 gir `reserve: ugyldig` |
| Økter uten ønske | `ønsker.økter: false`, `ok` med én økt | usann | 4.2 gir `reserve: ugyldig` |
| `nyTid` | `ok` med to økter, eller med et felt | usann | 4.2 gir `reserve: ugyldig` |
| Reserve | alle kall, `reserve` med en årsak | sann | N/A |

</frozen-after-approval>

## Code Map

- `kjerne/samtykke.ts` -- `kanSendes(oppgave, dokument)` (`Pick<Dokument, "samtykke">`). Utdraget kaller den og gjentar ikke 🔒 eller samtykke. Ikke endre.
- `kjerne/reserve.ts:24,37` -- `ÅRSAKER` (konstant) og `Feltnavn` (bare type). Lag `FELTNAVN` i kontrakten med `satisfies readonly Feltnavn[]` og en typesjekk begge veier. Ikke endre `reserve.ts`.
- `kjerne/skjema.ts` -- `etikettSkjema`, `prioritetSkjema`, `øktForslagSkjema` (`.omit({ id: true })` for økter i svar), `Oppgave`, `Hendelse`, `Økt`, `Innstillinger`, `Dokument`.
- `kjerne/hendelser.ts` -- `slutterNesteDag` for nattevakt fra i går. `kjerne/tid.ts` -- `lokalDato`, `lokaltKlokkeslett`, `dagnummer` for perioden.
- `tests/kjerne/fikstur.ts` -- `fulltDokument()` (samtykke ja v1, `sendAldriNotater: true`, `sendHendelsestitler: false`, hendelse med 🔒). Bygg varianter med spredning.
- `tests/ki-testsett/mock/okter-*.json` -- `svar` er modellsvaret. `tests/ki-testsett/README.md:92` sier «Story 4.1 låser den endelige formen».
- `docs/architecture/.../ARCHITECTURE-SPINE.md:88-118` -- AD-6 og AD-9. PRD FR-15, FR-38, FR-39, FR-58, FR-59.

## Tasks & Acceptance

**Execution:**
- [x] `kjerne/ki-kontrakt.ts` -- `FELTNAVN`, `utdragSkjema`, `forespørselSkjema` (diskriminert på `type`, med AD-9-reglene som `superRefine`), `modellsvarSkjema` (løst), `kiSvarSkjema` (`ok` strengt med `felt`, `økter`, `forkastet`, eller `reserve` med `årsak`), typer via `z.infer`, og `passerForespørsel(forespørsel, svar): boolean` etter Beslutninger.
- [x] `kjerne/utdrag.ts` -- `lagUtdrag(oppgave, dokument, nå, kall)`. `dokument` er `Pick<Dokument, "samtykke" | "hendelser" | "økter" | "innstillinger">` og `kall` er `{ type: "forslag"; økter: boolean } | { type: "nyTid"; øktId: string }`. Gir `Utdrag | null`, og resultatet passer `utdragSkjema`.
- [x] `tests/kjerne/ki-kontrakt.test.ts` -- gyldige og ugyldige forespørsler og svar, at `årsak` er lik `ÅRSAKER`, at begge mock-svarene passer `modellsvarSkjema`, og hver rad for `passerForespørsel` i matrisen.
- [x] `tests/kjerne/utdrag.test.ts` -- én test per rad i matrisen, pluss grensene i perioden (i dag, i dag + 13, i dag + 14, fristdagen), frist i fortiden, ingen frist med `nyTid`, og at `JSON.stringify(utdrag)` aldri inneholder fornavn, prosjekt eller id-er.
- [x] `tests/ki-testsett/README.md` -- bytt setningen «Story 4.1 låser den endelige formen …» med at formen er låst av `modellsvarSkjema` i `kjerne/ki-kontrakt.ts`. Lukker oppfølging b fra 5.1.

**Acceptance Criteria:**
- Given `kjerne/ki-kontrakt.ts`, when forespørsler og svar fra AD-6 valideres, then godtas de gyldige formene og alle andre avvises.
- Given `kjerne/utdrag.ts` og `kjerne/ki-kontrakt.ts`, when det søkes etter `Date.now(`, `new Date()`, `skjultForKi` og `samtykke.svar`, then finnes ingen treff, og importene er bare fra `kjerne/` og `zod`.
- Given `npm test`, `npm run lint` og `npm run typecheck`, when de kjøres, then går de uten feil.

### Review Findings

Gjennomgang 2026-11-29 (Sabrina) av commit `ed4f753` med `bmad-code-review` (Blind Hunter, Edge Case Hunter, Verification Gap, Acceptance Auditor). Fokus: personvernreglene (FR-15, FR-38, FR-58, AD-9), `modellsvarSkjema`, `passerForespørsel`, de tre utsatte punktene og samsvar med spec 4.2. Personvernreglene og samsvaret med spec 4.2 holder.

- [x] [Review][Decision] `passerForespørsel` krever «høyst ett», mens `epic-4-context.md` krever at hvert ønsket felt ender med verdi eller i `forkastet` — Sabrina valgte B: strammet inn til «nøyaktig ett» (se Spec Change Log).
- [x] [Review][Patch] Ingen test viser at avhukede økter i perioden er med i `opptatt` [tests/kjerne/utdrag.test.ts]
- [x] [Review][Patch] Ingen test viser at `modellsvarSkjema` godtar og fjerner ukjente nøkler, som 4.2 er avhengig av [tests/kjerne/ki-kontrakt.test.ts]
- [x] [Review][Patch] Specen sto som `done` mens sprint-status sto som `review` [docs/stories/spec-4-1-ki-kontrakt-og-utdrag.md:5] — satt til `review` under gjennomgangen, og til `done` da Sabrina godkjente 2026-11-29
- [x] [Review][Patch] Kommentaren på 4-1-linja i sprint-status sa fortsatt «venter på at Stine godkjenner 3.1» [docs/stories/sprint-status.yaml:71]
- [x] [Review][Defer] Gjentatte hendelser utvides ikke i `lagUtdrag` [kjerne/utdrag.ts:94] — deferred: 5.7 må utvide forekomstene i perioden
- [x] [Review][Defer] Passert frist gir `nyTid` og forslag med økter en tom kalender [kjerne/utdrag.ts:90] — deferred: 4.5 avgjør om kallet skal gjøres
- [x] [Review][Defer] Nattevakt fra i går har `dato` før `periode.fra` [kjerne/utdrag.ts:38] — deferred: prompten (4.3) og overlappsjekken (6.5) må vite det

**Status for de utsatte punktene fra runde 1:** punkt 1 (ønsket felt som mangler) er løst med beslutning B og `kontrollerModellsvar` i 4.2. Punkt 2 (begge nøklene i `modellsvarSkjema`) står åpent for 4.3. Spec 4.2 bygger bevisst på det. Punkt 3 (kommentaren i `reserve.ts`) står åpent, fordi spec 4.1 og 4.2 forbyr å endre `reserve.ts`.

**Avvist:**
- `low`: En hendelse fra i går som slutter kl. 00:00, regnes som nattevakt. Det sendes bare et tidspunkt uten overlapp, og det er uklart om midnatt er «slutter i dag».
- `false`: `passerForespørsel` sjekker ikke økters dato mot perioden. Det er FR-49-kontrollen i 6.5, og specen sier at den ikke hører til her.
- `low`: `review_loop_iteration` er ikke telt opp. Kosmetisk.
- `false`: Feltnavnene i skjemaene er ikke typesjekket mot `FELTNAVN`. `svar.felt[navn]` i `passerForespørsel` gir allerede kompileringsfeil hvis `FELTNAVN` får et felt som `kiSvarSkjema` mangler.
- `false`: Forslaget i utsatt punkt 3 gir importsyklus. En `import type` forsvinner ved kompilering.
- `low`: Ingen test for `tittel: ""` eller ugyldige klokkeslett i økter. `hendelseSkjema` krever `min(1)`, og 4.2 bruker det samme øktskjemaet.
- `low`: Ingen test for `nyTid` med passert frist eller ukjent `øktId`. Triagert i runde 1 (#9, #11).
- `low`: Forespørselen godtar `fra` > `til` og `nyTid` med kalender uten periode. Bare en endret klient kan sende det, med studentens egne data (som #6 og #7).
- `false`: `new Date(...)` i `fraDagnummer` bryter AD-5. Den gjør bare om et tall og leser ikke klokka.
- `false`: `opptatt` tar «alle», ikke bare «godtatte», økter. KI-forslag ligger i `oppgave.forslag`, så alt i `dokument.økter` er godtatt.
- `low`: Formatering i `deferred-work.md`. Kosmetisk.

## Implementation Notes

- **Tom periode** (frist før i dag): `periode` utelates, og `hendelser` og `opptatt` er tomme lister. Da sendes ingen periode der `fra` er etter `til`.
- **Opptatt** tar med alle økter i `dokument.økter` (også avhukede og økter på samme oppgave), unntatt økta som flyttes ved `nyTid`.
- **Nattevakt fra i går** gjelder bare dagen før periodens første dag (i dag), og bare når perioden ikke er tom.
- **`nå`** valideres med `z.iso.datetime({ local: true, precision: -1 })` pluss en regex, fordi zod ellers godtar `…T09:05Z`.
- **Forespørselsskjemaet** avviser også samme felt to ganger i `ønsker.felt`. `nyTid` krever ikke periode i utdraget.
- **`modellsvarSkjema`** bruker `z.object` (ikke strengt, ukjente nøkler fjernes), og verdiene er bare strenger. Om formen passer `zodOutputFormat`, avgjør 4.3.
- `lagUtdrag` tar oppgaven som `Pick<Oppgave, "tekst" | "frist" | "notater"> & Parameters<typeof kanSendes>[0]`, så feltnavnet for 🔒 ikke står i fila (akseptansekriteriet med grep).

## Spec Change Log

- **2026-11-29, Sabrina (gjennomgang av 4.1): beslutning 1A strammet inn fra «høyst ett» til «nøyaktig ett».**
  - Før: et `ok`-svar på et forslagskall passet når hvert ønsket felt sto *høyst* ett sted. Da kunne et ønsket felt mangle både i `felt` og `forkastet`, og feltet fikk verken verdi eller reserveforslag (utsatt punkt 1, triage #3).
  - Nå: hvert felt i `ønsker.felt` må stå *nøyaktig* ett sted, i `felt` eller i `forkastet`. Det samsvarer med `epic-4-context.md` («Hvert ønsket felt må ende enten med en verdi eller i `forkastet`»).
  - Hvorfor nå: spec 4.2 forbyr endringer i `kjerne/ki-kontrakt.ts`, og `kontrollerModellsvar` i 4.2 legger allerede manglende felt i `forkastet`. Testen i 4.2 som krever at hvert `ok`-resultat passer `passerForespørsel`, kontrollerer dermed regelen automatisk.
  - Endret: `passerForespørsel` i `kjerne/ki-kontrakt.ts`, beslutningsteksten i den låste delen, og en ny rad «Ønsket felt mangler» i matrisen. Nye tester i `tests/kjerne/ki-kontrakt.test.ts`.

## Review Triage Log

Runde 1 (Blind Hunter, Edge Case Hunter, Verification Gap):

| # | Funn | Dom | Bevis | Rute |
|---|------|-----|-------|------|
| 1 | Testen «hendelser og opptatt er sortert etter tid» sjekker aldri rekkefølgen på `opptatt` eller to elementer samme dag (VG + Blind) | medium | Forhåndsverifisert av VG-laget. Testen har bare hendelser og sjekker bare `dato` | patch |
| 2 | Testen for mock-filene leser `tests/ki-testsett/mock/…` relativt til mappa testen kjøres fra | low | `readFileSync` med relativ sti. Det er en direkte retting å bruke `import.meta.url` | patch |
| 3 | `passerForespørsel` godtar et `ok`-svar der et ønsket felt verken står i `felt` eller `forkastet`, og da får feltet heller ikke reserveforslag | maybe-false | Specen sier «høyst ett av stedene», så koden følger intensjonen. Det skader bare hvis 4.2 bygger svar uten å flytte manglende felt til `forkastet`. Det avgjøres når 4.2 lages | defer (medium, uverifisert) |
| 4 | `modellsvarSkjema` krever både `felt` og `økter`, og avviser `null`. Svar uten den ene nøkkelen går dermed helt til reserve | maybe-false | Med strukturert utdata (`zodOutputFormat`, 4.3) kommer alle påkrevde nøkler. Det avgjøres i 4.3 | defer (medium, uverifisert) |
| 5 | Kommentaren i `kjerne/reserve.ts` sier at `ki-kontrakt.ts` «finnes ikke ennå», og at 4.1 bør importere listene | low | Stemmer, kommentaren er utdatert. Specen forbyr å endre `reserve.ts`, og har selv bestemt `FELTNAVN` med typesjekk begge veier | defer |
| 6 | `utdragSkjema` sjekker ikke at `fra` ≤ `til`, at elementene ligger i perioden, eller at perioden er høyst 14 dager | low | `lagUtdrag` lager aldri slike utdrag. Bare en endret klient kunne sende dem, og det er studentens egne data | avvist |
| 7 | En forespørsel med `periode` men uten `hendelser` eller `opptatt` godtas | low | `lagUtdrag` sender alltid alle tre sammen. Det gjelder samme klientsak som 6 | avvist |
| 8 | Ugyldig `Date` som «nå» gir `NaN` i utdraget | low | «Nå» kommer fra klokka i butikken og er aldri ugyldig. En vakt gir mer kode | avvist |
| 9 | `nyTid` med en `øktId` som ikke finnes, lager likevel et utdrag | low | Det skjer bare ved feil hos den som kaller. En vakt gir en ny gren | avvist |
| 10 | Gjentatte hendelser blir ikke utvidet | false | Intensjonen sier «Ingen gjentatte hendelser (5.7)» | avvist |
| 11 | `nyTid` med passert frist sendes uten periode | low | Design Notes bestemmer at perioden er tom når fristen er passert. Om kallet skal gjøres da, avgjør 4.5 | avvist |
| 12 | Personverntesten mangler notater med bare mellomrom, og titler ved kall med bare felt | false | Notater trimmes til `null` når oppgaven lagres (1.6). «bare felt»-testen har `sendHendelsestitler` på og forventer ingen hendelser | avvist |
| 13 | Påstand: resultatet passer ikke `utdragSkjema` når «nå» er ugyldig | low | Samme som 8 | avvist |

## Design Notes

- **Perioden** regnes i dagnummer (`dagnummer`), ikke i millisekunder, så sommertid ikke gir feil: `til = min(i dag + 13, frist)`. Er fristen før i dag, blir perioden tom, og hendelser og opptatt blir tomme lister.
- **Tre skjema:** `utdragSkjema` og `forespørselSkjema` (nettleser → server), `modellsvarSkjema` (Claude/mock → server, løst) og `kiSvarSkjema` (server → nettleser, strengt). Det API-et returnerer, inneholder bare verdier som har bestått kontrollen.

```ts
type Utdrag = {
  oppgave: { tekst: string; frist: string | null; notater?: string };
  nå: string; // "YYYY-MM-DDTHH:mm", lokal tid
  periode?: { fra: string; til: string };
  hendelser?: { dato: string; start: string; slutt: string; tittel?: string }[];
  opptatt?: { dato: string; start: string; slutt: string }[];
};
```

## Verification

**Commands:**
- `npx vitest run tests/kjerne` -- forventet: alle grønne
- `npm test`, `npm run lint`, `npm run typecheck` -- forventet: ingen feil
- `grep -nE 'Date\.now\(|new Date\(\)|skjultForKi|samtykke\.svar' kjerne/ki-kontrakt.ts kjerne/utdrag.ts` -- forventet: ingen treff
