# Retro-tiltak: felles bekreftelsesdialog

## 2026-12-02 kl. 06:03 — Lena Grafstrøm

### Oppgave
Gjøre tiltak 7 fra retrospektivet for Epic 2 (`docs/stories/epic-2-retro-2026-12-01.md:124`), som Lena eier. Tiltaket var å bruke `Slettedialog` (`components/bekreftelsesdialog.tsx`) i stedet for dialog-kopiene i `innstillinger.tsx`, `filterlinje.tsx` og `oppgaveskjema.tsx` der det passer, eller begrunne hvorfor ikke. Først ble knappestil-endringen fra forrige økt pushet (`26f6866`).

### Plan
- Vurdere de tre dialogene hver for seg:
  - prosjektdialogen og forkast-dialogen passer
  - filterarket er et ark med valg og passer ikke
- Gjøre `tekst` valgfri i `Slettedialog`, fordi «Forkaste endringene?» ikke har brødtekst.
- Gjøre endringen direkte og kjøre hele e2e-pakken, fordi `Slettedialog` brukes mange steder.

### Resultat
- `components/bekreftelsesdialog.tsx`: `tekst` er valgfri. Uten tekst har dialogen ingen `<p>` og ingen `aria-describedby`. Kommentaren er oppdatert.
- `components/innstillinger.tsx` (`Prosjekter`):
  - Bruker `Slettedialog`.
  - Fokus etter sletting fungerer som før: dialogen gir fokus til søppelbøtta, og effekten flytter det til naboraden eller lista.
- `components/oppgaveskjema.tsx` (`Skjemaramme`):
  - Bruker `Slettedialog` med `bekreft="Forkast"`, styrt av en ny `spør`-tilstand i stedet for en ref.
  - Esc-sjekken ser nå etter `closest("dialog")`.
- Begge dialogene har fått fokusfellen fra `Slettedialog` (Tab går rundt mellom knappene). Det er en liten endring i oppførselen.
- `components/filterlinje.tsx`: filterarket beholder sin egen `<dialog>`. Bare *Ferdig* bruker nå `SEKUNDÆR`.
- Testresultater:
  - Typesjekk og lint var uten feil.
  - Vitest: 1152/1152.
  - E2e: 842 grønne og 46 hoppet over. Hele pakken ble kjørt i to omganger.
- Tiltaket er satt til `done` i `sprint-status.yaml`. 2.7-punktet i `deferred-work.md` er nå løst både for knappestilene og for dialogen.
- Commit `a7da4f1`.

### Åpne punkter
- Abhira bør gå gjennom endringen (`a7da4f1`). Det er en ny oppførsel i to dialoger (fokusfelle) og en endring i `Skjemaramme`, som alle skjemaene bruker.
