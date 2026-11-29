---
title: 'Story 3.4: Personvern og data'
type: 'feature'
created: '2026-11-29'
status: 'done'
baseline_commit: '609852c89ac1c661627d939fdd57f1ef0bc0ecc2'
route: 'dispatch'
story_key: '3-4-personvern-og-data'
review_loop_iteration: 0
context:
  - '{project-root}/docs/stories/epic-3-context.md'
  - '{project-root}/docs/ux-designs/ux-G43-grafstrom-haugen-sivakumar-2026-11-09/mockups/key-personvern.html'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Studenten kan bare svare på KI-valget én gang, i førstegangsoppsettet. Hun kan ikke ombestemme seg, se samtykkestatus, slå av notater til KI eller lese hva som sendes på ett sted.

**Approach:** Ny side `/personvern` med de fastsatte tekstene fra `kjerne/tekster.ts`, en KI-bryter med samtykkestatus og bryteren «Send aldri notater til KI». Siden nås fra Innstillinger og fra sidemenyen på PC.

## Boundaries & Constraints

**Always:** FR-19, FR-36, FR-39, FR-65, UX-DR20, AD-12 (bare `kiErPå` avgjør om KI er på; ingen sammenligning av `svar`/`tekstversjon` andre steder) og AD-15. Rekkefølge: Demo-advarsel → KI-forslag → Send aldri notater til KI → (Send hendelsestitler til KI) → Hva sendes til KI → Lagring → (Eksporter / Importer) → (Slett alle data) → Personvernerklæring. Demo-advarselen er nøytral infoboks (`role="note"`, ikke `warn`) og vises også når KI er av. Alle tekster hentes fra `kjerne/tekster.ts`, som ikke endres. Bryterne er `role="switch"` med `aria-checked`, synlig etikett og 44 px trykkflate, spor i `accent-ink` (på) / `border-input` (av). KI-bryteren er på bare når `kiErPå`. Slår studenten den av, lagres «nei» med `settSamtykke`. Slår hun den på, lagres ingenting før hun har svart på samtykketeksten. Bryteren for notater lagres i `innstillinger.sendAldriNotater` (ny butikkommando via `redigerbart()`). Samtykkestatusen er undertekst til KI-bryteren (`aria-describedby`), dato i lokal tid uten nuller (`9.11.2026`). PC (`lg`): to kolonner, venstre med advarsel, brytere, Lagring og lenken, høyre med «Hva sendes til KI»; ingen detaljpanel. Mobil: én kolonne. Sidehodet har tilbakepil til `/innstillinger` («Tilbake til Innstillinger») og `h1` «Personvern og data». Sidemenyen på PC får lenken «Personvern og data» med låsikon mellom Innstillinger og Personvernerklæring, aktiv på `/personvern`; på mobil er tannhjulet aktivt på `/personvern`. Innstillinger får en lenkerad til siden.

**Samtykkestatus (besluttet av Lena 2026-11-29):** «Godkjent 9.11.2026 (tekst v1)» ved «ja» med gjeldende versjon; «Avslått 9.11.2026 (tekst v1)» ved «nei»; «Godkjent 9.11.2026 (tekst v1) – teksten er endret siden» ved «ja» med en annen versjon.

**Samtykketeksten ved påslag (besluttet av Lena 2026-11-29):** Slår studenten KI på uten at `kiErPå`, vises et inline kort rett over bryterne (under demo-advarselen) med hele samtykketeksten fra oppsettet og de to like store knappene *Nei, uten KI* / *Ja, bruk KI*, ingen forhåndsvalgt. Overskriften «Vil du bruke KI?» får fokus. Kortet er samme komponent som i oppsettet.

**Never:** Ikke «Send hendelsestitler til KI» (vises først etter 5.3), ikke Eksporter/Importer (3.7), ikke Slett alle data (3.6), ikke 🔒 og KI-påminnelser (3.5). Ingen skjemaendring eller ny `schemaVersion` (feltene finnes). Ingen nye tekster i `kjerne/tekster.ts`.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| KI på | `svar: "ja"`, gjeldende versjon | Bryteren på, «Godkjent 9.11.2026 (tekst v1)» | N/A |
| Slå av | KI på → trykk bryteren | `svar: "nei"` med ny `tidspunkt`, `kiErPå` usann, ingen dialog | N/A |
| Slå på etter nei | `svar: "nei"` → trykk bryteren | Samtykketeksten vises; bryteren står av til svar | N/A |
| Svar ja | Samtykketeksten vist → *Ja, bruk KI* | `svar: "ja"`, gjeldende versjon, bryteren på, teksten borte, fokus på bryteren | N/A |
| Svar nei | Samtykketeksten vist → *Nei, uten KI* | Teksten borte, bryteren av, fokus på bryteren | N/A |
| Notater | Trykk «Send aldri notater til KI» | `sendAldriNotater` snus og lagres | N/A |
| Sperret skriving | `skrivingSperret` → notatbryteren | Ingenting endres, bryteren står | Banneret forklarer |
| Tastatur | Tab til bryter, Space | Bryteren snus | N/A |

