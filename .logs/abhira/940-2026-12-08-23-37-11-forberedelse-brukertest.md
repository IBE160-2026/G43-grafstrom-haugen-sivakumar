# Forberedelse til brukertesten

## 2026-12-08 kl. 23:37 — Abhira Sivakumar

### Oppgave
Gjøre klar PC-en til brukertestene 4.9 og 6.7: sjekke ut commit `7fc7cd7`, installere avhengighetene, sjekke at ingen API-nøkkel er i bruk, og se at appen starter. Abhira spurte også om testen kan flyttes fra 10.12 til 9.12.

### Plan
- Fulgte «Før testen» i `docs/brukertest/testmanus-4-9.md`.
- Dato for testdataene: se `docs/brukertest/lag-testdata-6-7.mjs`.

### Resultat
- Hverken `.env.local`, `.env` eller miljøet har `ANTHROPIC_API_KEY` eller `KI_MOCK`, så ingenting måtte kommenteres ut. Appen viser regelbaserte forslag.
- `npm install` feilet med `ECONNRESET` på det første nettverket: `registry.npmjs.org` ble blokkert, mens `github.com` svarte. Det virket på mobilnett. npm holdt tilbake installasjonsskriptene for `fsevents` og `unrs-resolver`, som ikke trengs for å kjøre appen.
- På `7fc7cd7`: `tests/kjerne/brukertest-testdata.test.ts` er grønn (15/15). `npm run dev` startet på http://127.0.0.1:3000. Abhira sjekket appen i nettleseren og sa at den virker. Deretter ble serveren stoppet, og arbeidskopien satt tilbake til `main`.
- Det går an å flytte testen til 9.12. Testdataene lages da med `node docs/brukertest/lag-testdata-6-7.mjs 2026-12-09`. Abhira sier fra til gruppa selv. Datoen står i `docs/epics.md:279`, i `testmanus-4-9.md` (linje 42 og 51) og i kommentaren til 4.9 i `sprint-status.yaml`.

### Åpne punkter
- Si fra til gruppa om testen flyttes til 9.12. Rett i så fall datoene i `epics.md`, `testmanus-4-9.md` og `sprint-status.yaml`.
- Kan ikke alle fem testbrukerne samme dag, kan testene deles på 9. og 10.12. Lag da testdataene på nytt hver testdag med den dagens dato.
- npm-registeret er blokkert på det vanlige nettverket. Bruk mobilnett hvis noe må installeres på testdagen.
