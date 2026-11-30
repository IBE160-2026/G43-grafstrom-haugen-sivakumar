---
title: 'Story 4.7: Regelbaserte forslag når KI ikke svarer'
type: 'feature'
created: '2026-11-30'
status: 'done'
baseline_commit: '76e5957fd90db4275e9d9fe0c39d1ddef240d1e6'
route: 'dispatch'
story_key: '4-7-regelbaserte-forslag-når-ki-ikke-svarer'
review_loop_iteration: 0
context:
  - '{project-root}/docs/stories/epic-4-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Når KI ikke svarer (ingen nøkkel, tidsavbrudd, tomt, ugyldig, avvist, API-feil eller kallgrense), eller forkaster enkeltfelt, får studenten ingen forslag. Siden 4.5 settes bare `ventendeKall` til `null` (FR-14, FR-16–18). Etter faglærers råd 2026-11-30 bruker appen ingen betalt nøkkel, så i praksis er det disse forslagene testbrukerne ser.

**Approach:** `mottaKiSvar` lager reserveforslag med `reserve()` fra `kjerne/reserve.ts` når svaret er `reserve`, og for feltene i `forkastet` når svaret er `ok`. KI-boksen fra 4.6 viser dem med merket «regelbasert» på hver rad og linjen «Forslag basert på nøkkelord – KI var ikke tilgjengelig».

## Boundaries & Constraints

**Always:**
- **Kjerne:** `mottaKiSvar` får kallet (`Kall`) i tillegg til svaret, så `reserve(kall, utfall, oppgave.tekst)` vet hvilke felt som ble bedt om. `RESERVETABELL` er eneste regel for hvilke felt som får reserveforslag (AD-8). Ved `reserve` erstatter reserveforslagene alle ubesvarte feltforslag, slik et `ok`-svar gjør i dag. Ved `ok` får feltene i `forkastet` reserveforslag ved siden av de gyldige KI-feltene. Forslag lages bare når `kanSendes` er sann, og `ventendeKall` settes til `null` som før. `forslag` blir `null` når det ikke er noen felt og ingen økter.
- **Bare etikett og prioritet:** aldri sammendrag, frist eller økter fra reserveløsningen (FR-17). Etikett bare ved treff på nøkkelord. Prioritet alltid når den er bedt om (regelen fra 2.1).
- **Visning:** raden i `kjerne/ki-forslag.ts` får `kilde`. En rad med `kilde: "regelbasert"` har merket «regelbasert» (`fallback-badge`: `surface-raised`, `text-muted`, `rounded.sm`, `typography.tag`). Linjen «Forslag basert på nøkkelord – KI var ikke tilgjengelig» står under overskriften når alle radene er regelbaserte (beslutning under). *Godta*, *Godta alle*, *Endre*, «(nå: …)», ✦-prikken og «N KI-forslag klare» virker likt for begge kilder.
- **Tekster:** «regelbasert» og reservelinjen ligger ordrett i `KI_BOKS` i `kjerne/tekster.ts` og testes mot EXPERIENCE.md.
- **Uten nøkkel** virker alt unntatt KI-forslag, og reserveforslagene vises (suksesskriteriet for reserveløsningen).

**Beslutninger (Abhira, 2026-11-30):**
- **Reservelinjen → B: bare når alle radene er regelbaserte.** Ved `ok` med `forkastet` blandes KI- og regelbaserte rader; da står bare merket «regelbasert» på de regelbaserte radene, og linjen vises ikke. Begrunnelse: teksten «KI var ikke tilgjengelig» skal alltid være sann, og merket på raden viser kilden.

