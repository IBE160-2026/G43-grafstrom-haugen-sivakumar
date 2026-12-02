# Gjennomgang av del 3 i testmanuset

## 2026-12-02 kl. 16:53 — Lena Grafstrøm

### Oppgave
Gå gjennom del 3 i `docs/brukertest/testmanus-4-9.md`, som er planleggingsdelen fra 6.7. Stine la den til 2026-12-02, og den kjøres i samme økt som 4.9, som Lena har ansvaret for. Målet var å finne hull før testdagen.

### Plan
- Lese manuset, `docs/brukertest/lag-testdata-6-7.mjs`, testen `tests/kjerne/brukertest-testdata.test.ts` og skjemaet `T1.md`.
- Regne ut datoene i testdataene for alle tre testdagene.
- Sjekke i koden at det ikke utløser KI-kall eller fjerner forslagene når en hendelse legges inn.

### Resultat
- **Hull:** Tester dere lørdag 12.12, havner forslag 2 på mandag 14.12 kl. 10–12, midt i vakten (10–16). Testen sjekker bare 10.12. Manuset (linje 39) sier at ingen forslag kolliderer, men det gjelder bare 10. og 11.12.
- **Mindre ting:**
  - Forelesningen havner på lørdag eller søndag når det testes 10. eller 11.12.
  - Skjemaet mangler felt for om testbrukeren fant forslagene, og om hen lette etter økta etterpå.
  - 5.7 har gitt hendelsesskjemaet et nytt felt, *Gjenta*.
- **Dette stemmer:**
  - Importen går til steg 1 med «Importen er fullført.», også etter endringen i `6dfed33`.
  - `opprettHendelse` utløser ingen KI-kall og fjerner ikke forslagene.
  - ✦-prikken og de tre forslagene vises med KI på.
- Lena sendte en kort beskjed til Stine med forslag til retting: forslag 2 flyttes til 17:00–19:00, og testen sjekker 10., 11. og 12.12. De to mindre tingene var med som valgfrie.

### Åpne punkter
- Stine retter kollisjonen i testdataene for testdag 12.12, eller gruppa unngår å teste den dagen. Venter på svar.
