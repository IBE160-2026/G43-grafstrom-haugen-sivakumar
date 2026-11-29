# Story 3.5: 🔒 på oppgaver og KI-påminnelser

## 2026-11-29 kl. 15:24 — Lena Grafstrøm

### Oppgave
Bygge story 3.5 (spor B) med `bmad-build`: bryteren «🔒 Ikke send til KI» i oppgaveskjemaet og KI-påminnelsen under oppgaveteksten og under skrivefeltet på PC når KI er på.

### Plan
- Spec: [spec-3-5-las-pa-oppgaver-og-ki-paminnelser.md](../../docs/stories/spec-3-5-las-pa-oppgaver-og-ki-paminnelser.md), godkjent av Lena uten åpne spørsmål. Valg: bryteren vises også når KI er av, så oppgaven kan låses før KI slås på.
- Bygget direkte i hovedsesjonen, deretter tre gjennomgangsagenter (Blind Hunter, Edge Case Hunter, Verification Gap).

### Resultat
- Commit `bdddd62`: `skjultForKi` i `Utkast` og i `TOMT_UTKAST`/`likeUtkast`/`utkastFra`/`nyOppgave`/`endretOppgave` (`kjerne/oppgave.ts`); `useKiPåminnelse` (`components/ki-paminnelse.tsx`, bare via `kiErPå`); `Bryter` fra 3.4 nederst i skjemaet og påminnelsen under oppgavefeltet (`components/oppgaveskjema.tsx`); påminnelsen under skrivefeltet på PC i `text-on-glow` (`components/oppgaver.tsx`); ny `tests/e2e/las-og-paminnelser.spec.ts`.
- Gjennomgang: 11 funn, 5 rettet (viktigst: panelet «Ny oppgave» hadde fått påminnelsen fra skrivefeltet som beskrivelse, også med 🔒 på og på mobil), 6 avvist med begrunnelse i specens Review Triage Log. Ingenting utsatt. Panel-testen feiler med feilen (sjekket).
- Verifisert: Vitest 587/587, lint, typecheck, build, Playwright 445 bestått / 29 hoppet over / 0 feilet.
- Sprint-status: `3-5-på-oppgaver-og-ki-påminnelser: review`.

### Åpne punkter
- Abhira går gjennom story 3.5 før den settes til `done`.