**Never:**
- Ikke endre `kjerne/reserve.ts` (regler og nøkkelord), `server/`, `app/api/`, `lib/ki/`, kontrakten eller skjemaet. Ingen ny skjemaversjon.
- Ingen reserveforslag ved KI av, 🔒 eller `nyTid` (FR-19, FR-38). Ingen øktrader (Epic 6).
- Ingen nytt KI-kall eller nytt forsøk fra reserveløsningen.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Reserve, treff | «Lever oblig i statistikk i morgen», svar `reserve: tidsavbrudd` | etikett Skole og prioritet fra nøkkelordene, begge `regelbasert`; ingen sammendrag | N/A |
| Reserve, ingen etikett | tekst uten nøkkelord, `reserve: tomt` | bare prioritet (Middels), `regelbasert` | N/A |
| Alle årsakene | `ingen-nokkel`, `tidsavbrudd`, `tomt`, `ugyldig`, `avvist`, `api-feil`, `kallgrense` | samme reserveforslag for hver | N/A |
| Forkastet felt | `ok` med prioritet Høy og `forkastet: ["etikett"]` | prioritet Høy (`ki`), etikett fra nøkkelordene (`regelbasert`) når teksten treffer | N/A |
| Gamle forslag | ubesvart KI-forslag, ny tekst, svaret er `reserve` | bare de nye reserveforslagene står | N/A |
| KI av / 🔒 | svaret kommer når `kanSendes` er usann | ingen forslag; `ventendeKall: null` | N/A |
| Visning, bare reserve | alle radene `regelbasert` | merket på hver rad og reservelinjen under overskriften | N/A |
| Visning, blandet | prioritet `ki`, etikett `regelbasert` | merket bare på etikettraden, ingen reservelinje | N/A |
| Godta | *Godta* på en regelbasert rad | verdien settes, raden forsvinner, som for KI | N/A |

</frozen-after-approval>

## Code Map

- `kjerne/ki-trigger.ts:87` -- `mottaKiSvar(dokument, oppgaveId, id, svar)`. Får en ny parameter `kall: Kall`. Ved `reserve` kalles `reserve(kall, { type: "reserve", årsak }, tekst)`; ved `ok` slås KI-feltene sammen med `reserve(kall, { type: "ok", forkastet }, tekst)`. Docblocken (83–85) oppdateres.
- `lib/store/index.ts:275-279` -- `sendKall(oppgaveId, kallId, forespørsel)` har `Forespørsel` med `ønsker` og sender den med til `mottaKiSvar`. `Kall` i `kjerne/reserve.ts:43` er strukturelt lik forespørselen (`type`, `ønsker`).
- `kjerne/reserve.ts:264` -- `reserve(kall, utfall, tekst)` gir `Feltforslag` med `kilde: "regelbasert"`. Gjenbruk, ikke endre. Kalles i dag bare fra tester (`lib/ki/klient.ts` har en egen lokal `reserve`).
- `kjerne/ki-kontrakt.ts:131-146` -- `kiSvarSkjema`: `ok` har `felt`, `økter` og `forkastet`; `reserve` har `årsak`.
- `kjerne/ki-forslag.ts:18,40-45` -- `Forslagsrad = {felt, verdi, nå}`; `forslagsrader` leser `felt[navn]`, og `kilde` finnes på linje 45. Legg `kilde` på raden. Ny ren hjelper for om reservelinjen skal vises.
- `components/ki-boks.tsx` -- overskrift og *Godta alle* (84–89), rader `<li data-ki-rad>` (92–117, radtekst 97), fristlinja (120), `aria-live` (65–67). Merket etter radteksten; reservelinjen under overskriften.
- `kjerne/tekster.ts:220-230` -- `KI_BOKS`. Nye nøkler trenger ikke registreres i lista over eksporter (`tests/kjerne/tekster.test.ts:362-386`), men må med i `describe("KI_BOKS (4.6)")` (576–594), som sjekker teksten mot EXPERIENCE.md.
- `docs/ux-designs/ux-G43-grafstrom-haugen-sivakumar-2026-11-09/DESIGN.md:248-252` -- `fallback-badge`. `EXPERIENCE.md:65,101,154` -- reservetilstanden. `mockups/key-detalj.html:166-172` har utdatert tekst og merket i overskriften; EXPERIENCE gjelder (`prd-avvik.md:32`).
- `tests/e2e/ki-forslag.spec.ts` -- KI på via `KI_PÅ` (17) og `start()` (59); mock via `page.setExtraHTTPHeaders({ "x-ki-mock": … })` (123). `ugyldig` gir `ok` med `forkastet: ["etikett"]` og prioritet Høy (`tests/e2e/ki-rute.spec.ts:29-41`); `tomt` og `tidsavbrudd` gir `reserve`. `ingen-nokkel` finnes ikke som mock (`playwright.config.ts` setter alltid `KI_MOCK=1`): bruk `page.route("**/api/ki", …)` som `holdKi` (112–120).

