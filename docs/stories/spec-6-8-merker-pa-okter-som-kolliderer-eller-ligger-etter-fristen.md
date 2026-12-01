---
title: 'Story 6.8 (Bør): Merker på økter som kolliderer eller ligger etter fristen'
type: 'feature'
created: '2026-12-01'
status: 'done'
route: 'dispatch'
story_key: '6-8-bør-merker-på-økter-som-kolliderer-eller-ligger-etter-friste'
review_loop_iteration: 1
baseline_commit: 'f55a1175f0afcde43fd5108eb3f94991d7ed6d54'
context:
  - '{project-root}/docs/stories/epic-6-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** En økt kan havne oppå en hendelse (for eksempel en legetime som legges inn etterpå) eller etter fristen når fristen flyttes fram (Flyt 4). Appen sier ingenting, så studenten oppdager det først når planen ikke går opp.

**Approach:** Kjernen regner ut et merke per økt: «⚠ Kolliderer med <tittel>» eller «⚠ Etter fristen». Merket vises i varselfarge med *Endre tid* på øktkortet og ved økta i oppgavedetaljen, så lenge tilstanden varer. Ingenting lagres, og appen flytter aldri økta selv (FR-52, UX-DR23).

## Boundaries & Constraints

**Always:**
- **Kollisjon:** økta overlapper en hendelse, med halvåpne intervaller (kant i kant er ikke kollisjon). Nattevakter regnes til neste dag («+1 dag»), så en økt kl. 06:00 dagen etter en vakt 21:00–07:30 kolliderer. Kolliderer økta med flere hendelser, nevnes den første etter dato og start. Tittelen vises alltid lokalt, også når hendelsen har 🔒 (🔒 gjelder bare KI).
- **Etter fristen:** `økt.dato > oppgave.frist`. Uten frist får ingen økt dette merket.
- Har en økt begge merkene, vises begge (kollisjon først).
- To økter som overlapper hverandre, gir ikke merke.
- Merket regnes ut av en ren funksjon i `kjerne/` med data som inndata, og forsvinner av seg selv når økta flyttes, hendelsen flyttes eller slettes, eller fristen settes senere eller fjernes.
- Merket har ⚠ og tekst (farge er aldri eneste signal), og står i `warn` med `tag`-typografi. Tekstene legges ordrett i `kjerne/tekster.ts`.
- Avhukede økter og økter på fullførte oppgaver får ikke merke.
- *Endre tid* bruker det eksisterende skjemaet fra 6.2 (`Oktskjema`, `endreØktTid`).

**Beslutninger (Lena, 2026-12-01):**
- **1 → A: merkene gjelder alle økter i `økter`, også `kilde: "manuell"`.** Begrunnelse: gruppa betaler ikke for KI, så i praksis finnes bare manuelle økter. Merkene virker da uten KI, og 6.8 avhenger ikke lenger av 6.6.
- **2 → A: *Endre tid* på øktkortet åpner detaljen med skjemaet åpent på økta** (`?oppgave=<id>&endreOkt=<øktId>`). Ukjent eller avhuket `endreOkt` ignoreres stille, og detaljen åpnes som vanlig. Lagre og Avbryt lukker skjemaet og blir i detaljen.
- **Lengde: hele specen beholdes** (ca. 2 200 tokens), fordi merkene er én sammenhengende funksjon.

**Never:**
- Appen endrer, flytter eller sletter aldri en økt selv.
- Ingen *Foreslå ny tid* (6.9), ingen økter i Kalender (egen story), ingen nye felt, samlinger eller skjemaversjon.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Kollisjon | økt 16.11 09:00–11:00, «Legetime» 16.11 10:00–10:30 | «⚠ Kolliderer med Legetime» | N/A |
| Kant i kant | økt 09:00–10:00, hendelse 10:00–11:00 | ingen merke | N/A |
| Etter nattevakt | vakt 15.11 21:00–07:30, økt 16.11 06:00–07:00 | «⚠ Kolliderer med <vakt>» | N/A |
| Etter fristen | frist 19.11, økt 20.11 | «⚠ Etter fristen» | N/A |
| Fristdagen | frist 19.11, økt 19.11 | ingen merke | N/A |
| Uten frist | `frist: null`, økt når som helst | ingen «Etter fristen» | N/A |
| Begge | økt etter fristen som også kolliderer | begge merkene, kollisjon først | N/A |
| Økt mot økt | to økter samtidig | ingen merke | N/A |
| Avhuket | avhuket økt som kolliderer | ingen merke | N/A |
| Løst | hendelsen slettes eller økta flyttes | merket borte | N/A |

