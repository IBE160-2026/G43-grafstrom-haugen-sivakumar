# Retro-tiltak: merke 3.x-punkter i deferred-work

## 2026-12-02 kl. 06:05 — Lena Grafstrøm

### Oppgave
Pushe endringen med bekreftelsesdialogen og ta neste retro-tiltak. Det ble tiltak 12 fra retrospektivet for Epic 3 (tiltak 2 i `docs/stories/epic-3-retro-2026-12-01.md:121`): merke tre punkter som løst i `deferred-work.md`, med kilde.

### Plan
- Sjekke hvert punkt i koden og testene før det merkes, i stedet for å stole på retroen.
- Merke punktet i `evidence`-linja, slik det er gjort for andre løste punkter.

### Resultat
- Pushet til `origin/main` (`ba55c27`).
- **3.7 «KI-kall i gang ved import»:** Løst.
  - `importert` setter `ventendeKall` til `null` (`kjerne/import.ts:19`, testet i `tests/kjerne/import.test.ts`).
  - `mottaKiSvar` forkaster svar når id-en ikke stemmer (`kjerne/ki-trigger.ts:135`, testet i `tests/kjerne/ki-trigger.test.ts`).
- **3.2 «omdirigering»:** Løst. Unntaket står i `components/app-tilstand.tsx:20`, testet i `tests/e2e/oppstart.spec.ts`.
- **3.2 «hint om å slå av KI»:** Delvis løst.
  - Erklæringen sier hvor KI slås av, og *Personvern og data* står over lenken i sidemenyen.
  - Erklæringen sier ikke hvor data slettes. Retroen så ut til å regne punktet som helt løst.
- Tiltaket er satt til `done` i `sprint-status.yaml`. Commit `802885f`.

### Åpne punkter
- Personvernerklæringen sier ikke hvor data slettes (*Slett alle data* i Innstillinger → Personvern og data). Retting krever ny tekst i `app/personvernerklaering/page.tsx` og kanskje i `EXPERIENCE.md`, eller en begrunnelse for å la det være. Kan tas sammen med tiltak 13.
