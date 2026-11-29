---
title: 'Story 3.2: Personvernerklæring ett klikk unna'
type: 'feature'
created: '2026-11-28'
status: 'done'
baseline_commit: '8e4b89b69a81b0e459be69b85bb511c90f69906d'
route: 'dispatch'
story_key: '3-2-personvernerklæring-ett-klikk-unna'
review_loop_iteration: 0
context:
  - '{project-root}/docs/stories/epic-3-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Appen har ingen personvernerklæring. Studenten kan ikke lese hva som skjer med dataene, og FR-41 krever at erklæringen ligger ett klikk unna fra alle skjermbilder.

**Approach:** En ny side `/personvernerklaering` med erklæringen på norsk, og lenken «Personvernerklæring» i rammen: nederst på hver side på mobil og nederst i sidemenyen på PC.

## Boundaries & Constraints

**Always:** Erklæringen sier alt i FR-41: demo bare for test- eller fiktive data, og gruppen lagrer ingen data; Anthropic behandler det som sendes i USA, sletter normalt innen 30 dager, men kan lagre flaggede forespørsler i inntil 2 år; hvilke data som sendes; at formålet også er planlegging av økter; ingen automatiske avgjørelser, fordi studenten godtar alt selv; reserveløsningen sender ingenting; aldersgrense 13 år; fornavn, tema og samtykke lagres bare i nettleseren; det som er sendt, kan ikke slettes fra appen. Fakta som alt står i `kjerne/tekster.ts` (`DEMO_ADVARSEL`, `HVA_SENDES_TIL_KI`, `LAGRING`, `PERSONVERN_VALG.personvernerklæring`) importeres derfra og skrives aldri på nytt. Lenken er `privacy-link`: `text-meta`, `text-muted`, understreket, trykkflate ≥ 44 px, `aria-current="page"` på erklæringen. Lenken og dempet tekst står aldri i glødsonen. Saklig tone uten emoji. WCAG 2.1 AA.

**Beslutning (Lena, 2026-11-28):** Ordlyden er ikke fastsatt i EXPERIENCE.md. Teksten skrives i siden etter punktene i FR-41, gjenbruker de fastsatte tekstene, og godkjennes av Lena i gjennomgangen. Den legges ikke i `kjerne/tekster.ts` eller EXPERIENCE.md.

**Never:** Nevner ikke behandlingsansvarlig eller SCC (NFR-11). Ingen omdirigering til `/oppstart` og ingen samtykkelogikk (3.3). Ingen «Personvern og data»-lenke eller -side (3.4). Ingen nye felt i dokumentet.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Mobil | `/`, `/arkiv`, `/innstillinger`, `/personvernerklaering` under 768 px | Lenken står nederst i innholdet, over bunnmenyen, ikke på gløden | N/A |
| PC | Samme ruter fra 768 px | Lenken står nederst i sidemenyen under Innstillinger; ingen lenke nederst i innholdet | N/A |
| Kort side | `/arkiv` (lite innhold) | Lenken står likevel nederst på siden, under glødsonen | N/A |
| Åpne | Klikk på lenken | `/personvernerklaering` med `<h1>` «Personvernerklæring», tittel «Personvernerklæring – dueNext» | N/A |
| Feilside | Data kan ikke leses | Ingen lenke (feilsiden erstatter rammen, som i 1.3) | N/A |

</frozen-after-approval>

## Code Map

- `components/ramme.tsx` -- `Ramme`: sidemenyen har `mt-auto`-blokk med Innstillinger (linje ~76); `<main>` er `flex-1` med `pb-24` for bunnmenyen. Lenken legges her, så alle sider får den.
- `kjerne/tekster.ts` -- `PERSONVERN_VALG.personvernerklæring` (lenketekst), `DEMO_ADVARSEL`, `HVA_SENDES_TIL_KI` (`sendes`, `sendesIkke`, `navnelinje`), `LAGRING`, `SAMTYKKETEKST.hvorLenge`. Ikke endre.
- `app/arkiv/page.tsx` -- mønster for en serverside med `metadata` og `<h1 className="text-greeting">`.
- `components/innstillinger.tsx` -- `Seksjon`: `section-label` i `text-on-glow` og kortflate `bg-surface-raised`; samme mønster for avsnittene i erklæringen.
- `tests/e2e/ramme.spec.ts` -- teller lenker i `nav, header` (3 på mobil), og løkka over ruter sjekker glød, at første `p/h2` i `main` er `text-on-glow`, og axe. Utvid løkka med erklæringen.
- `docs/ux-designs/…/mockups/key-personvern.html` -- `.plink` (sentrert, 13 px, understreket) og `.side .small` i sidemenyen.

## Tasks & Acceptance

