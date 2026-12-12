# Retro-tiltak #15: tekster i EXPERIENCE.md

## 2026-12-11 kl. 20:20 — Stine Olsen

### Oppgave
Retro-tiltak #15 fra Epic 5 (`epic-5-retro-item-15`), frist lørdag 12.12. Tekstene fra 5.7 og «Skriv inn et klokkeslett» skal inn i EXPERIENCE.md, og spørsmålet om «(+1 dag)» i hjelpeteksten for 🔒 skal avgjøres.

### Plan
- Gjort direkte på grenen `docs/5-7-retro-15` fra `main`, uten bmad-build, fordi det bare er dokumentasjon og tester.
- Beslutninger (Stine): «(+1 dag)» vises ikke i hjelpeteksten for 🔒. Hjelpenavnet «Hva vil du legge inn?» tas med.

### Resultat
- Commit `32f9348`:
  - EXPERIENCE.md: radene Velger, Hendelsesfelt, Hendelsesdetalj og Skjemafeil, og beslutningen om «(+1 dag)» under Personvernbryter.
  - `tests/kjerne/tekster.test.ts`: testen som krevde at «Skriv inn et klokkeslett» ikke sto i EXPERIENCE.md, er snudd. Nye tester sjekker at tekstene i `GJENTAKELSE` og feilene for sluttdatoen står ordrett.
  - Kommentarene i `kjerne/tekster.ts` er oppdatert. Ingen kode er endret.
  - `sprint-status.yaml`: tiltak 15 står som `in-progress` og venter på gjennomgang.
- Verifisert: `npm test` 1376/1376, lint og `tsc` uten feil. En mutasjonssjekk viste at de nye testene feiler når en tekst mangler.
- Lukket fire gamle punkter i `issues.md`: hjelpenavnet, «Skriv inn et klokkeslett», «(+1 dag)» og 5.7-tekstene.
- Pushet og PR #29 opprettet: https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/pull/29 (bør slås sammen etter PR #28)

### Åpne punkter
- Sabrina går gjennom #15 søndag 13.12. Sett `epic-5-retro-item-15` til `done` når den er godkjent.
- Si fra til gruppa at «(+1 dag)» er avgjort: det vises ikke i hjelpeteksten for 🔒.
