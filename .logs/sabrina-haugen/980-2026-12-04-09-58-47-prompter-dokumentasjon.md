# Prompter i docs/prompts/sabrina.md

## 2026-12-04 kl. 09:58 — Sabrina Haugen

### Oppgave
Sjekke git og GitHub, status for 5.7, 6.7 og 6.9, åpne issues og hva som er Sabrinas ansvar. Deretter dokumentere Sabrinas Claude Code-prompter i `docs/prompts/sabrina.md` uten personopplysninger eller hemmeligheter. Lenke til dem fra `docs/prosess-og-ki-bruk.md`, beskrive at gruppa nå bruker pull requests, og rydde `issues.md`. Arbeidet går på en egen branch med pull request mot `main`, og Sabrina merger ikke selv.

### Plan
- `git fetch` og `git pull --ff-only`: 24 nye commits, ingen konflikter. `product-brief.md` er ikke rørt.
- **Status:**
  - 5.7 står på `review` og venter på Sabrinas gjennomgang 2.
  - 6.7 står på `in-progress`. Testene er 10.–12.12.
  - 6.9 er `done`, godkjent av Stine 2026-12-03.
  - Ingen GitHub-issues.
- **Promptene:**
  - Kilden er prompthistorikken til Claude Code (`~/.claude/history.jsonl`, bare feltet med promptteksten for dette prosjektet), lest med et skript i scratchpad. Skriptet er ikke i repoet.
  - Svar og transkripter er ikke med.
  - Skriptet renser automatisk e-post, nøkler og tokens, hjemmestier og telefonnumre. Alle promptene er også lest manuelt.
  - Promptene er gruppert etter dato. Gruppering etter økt ga feil plassering.
- Utkastet og diffen ble vist til Sabrina før noe ble skrevet i repoet.

### Resultat
- **Branch:** `docs/prompter-sabrina` med en pull request mot `main`.
- **Ny fil `docs/prompts/sabrina.md`:**
  - promptene ordrett fra 29.10.2026 til i dag;
  - lenker til sesjonsloggene for hver dag;
  - ingen treff ved automatisk rensing.
- **`docs/prosess-og-ki-bruk.md`:**
  - Arbeidsflyten sier nå at gruppa har brukt branch og pull request mot `main` fra 4.12.2026.
  - Ny lenke til promptene under «Sporbar KI-bruk».
- **`issues.md`:** sju punkter lukket.
  - `.env.local` og 4.3 med ekte nøkkel: Abhira tok over, og begge er `done`.
  - FR-43: godtatt avvik #26.
  - 6.9: godkjent.
  - Rebasen av 5.7/6.9.
  - Stines rettinger i 5.7.
  - 4.3-akseptkriteriet.
  - To nye punkter, se under.

### Åpne punkter
- 5.7: gjennomgang 2 av Stines rettinger (`9502c1f`), deretter godkjenning.
- Svar Abhira om OpenRouter som proof-of-concept. Hun foreslår at Sabrina tar det, siden det er KI-sporet.
- Pull requesten må gjennomgås og merges av gruppa.
