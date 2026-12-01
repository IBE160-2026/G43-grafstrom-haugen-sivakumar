---
title: 'Story 5.6: Kalender med månedsvisning'
type: 'feature'
created: '2026-11-30'
status: 'done'
baseline_commit: '22db2d7d6d0d9e94cc112f58e3346226644e0376'
route: 'dispatch'
story_key: '5-6-kalender-med-månedsvisning'
review_loop_iteration: 0
context:
  - '{project-root}/docs/stories/epic-5-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Studenten ser bare dagens hendelser (5.4). Hun ser ikke hvordan oppgaver og hendelser fordeler seg utover uka og måneden, og Kalender-fanen fra 1.4 finnes ikke ennå. Epic 6 (6.1) venter på Kalender.

**Approach:** En ny side `/kalender` med månedsrutenett, dagsliste for valgt dag (`?dag=YYYY-MM-DD`) og «Ingen frist (n)». Hva som vises på hver dag, avgjøres av rene funksjoner i `kjerne/kalender.ts`. Fanen står mellom Oppgaver og Arkiv.

## Boundaries & Constraints

**Always:**
- **Hva som vises:** Aktive oppgaver vises på fristdagen. Forfalte vises på opprinnelig dato i `warn`. Oppgaver uten frist står i «Ingen frist (n)», som er lukket fra start. Hendelser vises på sin `dato`, også nattevakter, med «(+1 dag)» fra `visTid`. Fullførte oppgaver vises ikke, fordi de hører til Arkiv. Hendelser vises alltid uansett filter (FR-26, AD-17).
- **Dagslista:** Hendelser kommer først, sortert etter start. Deretter kommer oppgavene etter `sammenlignOppgaver`. Kortene er `Oppgavekort` og `Hendelsesrad`, som brukes på nytt.
- **Rutenettet:** Uka går mandag–søndag, og dager fra nabomånedene vises dempet. Dagens dato står i en ring i `accent-ink`. Valgt dag har `accent`-fyll og 2 px kant i `accent-ink`. Uten `?dag` eller med ugyldig `?dag` er valgt dag i dag. Månedsbytte med ‹ › velger den 1. i måneden, og «I dag» velger i dag. Valget skrives med `router.replace`.
- **Bredder:**
  - Under `md` vises prikker: én per type som finnes den dagen (oppgave `accent-ink`, hendelse `text-muted`, forfalt `warn`). Dagslista står under rutenettet.
  - Fra `md` vises titler i dagene. Hendelser vises med starttid. Høyst 3 elementer per dag, deretter «+n til», som velger dagen.
  - Fra `lg` står dagslista i panelet til høyre, og «+ Ny» står også i topplinjen.
- **«+ Ny» og FAB fra Kalender:** fyller ut valgt dag som `frist` i `visning.utkast` eller `dato` i `visning.hendelsesutkast`. Annen tekst i utkastet beholdes.
- **Tilgjengelighet:**
  - Rutenettet er en `grid` med roving tabindex. Piltastene flytter valgt dag (±1 / ±7), også over månedsgrensen.
  - Hver dag har en tekst som «Onsdag 11. november, 2 oppgaver, 1 hendelse». Typer med 0 utelates, og forfalte nevnes.
  - Trykkflatene er minst 44 px, og axe-sjekken på `/kalender` gir ingen brudd i lys og mørk modus.
- **Tekster:** «Fri dag 🙌», «Ingen planer denne måneden ennå», «Ingen frist (n)», «I dag», «+ Ny» og «+n til» legges i `kjerne/tekster.ts`. Navn på måneder og ukedager skrives ut i kjernen, uten språk-API-er, slik `fristTekst` gjør.
- «Nå» kommer fra `state.nå`. Ingenting lagres. Det kommer ingen ny skjemaversjon.