## Tasks & Acceptance

**Execution:**
- [x] `kjerne/ki-trigger.ts` -- `mottaKiSvar` med `kall` og reserveforslag ved `reserve` og `forkastet` -- én ren regel for hva et svar gir
- [x] `lib/store/index.ts` -- `sendKall` sender forespørselen med -- kallet kjenner `ønsker`
- [x] `kjerne/ki-forslag.ts` -- `kilde` på raden og hjelperen for reservelinjen
- [x] `kjerne/tekster.ts`, `tests/kjerne/tekster.test.ts` -- «regelbasert» og reservelinjen i `KI_BOKS`, sjekket mot EXPERIENCE.md
- [x] `components/ki-boks.tsx` -- merket på regelbaserte rader og reservelinjen
- [x] `tests/kjerne/ki-trigger.test.ts`, `tests/kjerne/ki-forslag.test.ts` -- hver rad i matrisen, alle sju årsakene og `nyTid`
- [x] `tests/e2e/ki-forslag.spec.ts` (eller ny `tests/e2e/reserve.spec.ts`) -- mobil og PC: `ugyldig`, `tomt` og `tidsavbrudd` gir reserveforslag i boksen; `ingen-nokkel` via `page.route`; KI av gir ingen boks; *Godta* på en regelbasert rad; axe i lys og mørk modus med reserverader

**Acceptance Criteria:**
- Given Playwright med `x-ki-mock` `ugyldig`, `tomt` og `tidsavbrudd`, when en oppgave lagres med KI på, then viser KI-boksen reserveforslag med merket «regelbasert» (NFR-6).
- Given at studenten har sagt nei til KI, when hun lagrer en oppgave, then vises ingen KI-boks og ingen forslag (FR-19).
- Given `npm test`, `npm run lint`, `npm run typecheck` og `npm run test:e2e`, when de kjøres, then går de uten feil.

## Implementation Notes

- `mottaKiSvar(dokument, oppgaveId, id, kall, svar)`: én ren hjelper `nyeFeltforslag` lager feltforslagene. Ved `ok` legges KI-feltene over reserveforslagene for `forkastet`, så et felt som både har verdi og står i `forkastet` (bryter kontrakten), får KI-verdien.
- `Forslagsrad` har `kilde`, og `visReservelinje(rader)` i `kjerne/ki-forslag.ts` avgjør reservelinjen (beslutning B).
- Merket står inne i radteksten etter et mellomrom, så skjermlesere leser «Etikett: Skole regelbasert». Det har `data-ki-regelbasert`; reservelinjen har `data-ki-reservelinje` og står i `text-primary`.
- `tests/lib/butikk.test.ts` («svar etter ny lagring forkastes …») forventet `forslag: null` etter `reserve`; den forventer nå reserveforslaget prioritet Middels.
- E2e ligger i ny `tests/e2e/reserve.spec.ts`. Fargesjekken der tillater `text-muted` bare på merket (`fallback-badge`), og sjekker at merket har `surface-raised` som bakgrunn.

## Spec Change Log

## Review Triage Log

Gjennomgang 1 (2026-11-30): Blind Hunter (B), Edge Case Hunter (E), Verification Gap (V).

