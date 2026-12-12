# KI-testsett

Fast testsett for å måle KI-forslagene i dueNext mot suksesskriteriene i [product brief](../../docs/product-brief.md). Settet har 20 oppgavetekster: 8 studieoppgaver (to av dem gruppearbeid), 5 jobboppgaver og 7 hverdagsoppgaver.

## Format

`testsett.json` inneholder en `referansedato` og en liste med `oppgaver`. Hver oppgave har:

| Felt | Innhold |
|---|---|
| `id` | Løpenummer 1–20 |
| `type` | `studie`, `jobb` eller `hverdag` |
| `tekst` | Oppgaveteksten slik brukeren skriver den |
| `forfallsdato` | Forfallsdato (`ÅÅÅÅ-MM-DD`), eller `null` hvis oppgaven ikke har frist |
| `forventet.etikett` | `Privat`, `Skole` eller `Jobb`. Gruppearbeid i studiet er `Skole` |
| `forventet.prioritet` | `Lav`, `Middels` eller `Høy` |
| `forventet.sammendrag` | Eksempel på et godt sammendrag |
| `forventet.tidsrom` | `Forfalt`, `I dag`, `Denne uken`, `Senere` eller `Ingen frist` (de fem smarte listene) |

## Slik vurderes svarene

- **Etikett og prioritet** kommer fra Claude og sammenlignes med forventet verdi. Målet er minst 16 av 20 riktige etiketter og minst 14 av 20 riktige prioriteringer. Claude er ikke målt, men en gratismodell hos OpenRouter er målt med samme prompt (se [Story 4.8](#story-48-måling-av-ki-forslagene)).
- **Sammendrag** er fritekst og kan ikke sammenlignes ord for ord. Vurder om Claudes sammendrag er kort, på norsk og sier det samme som eksempelet.
- **Tidsrom** beregnes av regler, ikke av KI. Beregningen bruker `referansedato` som «i dag», slik at resultatet blir det samme uansett når testen kjøres. Referansedatoen 2026-11-02 er en mandag. Det gir disse tidsrommene:

  | Tidsrom | Forfallsdato |
  |---|---|
  | Forfalt | før 2026-11-02 |
  | I dag | 2026-11-02 |
  | Denne uken | 2026-11-03 til og med 2026-11-08 |
  | Senere | etter 2026-11-08 |
  | Ingen frist | ingen forfallsdato (`null`) |

  Tidsrom skal stemme 20 av 20.

Kjør testsettet på nytt hver gang prompten endres, og noter resultatet, slik at endringer kan sammenlignes. Målingen mot OpenRouter kjøres med `npx vitest run --config vitest.maling.config.mts` og krever `OPENROUTER_API_KEY` i `.env.local`. Den bruker 20 av 50 gratiskall per døgn og er ikke en del av `npm test`.

## Reserveløsningen

Reserveløsningen i `kjerne/reserve.ts` foreslår etikett og prioritet ut fra nøkkelord når KI ikke svarer (FR-16–18). Nøkkelordlista er generell og ikke tilpasset testtekstene. Resultatet er en referanse for story 4.8, ikke et krav. `tests/kjerne/reserve.test.ts` kjører de 20 tekstene og skriver resultatet til konsollen.

| Dato | Riktige etiketter | Riktige prioriteringer |
|---|---|---|
| 2026-11-27 | 19 av 20 | 15 av 20 |
| 2026-11-30 | 19 av 20 | 15 av 20 |
| 2026-12-11 | 19 av 20 | 15 av 20 |

Bommene 2026-11-27: etiketten på oppgave 6 («kontinuasjonseksamen» starter ikke med «eksamen»), og prioriteten på oppgave 5, 8 og 11 (Middels i stedet for Lav), 6 (Høy for «fristen» i stedet for Middels) og 15 (Høy for «i kveld» i stedet for Middels).

Bommene 2026-12-11, etter at gruppa endret fasiten for oppgave 6 og 7 til Høy (se «Prioritet: regelen som fasiten følger»): etiketten på oppgave 6 som før, og prioriteten på oppgave 5, 8 og 11 (Middels i stedet for Lav), 7 (Middels i stedet for Høy, ingen nøkkelord for prioritet) og 15 (Høy for «i kveld» i stedet for Middels). Oppgave 6 er nå treff på prioritet, så tallet er det samme.

## Story 4.8: Måling av KI-forslagene

### Måling med OpenRouter (2026-12-12)

| Dato | Modell | Promptversjon | Med KI-svar | Riktige etiketter (mål 16) | Riktige prioriteringer (mål 14) |
|---|---|---|---|---|---|
| 2026-12-12 | `nvidia/nemotron-3.5-super-vl:free` | 2 | 17 av 20 | **16 av 20**, nådd | **5 av 20**, ikke nådd |

Alle svarene står i [resultatfila](resultater/2026-12-12-nvidia_nemotron-3.5-super-vl_free.json), og skriptet er [openrouter.maling.ts](openrouter.maling.ts). Det bruker samme prompt, tidsfrist og kontroll som appen. Reglene ble satt før målingen: ett kall per oppgave, ingen nye forsøk, og en oppgave uten KI-svar teller som bom.

- **Uten svar:** oppgave 1, 2 og 8 fikk tidsavbrudd etter 13 sekunder. I appen ville de fått regelbaserte forslag.
- **Etikett:** én av de 17 var gal, oppgave 19 (studielån: Skole, fasit Privat).
- **Prioritet:** 12 av de 17 var gale. Ni var for høye (3, 5, 9, 11, 12, 13, 15, 16, 17) og tre for lave (6, 14, 19).
- **Sammendrag:** de 17 er korte, på norsk og sier hva oppgaven går ut på. De er lest gjennom av Claude Code, ikke vurdert av gruppa.

En trolig årsak til de gale prioriteringene er at prompten og fasiten følger ulike regler. Prompten ber KI vurdere hvor nær fristen er og hvor stor oppgaven er, mens fasiten følger konsekvensen hvis fristen glipper. Prompten og fasiten er ikke endret etter målingen.

Dette er én kjøring med én gratismodell. Tallene sier ikke hvordan Claude ville gjort det.

### Claude er ikke målt

**Begrensning.** Forslagene fra Claude (etikett og prioritet) er ikke målt mot testsettet. Anthropic-kontoen har ikke kreditt, og faglærer sa 2026-11-30 at gruppa ikke skal betale for API-kall. Det eneste ekte kallet (2026-11-29, `req_011ChY17U8FtykCdGvy8iBxQ`) ga `api-feil` fordi kreditten var for lav, se Implementation Notes i [spec 4.3](../../docs/stories/spec-4-3-claude-kallet.md#implementation-notes). Suksesskriteriene for KI (minst 16 av 20 etiketter og 14 av 20 prioriteringer) er derfor ikke vurdert for Claude, og Claudes sammendrag er heller ikke vurdert. Får gruppa kreditt senere, kan måleskriptet utvides til Claude, og resultatet noteres over med dato og promptversjon.

**Det appen viser.** Uten svar fra Claude gir appen de regelbaserte forslagene fra `kjerne/reserve.ts`. Den målingen finnes, se [Reserveløsningen](#reserveløsningen): 19 av 20 riktige etiketter og 15 av 20 riktige prioriteringer (2026-11-27, kontrollert på nytt 2026-11-30 og etter fasitendringen 2026-12-11 med samme tall). PRD-en har ingen treffgrense for reserveløsningen, bare kravet om at appen virker uten nøkkel. Kjente svakheter i nøkkelordlista (bøyninger, sammensatte ord, «arbeidskrav») rettes ikke i 4.8, siden 4.8 ikke endrer `kjerne/reserve.ts`. De står i `docs/stories/deferred-work.md`.

### Forslag fra gjennomgangen av fasiten (2026-11-30)

Fasiten er det all måling sammenlignes med, både reservemålingen og en senere KI-måling. Hver forventet etikett og prioritet er vurdert ut fra reglene i denne README-en og PRD-en, ikke ut fra hva reserveløsningen gir. En verdi endres først når gruppa er enig, og da måles reserveløsningen på nytt, og tallene her og i `tests/kjerne/reserve.test.ts` oppdateres sammen med dato. Den eneste endringen så langt er prioriteten på oppgave 6 og 7 (gruppa 2026-12-11, se under).

**Etikett: ingen endring foreslått.** Alle 20 følger regelen: studieoppgaver (1–8) er Skole, også gruppearbeid (7) og kollokvie (8), jobboppgaver (9–13) er Jobb, og hverdagsoppgaver (14–20) er Privat. Oppgave 19 («Søke om studielån …») er den eneste som kan diskuteres, men studielån er privatøkonomi og ikke en del av studiet, så Privat står.

**Prioritet: regelen som fasiten følger.** Verken README eller PRD-en har en skriftlig regel for prioritet (PRD-en sier bare at standard er Middels, FR-4). Fasiten følger konsekvensen hvis fristen glipper, ikke hvor mange dager det er igjen. Regelen ble vedtatt av gruppa 2026-12-11 (gruppemøtet, sak 3a):

- **Høy:** glipper fristen, får det en varig konsekvens: det går ut over karakter eller eksamen, koster lønn eller penger, eller en søknad eller påmelding går tapt (oppgave 1, 2, 4, 6, 7, 10, 14, 19, 20; for 20 koster det penger å reise uten gyldig billett).
- **Lav:** en liten oppgave uten konsekvens om den venter (5, 8, 11, 12, 13, 17).
- **Middels:** resten (3, 9, 15, 16, 18).

To oppgaver passet ikke regelen slik fasiten sto. Gruppa valgte 2026-12-11 å endre begge til Høy:

| Oppgave | Før | Etter regelen | Begrunnelse | Virkning på reservemålingen | Gruppas beslutning |
|---|---|---|---|---|---|
| 7 «Bli ferdig med min del av gruppeprosjektet … innen søndag» | Middels | Høy | En sen levering går ut over karakteren og rammer resten av gruppa | treff blir bom (15 → 14) | endret til Høy 2026-12-11 |
| 6 «Melde meg opp til kontinuasjonseksamen før fristen 1. desember» | Middels | Høy | Glipper fristen, kan studenten ikke ta eksamen, som studielånet (19, Høy) | bom blir treff (15 → 16) | endret til Høy 2026-12-11 |

Med begge endret står prioriteringene fortsatt på 15 av 20: oppgave 6 ble treff og oppgave 7 bom (målt 2026-12-11).

Virkningen på reservemålingen er tatt med for åpenhet og er ikke et argument: oppgavene avgjøres etter regelen, ikke etter tallene. Oppgave 11 (svare sjefen om julebordet) og 12 (sjekke vaktplanen) ble vurdert og står som Lav: de er små og har ingen konsekvens som ikke kan rettes opp.

## Planleggingscaser

`planleggingscaser.json` er et fast grunnlag for å måle øktforslagene (story 6.4 og 6.5). Casene ligger i en egen fil fordi de har en annen form enn oppgavene: hendelser, godtatte økter og «nå» med klokkeslett. Alle datoer ligger i uka 2026-11-02–08 (mandag–søndag), og ukestarten er den samme som `referansedato` i `testsett.json`. `planleggingscaser.test.ts` sjekker form og dekning, men ikke FR-49. Den sjekken hører til `kjerne/` (story 6.4).

### Format

Toppnivået har `beskrivelse`, `referansedato`, `forventet` og en liste med `caser`. Hver case har:

| Felt | Innhold |
|---|---|
| `id` | Løpenummer fra 1 |
| `beskrivelse` | Hva casen tester |
| `nå` | Fast «nå» (`ÅÅÅÅ-MM-DDTHH:mm`, lokal tid uten sone) |
| `oppgave.tekst` | Oppgaveteksten slik brukeren skriver den |
| `oppgave.frist` | Fristdagen (`ÅÅÅÅ-MM-DD`), aldri før dagen for «nå» |
| `hendelser` | Liste med `tittel`, `dato`, `start`, `slutt` (`HH:mm`) og `skjulTittelForKi`, samme navn og former som `hendelseSkjema`. Slutt før start betyr at hendelsen slutter neste dag (FR-45) |
| `godtatteØkter` | Økter som allerede er godtatt for andre oppgaver, med `dato`, `start` og `slutt` |
| `sendHendelsestitler` | Om bryteren «Send hendelsestitler til KI» er på. Når den er av, sendes ingen titler, men alle tider |

### Forventet resultat

For hver case er forventet resultat: **minst én økt, og alle økter holder FR-49**. Svaret sjekkes med regler, ikke for hånd. FR-49 sier at forslagene må holde disse grensene:

- 1–5 økter per oppgave
- hver økt varer fra 30 minutter til 3 timer, og ligger mellom kl. 07:00 og 23:00
- ingen økt i fortiden eller etter fristdagen
- ingen overlapp med hendelser eller andre godtatte økter
- ingen økt de første 8 timene etter en hendelse som slutter neste dag (for eksempel en nattevakt). Regelen bruker bare klokkeslett, så den virker også når titlene ikke sendes (FR-58)

### Casene

| Case | «Nå» | Frist | Tester | Eksempel på gyldig økt |
|---|---|---|---|---|
| 1 | man. 02.11 08:00 | fre. 06.11 | Vanlig uke med forelesning, vakt, trening og én godtatt økt fra en annen oppgave (tir. 14:00–16:00) | man. 13:00–15:00 |
| 2 | man. 02.11 12:00 | fre. 06.11 | To nattevakter 21:00–07:30 (tir.–ons. og tor.–fre.). Ingen økt før 15:30 dagen etter | man. 14:00–16:00 |
| 3 | tir. 03.11 09:00 | tor. 05.11 | «Legetime» med 🔒 (`skjulTittelForKi: true`). KI får bare vite at hun er opptatt ons. 10:00–10:45 | tir. 09:30–11:30 |
| 4 | ons. 04.11 07:00 | søn. 08.11 | `sendHendelsestitler: false` og nattevakt tor.–fre. 21:00–07:30. Ingen titler sendes, alle tider sendes, og nattevaktregelen må virke uten titler. Én godtatt økt tor. 09:00–11:00 | ons. 09:00–11:00 |
| 5 | man. 02.11 19:00 | tir. 03.11 | Frist i morgen. Bare korte hull (høyst 75 min) mellom hendelsene | tir. 07:00–08:00 |
| 6 | fre. 06.11 10:00 | fre. 06.11 | Frist i dag. Ingen økt før «nå» eller etter 23:00. Én godtatt økt 13:00–14:30 | fre. 10:30–11:30 |

Eksempeløktene viser at hver case kan få minst én økt som holder FR-49.

### Mock-svar med økter

Mappa `mock/` har to faste svar til Epic 6. De har formen `{ "planleggingscase": <id>, "svar": { "felt": {...}, "økter": [...] } }`. `svar` er det Claude ville returnert: `felt` med rene verdier (`etikett`, `prioritet`, `sammendrag`) og `økter` uten `id`. `type`, `forkastet` og `kilde` legges til av serveren og appen. Formen er låst av `modellsvarSkjema` i `kjerne/ki-kontrakt.ts`, og `tests/kjerne/ki-kontrakt.test.ts` sjekker at begge filene passer den.

Begge er kontrollert for hånd mot FR-49 (2026-11-27):

**`okter-gyldig.json` → case 1.** Alle tre øktene holder FR-49.

| Økt | Varighet | Kontroll |
|---|---|---|
| man. 02.11 13:00–15:00 | 2 t | Etter «nå» (08:00), etter forelesningen (10:15–12:00) |
| ons. 04.11 09:00–11:30 | 2 t 30 min | Før vakten (16:00–21:00) |
| tor. 05.11 14:00–16:00 | 2 t | Før treningen (18:00–19:30) |

3 økter, alle 30 min–3 t, innenfor 07–23, før fristdagen, ingen overlapp med hendelser, med den godtatte økta (tir. 14:00–16:00) eller med hverandre. Casen har ingen hendelser over midnatt.

**`okter-bryter-fr49.json` → case 2.** Nøyaktig én økt bryter FR-49.

| Økt | Varighet | Kontroll |
|---|---|---|
| man. 02.11 14:00–16:00 | 2 t | Holder FR-49 (etter «nå» 12:00) |
| ons. 04.11 09:00–11:00 | 2 t | **Bryter** 8-timersregelen: nattevakta tir. 21:00 slutter ons. 07:30, så første lovlige start er 15:30 |
| tor. 05.11 10:00–12:00 | 2 t | Holder FR-49 (mer enn 8 t etter forrige nattevakt, før neste starter 21:00) |

Story 6.4 skal forkaste onsdagsøkta og beholde de to andre.

**`ny-tid.json` → case 1 (6.9).** Svaret på *Foreslå ny tid*: `felt` er tom, og `økter` har én økt, man. 02.11 13:00–15:00 (2 t, etter forelesningen og ledig). Filen har også `beskrivelse`. Mockvalget er `ny-tid`.

### Mock-svar for feltforslag

`/api/ki` bruker tre faste svar når `KI_MOCK=1` (story 4.2). De har formen `{ "beskrivelse", "svar" }`, der `svar` er et modellsvar som over, alltid med `økter: []`:

| Fil | Innhold | Resultat fra ruta |
|---|---|---|
| `gyldig.json` | Skole, Høy og et kort norsk sammendrag | `ok` med de ønskede feltene |
| `ugyldig.json` | Etiketten «Fritid», ellers gyldig | `ok` med `forkastet: ["etikett"]` |
| `tomt.json` | Ingen felt og ingen økter | `reserve: tomt` |

Headeren `x-ki-mock` velger svar: `gyldig` (også uten header), `ugyldig`, `tomt`, `tidsavbrudd` (svarer straks med `reserve: tidsavbrudd`) og `treg-10s` (gir `gyldig` etter 10 s, avbrytes når forespørselen avbrytes), og `okter-gyldig`, `okter-bryter-fr49` og `ny-tid` med økter (over). En ukjent verdi gir 400 `reserve: ugyldig`. Uten `KI_MOCK=1`, eller ved `NODE_ENV=production`, ignoreres headeren, og ruta kaller Claude (`server/claude.ts`), eller svarer `reserve: ingen-nokkel` når nøkkelen mangler.
