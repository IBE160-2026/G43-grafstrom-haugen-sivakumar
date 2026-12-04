---
title: 'Story 5.7 (Bør): Gjentakende hendelser'
type: 'feature'
created: '2026-11-30'
status: 'done'
baseline_commit: '1db7dc5a967e36d9e02a0ebdda57b51631870303'
route: 'dispatch'
story_key: '5-7-bør-gjentakende-hendelser'
review_loop_iteration: 0
context:
  - '{project-root}/docs/stories/epic-5-context.md'
---

> **Start først når 5.5 er `done`.** 5.7 bygger på hendelsesdetaljen og `endreHendelse`/`slettHendelse` fra 5.5. Les Code Map på nytt mot koden når 5.5 er godkjent. 5.7 lukker det utsatte funnet B4/E4 fra 5.5 i `deferred-work.md` (serier i Endre og Slett).

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Faste vakter og treninger må i dag legges inn én og én hver uke. Det finnes heller ingen måte å endre eller slette resten av en serie på (FR-46, FR-47).

**Approach:** «Ny hendelse» får «Gjenta: Ingen / Hver uke / Annenhver uke» og en påkrevd sluttdato. `kjerne/hendelser.ts: foldUt` lagrer serien som én hendelse per gang, med felles `seriesId` og samme `gjentakelse` (AD-4). Endrer eller sletter studenten en hendelse i en serie, spør appen «Bare denne / Denne og alle senere». «Denne og alle senere» deler serien ved datoen til den valgte forekomsten, men flytter aldri datoer.

## Boundaries & Constraints

**Always:**
- Serien foldes ut én gang, når den lagres i Ny. Alle forekomstene er vanlige rader i `hendelser`, så «I dag», Kalender (5.6), eksporten og utdraget til KI ser dem uten egen kode. Ingen ny skjemaversjon.
- Reglene er rene funksjoner i `kjerne/hendelser.ts`. Butikken lager id-ene (`crypto.randomUUID()`) og sender dem inn som `nyId: () => string`. Datoer regnes med `leggTilDager` (lokal midnatt, så sommertid ikke slår feil).
- Sluttdatoen er med i serien. Første forekomst er alltid datoen i skjemaet. Hver uke er +7 dager, annenhver uke +14.
- En rad hører til en serie bare når både `seriesId` og `gjentakelse` er satt. Ellers er den en enkelthendelse og endres og slettes som før (5.5), uten valget.
- D er datoen til den valgte forekomsten slik den er lagret.
- **«Bare denne» ved endring:** bare denne raden får verdiene fra skjemaet, også en ny dato. Raden løsnes fra serien (`seriesId` og `gjentakelse` blir `null`) og beholder id-en sin.
- **«Denne og alle senere» ved endring:** radene i serien med dato ≥ D får tittel, start, slutt og 🔒 fra skjemaet, og en ny felles `seriesId`. Dato, id, `createdAt` og `gjentakelse` (hver og sluttdato) beholdes. Ingen rader legges til eller slettes. Radene med dato < D får `gjentakelse.sluttdato` = D − 1.
- **Ny dato i Endre** for en forekomst i en serie: valgdialogen viser bare Avbryt og Bare denne, med teksten «En ny dato gjelder bare denne hendelsen.»
- **«Bare denne» ved sletting:** bare raden slettes.
- **«Denne og alle senere» ved sletting:** radene i serien med dato ≥ D slettes, og radene med dato < D får sluttdato D − 1. Er D den første forekomsten, slettes hele serien.
- Dialogene følger `Slettedialog`: fokusfelle, Esc = Avbryt, Avbryt har standardfokus og fokus går tilbake. Aldri mer enn ett dialognivå. Alle tekster står i `kjerne/tekster.ts`.

**Never:**
- Ingen gjentakelse på oppgaver eller økter. Ingen andre intervaller. Ingen lagret «mal» som foldes ut ved lesing.
- Ingen utfolding ved endring: ingen nye rader, og ingen datoer flyttes for flere rader samtidig.
- Gjenta-feltene vises ikke i «Endre hendelse». Regelen for en serie endres ikke etter at serien er laget.
- Ingen endring i `kjerne/utdrag.ts`, fordi radene allerede er foldet ut. En test skal vise det.

## I/O & Edge-Case Matrix

Serie S: hver uke 3., 10., 17. og 24. des 2026, 18:00–20:00, sluttdato 24. des.

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Hver uke | dato 2026-12-03, sluttdato 2026-12-17 | 3 rader (3., 10. og 17. des), felles `seriesId` | N/A |
| Annenhver uke | dato 2026-12-03, sluttdato 2026-12-30 | 2 rader (3. og 17. des) | N/A |
| Sluttdato = dato | 2026-12-03 → 2026-12-03 | 1 rad med `seriesId` | N/A |
| Over sommertid | hver uke 2027-03-25 → 2027-04-08 | 25.3, 1.4 og 8.4 | N/A |
| Nattevakt i serie | hver uke 21:00–07:30 | Hver rad vises med «(+1 dag)» | N/A |
| Sluttdato mangler eller er før datoen | Gjenta ≠ Ingen | Lagres ikke | Feil ved Til og med, innholdet beholdes |
| Ettårsgrensen | dato 2026-12-03: 2027-12-03 lov, 2027-12-04 ikke. Dato 2028-02-29: grensen er 2029-02-28 | Over grensen lagres ikke | Feil ved Til og med |
| Gjenta tilbake til Ingen | Ugyldig Til og med, Gjenta = Ingen | Lagres som enkelthendelse | Sluttdatoen valideres ikke |
| Bare denne, endring | S, 10. des til 19:00 | Bare 10. des endres og løsnes. Resten av S uendret | N/A |
| Bare denne, ny dato | S, 10. des flyttes til 11. des | Valget viser bare Avbryt / Bare denne. 11. des løsnet, resten uendret | N/A |
| Senere, endring | S, 17. des til 19:00 | 3. og 10. des uendret med sluttdato 16. des. 17. og 24. des 19:00, samme id-er, ny felles `seriesId` | N/A |
| Senere etter Bare denne-sletting | S, 17. slettet med Bare denne, så 10. endres med Senere | 10. og 24. endres. 17. kommer ikke tilbake | N/A |
| Senere på første | S, endre 3. des | Alle fire endres, ny `seriesId` | N/A |
| Slett senere | S, slett 17. des | Igjen: 3. og 10. des med sluttdato 16. des. Detaljen lukkes | N/A |
| Slett senere på første | S, slett 3. des | Hele S er slettet. Detaljen lukkes | N/A |
| Uendret Lagre | Ingen endring i Endre | Lukker uten dialog | N/A |
| Avbryt / Esc i valget | Endre eller Slett | Ingenting endres. Endre står åpent med endringene | N/A |
| Sperret skriving | Valget trykkes | Ingenting lagres. Dialogen lukkes, Endre står åpent | Som i 5.5 |

