# Brukertest: Abhira tester alle fem

## 2026-12-08 kl. 15:38 — Lena Grafstrøm

### Oppgave
Prøvekjøre brukertesten med gruppa, vurdere om resten og OpenRouter rekkes før innlevering 15.12, og endre fordelingen: Abhira kjører alle fem testene 10.12 og fyller ut og teller opp 11.–12.12.

### Plan
- Prøvekjøring: `npm run dev`, testdata for del 3 laget med `node docs/brukertest/lag-testdata-6-7.mjs 2026-12-08`, appen åpnet i et inkognitovindu i Chrome, serveren stoppet etterpå.
- Vurdering av tidsplanen og OpenRouter ut fra `docs/epics.md` (tidsplanen), `sprint-status.yaml` og Abhiras logg [944-…-openrouter-proof-of-concept](../abhira/944-2026-12-02-18-34-44-openrouter-proof-of-concept.md).
- Oppdatere fordelingen der den står.

### Resultat
- Vurderingen: resten rekkes. OpenRouter rekkes også hvis det er lite, av som standard, bygges på egen gren etter 10.12 og er godkjent senest 12.12 (regelen om ingen nye funksjoner 13.–15.12). Forbehold: personverntekstene i `kjerne/tekster.ts` nevner Anthropic, gratismodeller kan trene på dataene (bare fiktive data, avvik i `prd-avvik.md`), og ugyldig JSON må falle tilbake til reserveløsningen. Anbefalt eier: Sabrina, med Stine som gjennomgår. Gruppa har ikke avgjort ennå.
- Endret, ikke committet:
  - `docs/brukertest/testmanus-4-9.md`: «Roller» sier nå at Abhira tester alle fem og er testleder og notatskriver, at testen kjøres på Abhiras PC, og at Abhira fyller ut og teller opp 11.–12.12. «Samme versjon», «Etter alle fem» og «Avklart» er oppdatert.
  - `docs/brukertest/resultater/T1.md`–`T5.md`: *Testleder* er fylt ut med Abhira.
  - `docs/stories/sprint-status.yaml`: kommentaren på 4.9 viser den nye fordelingen.
  - `docs/epics.md`: ny linje «Endring 2026-12-08» under fordelingen.
- Gruppa vil sette opp OpenRouter med de fire betingelsene. Anbefalt: bygges nå på grenen `feat/openrouter` (Sabrina 9.–10.12, Stine går gjennom 11.12) og slås sammen med `main` først etter brukertesten, senest 12.12. Grunnen er at samtykkespørsmålene og personvernet i testen bygger på Anthropic og reserveløsningen.
- Gruppa har valgt commit `7fc7cd7` for brukertest 4.9 (hele e2e-suiten er grønn der). Sjekket: `4dd5a99` (testdataene) og `55b7073` er med, og etter `7fc7cd7` er bare dokumentasjon og logger endret. Ført inn i testmanuset («Samme versjon» med `git checkout 7fc7cd7`, «Avklart»), i *Commit som ble testet* i T1–T5 og i kommentaren på 4.9 i `sprint-status.yaml`. Punktet om commit er lukket i `issues.md`.

### Åpne punkter
- OpenRouter: Sabrina skriver spec og bygger på `feat/openrouter`, Stine går gjennom; godkjent senest 12.12.
- Testdataene for del 3 er laget med 2026-12-10 på Lenas PC (forslag 11.12 14–16, 12.12 17–19, 14.12 17–19; forelesning 11.12; `brukertest-testdata.test.ts` 15/15 grønne). Fila er utelatt fra Git, så Abhira må lage den på sin PC med `node docs/brukertest/lag-testdata-6-7.mjs 2026-12-10`.
