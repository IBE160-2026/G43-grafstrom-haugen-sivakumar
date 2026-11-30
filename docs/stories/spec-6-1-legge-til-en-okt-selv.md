---
title: 'Story 6.1: Legge til en økt selv'
type: 'feature'
created: '2026-11-30'
status: 'done'
baseline_commit: 'e314adafb9090567232200103e9675829c002d5e'
route: 'dispatch'
story_key: '6-1-legge-til-en-økt-selv'
review_loop_iteration: 0
context:
  - '{project-root}/docs/stories/epic-6-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Studenten kan ikke planlegge når hun skal jobbe med en oppgave. Uten KI er «+ Legg til økt» eneste måte å få økter på (FR-51), og etter faglærers råd 2026-11-30 bruker appen ikke betalt KI.

**Approach:** «+ Legg til økt» i oppgavedetaljen lar henne velge dag, start og slutt. Økta lagres i `økter` med `kilde: "manuell"`, uten grensene i FR-49. Kjernen plasserer øktene i de smarte listene som «Økt n/N – <oppgave>», og de følger oppgaven ved sortering og filter.

## Boundaries & Constraints

**Always:**
- **Lagring:** ny kommando i butikken, etter mønsteret til `opprettHendelse`: validerer, lager `{ id: crypto.randomUUID(), oppgaveId, dato, start, slutt, kilde: "manuell", avhuket: null, createdAt }` og sjekker mot `øktSkjema`. Går via `redigerbart()`, så sperret skriving endrer ingenting. Ingen KI-kall.
- **Validering:** dato og klokkeslett må være gyldige, og slutt må være etter start (samme dag). Feilene vises ved feltet med tekstene i `SKJEMAFEIL`, og innholdet beholdes. Ingen grenser fra FR-49 (lengde, tidsrom, fortid, frist eller overlapp).
- **Knappen** vises på alle aktive oppgaver, også med KI av og 🔒 (FR-51, FR-38). Ikke på fullførte oppgaver (6.3).
- **Detaljen** lister oppgavens økter (dato og tid, sortert etter dato og start) over knappen. *Endre tid*, *Slett* og avhuking kommer i 6.2.
- **Nummerering:** kjernen regner n/N. N er antall økter på oppgaven; n er plassen når øktene er sortert etter dato og start. Ingenting av dette lagres.
- **Listene (FR-21, FR-24–26):** hver økt står i lista for sin dato (samme regel som frist), og en økt som ikke er huket av når dagen er over, står i «Forfalt». På samme dato står økter først, etter starttid, så oppgavene. Øktene teller i `antall` i gruppeoverskriften; hendelser teller ikke. Ved Prioritet eller Nyeste står økta rett etter oppgaven sin. Filteret gjelder oppgaven: økta vises bare når oppgaven passerer. Bare økter til aktive oppgaver vises.
- **Øktraden** (`session-card`): «Økt n/N – <oppgave>» med tiden som merkelapp, uten avkrysningsring (6.2). Trykk åpner oppgavens detalj. Faste tekster i `kjerne/tekster.ts`.
- **Tilgjengelighet:** knapper og felt har navn, trykkflater minst 44 px, axe uten brudd i lys og mørk modus.

**Beslutninger (Abhira, 2026-11-30):**
- **1 → B: kalenderdelen hører ikke til 6.1.** Visningen av økter i Kalender (hul ring på mobil, klokkeslett på PC) bygges i 5.6 eller en liten oppfølging etter 5.6. 6.1 kan implementeres nå. Kjernen gir øktene og plasseringen deres, så kalenderen kan bruke den samme regelen. Avtales med Lena.
- **2 → A: et lite skjema rett i detaljen.** «+ Legg til økt» åpner dato, start og slutt med *Lagre* og *Avbryt* under øktene. *Avbryt* lukker uten å lagre, og fokus går tilbake til knappen. *Endre tid* i 6.2 skal bruke det samme skjemaet.
- **Lengde:** specen holdes samlet (ca. 2 900 tokens), som 4.6 og 4.7.