</frozen-after-approval>

## Code Map

- `kjerne/okter.ts:66-75` -- `intervall` og `overlapper` (halvåpne veggklokkeminutter, nattevakt + 1 døgn). Eksporteres og gjenbrukes; reglene for øktgrensene endres ikke.
- `kjerne/okt-liste.ts` -- `oppgavensØkter`, `øktelementer`, `Øktelement`. Mønster for ren kjernefunksjon med «nå» som parameter.
- `kjerne/hendelser.ts:69` -- `slutterNesteDag`.
- `kjerne/skjema.ts:59,72-79` -- `oppgave.frist` (dato eller `null`), `øktSkjema` (`dato`, `start`, `slutt`, `kilde`, `avhuket`).
- `kjerne/tekster.ts:232` -- `ØKTER` (har `endreTid`). Nye merketekster legges her og sjekkes ordrett mot EXPERIENCE.md i `tests/kjerne/tekster.test.ts` (se `UTENFOR_SEKSJONEN`).
- `components/oktkort.tsx` -- øktkortet i lista. Tittelen er en lenke som dekker hele kortet (`after:inset-0`); en knapp må ha `relative z-10` som ringen.
- `components/oppgavedetalj.tsx:237-350` -- `Oktliste`: rader med «…»-meny og `settSkjema(økt.id)` for *Endre tid*. Merket står under raden.
- `components/oppgaveliste.tsx` -- der `Oktkort` får sine props; dokumentet (hendelser) hentes fra butikken.
- `lib/store/index.ts:554` -- `endreØktTid`.
- `components/nymodus.ts` (`lesÅpent`), `app/page.tsx`, `components/oppgaver.tsx`, `components/detaljpanel.tsx` (`Detaljpanelet`) -- søkeparametrene og detaljen over Oppgaver. `endreOkt` leses her og sendes til `Oppgavedetalj` → `Oktliste` (beslutning 2). Kalender viser ikke økter ennå og trenger det ikke; `lesÅpent`-kommentaren skal si at `endreOkt` bare brukes på `/`.
- **`endreOkt` er en engangsbestilling, ikke tilstand.** `key` på `Oppgavedetalj` forblir `oppgave.id` (aldri med `endreOkt`), så detaljen aldri lastes på nytt av parameteren og et åpent *Endre*-skjema eller en slettedialog aldri går tapt. `Oktliste` åpner skjemaet på økta hver gang den får en ny, gyldig `endreOkt` (også mens detaljen alt står åpen, mønsteret «juster tilstand når prop endres»). Når bestillingen er lest, fjernes `endreOkt` fra adressen med `router.replace` til `?oppgave=<id>` (`scroll: false`, uten ny historikkoppføring), så et nytt klikk på samme *Endre tid* alltid endrer adressen og åpner skjemaet igjen, og omlasting eller tilbake ikke åpner det på nytt. Fjerningen må ikke lukke skjemaet eller flytte fokus.
- `lib/ruter.ts` -- `medParameter` for lenken fra kortet.
- `tests/e2e/okter.spec.ts` -- mønster for økter i e2e (`page.clock`, fikstur).
- Mockup `docs/ux-designs/.../mockups/key-detalj.html:151-153` -- merket under økta i detaljen, kort med kant i `warn`.

## Tasks & Acceptance

