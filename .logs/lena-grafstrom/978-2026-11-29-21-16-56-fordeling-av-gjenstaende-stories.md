# Fordeling av gjenstående stories

## 2026-11-29 kl. 21:16 — Lena Grafstrøm

### Oppgave
Fordele alt som var igjen mellom alle fire, siden spor A og B var ferdige mens C og D hadde mest igjen. Fordelingen skal lagres og pushes, slik at de andre kan spørre agenten «hva skal jeg gjøre» og få sin egen del.

### Plan
- Gikk gjennom åpne punkter, `sprint-status.yaml` og avhengighetene i `docs/epics.md`.
- Foreslo en ny fordeling etter avhengighetene, og Lena godtok den.
- Sjekket at Abhira allerede hadde tatt 2.6 og 6.1–6.3 (commit 439b121). Det stemte med forslaget.

### Resultat
Commit 1d7634d:
- `docs/epics.md`: ny tabell «Ny fordeling 2026-11-29» under Arbeidsdeling og tidsplan.
  - Sabrina: 4.5, 4.6, 6.5, 6.6, 6.9
  - Abhira: 4.7, 2.6, 6.1–6.3
  - Stine: 5.3–5.5, 5.7, ansvar for brukertest 6.7, og gjennomgang av 4.3
  - Lena: 4.10, 4.8, 5.6, 6.8, ansvar for brukertest 4.9, og gjennomgang av 2.5
- `docs/stories/sprint-status.yaml`: kommentar med eier og hva storyen venter på, på 17 stories.
- `AGENTS.md`: ny seksjon «Hva skal jeg gjøre» som sier hvor agenten finner fordelingen.
- Lukket det utdaterte punktet om gjennomgang av 3.7. Abhira godkjente den 29.11.

### Åpne punkter
- Gå gjennom Stines story 2.5 (filtrere og sortere).
- Ta 4.10 nå. Ta 4.8 når 4.3 er godkjent (krever `ANTHROPIC_API_KEY` i `.env.local`), 5.6 når 5.4 er ferdig, og 6.8 (Bør) når 6.6 er ferdig.
- Ansvar for brukertest 4.9 (venter på 4.7).