**Execution:**
- [x] `app/personvernerklaering/page.tsx` -- serverside med `metadata` og erklæringen i avsnitt med `<h2>` -- FR-41
- [x] `components/ramme.tsx` -- `PersonvernLenke`; i sidemenyen under Innstillinger, og på mobil sist i `<main>` med `mt-auto` (`<main>` blir `flex flex-col`) og `md:hidden` -- én plassering for alle sider
- [x] `tests/e2e/personvernerklaering.spec.ts` -- lenken på alle fire ruter i begge prosjekter, plassering (under glødsonen på mobil, under Innstillinger på PC), trykkflate ≥ 44 px, klikk åpner siden, `aria-current`, at teksten nevner 30 dager, 2 år, USA, 13 år og ikke «behandlingsansvarlig»/«SCC»
- [x] `tests/e2e/ramme.spec.ts` -- legg `/personvernerklaering` til i løkka over ruter

**Acceptance Criteria:**
- Given erklæringen, when den leses med skjermleser, then er hver del en overskrift, og lenken har navnet «Personvernerklæring»
- Given alle ruter i begge bredder, when axe kjøres, then er det ingen brudd

### Review Findings

Kodegjennomgang av `3c8f1b5` (Abhira, 2026-11-29), fire lag: Blind Hunter, Edge Case Hunter, Verification Gap (ingen hull), Acceptance Auditor (ingen blokkerende brudd).

- [x] [Review][Decision] «Du bestemmer» i erklæringen sier mindre enn samtykketeksten (besluttet av Abhira 2026-11-29: ta med `duBestemmer` og `utenKi` → patch) — rettet: `duBestemmer.deler` og `utenKi` i «Du bestemmer»; e2e sjekker begge — `SAMTYKKETEKST.duBestemmer` (🔒 holder en oppgave utenfor, 🔒 på hendelser gir bare «opptatt», hendelsestitler sendes som standard) og `utenKi` («Appen virker fullt ut uten KI …») står ikke i erklæringen. FR-41 krever dem ikke, men den som leser hele erklæringen, får vite mindre enn den som leser samtykket.
- [x] [Review][Patch] Formålssetningen er skrevet om for hånd i stedet for å bruke `SAMTYKKETEKST.innledning` (Always: fakta i `tekster.ts` importeres og skrives aldri på nytt) [app/personvernerklaering/page.tsx] — rettet: `SAMTYKKETEKST.innledning` i «Når KI er på»; e2e sjekker setningen i stedet for ordet «planlegge»

**Avvist:**
- En test i mobil-løkka (`toHaveCount(0)` i Hovedmeny) består alltid (edge) — false: `getByRole` hopper over den skjulte sidemenyen, så testen teller lenker i bunnmenyen og ville feilet om lenken havnet der.
- `aria-current` mangler på `/personvernerklaering/` og underruter (edge, blind) — false: Next bruker ikke avsluttende skråstrek, og ruta har ingen underruter; konstanten ligger nå i `lib/ruter.ts` (3.3).
- Glødgrensen 340 px er hardkodet, og layouttestene er heuristiske (edge, blind) — carried #9: avvist.
- Kontrasten på mobillenken sjekkes ikke av axe (edge, auditor) — carried #20: utsatt.
- Oppbevaringstiden (30 dager / 2 år) står to ganger (blind, auditor) — low: følger av Lenas patch #1; begge setningene er fastsatte tekster.
- Faktasetninger om demo og lagring er skrevet for hånd og trenger Lenas godkjenning (auditor) — false: beslutningen tillater egen ordlyd der `tekster.ts` mangler tekst, og Lena har gått gjennom teksten.
- «Du kan slå KI av når som helst» før 3.4 finnes (auditor) — carried #6: utsatt.
- Reserveløsningen beskrives før 4.7 er bygget (auditor) — low: beskriver appen slik den leveres; 4.7 er en Må-story.
- Unntaket for `/oppstart` finnes ikke i kode (auditor) — false: lagt inn i 3.3.
- PC-lenken står under Innstillinger (auditor) — carried #11: utsatt.
- Ingen «sist oppdatert»-dato (blind) — low: demo uten ekte data; erklæringen sier selv at den oppdateres før ekte bruk.
- Ingen tekst om sletting av lokale data eller rettigheter (blind) — low: FR-41 krever det ikke; sletting kommer i 3.6.
- FR-41-sjekkene i testen er svake, og tester gjentar lenketeksten (blind) — low: teksten er fast og vises; ingen kalt feil.
- `min-h-dvh` kan få lenken til å flytte seg når adressefeltet skjules (blind) — low: bare på korte sider og bare noen piksler.
- Verification har ingen registrerte resultater (blind) — false: hele suiten er grønn i dag (385 bestått etter 3.3).
- `status: 'done'` i specen mot `review` i sprint-status (blind) — carried #13: false.

## Implementation Notes