</frozen-after-approval>

## Code Map

- `kjerne/tekster.ts` -- `DEMO_ADVARSEL`, `SAMTYKKETEKST`, `PERSONVERN_VALG` (`kiForslag`, `sendAldriNotater`, `hvaSendesTilKi`, `lagring`, `personvernerklæring`), `HVA_SENDES_TIL_KI` (`sendes` med ✓, `sendesIkke` med ✕, `navnelinje`), `LAGRING.tekst`. Ikke endre (spor C)
- `kjerne/samtykke.ts` -- `kiErPå`, `GJELDENDE_SAMTYKKEVERSJON`. Statusteksten trenger svar/versjon/dato: legg en ren `samtykkestatus(samtykke)` her, så sammenligningen av versjon bare skjer i denne fila
- `kjerne/skjema.ts` -- `innstillinger.sendAldriNotater` (standard `false`), `samtykke` finnes; ingen endring
- `lib/store/index.ts` -- `settSamtykke(svar)` (virker også ved sperret skriving, bevisst fra 3.3), `settTema`/`settModus` som mønster for `settSendAldriNotater(verdi)` via `redigerbart()`
- `components/oppstart.tsx` -- `KiValg`: demo-boksen og samtykkekortet (linje ~122–176). Trekk ut `Samtykketekst` (kortet) og `DemoAdvarsel` til en felles fil og bruk dem begge steder; oppsettets oppførsel og tester skal være uendret
- `components/ramme.tsx` -- `SidemenyLenke`, `INNSTILLINGER`, `erAktiv`; sidemenyens bunn (`mt-auto`) og mobilhodets tannhjul
- `lib/ruter.ts` -- legg `PERSONVERN = "/personvern"`
- `components/innstillinger.tsx` -- `Seksjon`; legg en seksjon/lenkerad «Personvern og data» før «Om appen»
- `app/personvernerklaering/page.tsx` -- mønster for side med `metadata` og `Del` (section-label + kortflate)
- `components/ikoner.tsx` -- `LåsIkon`, `PilVenstreIkon`
- `tests/e2e/fikstur.ts` -- `test`, `expect`, `besvart`; `test.use({ medSamtykke: false })` ved behov

## Tasks & Acceptance

**Execution:**
- [x] `kjerne/samtykke.ts`, `tests/kjerne/samtykke.test.ts` -- `samtykkestatus` etter beslutningen om samtykkestatus; Vitest for ja/nei/gammel versjon og dato i Europe/Oslo
- [x] `lib/store/index.ts`, `tests/lib/butikk.test.ts` -- `settSendAldriNotater`; Vitest inkl. sperret skriving og uendret verdi
- [x] `components/bryter.tsx` -- gjenbrukbar `Bryter` (`privacy-switch`), også for 3.5
- [x] `components/samtykke.tsx` -- `DemoAdvarsel` og `Samtykketekst` trukket ut av `oppstart.tsx`
- [x] `app/personvern/page.tsx`, `components/personvern.tsx` -- siden etter Boundaries, med samtykkekortet ved påslag
- [x] `lib/ruter.ts`, `components/ramme.tsx`, `components/innstillinger.tsx` -- ruta, sidemenylenken og lenken fra Innstillinger
- [x] `tests/e2e/personvern.spec.ts` -- matrisen på mobil og PC, rekkefølgen, to kolonner fra `lg`, navigasjon fra Innstillinger og sidemenyen, axe i lys og mørk modus med og uten samtykketeksten

**Acceptance Criteria:**
- Given KI av, when siden vises, then står demo-advarselen øverst og bruker ikke `warn`
- Given hele `components/` og `app/`, when man søker etter `samtykke.svar` og `tekstversjon`, then finnes ingen sammenligninger
- Given oppsettet, when `oppstart.spec.ts` kjøres etter uttrekket, then er den grønn uten endringer

## Implementation Notes

