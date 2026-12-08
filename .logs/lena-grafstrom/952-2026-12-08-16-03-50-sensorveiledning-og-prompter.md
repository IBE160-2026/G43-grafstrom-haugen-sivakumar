# Sensorveiledning og prompter

## 2026-12-08 kl. 16:03 — Lena Grafstrøm

### Oppgave
Se over prosjektet mot sensorveiledningen for del 1 (sju kriterier, 70 %): hva mangler, og hvor ligger vi. Deretter lagre Lenas prompts i `docs/prompts/lena.md`, som Abhira og Sabrina har gjort.

### Plan
- Lest sensorveiledningen (PDF utenfor repoet, ikke lagt inn) og Abhiras tidligere gjennomgang i [943-…-sensorveiledning](../abhira/943-2026-12-03-11-13-10-sensorveiledning.md).
- Sjekket `main` (`0b709c2`): rotmappa, `docs/prompts/`, hemmeligheter i historikken, commits per person og dag, pull requests og issues på GitHub, README og `prosess-og-ki-bruk.md`. Kjørt `npm test`, `npm run lint` og `npm run typecheck`.
- Promptene hentet fra `~/.claude/history.jsonl` (299 meldinger for prosjektet) med et skript i scratchpad, filtrert etter de samme reglene som i `abhira.md`, og lest gjennom.

### Resultat
- Vitest 1325/1325 grønne, lint og typesjekk uten feil. Ingen hemmeligheter eller `.env`-filer i repoet.
- Anslag per kriterium: 1 B, 2 B, 3 A, 4 A–B, 5 B, 6 A, 7 B. Vektet omtrent 4,3, altså B; A krever 4,5.
- Det som mangler, i prioritert rekkefølge: prompts fra Lena og Stine; godkjenninger på pull requests (PR #4 og #6–#10 har 0); retroer for epic 4 og 6 med lenker; OpenRouter som bevis på at KI virker; resultatene fra brukertesten; sletting av gamle remote-branches; hel e2e og README fra en ren klone på siste commit.
- `docs/prompts/lena.md`: 128 av 299 prompts, 27.11–8.12, ordnet etter dato, med forklaring av hva som er med og utelatt. Lenket fra `docs/prosess-og-ki-bruk.md`. Ikke committet ennå, ligger på grenen `docs/prompter-lena`.

### Åpne punkter
- Stine lagrer sine prompts i `docs/prompts/`.
- Pull requests bør godkjennes av en annen i gruppa på GitHub før de slås sammen, så sensor ser spor av gjennomgang.
- Slett remote-branches som er slått sammen, før 15.12.
- Kjør hele e2e-suiten og test README fra en ren klone på siste commit før 15.12.
