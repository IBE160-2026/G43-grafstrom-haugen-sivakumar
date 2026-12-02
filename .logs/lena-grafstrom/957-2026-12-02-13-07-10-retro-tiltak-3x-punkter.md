# Retro-tiltak: lukke de åpne 3.x-punktene

## 2026-12-02 kl. 13:07 — Lena Grafstrøm

### Oppgave
Gjøre tiltak 13 fra retrospektivet for Epic 3 (tiltak 3 i `docs/stories/epic-3-retro-2026-12-01.md`): lukke eller begrunne de åpne 3.x-punktene i `deferred-work.md`. Lena valgte å rette de tre små punktene og begrunne tekstsjekken:
- lenke fra feilsiden
- steg 2 fra erklæringen
- teksten om hvor data slettes, fra forrige økt

Kontrasten måtte også lukkes, og den ble avgjort ut fra måling.

### Plan
- Gjøre endringene direkte, med e2e-test for hver, og kjøre hele pakken, fordi `AppTilstand` brukes av alle sidene.
- Måle kontrasten i stedet for å gjette: regne ut tokenene mot gløden, og måle i nettleseren hvor lenken faktisk står.

### Resultat
- **Feilsiden:**
  - `components/feilside.tsx` har `PersonvernLenke` nederst, som `EXPERIENCE.md:52` krever («synlig på alle skjermer»).
  - `components/app-tilstand.tsx` viser erklæringen i rammen også når dataene ikke kan leses. Rammen bruker ikke dokumentet, og lageret endres ikke.
  - Den gamle testen som bekreftet at lenken manglet, er snudd. Det er lagt til en ny test i `tests/e2e/lagring.spec.ts`.
- **Steg 2:**
  - Med lagret fornavn går `omdirigering` til `/oppstart?steg=2`.
  - Unntak: rett etter import (`visning.importert`), der steg 1 viser at importen gikk bra.
  - Uten fornavn (Hopp over) går den fortsatt til steg 1.
  - Testet i `tests/e2e/oppstart.spec.ts`.
- **Sletting:** «Hva appen lagrer» i erklæringen sier nå: «Du kan slette alt appen har lagret, med *Slett alle data* i Innstillinger → Personvern og data. Der kan du også eksportere dataene først.» Setningen er lagt til i listen over påkrevde fraser i testen.
- **Kontrast:**
  - Lenken står nederst, minst 699 px ned også på tomme sider, mens gløden er borte etter 238 px. Bakgrunnen er altså `surface-base`, og kontrasten er 4,51 i lys modus og 6,96 i mørk.
  - Den nye testen sjekker både plassering og kontrast i begge moduser på mobil.
  - Lys modus har bare 0,01 margin. Inne i gløden ville `text-muted` gitt 2,9–3,9.
- **Tekstsjekken** er lukket med begrunnelse i `deferred-work.md`. Testen fanger at eksisterende tekster glir fra `EXPERIENCE.md`. Sjekken den andre veien gir falske treff, og kostnaden står ikke i forhold til nytten før fristen.
- **Testresultater:**
  - Typesjekk og lint var uten feil.
  - Vitest: 1152/1152.
  - Full e2e var grønn utenom `okt-merker.spec.ts:142` og `okter.spec.ts:432` på PC. Begge besto 3/3 når de ble kjørt alene, så de feiler bare under full last.
- Tiltak 13 er satt til `done`, og alle fem punktene er merket i `deferred-work.md`. Lenas retro-tiltak er dermed ferdige.
- Commit `7fa83df`.
- Punktet fra forrige økt om at erklæringen ikke sa hvor data slettes, er lukket.

### Åpne punkter
- Abhira bør gå gjennom `7fa83df`. Omdirigeringen i `AppTilstand` er endret (steg 2, unntak ved import og erklæringen ved feildata), og ny tekst er lagt til i personvernerklæringen.
- `okt-merker.spec.ts:142` («PC med detaljen åpen: Endre tid …») feiler også av og til under full last, i tillegg til den kjente tastaturtesten i `okter.spec.ts`.
- `last_updated` i `sprint-status.yaml` ble satt til 07:05, men klokka var 13:07. Det er bare kosmetisk.
