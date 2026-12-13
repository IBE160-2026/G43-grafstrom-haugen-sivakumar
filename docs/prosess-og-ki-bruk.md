# Prosess og KI-bruk i dueNext

Denne siden viser hvor sporene etter utviklingsprosessen ligger i repoet: plan, prompts, beslutninger, KI-bruk og kvalitetssikring. Refleksjonen over prosessen står i refleksjonsrapporten.

## Verktøy og metode

- **KI-verktøy:** Claude Code (Claude Opus) i terminalen, for alle fire i gruppa.
- **Metode:** [BMAD](https://github.com/bmad-code-org/BMAD-METHOD) v6. Skillene ligger i `.claude/skills/`, og rammeverket i `_bmad/`. Skillene er de faste instruksene KI-en arbeider etter, for eksempel `bmad-build`, `bmad-code-review` og `bmad-walkthrough`. Instruksene til gjennomgangslagene står ordrett i `.claude/skills/bmad-code-review/` (`customize.toml` og `review-prompts/`).
- **Egen skill for logging:** `.claude/skills/sesjonslogg/`. Den er laget av faglærer, og [AGENTS.md](../AGENTS.md) gjør den obligatorisk. Hver KI-økt avsluttes med en logg i `.logs/<person>/`.

## Fra plan til kode

| Fase | Dokument | Brukt videre |
|---|---|---|
| Product brief | [product-brief.md](product-brief.md), revidert etter [tilbakemelding fra faglærer](../tilbakemelding-product-brief.md) | Grunnlag for PRD |
| PRD | [prd.md](prds/prd-G43-grafstrom-haugen-sivakumar-2026-11-02/prd.md), revidert etter [tilbakemelding fra faglærer](prds/prd-G43-grafstrom-haugen-sivakumar-2026-11-02/tilbakemelding-prd.md) | Krav-ID-ene (FR, NFR) er brukt i epics, specer og kode |
| UX | [DESIGN.md](ux-designs/ux-G43-grafstrom-haugen-sivakumar-2026-11-09/DESIGN.md), [EXPERIENCE.md](ux-designs/ux-G43-grafstrom-haugen-sivakumar-2026-11-09/EXPERIENCE.md), mockups | Tekstene i appen testes ordrett mot EXPERIENCE.md (`tests/kjerne/tekster.test.ts`) |
| Arkitektur | [ARCHITECTURE-SPINE.md](architecture/architecture-G43-grafstrom-haugen-sivakumar-2026-11-26/ARCHITECTURE-SPINE.md) (AD-1 til AD-17) | Reglene håndheves av ESLint (`eslint.config.mjs`) og står i kommentarene i koden |
| Epics og stories | [epics.md](epics.md) (6 epics, 50 stories) med arbeidsdeling og tidsplan | Én spec per story i [stories/](stories/) |
| Sprint | [sprint-status.yaml](stories/sprint-status.yaml) | Status, eier, gjennomgang og beslutninger per story |

Avvik fra planen står i [prd-avvik.md](ux-designs/ux-G43-grafstrom-haugen-sivakumar-2026-11-09/prd-avvik.md) og [deferred-work.md](stories/deferred-work.md).

## Arbeidsflyt

**Når commitene kom:** Fra september til 26.11 planla gruppa med BMAD (brief, PRD, UX og arkitektur). Det ga få og store dokumentcommits. Byggingen startet 26.11, og hver story ga mange små commits (spec, kode, gjennomgang, godkjenning og logg). Derfor ligger de fleste commitene i ukene 48–50.

Fram til 4.12.2026 jobbet gruppa direkte på `main` uten pull requests. Fra 4.12.2026 går endringer gjennom en egen branch og en pull request mot `main`. Punktene under gjelder fortsatt, også med pull requests:

- **Eierskap:** Hver story hadde en eier. Kommentaren i `sprint-status.yaml` sier hvem, og en commit som «Ta story 2.2 (Abhira)» markerte at noen startet.
- **Spec før kode:** `bmad-build` skriver en spec (Intent, grenser, I/O-matrise, oppgaver). Spørsmål KI-en ikke kan avgjøre, legges fram som valg (for eksempel «1A, 2B»), og eieren bestemmer. Specen låses (`<frozen-after-approval>`) før kode skrives.
- **Gjennomgang i par:** Abhira og Lena går gjennom hverandres stories, og det samme gjør Sabrina og Stine. Godkjenningen er en egen commit («Godkjenn story X etter gjennomgang») med status `done` i `sprint-status.yaml`.
- **Åpne punkter:** `.logs/<person>/issues.md` (per person) og `deferred-work.md` (felles) fungerer som issues.

## Sporbar KI-bruk

- **Prompts ordrett:** [prompts.md](prds/prd-G43-grafstrom-haugen-sivakumar-2026-11-02/prompts.md) har promptene fra PRD-økta, med hva Claude gjorde etter hver. Beslutningslogger fra PRD, UX og arkitektur ligger i `.memlog.md` i hver mappe.
- **Prompts fra Claude Code-øktene:** [prompts/](prompts/) har promptene per person, hentet fra øktene Claude Code lagrer lokalt: [sabrina.md](prompts/sabrina.md) (sortert etter dato, med lenker til sesjonsloggene for hver dag), [abhira.md](prompts/abhira.md), [lena.md](prompts/lena.md) og [stine.md](prompts/stine.md).
- **Økter:** omtrent 170 sesjonslogger i `.logs/` (Oppgave, Plan, Resultat, Åpne punkter) for alle fire.
- **Beslutninger:** i hver spec («Beslutninger»), i `sprint-status.yaml`, i [epics.md](epics.md) og i referatet fra [gruppemøtet 11.12](moter/2026-12-11-gruppemote.md).

## Eksempler på at gruppa styrte og korrigerte KI

| Hva skjedde | Spor |
|---|---|
| Gjennomgangen av 1.6 fant at et ugyldig eller femsifret årstall i fristfeltet ga en Lagre-knapp som ikke gjorde noe, uten melding. Det ble rettet med `max` og en feilmelding ved feltet. | `0f42760`, [spec 1.6](stories/spec-1-6-opprette-en-oppgave.md) |
| Gjennomgangen av 4.10 kjørte maskeringen mot ekte input. To telefonnumre etter hverandre og smale mellomrom slapp igjennom. Det ble rettet med nye tester. | `b1fd8bc`, Review Findings i [spec 4.10](stories/spec-4-10-bytte-ut-telefonnumre-og-e-post-for-sending.md) |
| I 6.8 ga første gjennomgangsrunde `bad_spec`: `endreOkt` ble stående i adressen. Specen ble rettet, og koden ble laget på nytt. | Spec Change Log i [spec 6.8](stories/spec-6-8-merker-pa-okter-som-kolliderer-eller-ligger-etter-fristen.md) |
| En sjekk av et gammelt åpent punkt viste at KI-forslaget ble stående etter Endre. Det ble rettet før brukertesten. | `5769c6b`, [spec](stories/spec-bugfiks-forslag-etter-endre.md) |
| Retrospektivet fant et avvik fra FR-43 som ingen story hadde sett. Det er ført som godtatt avvik. | [epic-3-retro](stories/epic-3-retro-2026-12-01.md), avvik #26 i prd-avvik.md |
| Claude er ikke kjørt med vellykkede ekte kall, fordi faglærer bestemte at gruppa ikke skulle betale. Begrensningen er dokumentert, og uten nøkkel bruker appen en regelbasert reserveløsning. Gruppa valgte OpenRouter med en gratismodell som proof-of-concept, og 8.12 ga den ekte KI-forslag. | [spec 4.3](stories/spec-4-3-claude-kallet.md), [tests/ki-testsett/README.md](../tests/ki-testsett/README.md), `c042ef2` |
| I 4.11 fant KI-granskerne at `KI_LEVERANDØR` aldri ble lest fra `.env.local`, fordi Next ikke godtar Ø i variabelnavn. Da kunne data gått til Claude selv om OpenRouter var valgt. Lena bestemte at navnet skulle være `KI_LEVERANDOR`. Stine gikk deretter gjennom PR #12 og gjorde seks små rettinger, blant annet en ny test. | `dbc957c`, `32e3fc2`, [spec 4.11](stories/spec-4-11-openrouter-proof-of-concept.md) |
| 12.12 målte vi KI-forslagene fra gratismodellen mot KI-testsettet. Etikettene nådde målet (16 av 20, mål 16), men prioriteringene gjorde det ikke (5 av 20, mål 14). Den regelbaserte reserveløsningen traff 15 av 20 på prioritet. En trolig årsak er at prompten ser på hvor nær fristen er, mens fasiten følger konsekvensen hvis fristen glipper. Vi endret verken prompten eller fasiten etterpå for å få bedre tall, og resultatet står som ikke nådd i PRD-en. | `2c5e4a5`, `0dd5ebd`, `4c2a078`, [målingen](../tests/ki-testsett/README.md#måling-med-openrouter-2026-12-12), [resultatfila](../tests/ki-testsett/resultater/2026-12-12-nvidia_nemotron-3.5-super-vl_free.json) |
| Brukertesten fant noe de automatiske testene ikke fanget: tre av fem trykket på *Fullfør* da de ville gå tilbake eller lagre. Gruppa vurderte tre løsninger 11.12 og valgte to: synlig tekst på tilbakeknappen og mindre framtredende *Fullfør*. Et nytt ord ble valgt bort. Endringen er ikke testet på nye brukere. | [resultater](brukertest/resultater-4-9.md), [sak 1c](moter/2026-12-11-gruppemote.md), `e725049`, [spec 1c](stories/spec-1c-fullfor-og-tilbake.md), avvik #29 i prd-avvik.md |

Hver spec har en **Review Triage Log**. Der er hvert funn fra KI-gjennomgangen vurdert som rettet, utsatt eller avvist, med begrunnelse. Mange funn er avvist fordi de var feil.

## Kvalitetssikring

- **Automatiske tester:** Vitest for kjernen, butikken og serveren (`tests/kjerne`, `tests/lib`, `tests/server`) og Playwright for flytene på mobil og PC, med axe for tilgjengelighet (`tests/e2e`). Se [README](../README.md#tester).
- **KI-testsett:** [tests/ki-testsett/](../tests/ki-testsett/) med 20 oppgaver og planleggingscaser. Målt 12.12 med en gratismodell hos OpenRouter: 16 av 20 etiketter og 5 av 20 prioriteringer. Det er én kjøring med én modell, tre oppgaver fikk ikke svar i tide og teller som bom, og Claude er ikke målt.
- **Brukertest:** [testmanus-4-9.md](brukertest/testmanus-4-9.md) (4.9 og 6.7), [resultater og funn](brukertest/resultater-4-9.md) og [notatene per testbruker](brukertest/resultater/). Alle fem klarte oppgavene uten hjelp, men bare tre av fem forsto samtykket (målet var fire). Testbrukerne så regelbaserte forslag, ikke ekte KI.
- **Retrospektiver:** [Epic 1](stories/epic-1-retro-2026-12-01.md), [Epic 2](stories/epic-2-retro-2026-12-01.md), [Epic 3](stories/epic-3-retro-2026-12-01.md), [Epic 4](stories/epic-4-retro-2026-12-10.md), [Epic 5](stories/epic-5-retro-2026-12-04.md) og [Epic 6](stories/epic-6-retro-2026-12-10.md), med tiltak i `sprint-status.yaml`.
