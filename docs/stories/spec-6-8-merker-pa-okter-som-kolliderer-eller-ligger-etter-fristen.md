---
title: 'Story 6.8 (Bør): Merker på økter som kolliderer eller ligger etter fristen'
type: 'feature'
created: '2026-12-01'
status: 'ready-for-dev'
route: 'dispatch'
story_key: '6-8-bør-merker-på-økter-som-kolliderer-eller-ligger-etter-friste'
review_loop_iteration: 0
context:
  - '{project-root}/docs/stories/epic-6-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** En økt kan havne oppå en hendelse (for eksempel en legetime som legges inn etterpå) eller etter fristen når fristen flyttes fram (Flyt 4). Appen sier ingenting, så studenten oppdager det først når planen ikke går opp.

**Approach:** Kjernen regner ut et merke per økt: «⚠ Kolliderer med <tittel>» eller «⚠ Etter fristen». Merket vises i varselfarge med *Endre tid* på øktkortet og ved økta i oppgavedetaljen, så lenge tilstanden varer. Ingenting lagres, og appen flytter aldri økta selv (FR-52, UX-DR23).

## Boundaries & Constraints

**Always:**
- **Kollisjon:** økta overlapper en hendelse, med halvåpne intervaller (kant i kant er ikke kollisjon). Nattevakter regnes til neste dag («+1 dag»), så en økt kl. 06:00 dagen etter en vakt 21:00–07:30 kolliderer. Kolliderer økta med flere hendelser, nevnes den første etter dato og start. Tittelen vises alltid lokalt, også når hendelsen har 🔒 (🔒 gjelder bare KI).
- **Etter fristen:** `økt.dato > oppgave.frist`. Uten frist får ingen økt dette merket.
- Har en økt begge merkene, vises begge (kollisjon først).
- To økter som overlapper hverandre, gir ikke merke.
- Merket regnes ut av en ren funksjon i `kjerne/` med data som inndata, og forsvinner av seg selv når økta flyttes, hendelsen flyttes eller slettes, eller fristen settes senere eller fjernes.
- Merket har ⚠ og tekst (farge er aldri eneste signal), og står i `warn` med `tag`-typografi. Tekstene legges ordrett i `kjerne/tekster.ts`.
- Avhukede økter og økter på fullførte oppgaver får ikke merke.
- *Endre tid* bruker det eksisterende skjemaet fra 6.2 (`Oktskjema`, `endreØktTid`).

**Beslutninger (Lena, 2026-12-01):**
- **1 → A: merkene gjelder alle økter i `økter`, også `kilde: "manuell"`.** Begrunnelse: gruppa betaler ikke for KI, så i praksis finnes bare manuelle økter. Merkene virker da uten KI, og 6.8 avhenger ikke lenger av 6.6.
- **2 → A: *Endre tid* på øktkortet åpner detaljen med skjemaet åpent på økta** (`?oppgave=<id>&endreOkt=<øktId>`). Ukjent eller avhuket `endreOkt` ignoreres stille, og detaljen åpnes som vanlig. Lagre og Avbryt lukker skjemaet og blir i detaljen.
- **Lengde: hele specen beholdes** (ca. 2 200 tokens), fordi merkene er én sammenhengende funksjon.

**Never:**
- Appen endrer, flytter eller sletter aldri en økt selv.
- Ingen *Foreslå ny tid* (6.9), ingen økter i Kalender (egen story), ingen nye felt, samlinger eller skjemaversjon.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Kollisjon | økt 16.11 09:00–11:00, «Legetime» 16.11 10:00–10:30 | «⚠ Kolliderer med Legetime» | N/A |
| Kant i kant | økt 09:00–10:00, hendelse 10:00–11:00 | ingen merke | N/A |
| Etter nattevakt | vakt 15.11 21:00–07:30, økt 16.11 06:00–07:00 | «⚠ Kolliderer med <vakt>» | N/A |
| Etter fristen | frist 19.11, økt 20.11 | «⚠ Etter fristen» | N/A |
| Fristdagen | frist 19.11, økt 19.11 | ingen merke | N/A |
| Uten frist | `frist: null`, økt når som helst | ingen «Etter fristen» | N/A |
| Begge | økt etter fristen som også kolliderer | begge merkene, kollisjon først | N/A |
| Økt mot økt | to økter samtidig | ingen merke | N/A |
| Avhuket | avhuket økt som kolliderer | ingen merke | N/A |
| Løst | hendelsen slettes eller økta flyttes | merket borte | N/A |

</frozen-after-approval>

## Code Map