**Never:**
- Ingen visning i Kalender (beslutning 1).
- Ingen endring av skjemaet eller ny skjemaversjon. Ikke endre `kjerne/okter.ts` (6.4), `kjerne/reserve.ts`, `server/`, `app/api/` eller `lib/ki/`.
- Ingen KI-forslag til økter, ingen øktvarsler (6.8) og ingen *Foreslå ny tid* (6.9).
- Ingen *Endre tid*, *Slett*, avhuking eller fullføre-dialog (6.2, 6.3).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Legg til | aktiv oppgave, 4.12 kl. 10–12 | økt lagret med `kilde: "manuell"`; vises i detaljen og i lista for 4.12 som «Økt 1/1 – <oppgave>» | N/A |
| Nummerering | tre økter 6.12, 4.12, 5.12 | 4.12 er 1/3, 5.12 er 2/3, 6.12 er 3/3 | N/A |
| Ugyldig tid | slutt 10:00, start 12:00 | ingenting lagres | «Slutt må være etter start» ved feltet; innholdet beholdes |
| Ingen grenser | 15 min, kl. 02:00, i går, etter fristen, overlapper | lagres | N/A |
| Forfalt | økt i går, ikke huket av | står i «Forfalt» | N/A |
| Samme dato | økt 4.12 kl. 09 og oppgave med frist 4.12 | økta står før oppgaven | N/A |
| Antall | «I dag» med 2 oppgaver, 1 økt, 1 hendelse | overskriften viser 3 | N/A |
| Filter | filter Jobb, økt på en Skole-oppgave | økta vises ikke | N/A |
| KI av / 🔒 | oppgave med 🔒 eller KI av | knappen vises og virker | N/A |
| Sperret skriving | lagring blokkert | ingenting lagres, kommandoen gir `false` | N/A |

</frozen-after-approval>

## Code Map

- `kjerne/skjema.ts:72-81,125,136,148` -- `øktSkjema` (`id`, `oppgaveId`, `dato`, `start`, `slutt`, `kilde: "ki" | "manuell"`, `avhuket`, `createdAt`), `økter` i dokumentet, type `Økt`. Ikke endre.
- `lib/store/index.ts:459-469` -- `opprettHendelse`: mønster for den nye kommandoen. Ingen kommando legger til økter i dag; bare `slettOppgave` fjerner dem via `utenOppgaver` (`kjerne/oppgave.ts:152-161`). `antallØkter` (`kjerne/oppgave.ts:163`).
- `kjerne/smarte-lister.ts:18-23,43,59-70,76-97` -- `Listeelement` har kommentaren «6.1 legger til `{ type: "økt", … }` (teller i `antall`)»; `smarteLister({ oppgaver, hendelser }, nå)` tar et objekt så økter kan legges til; `listeFor(frist)`, `sammenlignOppgaver`, hendelser først i «I dag».
- `kjerne/filter.ts:35,48,53,60,75` -- `passerFilter`, `etterPrioritet`, `etterNyeste`, `sammenligning`, `flatListe(oppgaver, sortering)` (bare `Oppgave[]` i dag). Økter skal etter oppgaven sin og filtreres med oppgavens `passerFilter`.
- `kjerne/tid.ts:29` -- `tilMinutter`. `kjerne/hendelser.ts:46,74` -- `validerHendelse`, `visTid` (mønster for validering og visning av tid).
- `components/oppgaveliste.tsx:51-52,67-78,171-190,194,203,236-266,284` -- henter dokumentet med `useButikk`, `lister`/`flat`-memoene, flat gren og `Kort` som velger på `element.type`, antall i overskriften. Legg til en gren for økt.
- `components/hendelsesrad.tsx:19-63` -- mønster for raden: tid i `text-meta`, tittel som `Link` med `after:inset-0`. Øktraden lenker til `/?oppgave=<oppgaveId>`.
- `components/oppgavedetalj.tsx:107,136,162,164-181` -- `antallØkter`, 🔒-notatet, `KiBoks`, feltene i `<dl>`. Øktene og knappen settes inn etter `<dl>`.
- `components/hendelsesfelt.tsx:20,122,177` -- `gyldigTidsrom`, `type="time"`, `type="date"`; `SKJEMAFEIL` i `kjerne/tekster.ts:108-113`. Gjenbruk feltene og feiltekstene.
- `docs/ux-designs/ux-G43-grafstrom-haugen-sivakumar-2026-11-09/EXPERIENCE.md:80,84-85,103,155-157,246-251` og `DESIGN.md:130-134,256-258,443,466` -- `session-card`, gruppeantall, filter, `add-session-button` (sekundær knapp, `accent-ink`), forfalt, livsløp.
- `tests/e2e/ny-hendelse.spec.ts` (5.3) og `tests/e2e/dagens-hendelser.spec.ts` (5.4) -- mønster for e2e med dato og tid og for rader i «I dag».

## Tasks & Acceptance

