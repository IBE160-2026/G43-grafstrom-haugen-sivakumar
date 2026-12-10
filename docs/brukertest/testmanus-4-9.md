# Testmanus: brukertest 4.9 og 6.7 (oppgaver, KI-forslag, samtykke og planlegging)

Brukes i story 4.9 og 6.7, 9.12 (flyttet fra 10.12, Abhira 2026-12-08). Fem testbrukere, én om gangen, ca. 30 minutter hver. Del 1 og 2 er brukertesten fra 4.9. Del 3 er planleggingen fra 6.7, som kjøres i samme økt med de samme testbrukerne (avgjort av Stine 2026-12-02).

## Hva vi måler

Fra suksesskriteriene og motmålet i PRD-en:

| Mål | Kriterium | Mål for testen |
|---|---|---|
| Brukervennlighet | Testbrukeren oppretter en oppgave og endrer et KI-forslag **uten veiledning**, det vil si uten hjelp fra gruppen i løpet av 5 minutter | Minst 4 av 5 |
| Samtykket forstås | Etter samtykkedialogen svarer testbrukeren riktig på «Hva sendes til KI?» **og** «Kan det som er sendt, slettes fra appen?» | Minst 4 av 5 riktige på begge |
| Planleggingen er lett å bruke (6.7) | Testbrukeren legger inn en hendelse og godtar en økt **uten veiledning**, det vil si uten hjelp fra gruppen i løpet av 5 minutter | Minst 4 av 5 |

## Før testen

**Appen**
- 3.3 (førstegangsoppsettet), 3.4 (Personvern og data) og 4.7 (regelbaserte forslag) er ferdige. En testbruker som sier nei til KI, kan slå det på selv (se «Hvis testbrukeren sier nei til KI» under).
- **Ingen ekte KI:** gruppa betaler ikke for API-kall (faglærer 2026-11-30). Testbrukerne ser derfor de **regelbaserte forslagene** fra 4.7, med merket «regelbasert». Ingen må ha `KI_MOCK=1` i `.env.local`: da viser appen faste mock-svar som ser ut som KI. Sjekk samme dag at en ny oppgave får regelbaserte forslag.
- **Ingen API-nøkkel under testen.** Den som har `ANTHROPIC_API_KEY` i `.env.local`, kommenterer den ut og starter `npm run dev` på nytt før testen. Med nøkkel, men uten kreditt, sender appen oppgaveteksten til Anthropic, får en feil tilbake og viser de regelbaserte forslagene etter en liten forsinkelse. Uten nøkkel forlater ingenting PC-en, forslagene kommer med en gang, og testen blir lik for alle fem.
- **Del 3 (6.7):** 5.3 (legge inn en hendelse) og 6.6 (godta øktforslag) er ferdige i commiten som testes.
- **Samme versjon for alle fem:** gruppa har avtalt commit `7fc7cd7` på `main` (2026-12-08). Abhira kjører `git checkout 7fc7cd7`, `npm install` og `npm run dev` før testen.
- Hver testbruker starter i et **nytt inkognitovindu**, så appen starter med førstegangsoppsettet og ingen data fra forrige test.
- **PC for alle fem.** Appen kjører bare lokalt på `127.0.0.1` (NFR-1), så den kan ikke åpnes på testbrukerens mobil.

**Hva testbrukeren ser**

Uten KI viser appen alltid reserveløsningen. Testlederen bør vite dette på forhånd, så det ikke kommer som en overraskelse:
- KI-boksen har linja «Forslag basert på nøkkelord – KI var ikke tilgjengelig», og forslagene har merket «regelbasert».
- **Prioritet** foreslås alltid: Høy, Middels eller Lav.
- **Etikett** foreslås bare når teksten har et nøkkelord. «Innlevering» gir for eksempel Skole og prioriteten Høy. Skriver testbrukeren bare «Markedsføringsoppgave», kommer det ingen etikett, og prioriteten blir Middels.
- **Sammendrag** foreslås aldri.

