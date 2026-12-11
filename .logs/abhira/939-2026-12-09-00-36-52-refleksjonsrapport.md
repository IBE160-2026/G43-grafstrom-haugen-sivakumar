# Refleksjonsrapport

## 2026-12-09 kl. 00:36 — Abhira Sivakumar

### Oppgave
Abhira ba om et utkast til refleksjonsrapporten med malen fra Canvas (`~/Downloads/reflection-report-template.md`) som utgangspunkt, med nyttige filer fra repoet. Product brief og PRD skulle være med, og refleksjonsspørsmålene i tilbakemeldingen på PRD-en skulle besvares der de passer.

### Plan
- Les malen, `docs/prosess-og-ki-bruk.md`, README, product brief, PRD, tilbakemeldingene fra faglærer, `.memlog.md` for PRD og UX, `prd-avvik.md`, KI-testsettet, retrospektivene og git-historikken.
- Fyll ut malen med fakta og lenker. Marker refleksjon som gruppa må skrive eller bekrefte selv med ✏️, og la 7.4 (individuell) stå med stikkord om rollen til hver.

### Resultat
- `docs/refleksjonsrapport.md` er laget (ca. 3800 ord uten ✏️-merknadene), ikke committet. Den følger malens seksjoner 1–8.
- Product brief og PRD er beskrevet i 2.4 med tilbakemeldingene (6.10 og 12.11) og hva gruppa endret: testbare kriterier, ingen innlogging, reserveløsning, leveranseskiver med kuttrekkefølge og NFR-12.
- Refleksjonsspørsmålene fra `tilbakemelding-prd.md` er besvart som utkast i 2.4, ut fra `.memlog.md` i PRD- og UX-mappa: FR-58 var gruppas valg i UX-arbeidet, KI viste konsekvensene, og DPIA-forbeholdet ble flyttet til NFR-11. Utvidelsen kom fra brukerreisene gruppa fortalte (Ida og Sara), og testbarheten ble først vurdert etter faglærers tilbakemelding.
- Stikkordene om roller i 7.4 er kontrollert mot retrospektivene og `sprint-status.yaml`.
- Avsnittet om samarbeidet i Teams i 2.2 er skrevet ut fra Abhiras beskrivelse: felles beslutninger på delt skjerm i planleggingen, møter omtrent annenhver uke, og konflikter med pull og push da implementasjonen ble delt opp.
- Lagt inn i svaret på refleksjonsspørsmål 2 (2.4): gruppas tanke om at studenter med deltidsjobb må tenke over hvordan uka legges opp.
- Word-versjon for deling i Teams: `~/Downloads/Refleksjonsrapport G43 (utkast).docx`. npm var blokkert og `textutil` mistet lenkene, så fila er bygget med et Python-skript (standardbiblioteket) fra markdown-fila. 45 lenker er gjort om til fulle GitHub-lenker mot `main`, og alle 26 unike mål finnes der. XML-en er kontrollert, og første side er sjekket i forhåndsvisning. Repoet er offentlig, så rapporten deles i Teams og ikke på GitHub.

### Åpne punkter
- Word-fila er et øyeblikksbilde: endringer gjøres videre i Teams-dokumentet, ikke i `docs/refleksjonsrapport.md`, så de to ikke glir fra hverandre.
- Gruppa fyller ut ✏️-avsnittene (blant annet 4.3, 4.4, 5.1, 5.3, 5.4, 7.1, 7.2), bekrefter svarene på refleksjonsspørsmålene i 2.4, og hver skriver sin personlige refleksjon i 7.4.
- Legg inn resultatene fra brukertesten 9.12 i 2.4 og i vedlegget, student-ID-er, lenke til repoet og ordantall.
- Avgjør om rapporten skal ligge i repoet (`docs/refleksjonsrapport.md`) eller bare leveres i WISEflow. Husk KI-erklæringsskjemaet i «Omslag» før levering.

## 2026-12-11 kl. 14:55 — Abhira