**Beslutninger (Stine 2026-11-30):**
1. Sluttdatoen kan være høyst ett år etter datoen (samme dato året etter er lov). Senere gir feilen «Velg en sluttdato innen ett år».
2. Nye tekster: feltet heter «Til og med». Sluttdato før datoen gir «Sluttdatoen må være samme dag eller senere», og tom eller halvt utfylt sluttdato gir den eksisterende «Skriv inn en gyldig dato». Endredialogen har tittelen «Endre gjentakende hendelse», teksten «Gjelder endringen bare denne hendelsen, eller også alle senere?» og knappene Avbryt / Bare denne / Denne og alle senere. Slettedialogen beholder «Er du sikker?» og «Hendelsen kan ikke gjenopprettes.», med knappene Avbryt / Bare denne / Denne og alle senere.
3. Specen beholdes samlet selv om den er over 1600 tokens.

**Beslutninger (Stine 2026-12-01, etter spec-gjennomgangen til Sabrina):**
4. Forslaget fra Sabrina er godtatt: «Denne og alle senere» endrer bare tittel, tid og 🔒, flytter aldri datoer, og radene beholder id-ene sine. Den åpne detaljen blir derfor stående etter lagring.
5. Er datoen endret i Endre, viser valget bare Avbryt / Bare denne, med teksten «En ny dato gjelder bare denne hendelsen.»
6. Detaljen viser feltet «Gjentas» med «Hver uke til og med torsdag 17. des» eller «Annenhver uke til og med …». Datoen er formatert som `fristTekst`, men med liten forbokstav, og året står bare når det er et annet år (rettet 2026-12-02, se Spec Change Log).

</frozen-after-approval>

## Code Map

Bruk funksjonsnavnene. Linjenumrene endrer seg etter 5.5.

- `kjerne/hendelser.ts` -- `validerHendelse`, `slutterNesteDag`, `leggTilDager` (privat). Legg til utfolding, validering av gjentakelsen og funksjonene som deler serien.
- `kjerne/skjema.ts` (`hendelseSkjema`) -- `seriesId` og `gjentakelse { hver: "uke" | "annenhver-uke", sluttdato }`. Skjemaet godtar at bare ett av feltene er satt. Se regelen for hva som hører til en serie. Skal ikke endres.
- `kjerne/hendelsesutkast.ts` -- `Hendelsesskjemautkast`, `TOMT_HENDELSESUTKAST`, `likeHendelsesutkast`, `nyHendelse`, `utkastFraHendelse`, `endretHendelse`. Utkastet får `gjenta` og `sluttdato`. `utkastFraHendelse` setter `gjenta: "ingen"` og `sluttdato: ""`, fordi Endre aldri viser dem. Da gir et uendret Lagre verken «Forkaste endringene?» eller valget.
- `kjerne/smarte-lister.ts` (`fristTekst`) -- datoformatet til «Gjentas».
- `lib/store/index.ts` (`opprettHendelse`, `endreHendelse`, `slettHendelse`) -- én skrivevei. Hver rad valideres med `hendelseSkjema` før `set`, og alt lagres, eller ingenting.
- `components/hendelsesfelt.tsx` -- feltene og `valider()`/`ufullstendig()` via `ref`. Gjenta er en segmentvelger, med samme stil som `Nymodusvelger` i `oppgaveskjema.tsx` (`aria-pressed`, ≥ 44 px). «Til og med» vises når Gjenta ≠ Ingen. Begge vises bare med en ny prop i Ny.
- `components/oppgaveskjema.tsx` (`EndreHendelsesskjema`, `Skjemaramme`) -- `vedLagre` er synkron og lukker ved `true`. For serier må Lagre åpne valget først, så `Skjemaramme` må kunne la være å lukke og lukke senere.
- `components/bekreftelsesdialog.tsx` (`Slettedialog`) -- har to knapper. Lag en valgdialog med tre knapper, eller utvid `Slettedialog`, uten å endre bruken i dag.
- `components/hendelsesdetalj.tsx` -- feltet «Gjentas» og valget ved Slett. Detaljen eier valgdialogen og kaller `vedSlett(id, omfang)`, så valget virker overalt der detaljen brukes.
- `components/detaljpanel.tsx` (`useDetaljpanel`, `slettHendelseFraDetalj`) -- sender omfanget videre til `slettHendelse`. Både `oppgaver.tsx` og `kalender.tsx` bruker `useDetaljpanel` (5.6), så omfanget kobles bare her, og valget virker i begge.
- `kjerne/tekster.ts` (`SKJEMAFEIL`, `SLETT_HENDELSE`) -- de nye tekstene og funksjonen for «Gjentas».
- `tests/kjerne/hendelser.test.ts`, `tests/kjerne/utdrag.test.ts`, `tests/lib/butikk.test.ts`, `tests/e2e/ny-hendelse.spec.ts`, `tests/e2e/hendelsesdetalj.spec.ts`, `tests/e2e/kalender.spec.ts` -- utvides.

## Tasks & Acceptance