- Implementert direkte i hovedsesjonen.
- `samtykkestatus(samtykke)` ligger i `kjerne/samtykke.ts`, så sammenligningen med `GJELDENDE_SAMTYKKEVERSJON` bare skjer der (AD-12). Datoen bruker de lokale getterne, som `kjerne/tid.ts`.
- `settSendAldriNotater(verdi)` i butikken via `redigerbart()`, samme mønster som `settTema`.
- `components/samtykke.tsx`: `DemoAdvarsel`, `Samtykketekst` (kortet uten overskrift) og `Svarknapper` er trukket ut av `components/oppstart.tsx`; oppsettets markup og tester er uendret (`oppstart.spec.ts` grønn).
- `components/bryter.tsx`: hele raden er én `role="switch"`-knapp; etiketten gir navnet, hjelpeteksten beskriver (`aria-describedby`). I Personvern og data står hver bryter i en egen `div`, så `divide-y` gir rette skillelinjer.
- `components/personvern.tsx`: DOM-rekkefølgen er den faste rekkefølgen (mobil). Fra `lg` er det et grid med to kolonner og radene `auto ×5, 1fr`; «Hva sendes til KI» står i kolonne 2 over alle radene (`row-[1/-1]`), resten i kolonne 1, så den siste raden tar overskuddet og venstre kolonne ikke strekkes.
- Etter svar på samtykkekortet flyttes fokus til KI-bryteren i en effekt (når kortet er borte). Trykk på bryteren mens kortet står gir overskriften fokus igjen.
- `components/ramme.tsx`: «Personvern og data» med `LåsIkon` i sidemenyen under Innstillinger. Tannhjulet på mobil får `aria-current="true"` (ikke `page`) på `/personvern`, siden det ikke er selve siden.
- `components/innstillinger.tsx`: ny seksjon «Personvern» med lenken før «Om appen»; `innstillinger.spec.ts` oppdatert til fem seksjoner.
- Lenken «Personvernerklæring» står nå to ganger på mobil (i siden og nederst i rammen) og to ganger på PC (siden og sidemenyen), slik EXPERIENCE.md sier.
- Etter gjennomgangen: svaret på samtykkekortet lagres alltid (også «nei», og «nei» etter «nei» får ny dato). Gridet har plass til åtte rader i venstre kolonne. Lenken til erklæringen er `w-fit`. To nye axe-tester med samtykkekortet åpent (lys og mørk) og én for *Nei* etter en eldre «ja».

## Spec Change Log

## Review Triage Log

| # | Kilde | Funn | Verdikt | Evidens / rute |
|---|---|---|---|---|
| 1 | blind+edge+gap | *Nei* på samtykkekortet lagrer ingenting, så en eldre «ja» (annen tekstversjon) blir stående med «Godkjent … – teksten er endret siden» | medium | `svar()` kalte bare `settSamtykke` ved «ja» → patch: svaret lagres alltid; e2e «svar nei etter en eldre «ja»» feiler uten rettelsen (sjekket) |
| 2 | edge | En annen fane setter «ja» mens kortet står; *Nei* lar KI stå på | medium | Samme rotårsak som #1; løst av samme rettelse (svaret lagres alltid) |
| 3 | gap+edge+blind | Axe kjører ikke på samtykkekortet i mørk modus | medium | Tasks lovte axe i lys og mørk med og uten teksten → patch: to nye axe-tester med kortet åpent |
| 4 | blind | `lg`-gridet har bare fem `auto`-rader; 3.6 og 3.7 legger til flere, og da glipper `row-[1/-1]` | low | Rammer neste story (3.6) direkte; enkel retting → patch: `repeat(8,auto)_1fr` og kommentar |
| 5 | blind | Lenken «Personvernerklæring» har overflødig `self-start` og fyller hele bredden på mobil | low | Foreldre er ikke flex under `lg` → patch: `w-fit`, uten `self-start` |
| 6 | edge | Kortet blir stående over en bryter som er på, hvis en annen fane slår KI på | low | Krever to faner samtidig; retting er en ny effekt → avvist |
| 7 | edge | `settSamtykke` gjør ingenting når `nå` mangler, men kortet lukkes | false | `startKlokke` setter `nå` straks, og siden vises først når dokumentet er lastet |
| 8 | blind | Sprint-status sier `in-progress`, specen `in-review` | false | Gruppas flyt: sprint-status settes til `review` når storyen presenteres |
| 9 | blind | `samtykke.tsx` importerer `SEKUNDÆR` fra `oppgaveskjema` | low | Samme mønster som `bekreftelsesdialog.tsx` (2.4); ingen konkret skade → avvist |
| 10 | blind | AK om ingen sammenligning av `svar`/`tekstversjon` er ikke automatisert | low | Sjekket med søk ved bygging; ny test er mer enn en direkte retting → avvist |
| 11 | blind | Ingen test for at `/personvernerklaering` ikke markerer «Personvern og data» | low | `erAktiv` sjekker `${href}/`, så prefikset treffer ikke; ingen feil → avvist |
| 12 | blind | «Personvern og data», «Tilbake til Innstillinger» og `/innstillinger` er hardkodet | false | Ingen av dem står i `kjerne/tekster.ts`; specen gjelder de fastsatte tekstene, og rammen har allerede hardkodede navn |
| 13 | blind | `PERSONVERN_VALG.samtykkestatus` brukes ikke | false | Mockupen viser statusen som undertekst uten etikett |
| 14 | blind | «Send aldri notater til KI» lagres, men ingen leser den ennå | false | Epic 4 og 6 bruker notatvalget i utdraget til KI (epic-3-context, Cross-Story Dependencies); FR-39 krever bare at valget lagres her |

## Verification

**Commands:**
- `npm test` -- expected: alle grønne
- `npm run lint`, `npm run typecheck`, `npm run build` -- expected: ingen feil
- `npx playwright test --workers=1` -- expected: alle grønne (lukk Chrome først)
