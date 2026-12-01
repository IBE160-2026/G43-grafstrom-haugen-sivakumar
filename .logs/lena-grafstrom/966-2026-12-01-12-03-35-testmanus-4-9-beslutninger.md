# Testmanus 4.9: beslutninger

## 2026-12-01 kl. 12:03 — Lena Grafstrøm

### Oppgave
Se over Abhiras forslag i testmanuset for brukertest 4.9 (commit c0bdeeb), godta dem og rydde manuset, slik at testlederne leser et rent manus.

### Plan
- Gikk gjennom diffen i c0bdeeb med Lena.
- Godtok forslagene: én person per testbruker, PC for alle fem, ingen API-nøkkel under testen, fast frist (fredag 18. desember), del 2 med etikett eller prioritet (uten sammendrag), og spørsmål 3 om «forslagene appen ga».
- Fjernet overstrekninger og forslagsmerknader, og samlet det som er avklart, i «Må avklares».

### Resultat
- `docs/brukertest/testmanus-4-9.md` ryddet. Feltet «Dato, enhet» i skjemaet heter nå «Dato», fordi alle tester på PC. Commit 58af549 (lokalt, ikke pushet).
- Det eneste som gjenstår å avklare, er hvilken commit som testes.
- Lukket punktene i issues.md om sammendraget i manuset og om roller, PC eller mobil og rekruttering.

### Åpne punkter
- Avtal i gruppa hvilken commit som testes i 4.9, før 10.12.
- Si fra til gruppa: før testen må `ANTHROPIC_API_KEY` kommenteres ut i `.env.local`, og `KI_MOCK=1` må ikke være satt.