**Execution:**
- [x] `kjerne/tekster.ts` -- de nye tekstene (beslutning 2, 5 og 6) og `gjentakelseTekst(gjentakelse, nå)` -- én kilde.
- [x] `kjerne/hendelser.ts` -- legg til:
  - `foldUt(mal, regel, seriesId, nyId)` og `iSerie(h)`.
  - `validerGjentakelse(dato, gjenta, sluttdato)` med feilkodene `påkrevd`, `ugyldig`, `før-dato` og `for-langt`. `før-dato` og `for-langt` sjekkes bare når datoen er gyldig. Ettårsgrensen er samme måned og dag året etter, og 29.2 gir 28.2.
  - `endreSerie(hendelser, id, felter, omfang, nyId)` og `slettSerie(hendelser, id, omfang)`.
  - Reglene hører til i kjernen.
- [x] `kjerne/hendelsesutkast.ts` -- `gjenta` og `sluttdato` i utkastet, i likhetssjekken og i konverteringen -- skjemaet trenger dem.
- [x] `lib/store/index.ts` -- `opprettHendelse` folder ut ved gjentakelse, gir alle radene `createdAt` = `nå` og returnerer id-en til første forekomst. `endreHendelse(id, utkast, omfang = "denne")` og `slettHendelse(id, omfang = "denne")` -- én skrivevei.
- [x] `components/hendelsesfelt.tsx`, `components/oppgaveskjema.tsx` -- Gjenta og «Til og med» i Ny. Er Gjenta Ingen, valideres ikke sluttdatoen, den lagres ikke og teller ikke i `ufullstendig()`. Lagre i Endre går i denne rekkefølgen: valider, sjekk om noe er endret, vis valget for serier (bare Bare denne ved ny dato), lagre. Gir butikken `false`, lukkes dialogen og Endre blir stående -- UI.
- [x] `components/bekreftelsesdialog.tsx`, `components/hendelsesdetalj.tsx`, `components/detaljpanel.tsx` -- valgdialogen, «Gjentas» i detaljen (bare når raden hører til en serie) og valget ved Slett -- UI.
- [x] `tests/kjerne/hendelser.test.ts` -- hele I/O-matrisen, med fast dato og Europe/Oslo -- akseptkriteriet fra epics.
- [x] `tests/kjerne/utdrag.test.ts`, `tests/lib/butikk.test.ts` -- utdraget har alle forekomstene i perioden som opptatt. Butikkommandoene med omfang, og alt-eller-ingenting ved en ugyldig rad.
- [x] `tests/e2e/ny-hendelse.spec.ts`, `tests/e2e/hendelsesdetalj.spec.ts`, `tests/e2e/kalender.spec.ts` -- opprett en serie og se forekomsten neste uke i «I dag» (`page.clock`). Endre og slett med begge valgene. Ny dato gir bare Bare denne. Esc i valget endrer ingenting. Slett med Denne og alle senere fra detaljen i Kalender. axe uten brudd.

**Acceptance Criteria:**
- Given skjemaet Ny hendelse med Gjenta: Hver uke og «Til og med» tre uker fram, when studenten lagrer, then finnes det 4 rader, én per uke, med felles `seriesId` og samme `gjentakelse`.
- Given Gjenta ≠ Ingen og «Til og med» tom, før datoen eller mer enn ett år fram, when studenten lagrer, then lagres ingenting, og feilen står ved «Til og med» (beslutning 1 og 2).
- Given skjemaet Ny hendelse, when Gjenta står på Ingen, then vises ikke «Til og med», og hendelsen lagres som før med `seriesId: null`.
- Given en endret forekomst i en serie, when studenten velger Bare denne, then endres bare den raden, og den har `seriesId` og `gjentakelse` lik `null`.
- Given en endret forekomst med dato D i en serie, when studenten velger Denne og alle senere, then får radene fra og med D de nye verdiene og en ny felles `seriesId`, radene før D får sluttdato D − 1, ingen datoer eller id-er endres, og detaljen står åpen.
- Given en forekomst i en serie, when studenten trykker Slett, then viser dialogen Avbryt, Bare denne og Denne og alle senere, med Avbryt fokusert, og Denne og alle senere sletter radene fra og med D.
- Given en endret forekomst i en serie, when studenten trykker Lagre og så Avbryt eller Esc, then lagres ingenting, og Endre-skjemaet står åpent med endringene.
- Given en forekomst i en serie, when detaljen åpnes, then viser «Gjentas» intervallet og sluttdatoen (beslutning 6).
- Given `npm test`, when den kjøres, then dekker Vitest utfoldingen og delingen av serien.

### Review Findings

Spec-gjennomgang 2026-12-01 av Sabrina (`bmad-review` med linsene `adversarial` og `edge-case-hunter`, kontrollert mot `main` `0cb6cd2`). Specen stemmer med FR-46/47, `epics.md` (5.7), EXPERIENCE.md og AD-4. Feltene finnes i `hendelseSkjema`, så det trengs ingen ny skjemaversjon. At Gjenta bare vises i Ny, er et begrunnet avvik (Design Notes). Specen er **ikke godkjent**: de blokkerende funnene må avklares av Stine før implementering. Funksjonskravene i den frosne delen er ikke endret i denne gjennomgangen.

**Blokkerende (må avklares før implementering):**

- [x] [Review][Blokkerende] **«Denne og alle senere» ved endring henter tilbake forekomster som er slettet med «Bare denne»** [Boundaries & Constraints, Design Notes]
  - Regelen folder ut på nytt fra den nye datoen til sluttdatoen.
  - Eksempel: serien 3., 10., 17. og 24. des. Hun sletter 17. med «Bare denne» og endrer så 10. med «Denne og alle senere». Da kommer 17. tilbake.
  - **Svar (Stine 2026-12-01):** løst med beslutning 4: ingen utfolding ved endring. Raden står i matrisen.
