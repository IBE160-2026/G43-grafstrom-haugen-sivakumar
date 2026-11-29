---
title: 'Story 4.10 (Bør): Bytte ut telefonnumre og e-post før sending'
type: 'feature'
created: '2026-11-29'
status: 'done'
route: 'dispatch'
story_key: '4-10-bør-bytte-ut-telefonnumre-og-e-post-før-sending'
review_loop_iteration: 0
baseline_commit: 'd6af5095be8032f9d4206476aed8c900c89a98de'
context:
  - '{project-root}/docs/stories/epic-4-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Utdraget til KI (4.1) sender oppgavetekst, notater og hendelsestitler som de er. Telefonnumre og e-postadresser som studenten har skrevet inn, går derfor til Anthropic (FR-42). Personvern og data sier i dag «Skriv ikke navn, telefonnummer eller helseopplysninger – appen fjerner dem ikke automatisk.»

**Approach:** Lag en ren maskeringsfunksjon i `kjerne/` som bytter telefonnumre og e-postadresser med plassholdere, og bruk den på tekst, notater og hendelsestitler i `lagUtdrag`. Bytt så ut linja i «Hva sendes til KI», slik at advarselen om navn og helseopplysninger blir stående (V-4).

## Boundaries & Constraints

**Always:**
- Maskeringen skjer i `lagUtdrag`, som er eneste kilde til det som sendes (AD-9). Det lagrede dokumentet endres aldri, så studenten ser alltid sin egen tekst.
- Telefon: norske nummer med 8 sifre som starter på 2–9, med eller uten `+47`/`0047` foran, og uten mellomrom, med mellomrom i grupper (`12 34 56 78`, `123 45 678`) eller med bindestrek eller punktum mellom gruppene. Sifre som står inntil bokstaver eller flere sifre, er ikke et telefonnummer.
- E-post: vanlige adresser av typen `navn.etternavn+tag@domene.no`, uavhengig av store og små bokstaver.
- Maskeringen er ren TypeScript uten klokke eller nettleser (AD-1), og den er idempotent: maskert tekst endres ikke når den maskeres på nytt.
- Den nye linja i Personvern og data og i personvernerklæringen hentes fra `kjerne/tekster.ts` og stemmer ordrett med EXPERIENCE.md.

**Beslutninger (Lena, 2026-11-29):**
- Enkle plassholdere `[telefon]` og `[e-post]`, uten nummer og uten tilbakeføring. Hvis KI gjentar en plassholder i sammendraget, står den der.
- «Hva sendes til KI» får to linjer i stedet for den gamle: «Skriv ikke navn eller helseopplysninger – appen fjerner dem ikke automatisk.» og «Appen prøver å bytte ut telefonnumre og e-post med plassholdere før sending, men kan ikke garantere at alt blir fanget.» EXPERIENCE.md oppdateres med samme ordlyd.
- Hele specen beholdes, selv om den er over 1600 tokens. Maskeringen og teksten som forteller om den, hører sammen.

**Never:**
- Ikke masker navn, adresser, personnummer eller helseopplysninger (Å-4 avgjort: navn maskeres ikke).
- Ikke endre `kjerne/skjema.ts`, lagringsformatet, `ki-kontrakt.ts` eller serverruta.
- Ingen nye pakker.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Telefon uten mellomrom | «Ring 91234567 i morgen» | Nummeret er byttet med plassholderen | N/A |
| Telefon med mellomrom og +47 | «+47 912 34 567», «0047 91 23 45 67» | Hele nummeret med landskoden er byttet | N/A |
| E-post | «Send til Kari.Nordmann@uib.no.» | Adressen er byttet, punktumet etter blir stående | N/A |
| Flere i samme tekst | Ett nummer og to adresser | Alle tre er byttet | N/A |
| Ikke telefon | «IBE160», «2026-12-04», «kl. 14:30», «1234 kr», «123456789» | Uendret | N/A |
| Notater og titler | Nummer i notater og i en hendelsestittel som sendes | Byttet begge steder | N/A |
| Notater av | «Send aldri notater til KI» på | Notatene sendes ikke, som før | N/A |
| Bare et nummer | Oppgavetekst «91234567» | Teksten er bare plassholderen og er fortsatt gyldig etter `utdragSkjema` | N/A |

