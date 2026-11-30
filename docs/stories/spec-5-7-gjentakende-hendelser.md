---
title: 'Story 5.7 (Bør): Gjentakende hendelser'
type: 'feature'
created: '2026-11-30'
status: 'ready-for-dev'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/docs/stories/epic-5-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Faste vakter og treninger må i dag legges inn én og én hver uke. Det er heller ingen måte å endre eller slette resten av en serie på (FR-46, FR-47).

**Approach:** «Ny hendelse» får «Gjenta: Ingen / Hver uke / Annenhver uke» og en påkrevd sluttdato. `kjerne/hendelser.ts: foldUt` lagrer serien som én hendelse per gang med felles `seriesId` og samme `gjentakelse` (AD-4). Endrer eller sletter studenten en hendelse i en serie, spør appen «Bare denne / Denne og alle senere». «Denne og alle senere» deler serien ved den valgte forekomstens dato.

## Boundaries & Constraints

**Always:**
- Serien foldes ut ved lagring. Alle forekomster er vanlige rader i `hendelser`, så «I dag», Kalender (5.6), eksport og utdraget til KI ser dem uten egen kode. Ingen ny skjemaversjon.
- Regler som rene funksjoner i `kjerne/hendelser.ts`. ID-ene lages av butikken (`crypto.randomUUID()`) og sendes inn, f.eks. som `nyId: () => string`. Datoer regnes med `leggTilDager` (lokal midnatt, så sommertid ikke slår feil).
- Sluttdatoen er inkludert. Første forekomst er alltid datoen i skjemaet. Hver uke = +7 dager, annenhver uke = +14.
- «Denne og alle senere» (endre eller slette) på en forekomst med opprinnelig dato D: forekomstene i serien med dato ≥ D fjernes. Forekomstene med dato < D får `gjentakelse.sluttdato` = D − 1. Ved endring foldes de nye verdiene ut fra den nye datoen med samme `hver` og sluttdato (= den nye datoen om den er senere enn sluttdatoen) og ny `seriesId`.
- «Bare denne» ved endring: bare raden endres, og den løsnes fra serien (`seriesId` og `gjentakelse` blir `null`). «Bare denne» ved sletting: bare raden slettes.
- En hendelse uten `seriesId` endres og slettes som før (5.5), uten valget.
- Dialogene følger `Slettedialog` (fokusfelle, Esc = Avbryt, Avbryt har standardfokus, fokus tilbake). Aldri mer enn ett dialognivå. Alle tekster ligger i `kjerne/tekster.ts`.

**Never:**
- Ingen gjentakelse på oppgaver eller økter, ingen andre intervaller, ingen lagret «mal» som foldes ut ved lesing.
- Gjenta-feltene vises ikke i «Endre hendelse». Regelen for en serie endres ikke etter at den er laget (se Design Notes).
- Ingen endring i `kjerne/utdrag.ts` (radene er alt utfoldet). En test skal bevise det.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Hver uke | dato 2026-12-03, sluttdato 2026-12-17 | 3 rader (3., 10., 17. des), felles `seriesId` | N/A |
| Annenhver uke | dato 2026-12-03, sluttdato 2026-12-30 | 2 rader (3. og 17. des) | N/A |
| Sluttdato = dato | 2026-12-03 → 2026-12-03 | 1 rad med `seriesId` | N/A |
| Over sommertid | hver uke 2027-03-25 → 2027-04-08 | 25.3, 1.4, 8.4 | N/A |
| Sluttdato mangler / før dato | Gjenta ≠ Ingen | Lagres ikke | Feil ved Sluttdato, innholdet beholdes |
| Sluttdato over grensen | Mer enn ett år etter dato | Lagres ikke | Feil ved Sluttdato |
| Slett senere | Serie 3., 10., 17. des, slett 10. | Igjen: 3. des med sluttdato 9. des | N/A |
| Endre senere | Samme serie, 10. endres til 19:00 | 3. des uendret med sluttdato 9. des. 10. og 17. des 19:00 med ny `seriesId` | N/A |
| Endre senere på første | Endre 3. des | Hele serien får nye verdier og ny `seriesId` | N/A |
| Uendret Lagre | Ingen endring i Endre | Lukker uten dialog | N/A |

**Beslutninger (Stine 2026-11-30):**
1. Sluttdatoen kan være høyst ett år etter datoen (samme dato året etter er lov). Senere gir feilen «Velg en sluttdato innen ett år».
2. Nye tekster: feltet heter «Til og med». Sluttdato før datoen gir «Sluttdatoen må være samme dag eller senere», og tom eller halvt utfylt sluttdato gir den eksisterende «Skriv inn en gyldig dato». Endredialogen har tittelen «Endre gjentakende hendelse», teksten «Gjelder endringen bare denne hendelsen, eller også alle senere?» og knappene Avbryt / Bare denne / Denne og alle senere. Slettedialogen beholder «Er du sikker?» og «Hendelsen kan ikke gjenopprettes.», med knappene Avbryt / Bare denne / Denne og alle senere.
3. Specen beholdes samlet selv om den er over 1600 tokens.

</frozen-after-approval>

## Code Map

