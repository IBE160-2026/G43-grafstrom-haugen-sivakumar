# README-test i ren klone

## 2026-12-13 kl. 16:15 — Lena Grafstrøm

### Oppgave
Godkjenne og slå sammen PR #42 (Abhiras retting av den ustabile Esc-testen, `retries: 1` og råd i README). Deretter teste README: klone repoet til en ny mappe og følge «Kom i gang» og «Tester» steg for steg, og skrive ned alt som er uklart eller feiler.

### Plan
- Sjekke PR #42: den var allerede godkjent og slått sammen fra Lenas konto kl. 15:01 UTC (merge a53aad5), så det var ikke noe å gjøre.
- Ny klone av `main` på a53aad5 i en tom mappe i scratchpad, uten gamle `node_modules` eller `.env.local`. Node v26.7.0, npm 11.19.0, Windows 11.
- Følge README i rekkefølge: `npm install`, hoppe over `.env.local` (valgfri), `npm run dev`, stoppe serveren, `npm test`, `npm run lint`, `npm run typecheck`, `npx playwright install chromium` og `npm run test:e2e`.
- PC-en gikk på batteri (78 %). Mens e2e kjørte, ble den holdt våken med `SetThreadExecutionState`. Strøminnstillingene ble ikke endret.

### Resultat
- `npm install`: ok på 42 s, men med to advarsler (se åpne punkter).
- `npm run dev`: appen svarte med 200 på http://127.0.0.1:3000 («Oppgaver – dueNext»). Etter at oppgaven ble stoppet, lyttet serveren fortsatt på port 3000, og prosessen måtte drepes for hånd.
- `npm test`: 39 filer og 1388 av 1388 tester grønne (3,1 s).
- `npm run lint`: ingen funn. `npm run typecheck`: ingen feil.
- `npx playwright install chromium`: 3 s, fordi Chromium allerede lå på PC-en.
- `npm run test:e2e`: 947 grønne, 52 hoppet over, 0 røde og 0 flaky, på 8,8 min med 2 workers. Esc-testen fra PR #42 (`ny-oppgave.spec.ts:303`) var grønn på mobil og PC på første forsøk.
- Kommentar med resultatet og README-funnene lagt på PR #42: https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/pull/42#issuecomment-7674810011
- Lukket punktet i `issues.md` om å kjøre hele e2e-suiten og teste README fra en ren klone.
- README rettet for de fem punktene på grena `docs/readme-fra-ren-klone` (3c9fa6b), med samme tidsangivelse i kommentaren i `playwright.config.ts`: PR #43 (https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/pull/43).

### Åpne punkter
Ingen.

## 2026-12-13 kl. 16:23 — Lena Grafstrøm

### Oppgave
Lukke README-punktet etter at PR #43 og #44 ble slått sammen, og slette grenene.

### Plan
- Sjekke PR #43 og #44, oppdatere `main`, slette grenene lokalt og på GitHub, og lukke punktet i `issues.md`.

### Resultat
- PR #43 (README) og #44 (logg) ble slått sammen av Abhira kl. 15:19 UTC (566cfdc og c5d72bd). Ingen av dem har en formell godkjenning på GitHub. #44 har en kommentar fra Abhira om at README og hele testsuiten gikk bra i en ren klone på deres PC.
- Grenene `docs/readme-fra-ren-klone` og `logg/readme-test-13-12` er slettet både lokalt og på GitHub.
- README-punktet i `issues.md` er lukket.

### Åpne punkter
Ingen.