- [x] [Review][Blokkerende] **En dato flyttet tidligere med «Denne og alle senere» gir overlapp og omgår ettårsgrensen** [Boundaries & Constraints, beslutning 1]
  - Eksempel: 10. des flyttes til 2. des. Den gamle delen (3. des, sluttdato 9. des) havner inni den nye serien (2. og 9. des), så 9. des blir dobbel.
  - Når den gamle sluttdatoen beholdes, kan serien også bli lengre enn ett år fra den nye datoen.
  - **Svar (Stine 2026-12-01):** løst med beslutning 4 og 5: «Denne og alle senere» flytter ingen datoer, og en ny dato gir bare Bare denne.
- [x] [Review][Blokkerende] **En ny dato etter sluttdatoen fjerner resten av serien uten beskjed** [Boundaries & Constraints: «sluttdato (= den nye datoen om den er senere enn sluttdatoen)»]
  - Resultatet er én rad, og de senere forekomstene forsvinner. Hverken matrisen eller akseptkriteriene sier noe om dette.
  - **Svar (Stine 2026-12-01):** løst med beslutning 5: en ny dato endrer bare den ene raden.
- [x] [Review][Blokkerende] **Den åpne detaljen mister id-en sin etter «Denne og alle senere»** [Boundaries & Constraints; `components/oppgaver.tsx`, regelen om ukjent id fra 5.5]
  - Den redigerte raden slettes, og nye rader får nye id-er. `?hendelse=<id>` peker da på en hendelse som ikke finnes, og 5.5 lukker detaljen rett etter lagring. Fokus går tapt.
  - Specen må si om id-en beholdes, eller hvor detaljen og fokus går.
  - **Svar (Stine 2026-12-01):** løst med beslutning 4: id-ene beholdes, og detaljen står åpen (akseptkriteriet). Ved sletting lukkes detaljen som i 5.5.
- [x] [Review][Blokkerende] **Akseptkriteriene dekker ikke kjernen** [Tasks & Acceptance]
  - Disse finnes bare i matrisen og oppgavene, ikke som Gitt/Når/Så:
    - utfolding (antall rader og datoer)
    - feil i sluttdatoen (beslutning 1 og 2)
    - «Bare denne» ved endring (raden løsnes fra serien)
    - deling av serien (tidligere rader får sluttdato dagen før, senere rader ny `seriesId`)
  - Akseptkriteriet i epics «Vitest dekker utfolding og deling av serien» er bare en oppgave.
  - **Svar (Stine 2026-12-01):** akseptkriteriene er utvidet med Gitt/Når/Så for utfolding, feil i sluttdatoen, Bare denne, deling og Vitest.

Forslag som løser de fire første funnene samlet: «Denne og alle senere» endrer ikke datoen, bare tittel, tid og 🔒 på radene i serien med dato ≥ D. Radene beholder id-ene sine, og de tidligere radene får sluttdato D − 1 som i dag. Vil hun flytte dagen, bruker hun «Bare denne» eller lager en ny serie. Dette er en endring av intensjonen og må avgjøres av Stine, eventuelt med gruppa.

**Mindre forbedringer (presiseringer i specen, bør tas i samme runde):**

- [x] [Review][Forbedring] **Start først når 5.5 er `done`** [frontmatter/Code Map]
  - Sprint-status sier det, men specen gjør det ikke.
  - Vis til det utsatte funnet B4/E4 fra 5.5 (`deferred-work.md`), som 5.7 lukker.
  - Les Code Map på nytt etter gjennomgangen av 5.5. `lib/store/index.ts:459-490` er allerede feil (nå ca. 500–530). Bruk gjerne funksjonsnavn i stedet for linjenumre.
  - **Svar (Stine 2026-12-01):** notis øverst i specen. Den viser til B4/E4, og Code Map bruker funksjonsnavn.
- [x] [Review][Forbedring] **Gjenta satt tilbake til Ingen** [Code Map `hendelsesfelt.tsx`]
  - Si om «Til og med» tømmes eller beholdes.
  - Si at sluttdatoen da hverken valideres, lagres eller teller i `ufullstendig()`.
  - Si at «før dato» og «for langt» ikke sjekkes når datoen selv er ugyldig.
  - **Svar (Stine 2026-12-01):** «Til og med» beholdes i utkastet, men valideres ikke, lagres ikke og teller ikke i `ufullstendig()`. `før-dato` og `for-langt` sjekkes bare når datoen er gyldig (oppgavene og matrisen).
- [x] [Review][Forbedring] **Endre på en rad i en serie** [Code Map `hendelsesutkast.ts`, `oppgaveskjema.tsx`]
  - Si hva `utkastFraHendelse` setter for `gjenta` og `sluttdato`, slik at et uendret Lagre ikke gir «Forkaste endringene?» eller valgdialogen.
  - Si rekkefølgen: valider feltene først, så uendret-sjekk, så valgdialog.
  - **Svar (Stine 2026-12-01):** `utkastFraHendelse` setter `gjenta: "ingen"` og `sluttdato: ""`. Rekkefølgen er valider, endret-sjekk, valg, lagre (Code Map og oppgavene).
- [x] [Review][Forbedring] **Butikken: lagring av serier** [Code Map `lib/store/index.ts`]
  - Alle rader valideres før `set`, og lagringen er alt-eller-ingenting.
  - `opprettHendelse` returnerer id-en til første forekomst.
  - Nye rader fra `endreFraOgMed` får `createdAt`. Si om den skal være `nå` eller originalens.
  - Svarer butikken `false` etter valget, for eksempel ved sperret skriving, lukkes dialogen og Endre står åpent.
  - **Svar (Stine 2026-12-01):** alt-eller-ingenting, id-en til første forekomst, `createdAt` = `nå`. Endring lager ingen nye rader (beslutning 4). Ved `false` lukkes dialogen, og Endre står åpent (matrisen).
- [x] [Review][Forbedring] **Ettårsgrensen fra 29. februar** [beslutning 1, `validerGjentakelse`]
  - Definer grensen, for eksempel at 29.2 gir 28.2 eller 1.3 året etter, og test den. `leggTilDager` kan ikke regne med år.
  - **Svar (Stine 2026-12-01):** 29.2 gir 28.2 året etter (matrisen og Design Notes).
