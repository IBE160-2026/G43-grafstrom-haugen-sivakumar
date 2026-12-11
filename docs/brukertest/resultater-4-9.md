# Resultater: brukertest 4.9 og 6.7

Brukertesten ble kjørt 9.12.2026 fra kl. 18 etter [testmanuset](testmanus-4-9.md). Abhira var testleder og notatskriver for alle fem. Testene ble kjørt på Abhiras PC på commit `7fc7cd7`, og testbrukerne styrte skjermen over Zoom. Notatene for hver testbruker står i [resultater/T1.md](resultater/T1.md)–[T5.md](resultater/T5.md). Testbrukerne omtales bare som T1–T5.

## Tabell

| | Del 2 klart | Spørsmål 1 riktig | Spørsmål 2 riktig | Del 3 klart |
|---|---|---|---|---|
| T1 | ja | nei | nei | ja |
| T2 | ja | ja | ja | ja |
| T3 | ja | ja | ja | ja |
| T4 | ja | ja | ja | ja |
| T5 | ja | nei | ja | ja |
| **Sum** | **5 av 5** | **3 av 5** | **4 av 5** | **5 av 5** |

Tider (uten hjelp i alle tilfeller):

| | T1 | T2 | T3 | T4 | T5 | Median |
|---|---|---|---|---|---|---|
| Del 2 | 1:02 | 2:41 | 1:31 | 3:20 | 2:22 | 2:22 |
| Del 3 | 0:59 | 2:17 | 2:00 | 3:42 | 3:11 | 2:17 |

## Resultat mot målene

| Mål | Kriterium | Resultat | Nådd? |
|---|---|---|---|
| Brukervennlighet | Oppretter en oppgave og endrer et KI-forslag uten hjelp innen 5 minutter | 5 av 5 | **Ja** (mål: minst 4 av 5) |
| Samtykket forstås | Riktig svar på både «Hva sendes til KI?» og «Kan det som er sendt, slettes fra appen?» | 3 av 5 (T2, T3, T4) | **Nei** (mål: minst 4 av 5) |
| Planleggingen er lett å bruke (6.7) | Legger inn en hendelse og godtar en økt uten hjelp innen 5 minutter | 5 av 5 | **Ja** (mål: minst 4 av 5) |

## Funn

### Del 1: samtykket

- Alle fem valgte *Ja, bruk KI*. Ingen åpnet personvernerklæringen.
- Bare én (T2) leste hele samtykketeksten. To leste den delvis (T3, T4), og to leste den ikke (T1, T5).
- De to som svarte feil på spørsmål 1 (T1 og T5), er de to som ikke leste teksten. T1 svarte heller ikke på spørsmål 2. De som leste teksten helt eller delvis, svarte riktig på begge spørsmålene.
- Tre av fem (T1, T2 og T5) sa at de sjelden leser samtykketekster og ofte bare godtar dem. Det gjaldt også T2, som leste hele teksten under testen.
- Målet for samtykket er derfor ikke nådd. Problemet er ikke at teksten er uklar for dem som leser den, men at den blir hoppet over. Det er en kjent utfordring med samtykkedialoger, og testen kan ikke si om en kortere tekst eller en annen utforming ville fått flere til å lese.

### Del 2: oppgave og KI-forslag

- Alle fem klarte oppgaven uten hjelp, og alle endret forslaget i KI-boksen. Fire endret prioriteten, én (T1) endret etiketten.
- Tre fikk etikettforslag (T1, T2, T5). To fikk bare prioritetsforslag (T3, T4), fordi teksten deres ikke hadde et nøkkelord reserveløsningen kjenner.
- **«Fullfør» i oppgavedetaljen:** tre av fem (T1, T2, T4) trykket på *Fullfør* da de ville gå tilbake eller lagre etter å ha lagt inn oppgaven. Oppgaven havnet da i Arkiv. T1 forsto det, mens T4 ikke skjønte først hvor den ble av. T3 forsto at *Fullfør* betyr å fullføre oppgaven og brukte tilbakeknappen, men syntes også ordet var forvirrende. Bare T5 brukte tilbakepilen uten å nøle. Forslag fra testbrukerne:
  - T1: tilbakeknappen er lite synlig, og *Fullfør* kunne hett «Arkiver».
  - T3: ordet *Fullfør* er ikke intuitivt her.
  - T2: lagreknappen i «Ny oppgave» kunne stått nederst i stedet for øverst.
- **Frist i tittelen:** T4 og T5 skrev fristen i tittelen før de fant fristfeltet, og ønsket at appen fanget opp fristen derfra. T5 syntes det ikke var intuitivt at fristen skulle legges inn etter tittelen.

### Del 3: hendelse og økt

- Alle fem la inn vakten riktig som hendelse og fant øktforslagene selv via ✦-prikken. Tre trykket *Godta* på én økt (T1, T3, T5), T2 godtok alle tre hver for seg, og T4 trykket *Godta alle*.
- Alle fem fant vakten i Kalender, og ingen lette etter den i Oppgaver. T2 reagerte først på at hendelser bare vises i Kalender, men syntes det ga mening etter å ha trykket seg rundt.
- T4 begynte å legge inn vakten som en oppgave, med tidspunktet i notatet, men så like før lagring at den kunne legges inn som hendelse.
- T2 endret *Gjenta* til hver uke for å se hva som skjedde i Kalender. De andre lot det stå.
- T1 og T3 prøvde eller fikk se en økt som kolliderer med vakten, og likte at appen varsler om det.

### Avslutning

- Testbrukerne beskrev appen som oversiktlig og lett å navigere i (T2, T3, T5). T3 likte at det var lite tekst og få valg, og sa at appen er noe hen kunne brukt i studenthverdagen.
- Det letteste var å godta KI-forslagene (T1) og å legge inn en hendelse (T4).
- T5 ønsket tydeligere fargeskille mellom hendelser og oppgaver i Kalender.

## Begrensninger

- **Ingen ekte KI:** testbrukerne så de regelbaserte forslagene fra reserveløsningen (4.7), ikke forslag fra Claude, fordi gruppa ikke betaler for API-kall (faglærer 2026-11-30). Testen sier noe om hvordan forslagene vises og endres, ikke om hvor gode ekte KI-forslag er.
- **Del 3:** øktforslagene var forberedt i en importfil, ikke laget av KI under testen. Testen måler om forslagene er lette å finne og godta, ikke om tidene er gode.
- **Fjernstyring over Zoom:** testbrukerne styrte testlederens skjerm, ikke sin egen PC. Det kan gjøre klikk og lesing litt tregere enn vanlig, og tidene bør leses med det i bakhodet.
- **Én testleder og notatskriver:** Abhira ledet testen og noterte samtidig, så noen detaljer kan mangle. Tidene er tatt med stoppeklokke.
- **Få testbrukere:** fem testbrukere gir et bilde av de vanligste problemene, ikke sikre tall.

## Tiltak

Funnene er ført i [deferred-work.md](../stories/deferred-work.md) under «Funn fra brukertest 4.9 og 6.7». Gruppa avgjør hva som rettes før fristen 15.12.

1. **«Fullfør» i oppgavedetaljen** forveksles med tilbake eller lagre (3 av 5). Vurder et tydeligere ord og en mer synlig tilbakeknapp.
2. **Samtykketeksten blir hoppet over** (målet er ikke nådd, 3 av 5). Vurder å gjøre de to viktigste punktene mer synlige i dialogen.
3. **Frist fra tittelen** (2 av 5 ønsket det). Passer best som videre arbeid med ekte KI.
4. **Fargeskille i Kalender** mellom hendelser og oppgaver (1 av 5).