**Execution:**
- [x] `kjerne/okt-liste.ts` (ny) eller `kjerne/smarte-lister.ts` -- n/N, plassering i listene (dato, forfalt), økter før oppgaver på samme dato, `antall` med økter -- én ren regel
- [x] `kjerne/filter.ts` -- `flatListe` og filter tar økter: økta rett etter oppgaven og bare når oppgaven passerer
- [x] `lib/store/index.ts` -- `leggTilØkt(oppgaveId, { dato, start, slutt })` via `redigerbart()`
- [x] `kjerne/tekster.ts`, `tests/kjerne/tekster.test.ts` -- «+ Legg til økt», «Økt n/N – <oppgave>» og knappenavn, sjekket mot EXPERIENCE.md
- [x] `components/` -- øktraden i lista, øktene og «+ Legg til økt» i detaljen, og det lille skjemaet for dag og tid (beslutning 2)
- [x] `tests/kjerne/…`, `tests/lib/butikk.test.ts` -- hver rad i matrisen
- [x] `tests/e2e/okter.spec.ts` -- mobil og PC: legg til, økta i riktig liste, n/N, feil ved slutt før start, KI av og 🔒, axe i lys og mørk modus

**Acceptance Criteria:**
- Given en aktiv oppgave, when studenten legger til en økt, then står den i detaljen og i lista for sin dato som «Økt n/N – <oppgave>», og trykk på raden åpner oppgaven.
- Given `npm test`, `npm run lint`, `npm run typecheck` og `npm run test:e2e`, when de kjøres, then går de uten feil.

## Implementation Notes

- **Kjerne:** `kjerne/okt-utkast.ts` (`validerØkt`: gyldig dato og klokkeslett, slutt etter start samme dag, ingen FR-49-grenser; `nyØkt` med `kilde: "manuell"`, `avhuket: null`). `kjerne/okt-liste.ts` (`sammenlignØkter`, `oppgavensØkter`, `øktVises`, `øktelementer` med n/N; N teller alle oppgavens økter, bare økter til aktive oppgaver i lista vises, så filteret på oppgaven gjelder økta). `kjerne/smarte-lister.ts` tar `økter`: økta står i lista for sin dato (samme regel som frist), økter først på samme dato etter start, og de teller i `antall`. `kjerne/filter.ts` har ny `flatElementer` som setter økta rett etter oppgaven ved Prioritet og Nyeste; `flatListe` er uendret.
- **Butikken:** `leggTilØkt(oppgaveId, utkast): boolean` via `redigerbart()`, sjekket mot `øktSkjema`, uten KI-kall. Gir `false` ved ugyldig utkast, ukjent eller fullført oppgave, sperret skriving, før innlasting eller uten `nå`.
- **Tekster:** `ØKTER` og `øktTittel(n, N, oppgave)` i `kjerne/tekster.ts`, sjekket mot EXPERIENCE.md og DESIGN.md.
- **UI:** `components/oktkort.tsx` (øktraden med dag og tid som merkelapp og forfalt-stripe, uten ring, lenke til `/?oppgave=<id>`), `components/oktskjema.tsx` (dato, start, slutt, *Lagre*, *Avbryt*, Esc som *Avbryt*, feil med `SKJEMAFEIL` og `aria-invalid`), og øktene med «+ Legg til økt» i `components/oppgavedetalj.tsx` bare på aktive oppgaver, også med KI av og 🔒. Komponentnavnene er uten «Ø» fordi lint-regelen for hooks ikke regner «Ø» som stor bokstav.
- **Merkelappen** viser dag og tid når dagen ikke er i dag (for eksempel «i går 10:00 – 12:00»), etter samme regel som fristen, så økter i «Forfalt», «Denne uken» og «Senere» kan skilles.
- **Endret test:** `tests/e2e/oppgavedetalj.spec.ts` lister knappene i detaljen og har nå «+ Legg til økt» til slutt.
- **Etter gjennomgangen:** øktkortet har `valgt` (kant og `aria-current`) og skjult tekst «(Forfalt)»; nye e2e for den flate lista og rekkefølgen i detaljen.
- **Verifisering 2026-11-30:** `npm test` 968 grønne, lint og typecheck uten feil. Hel e2e før rettingene: 698 grønne, 4 feil på tidsavbrudd i `hendelsesdetalj` og `innstillinger` under tung last (27,7 min); de to filene ga 89 grønne ved ny kjøring. Etter rettingene: e2e for økter, oppgaveliste, filter, oppgavedetalj og dagens hendelser 134 grønne.
- **Ikke gjort:** Kalendervisningen (beslutning 1). Spec 5.6 (Lena, 2026-11-30) tar den uttrykkelig ikke med, så den bygges som oppfølging etter 5.6, helst i 6.2 (Abhira), ellers som egen liten story.