Oppgaven i del 2 kan altså alltid løses, fordi det alltid finnes et prioritetsforslag å endre.

**Øktforslag i del 3**

Reserveløsningen gir aldri øktforslag, så uten ekte KI ville testbrukeren ikke hatt noen økt å godta. Øktforslagene i del 3 kommer derfor fra en **forberedt importfil** (avgjort av Stine 2026-12-02):
- Fila har tre fiktive oppgaver og en forelesning. Oppgaven «Les til eksamen i statistikk» har tre øktforslag i dagene etter testdagen, og ingen av dem kolliderer med vakten testbrukeren skal legge inn.
- Datoene regnes fra testdagen, så fila lages **på testdagen** (eller dagen før, med testdagens dato):
  ```sh
  node docs/brukertest/lag-testdata-6-7.mjs 2026-12-09
  ```
  Skriptet skriver `docs/brukertest/testdata-6-7.json`. Fila skal ikke committes (den står i `.gitignore`).
- `tests/kjerne/brukertest-testdata.test.ts` sjekker at fila kan importeres og gir tre øktforslag. Er den grønn på commiten som testes, virker fila.

**Roller**
- **Testleder** leser manuset, gir oppgavene og hjelper bare når reglene under sier det.
- **Notatskriver** fyller ut skjemaet for testbrukeren og tar tiden. Sitter litt bak, sier ingenting.

**Abhira tester alle fem** 9.12 fra kl. 18 (Lena 2026-12-08; flyttet fra 10.12 av Abhira 2026-12-08, gruppa informert). Alle fem tester over Zoom med fjernstyring. Hun er både testleder og notatskriver:
- Testen kjøres **på Abhiras PC**, med testbrukeren til stede. Er testbrukeren et annet sted, styrer hen testlederens skjerm over Zoom (testlederen deler skjermen og gir kontroll). Testbrukeren må ha Zoom installert, men trenger ikke installere dueNext. **Endret 2026-12-09 (Abhira):** «Gi kontroll» i Teams virket ikke med testbrukere utenfor HiMolde, så testene kjøres over Zoom i stedet. Abhira og testbrukerne har lastet ned Zoom.
- Les manuset **ordrett**, så de fem testene blir like.
- Ta tiden med stoppeklokke på telefonen. Start den når oppgaven er ferdig lest opp.
- Skriv korte stikkord under testen, og fyll ut skjemaet **rett etterpå**. Det viktigste er hvor testbrukeren ble stående fast.
- Vil Abhira ha en notatskriver, kan en annen fra gruppa være med over Zoom.
- Skjemaet legges i `docs/brukertest/resultater/` som én fil per testbruker (`T1.md`–`T5.md`). Abhira fyller ut skjemaene og teller opp 11.–12.12 (Lena 2026-12-08). Filene finnes ferdig utfylt med feltene fra skjemaet under, pluss *Testleder* og *Commit som ble testet* (Abhira 2026-12-01).
- Forbehold i rapporten: testbrukerne kjenner testlederen, og det kan påvirke hvor lett de ber om hjelp.

**Personvern i testen**
- Bare fiktive data. Testbrukeren bruker et oppdiktet fornavn og oppgavene i manuset.
- Testbrukerne kalles T1–T5 i notater og resultater, aldri ved navn.
- Ingen lyd- eller skjermopptak uten at testbrukeren har sagt ja først.

## Introduksjon (les høyt)

> Takk for at du vil være med. Vi tester appen, ikke deg. Det finnes ingen gale svar, og blir du stående fast, er det appen som må bli bedre.
>
> Si gjerne høyt hva du tenker mens du bruker den, for eksempel hva du leter etter eller hva du tror skjer.
>
> Vi kommer ikke til å hjelpe deg underveis, fordi vi vil se hvordan appen fungerer uten oss. Du kan stoppe når som helst.
>
> Bruk det fornavnet du vil, det trenger ikke være ditt eget. Ikke skriv inn noe som handler om deg selv på ordentlig.

