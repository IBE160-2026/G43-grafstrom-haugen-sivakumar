# Testmanus: brukertest 4.9 (oppgaver, KI-forslag og samtykke)

Brukes i story 4.9, 10.–12.12. Fem testbrukere, én om gangen, ca. 20 minutter hver.

## Hva vi måler

Fra suksesskriteriene og motmålet i PRD-en:

| Mål | Kriterium | Mål for testen |
|---|---|---|
| Brukervennlighet | Testbrukeren oppretter en oppgave og endrer et KI-forslag **uten veiledning**, det vil si uten hjelp fra gruppen i løpet av 5 minutter | Minst 4 av 5 |
| Samtykket forstås | Etter samtykkedialogen svarer testbrukeren riktig på «Hva sendes til KI?» **og** «Kan det som er sendt, slettes fra appen?» | Minst 4 av 5 riktige på begge |

## Før testen

**Appen**
- ~~Story 4.7 og 3.3 må være ferdige.~~ Avklart: 3.3 (førstegangsoppsettet), 3.4 (Personvern og data) og 4.7 (regelbaserte forslag) er ferdige. En testbruker som sier nei til KI, kan slå det på selv (se «Hvis testbrukeren sier nei» under).
- ~~API-nøkkelen virker og kontoen har kreditt. Test én KI-forespørsel samme dag.~~ **Forslag (Abhira 2026-11-30, til Lena):** gruppa betaler ikke for API-kall (faglærer 2026-11-30). Testbrukerne ser derfor de **regelbaserte forslagene** fra 4.7, med merket «regelbasert». Ingen må ha `KI_MOCK=1` i `.env.local`: da viser appen faste mock-svar som ser ut som KI. Sjekk samme dag at en ny oppgave får regelbaserte forslag.
- **Forslag (Abhira 2026-12-01, til Lena): ingen API-nøkkel under testen.** Den som har `ANTHROPIC_API_KEY` i `.env.local`, kommenterer den ut og starter `npm run dev` på nytt før testen. Med nøkkel, men uten kreditt, sender appen oppgaveteksten til Anthropic, får en feil tilbake og viser de regelbaserte forslagene etter en liten forsinkelse. Uten nøkkel forlater ingenting PC-en, forslagene kommer med en gang, og testen blir lik for alle fem.
- **Samme versjon hos alle:** gruppa avtaler én commit på `main`. Hver testleder kjører `git pull`, `npm install` og `npm run dev` på den før testen.
- Hver testbruker starter i et **nytt inkognitovindu**, så appen starter med førstegangsoppsettet og ingen data fra forrige test.
- Bestem på forhånd om testen kjøres på mobil eller PC, og bruk det samme for alle fem.
  **Forslag: PC for alle fem.** Appen kjører bare lokalt på `127.0.0.1` (NFR-1), så den kan ikke åpnes på testbrukerens mobil.

**Hva testbrukeren ser (forslag, Abhira 2026-12-01)**

Uten KI viser appen alltid reserveløsningen. Testlederen bør vite dette på forhånd, så det ikke kommer som en overraskelse:
- KI-boksen har linja «Forslag basert på nøkkelord – KI var ikke tilgjengelig», og forslagene har merket «regelbasert».
- **Prioritet** foreslås alltid: Høy, Middels eller Lav.
- **Etikett** foreslås bare når teksten har et nøkkelord. «Innlevering» gir for eksempel Skole og prioriteten Høy. Skriver testbrukeren bare «Markedsføringsoppgave», kommer det ingen etikett, og prioriteten blir Middels.
- **Sammendrag** foreslås aldri.

Oppgaven i del 2 kan altså alltid løses, fordi det alltid finnes et prioritetsforslag å endre.

**Roller**
- **Testleder** leser manuset, gir oppgavene og hjelper bare når reglene under sier det.
- **Notatskriver** fyller ut skjemaet for testbrukeren og tar tiden. Sitter litt bak, sier ingenting.