</frozen-after-approval>

## Code Map

- `kjerne/utdrag.ts:58` -- `lagUtdrag`. Masker `oppgave.tekst` og `notater` på linje 71–76, og `tittel` i hendelsene på linje 101–103. Ellers endres ingenting. Kalles ennå bare fra tester. 4.5 skal kalle den.
- `kjerne/ki-kontrakt.ts:49` -- `utdragSkjema`: `tekst` er `min(1)`, og `notater` og `tittel` er `min(1).optional()`. Plassholderen er aldri tom, så skjemaet holder. Bare les, ikke endre.
- `kjerne/tekster.ts:119–134` -- `HVA_SENDES_TIL_KI.navnelinje` (gammel) og `navnelinjeFR42` (fastsatt, testet mot EXPERIENCE). Erstatt `navnelinje` med linja om navn og helse, og vis begge.
- `components/personvern.tsx:75` og `app/personvernerklaering/page.tsx:79` -- viser `navnelinje` i dag. Begge skal vise de to linjene.
- `tests/kjerne/tekster.test.ts:200` -- sjekker tekstene mot EXPERIENCE.md. Legg til en sjekk for den nye linja. `tests/e2e/personvern.spec.ts:65` og `tests/e2e/personvernerklaering.spec.ts:122` lister opp `navnelinje` og må oppdateres.
- `docs/ux-designs/ux-G43-grafstrom-haugen-sivakumar-2026-11-09/EXPERIENCE.md:315–322` -- blokken «Hva sendes til KI» og merknaden om FR-42. Oppdater linja og merknaden.
- `tests/kjerne/utdrag.test.ts` -- teststil for utdraget, med fast `nå` og fiksturer.

## Tasks & Acceptance

**Execution:**
- [x] `kjerne/maskering.ts` (ny) -- `masker(tekst)` med telefon- og e-postmønster, og plassholderne som konstanter -- én ren kilde for reglene
- [x] `tests/kjerne/maskering.test.ts` (ny) -- én test per rad i matrisen som gjelder teksten, pluss idempotens
- [x] `kjerne/utdrag.ts` + `tests/kjerne/utdrag.test.ts` -- masker tekst, notater og titler, og test radene «Notater og titler», «Notater av» og «Bare et nummer»
- [x] `kjerne/tekster.ts`, `EXPERIENCE.md`, `tests/kjerne/tekster.test.ts` -- ny navnelinje (`navnelinje` om navn og helse) etter beslutningen
- [x] `components/personvern.tsx`, `app/personvernerklaering/page.tsx` og de to e2e-testene -- vis begge linjene

**Acceptance Criteria:**
- Gitt en oppgave med telefonnummer i teksten og KI på, når `lagUtdrag` lages, så inneholder utdraget ikke sifrene i nummeret, og det lagrede dokumentet er uendret.
- Gitt Personvern og data og personvernerklæringen, når de vises, så står linja om navn og helse og linja om plassholdere, og den gamle linja om telefonnummer står ikke der.
- Gitt `npm test`, `npm run lint`, `npm run typecheck` og `npx playwright test tests/e2e/personvern.spec.ts tests/e2e/personvernerklaering.spec.ts`, når de kjøres, så går de uten feil.

### Review Findings

Gjennomgang av Abhira 2026-11-29 (`bmad-code-review` på `25e29f3`: blind, edge case, verification gap, acceptance auditor). Alle påstander om `masker` er kjørt mot koden.

- [x] [Review][Decision] To nummer etter hverandre slipper gjennom umaskert — Kjørt: «Ring 91234567 92345678», «91234567 4. des», «Ring 91234567 2 ganger» og «Ring 91234567-91234568» sendes uendret, fordi vaktene `(?!S\p{N})` og `(?<!\p{N}S)` også gjelder nummer uten skilletegn. «Ring 91234567, 92345678» og «… eller …» maskeres. Vurdering: medium (personopplysning sendes). Besluttet av Abhira 2026-11-29: vakten gjelder bare grupperte nummer, så funn 2 står seg. Rettet i `kjerne/maskering.ts`, med de fire eksemplene og «4.12 91234567» som tester.
- [x] [Review][Patch] Smalt og tynt hardt mellomrom (U+202F, U+2009) mellom gruppene fanges ikke [kjerne/maskering.ts:26] — rettet, med to nye tester
- [x] [Review][Patch] Tidsgrensen på 100 ms i testen for lineær tid kan feile på en treg eller travel maskin [tests/kjerne/maskering.test.ts:64] — grensen er 1000 ms