**Beslutninger (Lena, 2026-11-30):**
- **1 → B: detalj og skjema åpnes i Kalender.** `/kalender` leser `?ny=oppgave|hendelse`, `?oppgave=<id>` og `?hendelse=<id>` sammen med `?dag`, med samme forrang som `app/page.tsx`. Fra `lg` vises de i panelet i stedet for dagslista, og under `lg` som egen side med tilbakepil. Lukking, Lagre og bytte av modus går tilbake til `/kalender?dag=…`, ikke til `/`. `Nyskjema`, detaljene og lukkingen i `components/oppgaver.tsx` får ruten de skal tilbake til som parameter, og Oppgaver oppfører seg som før. Begrunnelse: UX-en og AD-15 sier at detalj og skjema åpnes over siden studenten er på, og hun skal ikke miste dagen hun har valgt.
- **2 → B: etikettknappene vises på Kalender.** Alle / Skole / Jobb / Privat står over rutenettet og deler `visning.filter.etikett` med Oppgaver. Prioritet og prosjekt fra Oppgaver gjelder også, men fristfilteret (I dag, Denne uken …) gjelder ikke Kalender, fordi det ville skjult resten av måneden. Ingen sortering og ingen «☰ Filter» på Kalender. Begrunnelse: et filter studenten ikke ser, er forvirrende (mockupen `key-kalender.html` viser knappene).
- **Lengde: hele specen beholdes** (ca. 3 000 tokens), fordi Kalender er én sammenhengende funksjon.

**Never:**
- Økter, hule ringer og øktkort (Epic 6, 6.1). Gjentakelse (5.7). Ukevisning. Dra og slipp.
- Ingen endring av `kjerne/hendelser.ts`, `kjerne/smarte-lister.ts` eller `kjerne/filter.ts` utover nye eksporter. Ingen nye samlinger eller nye felt i skjemaet.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Frist i måneden | oppgave med frist 2026-11-13, nå 11.11 | vises 13.11, ikke forfalt | N/A |
| Forfalt | frist 2026-11-09, nå 11.11 | vises 9.11 i `warn` | N/A |
| Nattevakt | hendelse 12.11 21:00–07:30 | vises bare 12.11, «21:00 – 07:30 (+1 dag)» | N/A |
| Fullført | oppgave med frist 13.11, `fullført` satt | vises ikke | N/A |
| Filter Skole | Jobb-oppgave og hendelse på samme dag | bare hendelsen vises | N/A |
| Tom dag | valgt dag uten noe | «Fri dag 🙌» og «+ Ny» | N/A |
| Tom måned | ingen oppgaver eller hendelser i måneden | rutenettet og «Ingen planer denne måneden ennå» | N/A |
| Ugyldig dag | `?dag=2026-13-40` | valgt dag er i dag | stille fallback |
| Pil ned 28.11 | piltast i rutenettet | valgt dag 5.12, desember vises | N/A |
| Månedsslutt | ‹ fra 31.03 | 1.02 valgt | N/A |

</frozen-after-approval>

## Code Map

- `components/ramme.tsx:19-23` -- `FANER`: legg Kalender mellom Oppgaver og Arkiv. `Fane["href"]` får `"/kalender"`. Bunnmeny og sidemeny bruker samme liste.
- `components/ikoner.tsx` -- nytt `KalenderIkon` i samme stil som `ArkivIkon` (linje 34).
- `lib/ruter.ts` -- `KALENDER = "/kalender"`.
- `app/arkiv/page.tsx` -- mal for en enkel side med metadata og `h1` i `text-greeting`. `app/page.tsx:9-27` viser hvordan `searchParams` leses (`første`).
- `kjerne/filter.ts:35` -- `passerFilter(oppgave, filter, nå)`, og `kjerne/smarte-lister.ts:59` -- `sammenlignOppgaver`. Brukes, endres ikke.
- `kjerne/smarte-lister.ts:107-133` -- `UKEDAGER`, `MÅNEDER` og `fristTekst`. Kalender trenger fulle månedsnavn («november»), så det legges en egen liste i `kjerne/kalender.ts`.
- `kjerne/hendelser.ts:74` -- `visTid`, og `kjerne/tid.ts` -- `lokalDato`, `dagnummer`, `ukedag` (0 = mandag). Brukes til datoregning, uten `Date` i UI.
- `lib/store/index.ts:60-80` -- `visning.filter`, `utkast` og `hendelsesutkast`, med `settUtkast` og `settHendelsesutkast` (112, 121). Utkastene fylles ut med dagen før navigering.
- `components/oppgavekort.tsx:55` (props `oppgave`, `frist`, `forfalt`, `valgt`) og `components/hendelsesrad.tsx:19` -- kortene i dagslista.
- `components/oppgaver.tsx:20` -- klassene for panelet fra `lg` (`lg:w-panel`, `lg:sticky`), 78-84 -- lukking med `router.back()`/`router.replace("/")`, 198-202 -- `NY_OPPGAVE`, og 257 -- FAB-en. Rutene `/` gjøres om til en parameter (beslutning 1B).
- `components/oppgaveskjema.tsx:63-90` -- `Nyskjema` har `/?ny=` og lagring/lukking til `/` skrevet inn som fast rute. Ruten blir en parameter.
- `components/filterlinje.tsx:83` -- `Filterlinje` (props `prosjekter`, `sortering`, `filterKnapp`, `søker`). Gjenbruk etikettknappene derfra (beslutning 2B), uten sortering og «☰ Filter».
- `tests/e2e/ramme.spec.ts:105` -- testen «ingen Kalender-fane …» forventer at Kalender ikke finnes, og må skrives om.
- `tests/e2e/dagens-hendelser.spec.ts` og `tests/e2e/arkiv.spec.ts` -- mønster for `page.clock`, fiksturen (`tests/e2e/fikstur.ts`) og axe.