**Execution:**
- [x] `kjerne/okter.ts` -- eksporter `intervall` og `overlapper` uten å endre dem -- én regel for overlapp.
- [x] `kjerne/okt-merker.ts` -- `øktmerker(økt, oppgave, hendelser): Øktmerke[]` (`{ type: "kollisjon", tittel }` / `{ type: "etter-frist" }`) etter reglene over -- ren regel, testbar uten UI.
- [x] `tests/kjerne/okt-merker.test.ts` -- alle radene i matrisen.
- [x] `kjerne/tekster.ts` + `tests/kjerne/tekster.test.ts` -- `øktmerkeTekst(merke)` med «⚠ Kolliderer med <tittel>» og «⚠ Etter fristen», ordrett mot EXPERIENCE.md.
- [x] `components/oktmerke.tsx` -- merket (`session-warning`) med *Endre tid* som sekundærknapp, minst 44 px. Med to merker skal den tilgjengelige beskrivelsen skille dem (for eksempel «⚠ Kolliderer med Legetime ⚠ Etter fristen», ikke sammenskrevet).
- [x] `components/oktkort.tsx` -- merket på kortet, kant i `warn` når det har merke; *Endre tid* er en lenke over kortlenken til `?oppgave=<id>&endreOkt=<øktId>` (beslutning 2). Kortet kan hente hendelsene selv fra butikken, så `oppgaveliste.tsx` trenger ikke endres.
- [x] `components/nymodus.ts`, `app/page.tsx`, `components/oppgaver.tsx`, `components/detaljpanel.tsx` -- les `endreOkt`, send den til detaljen og fjern den fra adressen når den er lest (se engangsbestillingen i Code Map). `key` forblir `oppgave.id`.
- [x] `components/oppgavedetalj.tsx` -- merket under økta i `Oktliste`; *Endre tid* åpner `Oktskjema` på raden, og fokus går tilbake som i 6.2. En ny, gyldig `endreOkt` åpner skjemaet på den økta, også når detaljen alt står åpen.
- [x] `tests/lib/nymodus.test.ts` (ny; `lesÅpent` har ingen tester i dag) -- `endreOkt` er `null` uten `oppgave`, når `?ny=` eller `?hendelse=` vinner, og når den er tom.
- [x] `tests/e2e/okt-merker.spec.ts` -- Flyt 4 med en manuell økt: tidligere frist gir «⚠ Etter fristen», *Endre tid* flytter økta og merket forsvinner; *Endre tid* fra kortet i lista åpner detaljen med skjemaet, og adressen blir `?oppgave=<id>`; på PC med detaljen alt åpen: *Endre tid* på kortet åpner skjemaet, Avbryt og et nytt klikk åpner det igjen, og et klikk på korttittelen mens *Endre* på oppgaven står åpent lukker det ikke; omlasting etter Avbryt åpner ikke skjemaet; direkte lenke med gyldig `endreOkt` åpner skjemaet med fokus i Dato; ukjent eller avhuket `endreOkt` ignoreres; ny hendelse gir kollisjon, sletting fjerner den; beskrivelsen med begge merker; axe i lys og mørk modus.

**Acceptance Criteria:**
- Given en økt med merke, when lista eller detaljen vises, then står merket i `warn` med ⚠, tekst og *Endre tid*.
- Given merket, when studenten flytter økta med *Endre tid* utenom konflikten, then forsvinner merket uten at noe annet endres.
- Given `npm test`, `npm run lint`, `npm run typecheck` og `npm run test:e2e`, when de kjøres, then går de uten feil.

## Implementation Notes

## Spec Change Log