- [x] [Review][Forbedring] **Sluttdatoen etter «Bare denne» på siste forekomst** [Boundaries «Bare denne» ved sletting]
  - Detaljen viser «til og med 17. des» selv om 17. des er slettet.
  - Godta det og skriv det i Design Notes, eller juster sluttdatoen på resten.
  - **Svar (Stine 2026-12-01):** godtatt og beskrevet i Design Notes.
- [x] [Review][Forbedring] **Teksten «Gjentas» er ikke fastsatt** [Code Map `hendelsesdetalj.tsx`]
  - Ledeteksten og datoformatet mangler i beslutning 2 og `tekster.ts`.
  - Eksempelet bruker `fristTekst`, som gir stor forbokstav og «desember», ikke «des».
  - **Svar (Stine 2026-12-01):** beslutning 6: «Hver uke til og med torsdag 17. desember», med liten forbokstav. Funksjonen `gjentakelseTekst` legges i `tekster.ts`.
- [x] [Review][Forbedring] **Rader som mangler i I/O-matrisen** [I/O & Edge-Case Matrix]
  - «Slett senere» på første forekomst (hele serien slettes, og detaljen lukkes).
  - «Bare denne» ved endring.
  - Nattevakt (slutt før start) i en serie.
  - Valget med sperret skriving.
  - Esc i slettevalget endrer ingenting.
  - **Svar (Stine 2026-12-01):** alle fem radene er lagt til.
- [x] [Review][Forbedring] **`seriesId` uten `gjentakelse`, eller omvendt** [Code Map `kjerne/skjema.ts`]
  - Skjemaet godtar begge deler.
  - Si at en rad bare regnes som del av en serie når begge er satt, og at «Gjentas» bare vises når `gjentakelse` ikke er `null`.
  - **Svar (Stine 2026-12-01):** en rad hører til en serie bare når begge er satt (Always), og «Gjentas» vises bare da.

**Spørsmål til gruppa:**

- [x] [Review][Spørsmål til gruppa] **Skal «Denne og alle senere» kunne flytte datoen?** Forslaget over forenkler storyen, men avviker fra Design Notes («samme rytme forskjøvet»). Gruppa bør si om det er greit for en Bør-story.
  - **Svar (Stine 2026-12-01):** Stine har avgjort det: nei (beslutning 4 og 5). Gruppa får beskjed.
- [x] [Review][Spørsmål til gruppa] **Utdraget til KI i `epic-5-context.md:57`**
  - Konteksten sier at 5.7 må utvide `kjerne/utdrag.ts`, mens specen forbyr det.
  - Specen har rett, fordi radene er foldet ut ved lagring, men konteksten må rettes eller lages på nytt så den ikke villeder.
  - **Svar (Stine 2026-12-01):** konteksten er rettet. 5.7 trenger ingen endring i `utdrag.ts`, bare en test.
- [x] [Review][Spørsmål til gruppa] **Kalender (5.6, Lena)**
  - Hendelsesdetaljen åpnes også i Kalender (beslutning 1B i 5.6), mens specen kobler valget ved Slett bare gjennom `oppgaver.tsx`.
  - Avtal med Lena hvor valget kobles inn, avhengig av hvilken story som blir ferdig først, og om Kalender skal ha en e2e-test for serier.
  - **Svar (Stine 2026-12-01):** detaljen eier valgdialogen, så Kalender må bare koble `vedSlett(id, omfang)`. Den storyen som blir ferdig sist, kobler den og lager e2e-testen. Stine gir Lena beskjed.

**Runde 2 (2026-12-01, Sabrina): svarene på funnene over.** Alle 17 funnene er tilstrekkelig besvart. Beslutning 4–6 løser de fire blokkerende funnene, akseptkriteriene dekker nå kjernen, og endringen i den frosne delen er ført i Spec Change Log. Specen er fortsatt **ikke godkjent**. To nye punkter må rettes først:

- [x] [Review][Blokkerende] **Beslutning 6 sier to ting om datoformatet i «Gjentas»** [beslutning 6, `kjerne/smarte-lister.ts:136`]
  - Eksempelet sier «Hver uke til og med torsdag 17. **desember**», men samme beslutning sier at datoen formateres «som `fristTekst`, men med liten forbokstav». `fristTekst` bruker forkortede månedsnavn (`MÅNEDER`: `"des"`), så det gir «torsdag 17. des».
  - Feilen kom fra funnet «Teksten «Gjentas» er ikke fastsatt» over, som feilaktig sa at `fristTekst` gir «desember».
  - Testene skal sjekke teksten nøyaktig, så velg én: «17. des» (som ellers i appen, og eksempelet rettes) eller fullt månedsnavn (egen formatering, og henvisningen til `fristTekst` fjernes). Det er en endring i den frosne delen, så den føres i Spec Change Log.
  - **Svar (Stine 2026-12-02):** «17. des», som `fristTekst` og ellers i appen. Eksempelet i beslutning 6 og i Design Notes er rettet, og endringen står i Spec Change Log.
- [x] [Review][Forbedring] **Code Map stemmer ikke etter 5.6** [Code Map `components/oppgaver.tsx`, Design Notes «Kalender (5.6)»]
  - 5.6 flyttet `slettHendelseFraDetalj` til `useDetaljpanel` i `components/detaljpanel.tsx`, som både `oppgaver.tsx` og `kalender.tsx` bruker. Omfanget kobles derfor på ett sted, og valget virker også i Kalender.
  - 5.6 er `done`, så det er 5.7 som blir ferdig sist. Design Notes bør si at 5.7 kobler `vedSlett(id, omfang)` og eier e2e-testen for en serie i Kalender.
  - Når dette rettes: marker punktet fra 4.1 i `deferred-work.md` («Story 5.7 må utvide gjentatte hendelser i `lagUtdrag`») som avklart. Radene foldes ut ved lagring, og utdraget trenger ingen endring.
  - **Svar (Stine 2026-12-02):** Code Map viser nå til `useDetaljpanel` og `slettHendelseFraDetalj` i `components/detaljpanel.tsx`, ikke `oppgaver.tsx`. Design Notes sier at 5.7 kobler `vedSlett(id, omfang)` og eier e2e-testen for en serie i Kalender, og `tests/e2e/kalender.spec.ts` står i oppgavene. Punktet fra 4.1 er markert som avklart i `deferred-work.md`.

