# Retro-tiltak: felles knappestiler

## 2026-12-02 kl. 05:48 — Lena Grafstrøm

### Oppgave
Gjøre tiltak 2 fra retrospektivet for Epic 1 (`docs/stories/epic-1-retro-2026-12-01.md:130`), som Lena eier: flytte de felles knappestilene (PRIMÆR/SEKUNDÆR/FARE) til én modul og bruke den i `feilside.tsx` og `innstillinger.tsx`.

### Plan
- Ny modul `components/knappestil.ts`, etter mønsteret i `components/skjemastil.ts`.
- Fjerne kopiene og la alle komponentene importere fra modulen.
- Sjekke med typesjekk, lint, Vitest og e2e for de berørte skjermene. Endringen er mekanisk og klassene er uendret, så den ble gjort direkte uten `bmad-build`.

### Resultat
- `components/knappestil.ts` har `KNAPP`, `PRIMÆR`, `SEKUNDÆR`, `FARE`, `PRIMÆR_LITEN` og `SEKUNDÆR_LITEN`.
  - `KNAPP` eksporteres også, fordi `oppstart.tsx` bruker den alene til en tekstknapp.
- Kopiene i `oppgaveskjema.tsx`, `feilside.tsx`, `innstillinger.tsx` og `oppstart.tsx` er fjernet. `oppstart.tsx` var en fjerde kopi som retroen ikke nevnte.
- De ti komponentene som importerte stilene fra `oppgaveskjema.tsx`, importerer nå fra `knappestil.ts`.
- Testresultater:
  - Typesjekk og lint var uten feil.
  - Vitest: 1152/1152.
  - E2e for innstillinger, oppstart, lagring, slett-alle-data, eksport-import og tema: 189/189.
- Tiltaket er satt til `done` i `docs/stories/sprint-status.yaml`. Punktet fra 2.7 i `docs/stories/deferred-work.md` er merket løst for knappestilene. Dialogdelen gjenstår (tiltak 7).
- Commit `64c716c`.

### Åpne punkter
Ingen nye. Tiltak 7 fra retrospektivet for Epic 2 (felles bekreftelsesdialog) står fortsatt åpent i `sprint-status.yaml` med Lena som eier.