- **2026-12-01, gjennomgangsrunde 1 (bad_spec).**
  - **Utløsende funn:** `endreOkt` lå i `key` på `Oppgavedetalj` og ble stående i adressen. På PC (lista står ved siden av detaljen) gjorde et nytt klikk på *Endre tid* på samme kort ingenting, fordi adressen var den samme. Et klikk på korttittelen lastet detaljen på nytt, så et åpent *Endre*-skjema gikk tapt. Omlasting åpnet skjemaet igjen.
  - **Endret:** Code Map (engangsbestillingen `endreOkt`, `key` forblir `oppgave.id`, adressen ryddes med `router.replace`) og Tasks (beskrivelse med to merker, `lesÅpent`-tester, nye e2e-tilfeller, `oppgaveliste.tsx` ut av oppgavelista).
  - **Unngått tilstand:** `endreOkt` i `key`, og en `endreOkt` som blir stående i adressen.
  - **KEEP:** Første runde ligger i `git stash` «6.8 runde 1 (før bad_spec-loopback)» (`git stash show -p stash@{0}`) og kan gjenbrukes. Behold:
    - `kjerne/okt-merker.ts` med testene, `øktmerkeTekst`, eksporten i `okter.ts` og `components/oktmerke.tsx` (`ENDRE_TID`, `data-okt-merke`).
    - På kortet: `border-warn`, men valgt kort (`accent-ink`) vinner. *Endre tid* som `relative z-10`-lenke med `aria-describedby` til merketeksten. Fokusringen på hele kortet gjelder bare tittellenken.
    - I detaljen vises bare merketeksten mens skjemaet står åpent på økta.
    - Gyldig `endreOkt` krever samme oppgave, en aktiv oppgave og en uavhuket økt.
    - `okter.spec.ts` (Prioritet): fristen på «Vakt» flyttes til 7.12, ellers får økta l1 det nye merket.
    - E2e-fila `tests/e2e/okt-merker.spec.ts` (oppsett, hjelpere og eksisterende tester).

## Review Triage Log