- `kjerne/hendelser.ts` -- `validerHendelse`, `leggTilDager` (privat, kan brukes internt). Legg til `foldUt`, gjentakelsesvalidering og funksjonene som deler serien.
- `kjerne/skjema.ts:83-99` -- `hendelseSkjema` har `seriesId` og `gjentakelse { hver: "uke" | "annenhver-uke", sluttdato }`. Skal ikke endres.
- `kjerne/hendelsesutkast.ts` -- `Hendelsesskjemautkast`, `TOMT_HENDELSESUTKAST`, `likeHendelsesutkast`, `nyHendelse`, `utkastFraHendelse`, `endretHendelse`. Utkastet får `gjenta` og `sluttdato`. `endretHendelse` beholder `seriesId`/`gjentakelse`.
- `lib/store/index.ts:459-490` -- `opprettHendelse`, `endreHendelse`, `slettHendelse`. Valider hver rad med `hendelseSkjema` før `set`, som i dag.
- `components/hendelsesfelt.tsx` -- feltene og `valider()`/`ufullstendig()` via `ref`. Gjenta som segmentvelger (stil som velgeren i `oppgaveskjema.tsx:133-160`, `aria-pressed`, ≥ 44 px) og datofeltet «Til og med» når Gjenta ≠ Ingen. Bare med en ny prop i Ny.
- `components/oppgaveskjema.tsx:222-243` -- `EndreHendelsesskjema`. `vedLagre` er synkron og lukker ved `true`. For serier må Lagre åpne valget først (`Skjemaramme` trenger en måte å la være å lukke og lukke senere).
- `components/bekreftelsesdialog.tsx` -- `Slettedialog` med to knapper. Lag en variant med tre valg, eller utvid den, uten å endre dagens bruk.
- `components/hendelsesdetalj.tsx` -- detaljen. Legg til feltet «Gjentas» (f.eks. «Hver uke til og med torsdag 17. des» med `fristTekst`) og valget ved Slett.
- `components/oppgaver.tsx:117-126` -- `slettHendelseFraDetalj(id)` får omfanget.
- `kjerne/tekster.ts:108-113, 196-199` -- `SKJEMAFEIL`, `SLETT_HENDELSE`. De nye tekstene legges her.
- `tests/kjerne/hendelser.test.ts`, `tests/kjerne/utdrag.test.ts`, `tests/lib/butikk.test.ts`, `tests/e2e/ny-hendelse.spec.ts`, `tests/e2e/hendelsesdetalj.spec.ts` -- utvides.

## Tasks & Acceptance

**Execution:**
- [ ] `kjerne/tekster.ts` -- nye tekster (beslutning 2) -- én kilde.
- [ ] `kjerne/hendelser.ts` -- `foldUt(mal, regel, seriesId, nyId)`, `validerGjentakelse(dato, gjenta, sluttdato)` med feilkodene påkrevd/ugyldig/før-dato/for-langt, `slettFraOgMed(hendelser, id)`, `endreFraOgMed(hendelser, id, felter, nyId)` og `løsneFraSerie` -- reglene i kjernen.
- [ ] `kjerne/hendelsesutkast.ts` -- `gjenta` og `sluttdato` i utkastet, likhet og konvertering -- skjemaet trenger dem.
- [ ] `lib/store/index.ts` -- `opprettHendelse` folder ut ved gjentakelse. `endreHendelse(id, utkast, omfang?)` og `slettHendelse(id, omfang?)` med `"denne" | "senere"` -- én skrivevei.
- [ ] `components/hendelsesfelt.tsx`, `components/oppgaveskjema.tsx` -- Gjenta og Til og med i Ny. Valget ved Lagre i Endre for serier -- UI.
- [ ] `components/bekreftelsesdialog.tsx`, `components/hendelsesdetalj.tsx`, `components/oppgaver.tsx` -- valgdialogen, «Gjentas» i detaljen, valget ved Slett -- UI.
- [ ] `tests/kjerne/hendelser.test.ts` -- hele I/O-matrisen, med fast dato og Europe/Oslo -- AC fra epics.
- [ ] `tests/kjerne/utdrag.test.ts`, `tests/lib/butikk.test.ts` -- utdraget har alle forekomstene i perioden som opptatt. Butikkommandoene med omfang.
- [ ] `tests/e2e/ny-hendelse.spec.ts`, `tests/e2e/hendelsesdetalj.spec.ts` -- opprett en serie og se forekomsten neste uke i «I dag» (`page.clock`). Endre og slett med begge valgene. Esc i valget endrer ingenting. axe uten brudd.

**Acceptance Criteria:**
- Given skjemaet Ny hendelse, when Gjenta står på Ingen, then vises ikke «Til og med», og hendelsen lagres som før med `seriesId: null`.
- Given en hendelse i en serie, when studenten trykker Slett, then viser dialogen Avbryt, Bare denne og Denne og alle senere, med Avbryt fokusert.
- Given en endret hendelse i en serie, when studenten trykker Lagre og så Avbryt eller Esc, then lagres ingenting, og Endre-skjemaet står åpent med endringene.
- Given en hendelse i en serie, when detaljen åpnes, then viser den hvordan den gjentas og til og med hvilken dato.

## Spec Change Log

## Review Triage Log

## Design Notes

Gjenta vises bare i Ny, fordi en regelendring i Endre gjør «Bare denne» meningsløst og krever egne regler for hvilke datoer som skal legges til eller fjernes. Vil studenten forlenge en serie, lager hun en ny fra neste dato. Slik holdes en Bør-story liten.

`endreFraOgMed` folder ut fra den *nye* datoen. Flyttes 10. des til 11. des med «Denne og alle senere», blir serien 11., 18. … til sluttdatoen, altså samme rytme forskjøvet.

## Verification

**Commands:**
- `npm run typecheck && npm run lint && npm test` -- alt grønt
- `npx playwright test tests/e2e/ny-hendelse.spec.ts tests/e2e/hendelsesdetalj.spec.ts tests/e2e/dagens-hendelser.spec.ts` -- grønt, axe uten brudd