**Runde 3 (2026-12-02, Sabrina): rettingene etter runde 2. Specen er godkjent.**

- Datoformatet i beslutning 6 er rettet riktig. Eksempelet og regelen sier begge «torsdag 17. des», og det er nøyaktig det `fristTekst` (`kjerne/smarte-lister.ts`) gir med liten forbokstav. Design Notes bruker samme format, og endringen i den frosne delen er ført i Spec Change Log.
- Code Map, oppgavene og Design Notes viser til `useDetaljpanel` og `slettHendelseFraDetalj` i `components/detaljpanel.tsx`, som både `oppgaver.tsx` og `kalender.tsx` bruker. `tests/e2e/kalender.spec.ts` er med, og punktet fra 4.1 om `lagUtdrag` er avklart i `deferred-work.md`.
- Ingen nye funn. `story_key` er lagt til i frontmatter ved godkjenningen. Merknad: statusen sto alt på `ready-for-dev` før godkjenningen. Status settes etter godkjenning.

**Kodegjennomgang 2026-12-02 av Sabrina** (`bmad-code-review` av `7418b0e` mot `1db7dc5`, med Blind Hunter, Edge Case Hunter, Verification Gap og Acceptance Auditor).

- **Akseptkriteriene:** alle 9 er oppfylt. Acceptance Auditor fant ingen brudd på Always og Never i koden. Den frosne delen er urørt.
- **Tester på `main` med 5.7 og 6.9 sammen:** typesjekk og lint uten feil, `npm test` 1322/1322. E2e for `hendelsesdetalj`, `ny-hendelse`, `kalender`, `ny-tid`, `okt-merker` og `okt-forslag`: 245 grønne og 12 hoppet over.
- **Samspill med 6.9:** 5.7 endrer hendelseskommandoene og omfanget i `useDetaljpanel`, og 6.9 endrer øktkommandoene og `nyTid`. Det ble ingen kodekonflikter. Seriene er vanlige rader, så utdraget, merkene fra 6.8 og *Foreslå ny tid* ser dem uten egen kode.
- **Resultat:** 20 funn. 1 beslutning (avgjort av Sabrina: b), 3 retting, ingen utsatt, 15 avvist. **Ikke godkjent:** 5.7 går tilbake til `in-progress` til punktene under er rettet. Da gjør Sabrina en kort gjennomgang 2.
- **Rettet 2026-12-03 (Stine):** alle fire punktene. Typesjekk og lint uten feil, `npm test` 1325/1325, e2e for `ny-hendelse`, `hendelsesdetalj` og `kalender` 194 grønne og 9 hoppet over. Klar for gjennomgang 2.
- **Gjennomgang 2 (Sabrina 2026-12-04):** alle fire punktene er kontrollert mot `9502c1f`. Rettingene gjør det funnene og beslutning b sier, og hver har en test. En prøve der rettingen i `likeHendelsesutkast` var fjernet, ga rød Vitest. Ingen nye funn. Typesjekk og lint uten feil, `npm test` 1325/1325, hele e2e-suiten 936 grønne og 52 hoppet over. Tre feil i `okt-forslag`, `okt-merker` og `okter`, én av dem fordi maskinen gikk i dvale, ble grønne ved ny kjøring og berører ikke 5.7. 5.7 er **godkjent**.

- [x] [Review][Decision → Patch] **En skjult «Til og med» teller som endring i Ny** [kjerne/hendelsesutkast.ts:33, components/oppgaveskjema.tsx:113] — `likeHendelsesutkast` sammenligner alltid `sluttdato`, også når `gjenta` er `"ingen"`. Velger hun Hver uke, skriver en sluttdato og setter Gjenta tilbake til Ingen, spør Esc «Forkaste endringene?» i et ellers tomt skjema, og utkastet lagres i `visning` bare på grunn av et skjult felt. **Beslutning (Sabrina 2026-12-02): b.** Sammenlign `sluttdato` bare når `gjenta` ikke er `"ingen"` (på begge sider). `gjenta` sammenlignes som før. Funnet av Acceptance Auditor. **Rettet (Stine 2026-12-03):** `likeHendelsesutkast` sammenligner `sluttdato` bare når `gjenta` ikke er `"ingen"`.
- [x] [Review][Patch] **Ingen test for at bare Gjenta eller «Til og med» teller som endring i Ny** [tests/e2e/ny-hendelse.spec.ts] — ingen test kaller `likeHendelsesutkast` med bare `gjenta` eller `sluttdato` ulik. Alle Esc-testene i Ny endrer tittel, dato eller start først. Fjernes `&& a.gjenta === b.gjenta && a.sluttdato === b.sluttdato`, blir ingen test rød. Rett slik: e2e i stil med «Esc med endringer spør …». Åpne Ny hendelse, velg bare Gjenta: Hver uke, trykk Esc og forvent «Forkaste endringene?». Etter beslutningen over: også Hver uke → sluttdato → Ingen, der Esc lukker uten spørsmål. Gjerne i tillegg en liten Vitest for `likeHendelsesutkast` i `tests/kjerne/`. Funnet av Verification Gap. **Rettet (Stine 2026-12-03):** to e2e i `tests/e2e/ny-hendelse.spec.ts` (bare Hver uke → Esc spør; Hver uke → Til og med → Ingen → Esc lukker) og `tests/kjerne/hendelsesutkast.test.ts`. Kontrollert: uten rettingen blir Vitest-testen for skjult «Til og med» og e2e-testen for Ingen røde.
- [x] [Review][Patch] **Mellomrom i tittelen gir valgdialogen uten virkning** [components/oppgaveskjema.tsx:269] — `EndreHendelsesskjema.lagre()` sammenligner `likeHendelsesutkast(verdi, start)` uten å trimme tittelen, mens butikken (`endreHendelse`) sammenligner etter `endretHendelse`, som trimmer. Legger hun bare til et mellomrom bakerst i tittelen på en forekomst i en serie, åpnes «Endre gjentakende hendelse». Hun velger et omfang, og butikken gir `true` uten å skrive, så spørsmålet hadde ingen virkning. Rett slik: sammenlign skjemaet på samme måte som butikken (trimmet tittel, for eksempel via `utkastFraHendelse(endretHendelse(hendelse, verdi))` mot `start`, eller `hendelsesfelter` på begge sider). Funnet av Edge Case Hunter og Blind Hunter. **Rettet (Stine 2026-12-03):** `lagre()` sammenligner `utkastFraHendelse(endretHendelse(hendelse, verdi))` med `start`, som butikken. Ny e2e i `tests/e2e/hendelsesdetalj.spec.ts` (mellomrom bakerst gir ingen valgdialog og ingen skriving), rød uten rettingen.
- [x] [Review][Patch] **Punktet B4/E4 fra 5.5 er ikke merket løst i `deferred-work.md`** [docs/stories/deferred-work.md:153] — specen sier at 5.7 lukker det («serier i Endre og Slett»), og koden gjør det (`endreSerie` og `slettSerie` med omfang), men punktet står fortsatt åpent. Rett slik: legg til «**Løst 2026-12-02** i `docs/stories/spec-5-7-gjentakende-hendelser.md` …» i `evidence`, som for punktet fra 4.1. Funnet av Acceptance Auditor. **Rettet (Stine 2026-12-03):** merket «Løst 2026-12-02» i `deferred-work.md`.