| # | Kilde | Funn | Vurdering | Begrunnelse | Rute |
|---|-------|------|-----------|-------------|------|
| 1 | blind, edge, verif. | Nytt klikk på *Endre tid* på samme kort gjør ingenting på PC (samme adresse, samme `key`) | medium | `oppgaver.tsx:118` viser lista ved siden av panelet på `lg`, og `detaljpanel.tsx:195` remounter bare ved ny `key` | bad_spec |
| 2 | edge | Bytte mellom `?oppgave=a` og `?oppgave=a&endreOkt=x` remounter detaljen, og et åpent skjema går tapt | medium | Samme årsak som 1: `endreOkt` i `key` | bad_spec (med 1) |
| 3 | verif. | Ingen test har detaljen åpen før klikk på kortets *Endre tid* | medium | Bekreftet: testen starter på `/` | bad_spec (med 1, ny e2e-oppgave) |
| 4 | blind | `endreOkt` står igjen i adressen, så omlasting eller tilbake åpner skjemaet igjen | medium | Bekreftet i implementeringsnotatene | bad_spec (med 1) |
| 5 | blind | Beskrivelsen med to merker kan bli sammenskrevet (to `<span>` uten skille) | low | Mulig i accname-beregningen, ikke testet. Enkel retting | tas med i Tasks |
| 6 | blind | Ingen enhetstest av `lesÅpent` med `endreOkt` | low | Bekreftet | tas med i Tasks |
| 7 | blind, edge | Kalender ignorerer `endreOkt` selv om kommentaren nevner begge sidene | low | Specen sier at Kalender ikke trenger det. Rettes ved å presisere kommentaren | tas med i Code Map |
| 8 | edge | Ingen fast rekkefølge når to hendelser har lik dato og start | low | Sjelden; tittelen følger rekkefølgen i lista | avvist |
| 9 | edge | `endreOkt` ignoreres om dokumentet ikke er lastet ved montering | false | `oppgave` hentes fra `s.dokument` (`detaljpanel.tsx:53-56`), så dokumentet finnes når detaljen monteres | avvist |
| 10 | blind | *Endre tid* i detaljen forkaster et åpent utkast i et annet skjema | low | Samme oppførsel som «…» → *Endre tid* fra 6.2 («bare ett skjema om gangen») | avvist |
| 11 | blind | Statusen i specen og `sprint-status.yaml` er forskjellige | false | Arbeidsflyten oppdaterer sprint-status i neste steg | avvist |
| 12 | blind | `okter.spec.ts` endret for å unngå merket | low | Endringen er riktig: økta ligger etter den gamle fristen | avvist |
| 13 | blind | Avkrysset oppgave nevner `oppgaveliste.tsx`, som ikke ble endret | — | Rettingen er å endre specen | avvist |
| 14 | blind | `INGEN_HENDELSER` er definert to steder, og merkene memoiseres ikke i detaljen | low | Ingen navngitt skade | avvist |
| 15 | blind | `oktmerke.tsx` mangler `"use client"` | false | Importeres bare fra klientkomponenter, så ingen feil oppstår | avvist |
| 16 | verif., blind | Ingen test av *Endre tid* på kortet mens *Endre* på oppgaven står åpent (bestillingen skal ignoreres, og skjemaet skal ikke åpnes etter at Endre lukkes) | medium | Bekreftet: PC-testen klikker tittellenken, ikke *Endre tid*. Vakten `endrer === null` er ikke testet | patch |
| 17 | verif. | Ingen test av å lukke detaljen etter at den ble åpnet med *Endre tid* fra `/` (adressen skal bli `/`, og Tilbake skal ikke åpne den igjen) | medium | Bekreftet: `vedLenke` setter `åpnetFraListe`, men ingen test lukker detaljen | patch |
| 18 | verif. | `endreOkt` på en fullført oppgave og på en annen oppgaves økt er ikke testet (tittelen skal få fokus) | medium | Bekreftet: bare ukjent og avhuket er testet | patch |
| 19 | blind | *Endre tid* på kortet til en annen oppgave mens en detalj står åpen er ikke testet | low | Ny `key` og ny bestilling samtidig; enkel test | patch |
| 20 | blind | Siste linje i axe-testen sjekker kortet etter at axe har kjørt | low | Linja beviser ingenting; direkte sletting | patch |
| 21 | blind, edge | Hvert klikk på *Endre tid* på PC legger en ekstra oppføring i historikken | false | `oppgaver.tsx:137` gir `erstatt={panelÅpent}`, så kortlenkene erstatter adressen når detaljen står åpen | avvist |
| 22 | blind, edge | `endreOkt` blir stående når oppgaven ikke finnes | false | `detaljpanel.tsx:70-73`: ukjent id erstatter adressen med `rute` | avvist |
| 23 | edge | En bestilling fra kortet forkaster et utkast i «+ Legg til økt» eller en annen økts skjema | low | Samme regel som 6.2 («bare ett skjema om gangen»); samme som funn 10 i runde 1 | avvist |
| 24 | edge | En sen `router.replace` kan overskrive en nyere navigering | low | Effekten kjører rett etter renderingen; svært usannsynlig | avvist |
| 25 | blind | Alle *Endre tid* har samme tilgjengelige navn | low | Konteksten (samme listeelement og `aria-describedby`) skiller dem; samme mønster som før | avvist |
| 26 | blind | `gyldig` leser butikken under rendering og kan bli utdatert | low | Krever at dokumentet endres i samme overgang; usannsynlig | avvist |
| 27 | blind | Fokusringen på kortet (`has-[a:not([data-endre-okt])…]`) er ikke testet | low | Ingen tegn på at klassen ikke kompileres; vanskelig å teste | avvist |
| 28 | blind | Kommentaren og statusen i `sprint-status.yaml` er utdatert | false | Arbeidsflyten oppdaterer sprint-status i neste steg | avvist |
| 29 | blind | Specen mangler vurderingene fra runde 2, og `stash@{0}` kan skifte nummer | — | Vurderingene føres nå; stash-notatet er en endring i specen | avvist |
| 30 | blind | Kommentaren i `okter.spec.ts` er uklar | false | Fristen 7.12 er økta l1s egen dag, slik kommentaren sier | avvist |

## Design Notes

- **Regnet ut, ikke lagret (AD-1).** Merkene følger dataene, så de forsvinner av seg selv. Det dekker også godtak av et kolliderende forslag i 6.6 (FR-50) uten egen kode der.
- **Ingen merke på avhukede økter:** økta er gjort, og et varsel ville bare forstyrre.

## Verification

**Commands:**
- `npx vitest run tests/kjerne/okt-merker.test.ts tests/kjerne/tekster.test.ts` -- forventet: grønne
- `npx playwright test tests/e2e/okt-merker.spec.ts tests/e2e/okter.spec.ts` -- forventet: grønne
- `npm test`, `npm run lint`, `npm run typecheck`, `npm run test:e2e` -- forventet: ingen feil