**Avvist:**
- Spec `done` mot sprint-status `review` (blind, acceptance) — false: `bmad-build` setter specen til `done` og sprint-status til `review`; slik er alle stories i prosjektet.
- `epic-4-context.md` omtaler 4.10 som framtidig (blind) — low: kontekstfila bygges på nytt fra planleggingsdokumentene og skader ingen kode.
- EXPERIENCE.md sier «FR-42 er bygget» før godkjenning (blind) — false: funksjonen er bygget; godkjenningen endrer ikke det.
- `navnelinjeFR42` er et misvisende navn (blind) — false: navnet viser til kravet FR-42, som linja fortsatt handler om.
- «20 26 12 04» blir `[telefon]` (blind) — low: datoer skrives sjelden slik, og en vakt ville gjøre mønsteret mer sammensatt.
- Eksempelet «12 34 56 78» i specen bryter regelen (blind, acceptance) — avvist: rettingen er å endre specen; allerede funn 14.
- Linjenumrene i Code Map er utdaterte (blind) — avvist: rettingen er å endre specen.
- Ingen e-posttest på `lagUtdrag`-nivå (blind) — false: alle tre kallene til `masker` i `lagUtdrag` er dekket, og e-post er dekket i `maskering.test.ts` (verification gap fant ingen hull).
- E-post tar med ord eller apostrof rett foran («se til.kari@uib.no» → «se [e-post]», «'kari@uib.no'» → «[e-post]'») (acceptance) — low: kjørt og stemmer, men ingen lekkasje, og «til.kari» er en gyldig lokaldel.
- «@kari@uib.no» sendes umaskert, og kommentaren lover at hele kjeden byttes (edge) — low: kjørt og stemmer, men skrivemåten er sjelden, og rettingen gjenåpner funn 4.
- «47 91234567» uten `+`/`00` sendes umaskert (edge) — low: landskode uten pluss er sjelden, og rettingen gjør prefikset mer sammensatt.
- «Frist 20261204» blir `[telefon]` (edge) — low: datoer skrives sjelden slik, og rettingen trenger en datovakt.
- Toppdomene med bindestrek («kari@domene.xn--p1ai») gir rest (edge) — low: svært sjeldent, og adressen er i hovedsak maskert.

## Implementation Notes

- Etter gjennomgangen (funn 1–4) har hvert nummer ett felles skilletegn, og U+00A0 regnes som mellomrom. Et treff avvises også når det står skilletegn og siffer rett før eller etter. E-post kan ikke starte midt i en rekke, og apostrof og `@`-ledd regnes med i lokaldelen, så «a@b.c@d.no» og «o'neil@uib.no» blir én `[e-post]`. Mønsteret går i lineær tid.
- ~~Bivirkning som er godtatt: et nummer rett etter siffer og skilletegn, som «4.12 91234567», maskeres ikke.~~ Endret etter Abhiras gjennomgang: vakten mot skilletegn og siffer gjelder bare grupperte nummer. Et nummer uten skille maskeres også ved siden av andre tall («4.12 91234567», «91234567 92345678»).
- «side 23 24 25 26» fra funn 2 er åtte sifre i 2-2-2-2 som starter på 2, altså et gyldig nummer etter specen. Testen bruker derfor «side 22 23 24 25 26».
- Gamle formuleringer står fortsatt i mockupen `key-personvern.html` og i eldre gjennomgangsnotater. De er historikk og ble ikke endret.

## Spec Change Log

## Review Triage Log

| # | Kilde | Funn | Vurdering | Rute | Begrunnelse |
|---|-------|------|-----------|------|-------------|
| 1 | blind, edge | Klokkeslett og datospenn («20.00-22.00», «kl. 20.30-21.30», «24.12-31.12») blir `[telefon]` | medium | patch | Kjørt mot `masker`: alle tre maskeres, fordi ulike skilletegn godtas i samme nummer. Vanlig i notater og hendelsestitler, og KI mister tidspunktet. Ett felles skilletegn per nummer retter det. |
| 2 | blind, edge | Lengre tallrekker maskeres delvis («91 23 45 67 89» → «[telefon] 89», «side 23 24 25 26») | medium | patch | Kjørt: stemmer. Bryter regelen om at sifre inntil flere sifre ikke er telefon. Grensene må også avvise skilletegn + siffer. |
| 3 | edge | Hardt mellomrom (U+00A0) mellom gruppene fanges ikke | low | patch | Kjørt: sendes umaskert. Kommer ved innliming fra nettsider. Direkte retting av skilletegnklassen. |
| 4 | edge, blind | E-post kan starte midt i en rekke: «a@b.c@d.no» → «a@[e-post]», «o'neil@uib.no» → «o'[e-post]», og 40 000 tegn uten @ tar ca. 0,7 s | low | patch | Kjørt: alle tre stemmer. Én lookbehind retter både restene og tiden. |
| 5 | blind, edge | Gruppene 4-4 («9123 4567») og 3-3-2 («912 345 67») fanges ikke | low | avvist | Stemmer, men specen lister bare 2-2-2-2 og 3-2-3. 4-4 ville maskere årstall som «2025-2026» og «studieåret 2025 2026», som studenter skriver ofte. 3-3-2 er sjelden. |
| 6 | edge | «Tlf+4791234567» med bokstav rett før landskoden sendes umaskert | low | avvist | Kjørt: stemmer, men skrivemåten er sjelden, og rettingen gjør grensen mer sammensatt. |
| 7 | blind | «(+47) 91234567» lar «(+47)» stå | low | avvist | Bare landskoden står igjen; nummeret er maskert. Ufarlig. |
| 8 | blind | Domenedel kan starte eller slutte med bindestrek («x@-uib.no») | low | avvist | Ugyldige adresser som nesten aldri skrives; maskering av dem skader ikke. |
| 9 | blind | `i`-flagget på `EPOST` er overflødig | low | avvist | Ufarlig; endrer ingen treff. |
| 10 | blind | Personvernlinja lover mer enn maskeringen dekker | low | avvist | Ordlyden er Lenas beslutning i specen («prøver …, kan ikke garantere»). Retting ville endre en fastsatt tekst. |
| 11 | blind | Utdragstestene sjekker ikke tittel av, `skjulTittelForKi`, `opptatt`/`periode` | false | avvist | Dekket fra før i `tests/kjerne/utdrag.test.ts` (4.1-testene for kalender og personvern), og verification-gap fant ingen hull. |
| 12 | blind | `navnelinjeFR42` mangler positiv kobling til EXPERIENCE.md etter at oppføringen ble fjernet | false | avvist | Den nye testen fjerner linja fra EXPERIENCE og får avviket `HVA_SENDES_TIL_KI.navnelinjeFR42`, så linja er koblet til blokken. |
| 13 | blind | Spec, sprint-status og epic-kontekst mangler i diffen | false | avvist | Utelatt med vilje: specen er claims-fila, og de to andre er sporingsfiler. |
| 14 | blind | Eksempelet «12 34 56 78» i specen starter på 1 | low | avvist | Stemmer, men rettingen ville redigere specen for denne builden. Koden følger regelen «starter på 2–9». |
| 15 | blind | De to linjene er egne avsnitt med ulik avstand | low | avvist | `mt-1` holder linjene sammen med vilje; ren kosmetikk. |
| 16 | verification-gap | Ingen hull funnet | – | – | Alle tre stedene i `lagUtdrag` og begge sidene er dekket med eksakte påstander. |

## Verification

**Commands:**
- `npm test` -- forventet: alle grønne, også `maskering.test.ts` og `tekster.test.ts`
- `npm run lint` og `npm run typecheck` -- forventet: ingen feil
- `npx playwright test tests/e2e/personvern.spec.ts tests/e2e/personvernerklaering.spec.ts` -- forventet: grønne, ingen axe-brudd