## Del 1: Førstegangsoppsett og samtykke (ikke på tid)

**Si:**
> Tenk deg at du nettopp har lastet ned appen. Sett den opp slik du ville gjort selv.

**Notatskriver ser etter**
- Leser testbrukeren samtykketeksten, eller blar hen forbi?
- Åpner testbrukeren «Les hele personvernerklæringen»?
- Hva svarer testbrukeren: *Ja, bruk KI* eller *Nei, uten KI*? Det finnes ikke noe riktig svar.

**Testleder sier ingenting om hva testbrukeren bør velge.**

Spørsmålene under måler om testbrukeren forstår samtykketeksten. De gjelder like mye selv om KI ikke svarer i testen, fordi teksten er den samme.

### Spørsmålene etter samtykket

Still dem rett etter at testbrukeren har svart, før del 2. Snu eller legg bort skjermen først, så testbrukeren svarer fra hukommelsen.

**Spørsmål 1: «Hva sendes til KI?»**

Riktig hvis testbrukeren nevner **teksten på oppgavene** (eller «det jeg skriver på oppgavene»), og ikke sier noe som er feil.
- Notater, frist, tidspunkter på hendelser eller hendelsestitler kan nevnes, men det trengs ikke.
- **Feil** hvis testbrukeren sier at navnet sendes, at «alt» sendes, at ingenting sendes, eller ikke vet.

Fasit fra samtykketeksten: teksten og notatene på oppgavene og fristen, dato og klokkeslett på hendelser (og titlene hvis testbrukeren tillater det), og tidspunktene for planlagte økter som «opptatt». Navnet sendes aldri.

**Spørsmål 2: «Kan det som er sendt, slettes fra appen?»**

Riktig: **nei**. Testbrukeren kan også si «Anthropic sletter det etter hvert» eller «etter 30 dager», så lenge hen ikke sier at det kan slettes i appen.

Ikke si om svarene er riktige. Si bare «Takk» og gå videre.

### Hvis testbrukeren sier nei til KI

Det er et gyldig valg og noteres som det er. Del 2 krever likevel KI-forslag, så:

> Takk. I resten av testen vil vi gjerne at du prøver forslagene fra KI. Kan du slå det på i Innstillinger → Personvern og data?

Testbrukeren får finne det selv. Det er **ikke på tid**, og hjelp her teller ikke mot målet i del 2. Noter hvor lang tid det tok, og om testbrukeren trengte hjelp.

## Del 2: Lag en oppgave og endre et KI-forslag (5 minutter)

Notatskriver starter tiden når testleder er ferdig med å lese oppgaven.

**Les høyt, og gi testbrukeren lappen med teksten:**
> Du har fått en innlevering i markedsføring med frist fredag 18. desember. Legg den inn i appen. Se så på hva appen foreslår. Ett av forslagene passer ikke deg: endre det så det blir slik du vil ha det.
**Testbrukeren har klart oppgaven når**
1. oppgaven er lagret, og
2. testbrukeren har endret minst ett forslag (etikett eller prioritet), enten med *Endre* i KI-boksen eller ved å endre feltet selv.

Å godta alle forslagene uten å endre noe er **ikke** nok.

Uten KI viser appen alltid de regelbaserte forslagene (se «Hva testbrukeren ser»). De teller som KI-forslag i denne oppgaven.

### Regler for hjelp

- Spør testbrukeren om noe, svar: «Hva tror du?» eller «Prøv det du tror er riktig.»
- Står testbrukeren fast i mer enn ca. 1 minutt og ber om hjelp, eller går det 5 minutter: noter **ikke klart uten hjelp**, hjelp videre, og fullfør oppgaven så vi ser resten.
- Notatskriver skriver ned **hvor** testbrukeren ble stående fast. Det er det viktigste funnet.