## Tasks & Acceptance

**Execution:**
- [x] `kjerne/kalender.ts` -- rene funksjoner: `månedsrutenett(dag)` (uker mandag–søndag), `elementerPåDag(...)` (filtrerte aktive oppgaver på fristdagen, forfalt-merke og hendelser på dato, sortert), `ingenFrist(...)`, `dagTekst(...)` for skjermleser, `flyttDag(dag, steg)`, `gyldigDag(verdi, nå)` og månedsnavn -- reglene skal kunne testes uten UI.
- [x] `tests/kjerne/kalender.test.ts` -- alle radene i matrisen, overgang mellom år, februar i skuddår og `dagTekst`.
- [x] `kjerne/tekster.ts` + `tests/kjerne/tekster.test.ts` -- de nye tekstene, ordrett mot EXPERIENCE.md.
- [x] `lib/ruter.ts`, `components/ikoner.tsx`, `components/ramme.tsx` -- fanen.
- [x] `components/oppgaveskjema.tsx`, `components/oppgaver.tsx` (og detaljene ved behov) -- ruten for lukking, lagring og modusbytte som parameter, med `/` som standard -- så Kalender kan bruke dem (1B) uten at Oppgaver endrer oppførsel.
- [x] `app/kalender/page.tsx` + `components/kalender.tsx` -- siden: topplinje, etikettknapper (2B), rutenett med tastaturstyring, dagsliste eller detalj/skjema i panelet, «Ingen frist», «+ Ny» og FAB.
- [x] `tests/e2e/kalender.spec.ts` -- fanen, `?dag`, prikker og titler på mobil og PC, «+n til», filter, tomtilstander, piltaster, «+ Ny» med dagen utfylt, detalj og skjema som lukkes tilbake til samme dag, og axe.

**Acceptance Criteria:**
- Given bunnmenyen eller sidemenyen, when Kalender trykkes, then åpnes `/kalender` med fanen aktiv (`aria-current`).
- Given valgt dag, when «+ Ny» trykkes, then åpnes skjemaet i Kalender med fristen (oppgave) eller datoen (hendelse) satt til dagen, og Lagre eller lukking går tilbake til `/kalender?dag=…`.
- Given en oppgave eller hendelse i dagslista, when den trykkes, then åpnes detaljen i panelet (PC) eller som egen side (mobil), og lukking går tilbake til samme dag.
- Given Oppgaver, when skjema og detalj brukes som før, then er oppførselen uendret (eksisterende e2e grønne).
- Given `npm test`, `npm run lint`, `npm run typecheck` og `npm run test:e2e`, when de kjøres, then går de uten feil.

## Implementation Notes

## Spec Change Log

## Review Triage Log

Gjennomgang 1 (2026-12-01): tre lag (blind, kanttilfeller, verifikasjonshull).