**Forslag (Abhira 2026-11-30, til Lena): én person per testbruker.** Gruppa bor på ulike steder, så hver av oss tester den testbrukeren vi har rekruttert (Abhira har to). Da er én person både testleder og notatskriver:
- Testen kjøres **på testlederens egen PC**, med testbrukeren til stede. Bor dere ikke på samme sted, kan testbrukeren styre testlederens skjerm over Teams («Gi kontroll»). Testbrukeren trenger da ikke installere noe. **Prøv «Gi kontroll» med testbrukeren før testdagen:** det virker ikke alltid med private Teams-kontoer.
- Les manuset **ordrett**, så de fem testene blir like.
- Ta tiden med stoppeklokke på telefonen. Start den når oppgaven er ferdig lest opp.
- Skriv korte stikkord under testen, og fyll ut skjemaet **rett etterpå**. Det viktigste er hvor testbrukeren ble stående fast.
- Vil noen ha en notatskriver, kan en annen fra gruppa være med over Teams.
- Skjemaet legges i `docs/brukertest/resultater/` som én fil per testbruker (`T1.md`–`T5.md`), og Lena teller opp.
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

(Forslag, Abhira 2026-12-01: fast dato i stedet for «fredag». Testdagene er torsdag 10., fredag 11. og lørdag 12.12., og «fredag» kan da bety i dag eller neste uke.)

**Testbrukeren har klart oppgaven når**
1. oppgaven er lagret, og
2. testbrukeren har endret minst ett forslag (etikett eller prioritet), enten med *Endre* i KI-boksen eller ved å endre feltet selv.

Å godta alle forslagene uten å endre noe er **ikke** nok.

~~**Hvis KI ikke svarer**, viser appen «Forslag basert på nøkkelord – KI var ikke tilgjengelig». Det teller likt: hun skal endre ett av de forslagene. Noter at KI ikke svarte.~~ Uten KI viser appen alltid de regelbaserte forslagene (se «Hva testbrukeren ser»). De teller som KI-forslag i denne oppgaven.

### Regler for hjelp

- Spør testbrukeren om noe, svar: «Hva tror du?» eller «Prøv det du tror er riktig.»
- Står testbrukeren fast i mer enn ca. 1 minutt og ber om hjelp, eller går det 5 minutter: noter **ikke klart uten hjelp**, hjelp videre, og fullfør oppgaven så vi ser resten.
- Notatskriver skriver ned **hvor** testbrukeren ble stående fast. Det er det viktigste funnet.

## Del 3: Avslutning (ca. 3 minutter)

Spør, og noter svarene med testbrukerens egne ord:
1. Hva var lettest?
2. Var det noe som var forvirrende eller vanskelig å finne?
3. Ville du brukt forslagene appen ga, hvis du brukte appen selv? Hvorfor eller hvorfor ikke?

(Forslag, Abhira 2026-12-01: spørsmål 3 sa «KI-forslagene», men testbrukerne ser bare regelbaserte forslag.)

> Takk for hjelpen! Det du har gjort, gjør appen bedre.

Lukk inkognitovinduet, så dataene forsvinner.

## Skjema per testbruker (notatskriver)

| Felt | Notat |
|---|---|
| Testbruker | T_ |
| Dato, enhet | |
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
| Avslutning: svar 1–3 | |
| Andre funn | |

## Etter alle fem

Skriv resultatene i `docs/brukertest/resultater-4-9.md`:
- **Tabell** med T1–T5: del 2 klart (ja/nei), spørsmål 1 og 2 riktig (ja/nei).
- **Resultat mot målene**: «x av 5» for hvert mål, og om målet er nådd.
- **Funn**: hvor folk stoppet opp, hva som var uklart, sitater (uten navn).
- **Begrensning**: testbrukerne så regelbaserte forslag, ikke ekte KI-forslag (faglærer 2026-11-30). Det må stå i rapporten.
- **Tiltak**: hvert funn som må rettes, blir en egen oppgave (sprint-status eller `deferred-work.md`), med lenke tilbake hit.

## Må avklares i gruppa før testen

- ~~Hvem rekrutterer de fem?~~ Avklart 2026-11-30: én hver, Abhira to.
- Hvem er testleder og notatskriver? **Forslag:** én person per testbruker (se «Roller»). Lena avgjør.
- Mobil eller PC? **Forslag:** PC for alle fem (se «Før testen»). Lena avgjør.
- Ingen API-nøkkel under testen? **Forslag:** ja (se «Før testen»). Lena avgjør.
- Hvilken commit testes? Avtales før 10.12.
- ~~Er 3.4 (Personvern og data) ferdig før testen?~~ Ja, godkjent 2026-11-29.
