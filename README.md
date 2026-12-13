# dueNext

Gruppeprosjekt for gruppe G43 i **IBE160 Programmering med KI** ved Høgskolen i Molde, høsten 2026 (15 studiepoeng).

Repoet inneholder gruppens applikasjon, dueNext, og dokumentasjon av utvikling, testing og kvalitetssikring med KI. dueNext er en norsk oppgaveapp for studenter der KI foreslår etikett, prioritet og sammendrag. Se [product brief](docs/product-brief.md).

## Hva appen gjør

dueNext er laget for studenter som har skole, jobb og privatliv på samme liste. Tesen er: KI foreslår, regler sorterer, studenten bestemmer.

- **Oppgaver i smarte lister:** Forfalt, I dag, Denne uken, Senere og Ingen frist. Du kan filtrere på etikett, prioritet, frist og prosjekt, sortere og søke.
- **KI-forslag:** etter lagring foreslår appen etikett, prioritet og sammendrag. Du godtar eller endrer hvert forslag. Uten KI lager en regelbasert reserveløsning forslag ut fra nøkkelord.
- **Hendelser og Kalender:** faste avtaler som forelesninger og vakter, også gjentakende, i en månedsvisning sammen med frister og økter.
- **Økter:** arbeidsøkter på en oppgave, lagt inn selv eller foreslått av KI, med merker når de kolliderer eller ligger etter fristen.
- **Avhuking og Arkiv:** fullførte oppgaver kan angres, og de slettes automatisk etter 7 dager.
- **Personvern:** samtykke før noe sendes til KI, 🔒 på oppgaver som ikke skal sendes, maskering av telefonnumre og e-post, personvernerklæring, eksport, import og «Slett alle data».
- **Utseende:** lys og mørk modus, seks fargetemaer, og tilpasset mobil og PC.

![Oppgaver på PC: smarte lister med forfalt oppgave, dagens forelesning, KI-sammendrag og en økt](docs/bilder/oppgaver-pc.png)

![Kalender på PC: månedsvisning med frister, hendelser og økter, og dagslista for valgt dag](docs/bilder/kalender-pc.png)

<img src="docs/bilder/oppgaver-mobil.png" alt="Oppgaver på mobil med bunnmeny og flytende knapp for ny oppgave" width="300">

*Skjermbildene viser fiktive data.*

Alt lagres bare i nettleseren. Det finnes ingen innlogging, og appen kan bare nås fra din egen maskin. Bruk bare test- eller fiktive data.

