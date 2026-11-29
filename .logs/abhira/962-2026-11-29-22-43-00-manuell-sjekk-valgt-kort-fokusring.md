# Manuell sjekk av valgt kort og fokusring

## 2026-11-29 kl. 22:43 — Abhira

### Oppgave
Lukke det åpne punktet fra story 1.7: sjekke valgt kort og fokusringen på kortet manuelt i lys og mørk modus, siden det aldri var sjekket i nettleser (se [story-1-7](977-2026-11-28-23-13-06-story-1-7-se-og-redigere.md)).

### Plan
- `npm run dev` og PC-bredde fra 1024 px, så detaljen står ved siden av lista.
- Sjekk 1: valgt kort får kant i `accent-ink`, også sammen med varselkanten på et forfalt kort.
- Sjekk 2: Tab til kortet gir fokusring i `accent-ink` rundt kortet (`has-[a:focus-visible]`), og ringen har egen fokusring.
- Sjekk 3: det samme i mørk modus.

### Resultat
- Abhira sjekket i nettleseren: valgt kort og fokusring ser bra ut i lys og mørk modus. Ingen kodeendring.
- Punktet er lukket i `issues.md`.

### Åpne punkter
Ingen.