- `kjerne/okter.ts:66-75` -- `intervall` og `overlapper` (halvåpne veggklokkeminutter, nattevakt + 1 døgn). Eksporteres og gjenbrukes; reglene for øktgrensene endres ikke.
- `kjerne/okt-liste.ts` -- `oppgavensØkter`, `øktelementer`, `Øktelement`. Mønster for ren kjernefunksjon med «nå» som parameter.
- `kjerne/hendelser.ts:69` -- `slutterNesteDag`.
- `kjerne/skjema.ts:59,72-79` -- `oppgave.frist` (dato eller `null`), `øktSkjema` (`dato`, `start`, `slutt`, `kilde`, `avhuket`).
- `kjerne/tekster.ts:232` -- `ØKTER` (har `endreTid`). Nye merketekster legges her og sjekkes ordrett mot EXPERIENCE.md i `tests/kjerne/tekster.test.ts` (se `UTENFOR_SEKSJONEN`).
- `components/oktkort.tsx` -- øktkortet i lista. Tittelen er en lenke som dekker hele kortet (`after:inset-0`); en knapp må ha `relative z-10` som ringen.
- `components/oppgavedetalj.tsx:237-350` -- `Oktliste`: rader med «…»-meny og `settSkjema(økt.id)` for *Endre tid*. Merket står under raden.
- `components/oppgaveliste.tsx` -- der `Oktkort` får sine props; dokumentet (hendelser) hentes fra butikken.
- `lib/store/index.ts:554` -- `endreØktTid`.
- `components/nymodus.ts` (`lesÅpent`), `app/page.tsx`, `components/detaljpanel.tsx` (`Detaljpanelet`) -- søkeparametrene og detaljen over Oppgaver. `endreOkt` leses her og sendes til `Oppgavedetalj` → `Oktliste` som økta skjemaet starter åpent på (beslutning 2). Kalender viser ikke økter ennå og trenger det ikke.
- `lib/ruter.ts` -- `medParameter` for lenken fra kortet.
- `tests/e2e/okter.spec.ts` -- mønster for økter i e2e (`page.clock`, fikstur).
- Mockup `docs/ux-designs/.../mockups/key-detalj.html:151-153` -- merket under økta i detaljen, kort med kant i `warn`.

## Tasks & Acceptance

**Execution:**
- [ ] `kjerne/okter.ts` -- eksporter `intervall` og `overlapper` uten å endre dem -- én regel for overlapp.
- [ ] `kjerne/okt-merker.ts` -- `øktmerker(økt, oppgave, hendelser): Øktmerke[]` (`{ type: "kollisjon", tittel }` / `{ type: "etter-frist" }`) etter reglene over -- ren regel, testbar uten UI.
- [ ] `tests/kjerne/okt-merker.test.ts` -- alle radene i matrisen.
- [ ] `kjerne/tekster.ts` + `tests/kjerne/tekster.test.ts` -- `øktmerkeTekst(merke)` med «⚠ Kolliderer med <tittel>» og «⚠ Etter fristen», ordrett mot EXPERIENCE.md.
- [ ] `components/oktmerke.tsx` -- merket (`session-warning`) med *Endre tid* som sekundærknapp, minst 44 px.
- [ ] `components/oktkort.tsx`, `components/oppgaveliste.tsx` -- merket på kortet, kant i `warn` når det har merke; *Endre tid* er en lenke over kortlenken til `?oppgave=<id>&endreOkt=<øktId>` (beslutning 2).
- [ ] `components/nymodus.ts`, `app/page.tsx`, `components/detaljpanel.tsx` -- les `endreOkt` og send den til detaljen.
- [ ] `components/oppgavedetalj.tsx` -- merket under økta i `Oktliste`; *Endre tid* åpner `Oktskjema` på raden, og fokus går tilbake som i 6.2. Med `endreOkt` starter skjemaet åpent på den økta.
- [ ] `tests/e2e/okt-merker.spec.ts` -- Flyt 4 med en manuell økt: tidligere frist gir «⚠ Etter fristen», *Endre tid* flytter økta og merket forsvinner; *Endre tid* fra kortet i lista åpner detaljen med skjemaet; ny hendelse gir kollisjon, sletting fjerner den; axe i lys og mørk modus.

**Acceptance Criteria:**
- Given en økt med merke, when lista eller detaljen vises, then står merket i `warn` med ⚠, tekst og *Endre tid*.
- Given merket, when studenten flytter økta med *Endre tid* utenom konflikten, then forsvinner merket uten at noe annet endres.
- Given `npm test`, `npm run lint`, `npm run typecheck` og `npm run test:e2e`, when de kjøres, then går de uten feil.

## Implementation Notes

## Spec Change Log

## Review Triage Log

## Design Notes

- **Regnet ut, ikke lagret (AD-1).** Merkene følger dataene, så de forsvinner av seg selv. Det dekker også godtak av et kolliderende forslag i 6.6 (FR-50) uten egen kode der.
- **Ingen merke på avhukede økter:** økta er gjort, og et varsel ville bare forstyrre.

## Verification

**Commands:**
- `npx vitest run tests/kjerne/okt-merker.test.ts tests/kjerne/tekster.test.ts` -- forventet: grønne
- `npx playwright test tests/e2e/okt-merker.spec.ts tests/e2e/okter.spec.ts` -- forventet: grønne
- `npm test`, `npm run lint`, `npm run typecheck`, `npm run test:e2e` -- forventet: ingen feil