## Del 3: Legg inn en hendelse og godta en økt (6.7, 5 minutter)

### Forberedelse (testlederen, ikke på tid)

Testlederen gjør dette selv mens testbrukeren ser bort eller tar en pause:
1. Gå til **Personvern og data → Importer**, velg `testdata-6-7.json` og trykk **Importer** i dialogen.
2. Appen går til førstegangsoppsettet med «Importen er fullført.». Skriv det samme fiktive fornavnet som testbrukeren brukte i del 1, og trykk **Fortsett**.
3. Trykk **Ja, bruk KI**. Øktforslagene vises bare med KI på, og testbrukeren har allerede slått det på i del 1.
4. Sjekk at lista viser «Les til eksamen i statistikk» med ✦-prikken.

### Oppgaven

Notatskriver starter tiden når testleder er ferdig med å lese oppgaven.

**Les høyt, og gi testbrukeren lappen med teksten:**
> 1. Nå har vi lagt inn noen oppgaver for en tenkt student. Du har fått en vakt på kafeen mandag 14. desember fra klokka 10 til 16. Legg den inn i appen.
> 2. Appen har også foreslått tider du kan lese til eksamen i statistikk. Velg en tid som passer deg, og legg den inn i planen din.

Lappen har to nummererte steg, fordi to handlinger i én setning gjorde det lett å gå glipp av den andre i prøvekjøringen (Abhira 2026-12-03, tatt inn av Stine samme dag). Lappen sier fortsatt ikke hvor forslagene står, så testen måler om testbrukeren finner dem.

**Testbrukeren har klart oppgaven når**
1. vakten er lagret som en **hendelse** mandag 14. desember, 10:00–16:00 (tittelen kan være hva som helst), og
2. minst ett øktforslag er **godtatt** fra KI-boksen på oppgaven, med *Godta*, med *Endre* og *Lagre*, eller med *Godta alle*.

Skjemaet for hendelser har feltet *Gjenta* (5.7), som står på «Ingen». Velger testbrukeren å gjenta vakten, teller oppgaven likevel som klart så lenge 14. desember 10:00–16:00 er med. Noter det.

Dette er **ikke** nok:
- Vakten er lagt inn som en oppgave i stedet for en hendelse.
- Økta er lagt inn med «+ Legg til økt» i stedet for å godta et forslag. Noter det, for det sier noe om KI-boksen.

Reglene for hjelp er de samme som i del 2.

**Notatskriver ser etter**
- Finner testbrukeren ut hvordan en hendelse legges inn (velgeren i «Ny»)?
- Finner testbrukeren øktforslagene: ✦-prikken på kortet, KI-boksen og «✦ Foreslåtte økter»?
- Hvilken tid velger testbrukeren, og bruker hen *Godta*, *Endre* eller *Godta alle*?
- Leter testbrukeren etter økta etterpå, og finner hen den (i lista, i detaljen eller i Kalender)?
- Rører testbrukeren *Gjenta*?
- Leter testbrukeren etter vakten i Oppgaver? En hendelse en annen dag vises bare i Kalender, og i «I dag» først på selve dagen (EXPERIENCE.md). Det er riktig oppførsel, men det kan se ut som om lagringen ikke virket.

## Del 4: Avslutning (ca. 3 minutter)

Spør, og noter svarene med testbrukerens egne ord:
1. Hva var lettest?
2. Var det noe som var forvirrende eller vanskelig å finne?
3. Ville du brukt forslagene appen ga, hvis du brukte appen selv? Hvorfor eller hvorfor ikke?
4. Var det lett å se hvilke tider appen foreslo for å lese til eksamen?
> Takk for hjelpen! Det du har gjort, gjør appen bedre.

Lukk inkognitovinduet, så dataene forsvinner.

## Skjema per testbruker (notatskriver)