### Oppgave
På gruppemøtet 11.12: åpne refleksjonsrapporten, sjekke ✏️-lista i sak 5b (Lenas forslag, PR #17) mot den, og lagre Word-utkastet i repoet så alle kan redigere det.

### Plan
- Den nyeste versjonen fantes ikke på denne PC-en (`docs/refleksjonsrapport.md` ble laget på en annen maskin og aldri committet). Den lokale grenen `rapport` har bare utkastet fra 3.12. Abhira lastet ned Teams-versjonen til Downloads.
- Teksten hentet ut av .docx-fila med et Python-skript (standardbiblioteket), og ✏️-merkene talt opp per avsnitt.
- Repoet er offentlig. Abhira valgte å legge fila i repoet uten student-ID-er (Teams var anbefalt).

### Resultat
- `docs/rapport/Refleksjonsrapport G43 (utkast).docx` lagt til på grenen `docs/refleksjonsrapport` (fra `main` 51b2b45), commit f6c40e0. Kopi av Teams-versjonen (sist endret 11.12 kl. 14:41 av Sabrina). De to student-ID-ene er byttet ut med `[Student-ID]` direkte i `word/document.xml`, resten av fila er uendret. Sjekket at ingen sekssifrede ID-er er igjen.
- Teams-versjonen har om lag 4 250 ord, medregnet ✏️-instruksjonene.
- Sjekk av 5b: alle avsnittene i Lenas liste har ✏️, men 3.2, 4.1, 4.2 (to), 6.1 og 6.3 har også ✏️ og mangler i fordelingen. Seksjon 1 og 7.4 har alt linjer for alle fire, så Lenas merknad om malen gjelder ikke dette dokumentet. 2.4 har fortsatt ✏️ «Legg inn resultatene fra brukertesten».
- Abhira fikk ikke åpnet .docx-fila i VS Code. Den er derfor også gjort om til `docs/rapport/refleksjonsrapport.md` (commit cd9e81d) med et Python-skript: overskrifter, lister, utheving, kode (Menlo-skrift) og 20 lenker er med. Dokumentet har ingen tabeller. Sjekket at ingen student-ID-er er med.
- Brukertesten ble kjørt over Zoom, ikke Teams («Gi kontroll» i Teams virket ikke med testbrukere utenfor HiMolde). Rettet i 2.2 (Teams bare til møter og avklaringer, ny linje om Zoom) og 2.3 («Teams og Zoom») i både Markdown- og Word-fila (commit d671e3f). Resten av repoet var alt rettet 9.12: `testmanus-4-9.md`, `resultater-4-9.md`, `epics.md` og `sprint-status.yaml` sier Zoom. Den gamle lokale grenen `rapport` (utkastet fra 3.12) er ikke endret.
- Resultatene fra brukertesten lagt inn i `refleksjonsrapport.md` på slutten av 2.4: tabell med de tre målene (5 av 5 med median 2:22, 3 av 5 ikke nådd, 5 av 5 med median 2:17), hva samtykkefunnet betyr, *Fullfør*-funnet, frist i tittelen, del 3 og begrensningene, med lenke til `resultater-4-9.md`. Plassholderen i vedlegget er byttet med samme lenke. Rapporten er nå om lag 4 570 ord. Ikke committet, fordi fila også har Abhiras egne ukommitterte endringer (student-ID-er og lenke til repoet), og Word-fila er slettet i arbeidskopien.
- Grenen er ikke pushet.

### Åpne punkter
- Fordel ✏️-avsnittene 3.2, 4.1, 4.2, 6.1 og 6.3, som mangler i forslaget under sak 5b.
- Ordgrensen: 16 ✏️-avsnitt og fire personlige refleksjoner gjenstår med om lag 4 250 ord allerede. Gruppa bør avtale en lengde per avsnitt (forslag: 50–100 ord) og korte ned andre steder.
- Avklart av Abhira samme dag: `docs/rapport/refleksjonsrapport.md` er versjonen gruppa skriver i, og Teams-dokumentet brukes ikke lenger. Word-fila i `docs/rapport/` er en kopi som ikke holdes oppdatert.

## 2026-12-11 kl. 23:28 — Abhira

### Oppgave
Skrive Abhiras del av refleksjonsrapporten, kapittel 4.1–4.4, sammen med Claude. Abhira skrev teksten og ba om å få den lagt inn, og Claude fant eksempler i loggene.

### Plan
- Eksempler til 4.2 hentet fra `.logs/abhira/` (avviste gjennomgangsfunn, slettede tester i 6.1, fasitforslaget i 4.8).
- Små commits og push ofte, fordi flere skriver i rapporten samtidig.

### Resultat
- Commits på `main`, alle pushet: 6acd323 (Git og grener i 4.1, eksempler i 4.2), bfffac3 (4.1 Effektivitet uten strekpunkter), e4dd0fb (4.2 Avhengighet og forståelse), b24bb3b (resten av 4.2, 4.3 Sluttresultatet, 4.4).
- Kapittel 4 har ingen ✏️-merker igjen. Rapporten har 18 ✏️ totalt.
- En lagring fra VS Code overskrev tilleggene til Claude én gang. Den pushede versjonen ble satt tilbake, og Abhiras endring (uten strekpunkter) ble lagt inn på nytt. Kopier ligger i scratchpad.
- KI-erklæringen er lagt inn av Stine (sak 5c).

### Åpne punkter
- Tallet «24 av 25 funn» for 6.6 i 4.2 er ikke bekreftet: specen for 6.6 har 18 funn i triage-loggen (3 rettet, 15 avvist).
- Personvernsetningen i 4.1 mangler et ord etter «gjennom».

## 2026-12-12 kl. 00:15 — Abhira

### Oppgave
Sammenligne prosjektet med sensorveiledningen for del 1, rette det som trakk ned, og utdype samtykke-resultatet (3 av 5) i rapporten med testbrukernes egne utsagn og forskning.

### Plan
- Anslag per kriterium etter skjemaet i sensorveiledningen (kapittel 6).
- README og prosessdokumentasjon på egen gren med PR til Lena; rapporten rett på `main`.
- En underagent søkte etter forskning om hvor mange som leser samtykketekster.

### Resultat
- Anslag del 1: B (4,25), A (4,75–4,85) hvis prosess og funksjonalitet løftes og README-testen mandag går uten avvik.
- PR #30 (`docs/readme-ki-og-commits`, Lena som gjennomgåer): README viser ekte KI-svar via OpenRouter (Lena 8.12) og at sensor kan teste med egen gratisnøkkel; `.env.example` og avvik 27 åpner for det; `docs/prosess-og-ki-bruk.md` og rapporten 2.4 forklarer hvorfor de fleste commitene ligger i ukene 48–50.
- Rapporten (16600f3): 2.4 sier at T1, T2 og T5 selv sjelden leser samtykketekster; 5.5 har nytt punkt med Obar og Oeldorf-Hirsch (2020) og Pew Research Center (2023).
- Ordgrensen tas søndag kveld når alle har skrevet sitt.

### Åpne punkter
- Lena godkjenner PR #30, særlig at sensor kan slå på OpenRouter (endrer avvik 27).
- Tallene fra Obar og Oeldorf-Hirsch er bekreftet i pressemeldingen fra University of Connecticut, ikke i selve artikkelen.