- Implementert direkte i hovedsesjonen (ingen implementeringsagent).
- `<main>` fikk `<div>{children}</div>` rundt innholdet, så sidene beholder blokkoppsettet sitt i flex-kolonnen; mellomrommet over lenken er `mb-8` på innholdet (ikke `pt-8` på lenken, som ville gjort trykkflaten tom over teksten).
- Glødkolonnen fikk `min-h-dvh`, ellers er den bare så høy som innholdet på mobil, og `mt-auto` virker ikke.
- Tekst som går utover FR-41, til Lenas gjennomgang: «Appen har ingen innlogging og ingen egen database», «Før appen kan brukes med ekte data, må personvernet vurderes på nytt …», og at formålet også er en ny tid når en økt kolliderer (fra `SAMTYKKETEKST.innledning`). «Anthropic kan også lagre data lenger hvis loven krever det» står i FR-41 i PRD-en.
- `npm test`: 346/347, den kjente CRLF-feilen i `tekster.test.ts`. Vitest kjører nå på Lenas maskin.

## Spec Change Log

## Review Triage Log

| # | Kilde | Funn | Verdikt | Evidens / rute |
|---|---|---|---|---|
| 1 | blind, edge, gap | `LAGRING` importeres ikke; lagringsavsnittet er skrevet for hånd | medium | Avvik fra Always-regelen → patch (`LAGRING.tekst` i «Hva appen lagrer») |
| 2 | blind | Lagringsavsnittet motsier KI-avsnittet | low | Samme rot som 1; løst av patchen |
| 3 | blind, gap | «lenger hvis loven krever det» har ingen kilde | false | Står i FR-41 i PRD-en |
| 4 | blind | Formålssetningen mangler «ny tid hvis en økt kolliderer» | low | Direkte retting → patch |
| 5 | blind | Tekst utover FR-41 er ikke merket for gjennomgang | low | Listet i Implementation Notes for Lena |
| 6 | blind | Mangler dato, hvor KI slås av og hvordan data slettes | low | Personvern og data finnes ikke før 3.4 → defer |
| 7 | blind | «usa»-sjekken består via demo-advarselen | low | Direkte retting → patch («dataene behandles i usa») |
| 8 | blind | Testen skriver tekster selv og sjekker ikke «sendes ikke»/navnelinja | low | Direkte retting → patch (importerer `HVA_SENDES_TIL_KI`) |
| 9 | blind | Glødgrensen 340 px er hardkodet | low | Heuristikk, kortsidetesten dekker risikoen → avvist |
| 10 | blind | Alle `<h2>` bruker `text-on-glow` | false | Samme mønster som `Seksjon` i Innstillinger; mørkere enn `text-muted`, så kontrasten er høyere |
| 11 | blind | PC-lenken står under Innstillinger, ikke «Personvern og data» | low | Avtalt i specen; 3.4 må flytte «Personvern og data» inn over → defer |
| 12 | blind | Unntaket for `/oppstart` står bare i tekst | low | Hører til 3.3 → defer |
| 13 | blind | Spec og sprint-status har ulik status | false | Sprint-status settes til `review` når storyen leveres |
| 14 | blind, edge | `navnelinje` byttes ikke når FR-42 bygges | low | Gjelder alle brukssteder; søk på `navnelinje` finner dem → avvist |
| 15 | edge | Feilsiden skjuler erklæringen | low | Unntatt i intent-matrisen (raden Feilside) → defer |
| 16 | edge | Ingen lenke mens appen laster | low | Varer et øyeblikk → avvist |
| 17 | edge | Sidemenyen kan flyte over ved svært lav høyde | low | Trenger under ca. 300 px høyde → avvist |
| 18 | edge | Like React-nøkler i punktlistene | false | Listene er faste konstanter uten like punkter |
| 19 | edge | Testen «lenken er sist» sjekker ikke rekkefølgen | low | Direkte retting → patch (`lastElementChild`) |
| 20 | gap | axe sjekker ikke kontrasten på mobillenken (gradient gir `incomplete`) | medium | Ekte hull i verifiseringen → defer |

## Design Notes

Erklæringen har korte deler med `<h2>`: Dette er en demo · Hva appen lagrer · Når KI er på (formål: forslag og planlegging av økter; hva som sendes fra `HVA_SENDES_TIL_KI`) · Hvem får det og hvor lenge (USA, 30 dager / 2 år, kan ikke slettes fra appen) · Du bestemmer (ingen automatiske avgjørelser; reserveløsningen sender ingenting) · Aldersgrense.

Lenken står sist i `<main>` med `mt-auto`, ikke rett under innholdet: på korte sider som Arkiv ville den ellers havnet på gløden, der `text-muted` er for svak (DESIGN.md). `<main>` er `flex-1` i en kolonne på minst `100dvh`, så `mt-auto` legger lenken nederst. På PC går lenken under Innstillinger; 3.4 legger «Personvern og data» mellom dem.

Omdirigeringen til `/oppstart` i 3.3 må unnta `/personvernerklaering`.

## Verification

**Commands:**
- `npm run lint`, `npm run typecheck`, `npm run build` -- expected: ingen feil
- `npx playwright test --workers=1` -- expected: alle grønne

**Manual checks (if no CLI):**
- Mobil og PC, lys og mørk modus: lenken er lesbar og står ikke på gløden.