| # | Funn | Vurdering | Begrunnelse | Rute |
|---|---|---|---|---|
| 1 | Klikk på dag, ‹ › eller «I dag» fra `lg` lukker et åpent skjema uten spørsmål om å forkaste | low | Utkastet ligger igjen i butikken og kommer tilbake ved neste «+ Ny», som når et kort trykkes med skjemaet åpent på Oppgaver. Å rette det krever ny logikk | avvist |
| 2 | Utkast med bare dagen fra Kalender blir liggende når skjemaet forlates på annen måte enn Tilbake, og testen laster siden på nytt, så den ville bestått uansett | medium | `lukk()` er eneste sted som tømmer, og `page.goto` nullstiller `visning` | patch |
| 3 | `fyllUt` overskriver en frist studenten har valgt i utkastet | false | Specen sier at valgt dag fylles ut som frist, og at annen tekst beholdes | avvist |
| 4 | Kortene i «Ingen frist» mangler `erstatt` og `valgt` fra `lg` | medium | Ny historikkoppføring per kort, så Tilbake går til forrige detalj i stedet for dagen | patch |
| 5 | Prioritet og prosjekt fra Oppgaver gjelder i Kalender uten at det vises | false | Beslutning 2B sier at de gjelder | avvist |
| 6 | `ventende` kan henge når navigering går foran `router.replace` | low | Krever tilbake/frem midt i en ventende erstatning. Rettingen krever ekstra tilstand | avvist |
| 7 | Valgt dag leses ikke opp, og Home/End/PageUp/PageDown og `aria-live` på måneden | low | Specen krever piltaster og gir formatet for `dagTekst`. axe er grønn | avvist |
| 8 | Kalender importerer `FAB` fra hele `components/oppgaver.tsx` | low | Drar Oppgaver-modulen inn i `/kalender`. Rettingen er å flytte en konstant | patch |
| 9 | `lukk()` bruker `router.replace` uten `scroll: false` | low | Samme som før endringen (`router.replace("/")`) | avvist |
| 10 | Statusen er ulik i specen og sprint-status | false | Arbeidsflyten oppdaterer sprint-status når storyen settes til review | avvist |
| 11 | Ukjent id i Kalender, tittelen med panel åpent og `medParameter` er ikke testet | medium | Ingen test feiler om ruten eller tittelen går tilbake til Oppgaver | patch |
| 12 | `first:border-l-0` og `text-left` gjør ingenting i `Dag` | low | Ren sletting | patch |
| 13 | «+ Ny» i topplinjen fra `lg` står mens skjemaet er åpent | low | Nytt trykk kjører `fyllUt` igjen og bytter et hendelsesskjema til oppgave | patch |
| 14 | `/kalender?dag=…&ny=…` lastet direkte gir et urørt skjema som spør om å forkaste | low | `endret` sammenligner et tomt utkast med utkastet som har dagen | patch |
| 15 | År utenfor 0100–9999 ved ‹ › og piltaster | low | Ikke realistisk i bruk | avvist |
| 16 | Fokus går til `body` når siste oppgave i dagslista hukes av fra `lg` | low | Skrivefeltet finnes ikke, og den flytende knappen er skjult fra `lg` | patch |
| 17 | Titler i dager fra nabomånedene dempes ikke | low | Specen sier at dager fra nabomånedene vises dempet | patch |
| 18 | Dagen fylles bare ut når «+ Ny» trykkes, ikke ved direkte adresse | false | Akseptkriteriet gjelder trykk på «+ Ny». Spørsmålet ved direkte adresse rettes i #14 | avvist |

## Design Notes

- **Prikkene følger DESIGN.md.** Hendelse er en fylt prikk i `text-muted`. Mockupens introtekst sier «ring for hendelse», men der gjelder DESIGN.md. Hul ring er reservert for økter (Epic 6).
- **Nattevakter vises bare på startdagen**, med «(+1 dag)». Det er samme regel som i hendelsesraden, og dagen etter blir ikke merket som opptatt i Kalender.
- **Søket gjelder ikke Kalender.** Lupen står bare på Oppgaver (2.6).

## Verification

**Commands:**
- `npx vitest run tests/kjerne/kalender.test.ts tests/kjerne/tekster.test.ts` -- forventet: grønne
- `npx playwright test tests/e2e/kalender.spec.ts tests/e2e/ramme.spec.ts tests/e2e/ny-oppgave.spec.ts tests/e2e/hendelsesdetalj.spec.ts` -- forventet: grønne
- `npm test`, `npm run lint`, `npm run typecheck`, `npm run test:e2e` -- forventet: ingen feil