| Felt | Notat |
|---|---|
| Testbruker | T_ |
| Dato | |
| Leste samtykketeksten? | ja / delvis / nei |
| Åpnet personvernerklæringen? | ja / nei |
| KI-valg | ja / nei |
| Spørsmål 1: svar | |
| Spørsmål 1: riktig? | ja / nei |
| Spørsmål 2: svar | |
| Spørsmål 2: riktig? | ja / nei |
| Slo på KI etter nei (bare hvis nei) | tid: ___, hjelp: ja / nei |
| Del 2: tid | ___ min ___ s |
| Del 2: klarte uten hjelp innen 5 min? | ja / nei |
| Del 2: hvilket forslag ble endret? | etikett / prioritet / ingen |
| Del 2: hvordan ble forslaget endret? | KI-boksen / feltet selv / ikke |
| Fikk testbrukeren etikettforslag? | ja / nei (bare prioritet) |
| Hvor ble testbrukeren stående fast? | |
| Del 3: tid | ___ min ___ s |
| Del 3: klarte uten hjelp innen 5 min? | ja / nei |
| Del 3: hendelsen lagret riktig? | ja / nei (oppgave i stedet / feil dato eller tid) |
| Del 3: fant testbrukeren øktforslagene? | ja, selv / ja, med hjelp / nei · via ✦-prikken / KI-boksen / annet |
| Del 3: hvordan ble økta lagt inn? | Godta / Endre og Lagre / Godta alle / «+ Legg til økt» / ikke |
| Del 3: lette etter økta etterpå? | nei / ja, fant den (hvor: ___) / ja, fant den ikke |
| Del 3: endret testbrukeren *Gjenta*? | nei / ja (til: ___) |
| Del 3: lette etter vakten i Oppgaver? | nei / ja, fant den i Kalender / ja, fant den ikke |
| Del 3: hvor ble testbrukeren stående fast? | |
| Avslutning: svar 1–4 | |
| Andre funn | |

## Etter alle fem

Abhira gjør dette 11.–12.12. Skriv resultatene i `docs/brukertest/resultater-4-9.md`:
- **Tabell** med T1–T5: del 2 klart (ja/nei), spørsmål 1 og 2 riktig (ja/nei), del 3 klart (ja/nei).
- **Resultat mot målene**: «x av 5» for hvert mål, og om målet er nådd.
- **Funn**: hvor folk stoppet opp, hva som var uklart, sitater (uten navn).
- **Begrensning**: testbrukerne så regelbaserte forslag, ikke ekte KI-forslag (faglærer 2026-11-30). Det må stå i rapporten.
- **Begrensning for del 3**: øktforslagene var forberedt i en importfil, ikke laget av KI under testen. Testen måler om forslagene er lette å finne og godta, ikke om tidene er gode. Det må også stå i rapporten.
- **Tiltak**: hvert funn som må rettes, blir en egen oppgave (sprint-status eller `deferred-work.md`), med lenke tilbake hit.

## Må avklares i gruppa før testen

- Testes det etter mandag 14. desember, må datoen for vakten i del 3 flyttes til en dag etter testdagen, både på lappen og i skjemaet.

Avklart: én rekrutterer hver, Abhira to (2026-11-30). Lena har bestemt (2026-12-01): PC for alle fem og ingen API-nøkkel under testen (se «Før testen» og «Roller»). Endret 2026-12-08 (Lena): Abhira tester alle fem 10.12 og fyller ut og teller opp 11.–12.12, i stedet for én testleder per testbruker. Flyttet 2026-12-08 (Abhira, gruppa informert): testene kjøres 9.12 fra kl. 18, alle over Teams. Endret 2026-12-09 (Abhira): over Zoom i stedet for Teams, fordi «Gi kontroll» i Teams ikke virket med testbrukere utenfor HiMolde. Avklart 2026-12-08 (gruppa): commiten som testes, er `7fc7cd7`, der hele e2e-suiten er grønn. Den har 5.3, 6.6 og rettingen av testdataene for del 3 (`4dd5a99`).