**KI med ekte svar:** KI-veien er vist med ekte forslag fra en gratismodell hos OpenRouter (2026-12-08, se [spec 4.11](docs/stories/spec-4-11-openrouter-proof-of-concept.md)). Du kan prøve det selv med en gratis nøkkel og fiktive data, se [OpenRouter](#openrouter-proof-of-concept-av-som-standard) under. Claude API er bygget, men ikke kjørt med ekte kall, fordi gruppa ikke betaler for API-kall (faglærers beslutning 2026-11-30). Uten nøkkel viser appen den regelbaserte reserveløsningen, og testene bruker falsk KI. Se [spec 4.3](docs/stories/spec-4-3-claude-kallet.md) og [KI-testsettet](tests/ki-testsett/README.md).

## Medlemmer

- Lena S Grafstrom
- Sabrina Haugen
- Abhira Sivakumar
- Stine-Sofie Wisnes Olsen

## Kom i gang

Du trenger [Node.js](https://nodejs.org) 22.12 eller nyere og Git. Versjon 24 eller 26 anbefales. Oddetallsversjonene 23 og 25 virker ikke med testene.

### 1. Installer pakkene

```bash
npm install
```

To advarsler fra `npm install` er ufarlige og kan overses: at `eslint@9` ikke lenger støttes, og at npm 11 ikke kjørte installasjonsskriptet til `unrs-resolver` («not yet covered by allowScripts»). Lint virker likevel.

### 2. Sett opp `.env.local` (valgfritt)

Appen bruker Claude API fra Anthropic til KI-forslagene. **Appen fungerer også uten API-nøkkel.** Da lages forslagene av en enkel regelbasert reserveløsning i stedet for Claude. Hopp over dette steget hvis du ikke har en nøkkel.

1. Kopier malen `.env.example` til en ny fil som heter `.env.local`:

   ```bash
   cp .env.example .env.local
   ```

   I PowerShell på Windows:

   ```powershell
   Copy-Item .env.example .env.local
   ```

2. Lag en API-nøkkel på [console.anthropic.com/settings/keys](https://console.anthropic.com/settings/keys).
3. Åpne `.env.local` og lim inn nøkkelen rett etter `=`, uten mellomrom eller anførselstegn:

   ```
   ANTHROPIC_API_KEY=sk-ant-...
   ```

4. Lagre filen. Kjører utviklingsserveren allerede og tar ikke i bruk nøkkelen, start den på nytt.

`.env.local` er utelatt fra Git i `.gitignore`, så nøkkelen blir aldri lastet opp til GitHub. Legg aldri en ekte nøkkel i `.env.example`, i koden eller i en commit. Hver person som vil bruke Claude, må ha sin egen `.env.local` på maskinen sin.

#### OpenRouter (proof-of-concept, av som standard)

Fordi gruppa ikke betaler for API-kall, kan KI-forslagene i stedet hentes fra en gratismodell hos [OpenRouter](https://openrouter.ai). Dette er et bevis på at KI-veien virker mot en ekte modell, og er av som standard. Sensor og andre kan slå det på med sin egen gratisnøkkel.

1. Lag en gratis nøkkel på [openrouter.ai/settings/keys](https://openrouter.ai/settings/keys).
2. Legg inn i `.env.local`:

   ```
   KI_LEVERANDOR=openrouter
   OPENROUTER_API_KEY=sk-or-...
   ```

3. `OPENROUTER_MODEL` er valgfri. Tom gir standardmodellen (en gratismodell, `:free`, som støtter strukturerte svar), se `STANDARDMODELL` i `server/openrouter.ts`.
4. Start utviklingsserveren på nytt.

**Bruk bare fiktive data.** Gratismodellene kan trene på det som sendes, og personvernteksten i appen nevner Anthropic, ikke OpenRouter (avvik nr. 27 i `prd-avvik.md`). Gratisgrensen er 50 kall per døgn (20 per minutt). Verdien må være nøyaktig `openrouter` med små bokstaver. Uten den, eller med en annen verdi (for eksempel `OpenRouter`), brukes Claude som før. Med `KI_LEVERANDOR=openrouter` og uten `OPENROUTER_API_KEY` gir appen regelbaserte forslag; den faller aldri tilbake til Claude. Ugyldige eller tomme svar gir også regelbaserte forslag.

### 3. Start appen

```bash
npm run dev
```

Åpne [http://127.0.0.1:3000](http://127.0.0.1:3000) i nettleseren. Appen virker uten API-nøkkel, og den kan bare nås fra din egen maskin.

Stopp appen med **Ctrl+C** i terminalen der den kjører. På Windows kan serveren bli liggende igjen hvis terminalen lukkes i stedet. Får du da «Another next dev server is already running» eller er port 3000 opptatt, avslutter du prosessen `node.exe` i Oppgavebehandling.

## Tester

Enhetstester for kjernen (Vitest):

```bash
npm test
```

Lint (ESLint, også reglene for arkitekturen: ren kjerne, `localStorage` bare i `lib/storage`, «nå» bare fra `lib/klokke`):

```bash
npm run lint
```

Typesjekk (genererer først rutetypene til Next):

```bash
npm run typecheck
```

Ende-til-ende-tester (Playwright). Installer nettleseren én gang først. Første gang lastes Chromium ned (rundt 150 MB), så det tar litt tid:

```bash
npx playwright install chromium
npm run test:e2e
```

Playwright starter selv en egen utviklingsserver på port 3001 med falsk KI (`KI_MOCK=1`), så testene bruker aldri ekte Claude.

- **Stopp `npm run dev` først.** Next.js tillater bare én utviklingsserver per prosjektmappe. Kjører appen allerede, stopper testene med «Another next dev server is already running».
- **Hold PC-en våken.** Ha laderen i, og lukk tunge programmer. Windows kan gå i hvilemodus selv om testene jobber, for det teller bare tastatur og mus. På batteri skjer det ofte etter 10 minutter. Sett hvilemodus til «Aldri» eller lengre enn suiten tar, i Innstillinger → System → Strøm og batteri. Går PC-en i hvilemodus, feiler testene som kjører da.
- **«flaky» i rapporten** betyr at en test feilet første gang, men gikk bra på andre forsøk. Det skjer av og til når PC-en er belastet.
- **Hele suiten tar 10–30 minutter**, avhengig av PC-en, og kjøres både på mobil og PC. Den kan bruke mye minne. Én fil om gangen går raskt:

  ```bash
  npx playwright test tests/e2e/ny-oppgave.spec.ts
  ```

## Struktur

| Mappe | Innhold |
|---|---|
| `app/` | Next.js-applikasjonen (sider og ruter) |
| `components/` | Felles React-komponenter |
| `kjerne/` | Rene funksjoner for domenet, uten klokke, nettleser eller nettverk |
| `lib/` | Butikk, lagring og klokke |
| `server/` | Kode som bare kjører på serveren |
| `docs/` | Planleggings- og prosessdokumenter (se under) |
| `tests/kjerne/`, `tests/lib/`, `tests/server/` | Vitest-tester for kjernen, butikken og serveren |
| `tests/e2e/` | Playwright-tester for hele appen, på mobil og PC, med axe for tilgjengelighet |
| `tests/ki-testsett/` | Fast testsett med 20 oppgaver og planleggingscaser for å måle KI-forslagene |
| `.logs/` | Sesjonslogger fra KI-øktene og åpne punkter (`issues.md`) per gruppemedlem |
| `.claude/skills/` | BMAD-skillene og `sesjonslogg`, altså de faste instruksene Claude Code arbeidet etter |
| `_bmad/` | BMAD-rammeverket (konfigurasjon og skript) |
| `tilbakemelding-product-brief.md`, `.docs/` | Lagt inn av faglærer: tilbakemelding på brief-en og et eksempel på teknologidokument til arkitekturen |

## Dokumentasjon

- **Prompts:** [docs/prompts/](docs/prompts/), promptene fra KI-øktene per person.
- **Prosess og KI-bruk:** [docs/prosess-og-ki-bruk.md](docs/prosess-og-ki-bruk.md). Viser hvor sporene ligger, hvordan gruppa arbeidet, og eksempler på at KI ble styrt og korrigert.
- **Planlegging (BMAD):**
  - [product brief](docs/product-brief.md)
  - [PRD](docs/prds/prd-G43-grafstrom-haugen-sivakumar-2026-11-02/prd.md) og [prompts fra PRD-økta](docs/prds/prd-G43-grafstrom-haugen-sivakumar-2026-11-02/prompts.md)
  - [DESIGN.md](docs/ux-designs/ux-G43-grafstrom-haugen-sivakumar-2026-11-09/DESIGN.md) og [EXPERIENCE.md](docs/ux-designs/ux-G43-grafstrom-haugen-sivakumar-2026-11-09/EXPERIENCE.md)
  - [arkitektur](docs/architecture/architecture-G43-grafstrom-haugen-sivakumar-2026-11-26/ARCHITECTURE-SPINE.md)
  - [epics og stories](docs/epics.md)
- **Gjennomføring:**
  - [sprint-status](docs/stories/sprint-status.yaml) og [specer per story](docs/stories/)
  - [avvik fra PRD](docs/ux-designs/ux-G43-grafstrom-haugen-sivakumar-2026-11-09/prd-avvik.md) og [utsatt arbeid](docs/stories/deferred-work.md)
  - retrospektiver for [Epic 1](docs/stories/epic-1-retro-2026-12-01.md), [Epic 2](docs/stories/epic-2-retro-2026-12-01.md), [Epic 3](docs/stories/epic-3-retro-2026-12-01.md), [Epic 4](docs/stories/epic-4-retro-2026-12-10.md), [Epic 5](docs/stories/epic-5-retro-2026-12-04.md) og [Epic 6](docs/stories/epic-6-retro-2026-12-10.md)
  - [gruppemøter](docs/moter/)
- **Brukertest:** [testmanus](docs/brukertest/testmanus-4-9.md), [resultater og funn](docs/brukertest/resultater-4-9.md) og [notatene per testbruker](docs/brukertest/resultater/). Fem testbrukere 9.12: 5 av 5 klarte oppgavene i del 2 og del 3 uten hjelp, og 3 av 5 forsto samtykket.