| # | Kilde | Funn | Vurdering | Begrunnelse | Rute |
|---|---|---|---|---|---|
| 1 | B | Regelen «et felt med både verdi og i `forkastet` får KI-verdien» (Implementation Notes) har ingen test | low | Stemmer. Rekkefølgen i `nyeFeltforslag` er ikke låst. Én enhetstest. | patch |
| 2 | B | E2e «KI av» sjekker `kall` = 0 rett etter lagring, så et feilaktig kall kan komme etter sjekken | low | Stemmer: `sendKall` kjører etter lagringen. Testen kan bli grønn av feil grunn. | patch |
| 3 | B | Beslutning B (reservelinjen bare når alle radene er regelbaserte) står ikke som avvik i EXPERIENCE.md eller `prd-avvik.md` | low | Stemmer. EXPERIENCE.md:101 og :154 sier linjen står «i tillegg». Rettingen endrer UX-dokumentet. | defer |
| 4 | E | Endres teksten uten nytt kall, bruker reserveforslaget fra et gammelt svar den nye teksten | low | Uten nytt kall er `kanSendes` usann (KI av, 🔒) og svaret gir ingen forslag, eller oppgaven er fullført, som 4.5 avviste som sjeldent (B4+E5). Rettingen krever ny tilstand. | avvist |
| 5 | E | «Prioritet: Middels regelbasert» vises selv om prioriteten allerede er Middels | false | Bevisst valg i Design Notes: regelen fra 2.1, og *Godta* besvarer forslaget. | avvist |
| 6 | B | Spec `in-review` mot sprint-status `in-progress`; kommentaren i sprint-status er ikke oppdatert | false | Arbeidsflyten oppdaterer sprint-status til `review` med kommentar når gjennomgangen er ferdig. | avvist |
| 7 | B | Verification i specen viser ikke `tests/e2e/reserve.spec.ts` | low | Rettingen er å endre specen for denne builden. Testfila kjøres av `npm run test:e2e`. | avvist |
| 8 | B | Butikken testes ikke med et kall som ber om bare noen felt | low | `ønskerVedLagring` ber alltid om alle tre felt i Epic 4 (V), så det gir ingen synlig forskjell. Delmengden er dekket i `ki-trigger.test.ts`. | avvist |
| 9 | B | Skjermlesere hører «N KI-forslag klare» også for regelbaserte rader | low | Bevisst valg i Design Notes. Merket står i radteksten og leses opp. | avvist |
| 10 | B | E2e mangler *Godta alle*, *Endre* og 🔒 med regelbaserte rader | low | Kommandoene er uavhengige av `kilde` og dekket i 4.6; 🔒 er dekket i enhetstestene. | avvist |
| 11 | B | `Kilde` er definert på nytt i `kjerne/ki-forslag.ts` | low | Begge kommer fra `forslagskildeSkjema`, så de kan ikke skille lag. Ingen skade. | avvist |
| 12 | B | Navnet `reserve` brukes både i `kjerne/reserve.ts` og `lib/ki/klient.ts` | low | Fantes før 4.7 og står i Code Map. | avvist |
| 13 | V | Ingen hull i testdekningen | – | Alle tre stedene og visningen er dekket med eksakte påstander. | – |

## Design Notes

- **Kallet sendes med til `mottaKiSvar`** i stedet for å lagre `ønsker` i `ventendeKall`. Det krever ingen skjemaendring eller migrering, og `sendKall` har allerede forespørselen.
- **Annonseringen** bruker «N KI-forslag klare» også for regelbaserte rader, så det ikke trengs en ny tekst. Merket og reservelinjen forteller kilden.
- **Prioritet Middels** som reserveforslag vises selv om det er standardverdien. Det er regelen fra 2.1, og *Godta* gjør da at forslaget er besvart.

## Verification

**Commands:**
- `npx vitest run tests/kjerne/ki-trigger.test.ts tests/kjerne/ki-forslag.test.ts tests/kjerne/tekster.test.ts tests/lib/butikk.test.ts` -- forventet: alle grønne
- `npx playwright test tests/e2e/ki-forslag.spec.ts tests/e2e/ki-trigger.spec.ts` -- forventet: alle grønne
- `npm test`, `npm run lint`, `npm run typecheck`, `npm run test:e2e` -- forventet: ingen feil