## Spec Change Log

## Review Triage Log

Gjennomgang 1 (2026-11-30): Blind Hunter (B), Edge Case Hunter (E), Verification Gap (V).

| # | Kilde | Funn | Vurdering | Begrunnelse | Rute |
|---|---|---|---|---|---|
| 1 | V, B | Den flate lista (Prioritet/Nyeste) med økter er ikke testet i e2e | medium | Forhåndsverifisert: ingen e2e legger inn økter i en flat sortering. Merkelapp og forfalt regnes annerledes der enn i gruppene. | patch |
| 2 | V | Rekkefølgen på øktene i detaljen er ikke testet i e2e | low | Forhåndsverifisert: e2e har bare én økt eller økter i riktig rekkefølge. Billig å utvide testen. | patch |
| 3 | B, E | Øktkortene får ikke `valgt` når oppgaven står i detaljen (PC) | low | Stemmer: `valgt` sendes bare til `Oppgavekort`. Direkte retting. | patch |
| 4 | B | Forfalt vises bare med farge på øktkortet; i den flate lista finnes ingen overskrift | medium | Stemmer (WCAG 1.4.1). Nytt kort, så det bør ikke arve svakheten fra `Oppgavekort`. | patch |
| 5 | B | Kommentaren i `oppgaveliste.tsx` sier at øktene teller i antallet også i den flate lista | low | Stemmer; den flate lista har ikke antall. | patch |
| 6 | V, B, E | *Lagre* gir ingen melding når `leggTilØkt` gir `false` etter at skjemaet er gyldig | low | Skjer ved sperret skriving (banneret forklarer det), `nå` null (settes synkront ved oppstart) eller oppgaven fullført i en annen fane. Samme mønster som de andre kommandoene (4.6, B6). | avvist |
| 7 | B, E | `sammenlignØkter` gir `NaN` når `createdAt` ikke kan leses | false | `createdAt` sjekkes som tidsstempel av `øktSkjema`, så ugyldige verdier kommer aldri inn i dokumentet. | avvist |
| 8 | B | Detaljen viser rå ISO-dato når `nå` er `null` | false | `nå` settes synkront i samme effekt som `lastInn` (`components/app-tilstand.tsx`), før detaljen kan vises. | avvist |
| 9 | B | Halvt utfylt dato eller klokkeslett (`badInput`) er ikke testet | low | Sjelden, og vanskelig å fremkalle i e2e. Feilen vises uansett ved feltet. | avvist |
| 10 | B | Fullført oppgave med økter er ikke testet | low | Knappen mangler på fullførte oppgaver (testet uten økter); lista er den samme komponenten. | avvist |
| 11 | B | Lenkelogikken i `Oktkort` er kopiert fra `Oppgavekort` | low | Ingen feil i dag; utskilling er en omstrukturering. | avvist |
| 12 | B | Ingen samlet melding når flere felt har feil | low | Følger mønsteret i hendelsesskjemaet: fokus på første feil og feil ved hvert felt. | avvist |
| 13 | E | Oppgaven fullføres mens øktskjemaet har fokus, så fokus faller til `body` | low | *Fullfør* i detaljen lukker detaljen uansett; fullføring fra en annen fane er sjelden. | avvist |
| 14 | E | *Endre* mens øktskjemaet har innhold forkaster utkastet uten spørsmål | low | Sjelden, og utkastet er tre felt. Rettingen krever at tilstanden løftes ut av `Visning`. | avvist |
| 15 | B | Spec `in-review` mot sprint-status `in-progress` | false | Arbeidsflyten oppdaterer sprint-status når gjennomgangen er ferdig. | avvist |

## Design Notes

- **Slutt etter start, samme dag:** hendelser tillater slutt før start som neste dag (nattevakt), men økter er arbeidsøkter og holdes enkle. Det kan utvides i 6.2 om noen trenger det.
- **Ingen grenser:** FR-49 gjelder bare KI-forslag (`kjerne/okter.ts`). Studenten bestemmer selv.
- **Fullførte oppgaver:** økter til fullførte oppgaver vises ikke i listene, og knappen vises ikke. Hva som skjer med øktene ved fullføring, hører til 6.3.

## Verification

**Commands:**
- `npm test`, `npm run lint`, `npm run typecheck` -- forventet: ingen feil
- `npx playwright test tests/e2e/okter.spec.ts tests/e2e/oppgaveliste.spec.ts tests/e2e/filter.spec.ts` -- forventet: grønne
- `npm run test:e2e` -- forventet: ingen feil