**Avvist:**
- `foldUt` med en sluttdato som ikke er en dato (for eksempel «tull»), som går til år 10000 (EC) — false: `opprettHendelse` kjører `validerGjentakelse` før `foldUt`, og det er den eneste som kaller den.
- Like `key` i `Valgdialog` når to valg har samme tekst (EC, BH) — false: de to som kaller den, har alltid ulike tekster («Bare denne», «Denne og alle senere»). Fokusfellen, Esc og fokus tilbake er dekket i e2e.
- En annen visning av en senere forekomst etter «Slett denne og alle senere» får bare den vanlige `replace` for ukjent id (EC) — false: det er regelen for ukjent id fra 5.5, og ingen skade er vist.
- Statusen er `in-review` i specen og `review` i sprint-status (BH) — low, prosess. Ryddes ved godkjenning (som triage #6).
- `omfang` er valgfritt og gir «denne» (BH) — low. Den eneste som kaller uten omfang, er Endre for enkelthendelser. Å gjøre det påkrevd gir ny parameter i alle kall.
- «Til og med» har ikke `min` og `max` etter Dato (BH) — low. Specen gir feilen ved Lagre, og det virker (e2e).
- En gammel, ugyldig sluttdato kommer tilbake når Hver uke velges igjen (BH) — false: specen (svaret 2026-12-01) sier at verdien beholdes i utkastet, og den valideres ved Lagre.
- Teksten ved ny dato forklarer ikke at raden forlater serien (BH) — retting endrer specen (beslutning 5).
- `kjerne/tekster.ts` importerer `fristTekst` og kan gi en importsyklus (BH) — low. Ingen av `smarte-lister`, `hendelser`, `okt-liste` eller `tid` importerer `tekster` i dag.
- Hardkodede tekster i e2e for Kalender og detaljen (BH) — false: en endret tekst gjør testene røde, så de kan ikke komme ut av takt uten at det merkes.
- Splitting og sletting er bare testet med Hver uke, og ingen dobbel deling (BH) — false: `endreSerie` og `slettSerie` behandler aldri `hver` ulikt, `gjentakelse` kopieres uendret med `...h`, og en ny deling avgrenses med `seriesId` som den første.
- `Valgdialog` har ingen egne tester (BH) — low. Fokusfellen, Esc og fokus tilbake er dekket i e2e for Endre og Slett.
- Testbevisene er tynnere enn for 5.4–5.6, og full e2e er ikke ført (BH) — low, prosess. Gjennomgangen kjørte e2e for hendelser, Kalender og øktene, alle grønne.
- Avviste funn fra runde 1 er ikke ført i `issues.md` (BH) — false: Review Triage Log i specen dokumenterer dem med begrunnelse, som i 6.6.
- Rekkefølgen på importene i `components/oppgaveskjema.tsx` (BH) — low, kosmetisk. Lint er grønn.

## Spec Change Log

- **2026-12-01 (Stine, etter spec-gjennomgangen til Sabrina):**
  - *Funnet:* fire blokkerende funn om «Denne og alle senere» ved endring: slettede forekomster kom tilbake, en flyttet dato ga overlapp og omgikk ettårsgrensen, en ny dato etter sluttdatoen fjernet resten av serien, og detaljen mistet id-en sin. I tillegg dekket ikke akseptkriteriene kjernen.
  - *Endret:* den frosne delen har fått beslutning 4–6. «Denne og alle senere» endrer bare tittel, tid og 🔒, flytter ingen datoer og beholder id-ene. En ny dato gir bare Bare denne. Matrisen, akseptkriteriene, Code Map og Design Notes er skrevet om etter dette.
  - *Unngår:* at utfoldingen ved endring henter tilbake slettede forekomster, lager dobbelte rader eller lukker detaljen.
  - *KEEP:* at serien foldes ut ved lagring (AD-4), beslutning 1–3 og at Gjenta bare vises i Ny.
- **2026-12-02 (Stine, etter runde 2 av spec-gjennomgangen til Sabrina):**
  - *Funnet:* beslutning 6 sa både «17. desember» og «formatert som `fristTekst`», som gir «17. des».
  - *Endret:* eksempelet i beslutning 6 er rettet til «Hver uke til og med torsdag 17. des». Formatet er `fristTekst` med liten forbokstav.
  - *Unngår:* at testene og koden sjekker to ulike tekster, og at appen får to datoformater.
  - *KEEP:* beslutning 1–5 og resten av beslutning 6 (liten forbokstav, året bare når det er et annet år).

## Review Triage Log

Runde 1 (2026-12-02): Blind Hunter (BH), Edge Case Hunter (EC), Verification Gap (VG).

| # | Kilde | Funn | Vurdering | Utfall |
|---|---|---|---|---|
| 1 | EC, BH | `foldUt` stopper bare på tekstsammenligningen `dato > sluttdato`. En serie forbi år 9999 gir «10000-01-05», som sorteres før «9999-12-31», så løkka går evig og Lagre henger fanen. En ugyldig sluttdato gjør det samme | medium. Bekreftet med `new Date(9999, 11, 36)` = år 10000. Nås fra Ny med dato 9999-12-01 og Til og med 9999-12-31 | Rettet (patch) |
| 2 | EC | En feil `før-dato`/`for-langt` ved «Til og med» blir stående når Dato endres | low, men vanlig: hun retter datoen i stedet for sluttdatoen. Direkte retting | Rettet (patch) |
| 3 | VG | Ingen test for at Endre på en forekomst i en serie validerer feltene før valget vises | Testhull (VG, forhåndsverifisert) | Rettet (patch): ny e2e |
| 4 | EC, BH | År 0–999: `new Date` gjør år 0–99 til 1900-tallet, og år 100–999 gir datoer uten fire sifre | low. Ingen skriver inn slike år, og retting krever ny vakt | Avvist |
| 5 | EC | Butikken gir `false` av andre grunner enn sperret skriving (ukjent id, ugyldig rad): dialogen lukkes uten melding | low. Krever at hendelsen slettes i en annen fane mens Endre er åpent | Avvist |
| 6 | BH | Status ulik i spec og sprint-status, og kommentaren mangler testtall | Prosess: step 5 setter statusen og kommentaren | Avvist |
| 7 | BH | `gjentakelseTekst` kan gi «til og med i dag» med relative ord | false. `fristTekst` gir alltid ukedag og dato, aldri relative ord (det gjør `fristMerkelapp`) | Avvist |
| 8 | BH | «Gjentas» uten `nå` viser bare sluttdatoen | false. `AppTilstand` viser skjelett til `nå` er satt, så detaljen tegnes aldri uten `nå` | Avvist |
| 9 | BH | Slettevalget for en serie har teksten for én hendelse | Beslutning 2: slettedialogen beholder «Er du sikker?» og «Hendelsen kan ikke gjenopprettes.» | Avvist |
| 10 | BH | Begge valgene har samme knappestil | low. Specen bestemmer ikke stilen, og ingen skade er vist | Avvist |
| 11 | BH | Gjenta er knapper med `aria-pressed`, ikke en radiogruppe | Code Map: samme stil som `Nymodusvelger` med `aria-pressed` | Avvist |
| 12 | BH | Tom «Til og med» gir «Skriv inn en gyldig dato» | false. Beslutning 2 sier at tom sluttdato gir den eksisterende «Skriv inn en gyldig dato» | Avvist |
| 13 | BH | En UUID kastes, og etikettene i alt-eller-ingenting-testen stemmer ikke med rekkefølgen | low. Testen virker og tvinger fram en ugyldig rad | Avvist |
| 14 | BH | Ingen enhetstester for endringene i `hendelsesutkast.ts` | low. `likeHendelsesutkast` og `utkastFraHendelse` brukes i e2e for uendret Lagre og Forkaste | Avvist |
| 15 | BH | Gamle lagrede utkast mangler `gjenta` | false. `visning` (med `hendelsesutkast`) lagres aldri, bare `dokument` | Avvist |
| 16 | BH | E2e mangler Annenhver uke, Senere-endring i Kalender og «Gjentas» etter deling | low. Kjernetestene dekker radene, og Kalender bruker samme detalj og `useDetaljpanel` | Avvist |
| 17 | BH | Lagre i en serie går utenom `Skjemaramme` | low. Fokus og lukking virker (e2e), og ingen skade er vist | Avvist |

## Design Notes

- **Gjenta vises bare i Ny.** En regelendring i Endre ville gjort «Bare denne» meningsløst, og den ville krevd regler for hvilke datoer som skal legges til eller fjernes. Vil studenten forlenge en serie, lager hun en ny fra neste dato. Slik holdes en Bør-story liten.
- **Ingen utfolding ved endring (beslutning 4).** «Denne og alle senere» endrer feltene på de radene som allerede finnes. Rader som er slettet med «Bare denne», forblir slettet, og det blir ingen overlapp. Vil studenten flytte én vakt, bruker hun Bare denne. Vil hun flytte hele rytmen, sletter hun resten og lager en ny serie.
- **Sluttdatoen etter «Bare denne»-sletting av siste forekomst** blir ikke justert. «Gjentas» kan da vise «til og med torsdag 24. des» selv om 24. er slettet. Det er godtatt, fordi regelen fortsatt er sann og en justering ville krevd en egen regel.
- **Ettårsgrensen** legges til som år + 1 med samme måned og dag. Finnes ikke dagen (29.2), brukes siste dag i måneden. `leggTilDager` regner ikke med år, så grensen lages med `new Date(år + 1, måned − 1, 1)` og siste gyldige dag.
- **Kalender (5.6):** detaljen eier valgdialogen, og 5.6 la slettingen fra detaljen i `useDetaljpanel` (`components/detaljpanel.tsx`), som Oppgaver og Kalender deler. 5.6 er `done`, så 5.7 kobler `vedSlett(id, omfang)` der og eier e2e-testen for en serie i Kalender.

## Verification

**Commands:**
- `npm run typecheck && npm run lint && npm test` -- alt grønt
- `npx playwright test tests/e2e/ny-hendelse.spec.ts tests/e2e/hendelsesdetalj.spec.ts tests/e2e/dagens-hendelser.spec.ts` -- grønt, axe uten brudd
