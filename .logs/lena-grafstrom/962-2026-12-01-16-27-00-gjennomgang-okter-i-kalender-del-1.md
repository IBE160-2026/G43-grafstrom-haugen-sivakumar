# Gjennomgang: økter i Kalender, del 1 (rutenettet)

## 2026-12-01 kl. 16:27 — Lena Grafstrøm

### Oppgave
Gå gjennom Abhiras «økter i Kalender, del 1» (commit dd20632, [spec-okter-i-kalender-rutenett.md](../../docs/stories/spec-okter-i-kalender-rutenett.md)) med `bmad-walkthrough`. Lena ba meg sjekke oppførselen i nettleseren selv.

### Plan
- `bmad-walkthrough`: orientering, gjennomgang etter tema, risikopunkter, testing og beslutning.
- Sjekket i nettleseren med et midlertidig Playwright-skript (PC 1280 px og Pixel 7), med økter 8.–17.12 og «i dag» satt til 9.12. Skriptet er slettet.

### Resultat
- **Godkjent av Lena**, commit 3c986e4: godkjenningen står i kommentaren på `6-1` i `sprint-status.yaml`.
- **Sett i nettleseren, i orden:**
  - Hendelser og økter flettes etter start, og n/N er riktig.
  - Forfalt økt vises rød på PC og som rød hul ring på mobil.
  - Den hule ringen er lett å skille fra de fylte prikkene på mobil.
  - Avhuket økt i dag får strek over, og den i går forsvinner.
  - Etikettfilteret gjelder øktene.
  - Skjermleserteksten stemmer, for eksempel «Onsdag 16. desember, 1 oppgave, 3 økter, 1 hendelse».
- **Ikke sjekket i nettleseren:** fristfilteret (dekket av en enhetstest).
- **To punkter til Abhira**, lagt i `docs/stories/deferred-work.md`:
  - På PC kan en frist havne bak «+n til», fordi hendelser og økter står først og bare 3 titler vises.
  - Økttitlene på PC kuttes før oppgavenavnet («09:00 Økt 1/…»).

### Åpne punkter
- Si fra til Abhira at del 1 er godkjent, og pek på de to punktene i `deferred-work.md`.
- Gå gjennom del 2 (dagslista, commit 56a5f14, `spec-okter-i-kalender-dagsliste.md`).
