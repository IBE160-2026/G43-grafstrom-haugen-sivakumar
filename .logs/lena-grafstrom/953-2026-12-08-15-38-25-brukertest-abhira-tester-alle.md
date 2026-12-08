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

### Åpne punkter
- Gruppa avgjør om OpenRouter blir et proof-of-concept, og hvem som eier det.
- Testdataene for del 3 må lages på nytt med datoen 2026-12-10 før testen (fila fra prøvekjøringen har 2026-12-08).
