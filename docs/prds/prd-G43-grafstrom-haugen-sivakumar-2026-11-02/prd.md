---
title: PRD – dueNext
status: final
created: 2026-11-02
updated: 2026-12-12
---

# PRD – dueNext

Gruppe G43: grafstrom-haugen-olsen-sivakumar (repoet heter kortere: G43-grafstrom-haugen-sivakumar)
Grunnlag: [product brief](../../product-brief.md), [tilbakemelding fra faglærer på briefen](../../../tilbakemelding-product-brief.md) og [på PRD-en](tilbakemelding-prd.md)
UX: [DESIGN.md](../../ux-designs/ux-G43-grafstrom-haugen-sivakumar-2026-11-09/DESIGN.md) (utseende) og [EXPERIENCE.md](../../ux-designs/ux-G43-grafstrom-haugen-sivakumar-2026-11-09/EXPERIENCE.md) (oppførsel og fastsatte tekster). Oppdatert 2026-11-11 med [avvikene fra UX-arbeidet](../../ux-designs/ux-G43-grafstrom-haugen-sivakumar-2026-11-09/prd-avvik.md). **Avvik fra kravene** som ble godtatt under byggingen, står i samme fil. Der gjelder avviket foran kravet i PRD-en.
Brukerreiser: EXPERIENCE.md → Key Flows (Flyt 1–7). Tabellen viser hvilke krav hver flyt bygger på.

| Flyt | Kort | Krav |
|---|---|---|
| 1 Ida planlegger uka | Legger inn hendelser og en oppgave med frist, godtar KI-forslag og økter, ser uka i Kalender | FR-1–2, FR-8–11, FR-44, FR-49–50, FR-55, FR-37 |
| 2 Sara får turnus og eksamen til å gå opp | Gjentakende vakter og nattevakt, økter rundt vaktene, kollisjon med ny hendelse og ny tid | FR-44–47, FR-49, FR-52–53, FR-58, FR-38 |
| 3 Første oppstart | Fornavn, demo-advarsel og KI-valg | FR-35, FR-59, FR-65, FR-60 |
| 4 Tidligere frist | Endrer fristen, oppgaven bytter liste, en økt havner etter fristen og flyttes | FR-6, FR-23, FR-62, FR-52–53, FR-64 |
| 5 Huker av og angrer | Fullfører, angrer og ser Arkiv | FR-7, FR-29–32, FR-56–57 |
| 6 Leter etter statistikkprøven | Søker i aktive og fullførte oppgaver | FR-27–28 |
| 7 Bytter PC og rydder opp | Personvernvalg, eksport, import og «Slett alle data» | FR-36, FR-39–40, FR-43, FR-58 |

**Ved konflikt** gjelder PRD-en for *hva* appen skal gjøre: krav, regler og grenser. EXPERIENCE.md gjelder for *hvordan* det virker på skjermen, og for de fastsatte tekstene.

**v1 er en demo.** Appen kjøres lokalt og vises fram med test- eller fiktive data. Den tilbys ikke til ekte brukere. Det er ingen innlogging, og all data lagres bare i nettleseren på enheten. Ingenting lagres i Supabase eller en annen ekstern database. Den eneste tjenesten utenfor enheten er KI-kallet til Claude (F2, F6). Skal appen brukes med ekte data, gjelder NFR-11.

## Visjon

dueNext lar norske studenter skrive oppgaver med egne ord og få dem organisert automatisk. KI foreslår etikett, prioritet og sammendrag, og når studenten kan jobbe med oppgaven, rundt hendelsene i kalenderen hennes. Regler sorterer oppgavene i smarte lister etter frist, og studenten bestemmer alltid selv.

## Målgruppe

Norske studenter som har oppgaver spredt på flere fag, gruppearbeid, deltidsjobb og hverdag, og som bruker tid på å finne ut hva de bør gjøre først. Studenten trenger ikke være teknisk erfaren, og skriver oppgaver med vanlig språk.

**Jobben som skal gjøres:** «Når jeg får en ny oppgave, vil jeg skrive den ned raskt og se hva som haster, uten å måtte sortere alt selv.»

## Begreper

| Begrep | Betydning |
|---|---|
| Aktiv oppgave | En oppgave som ikke er fullført. Vises i én smart liste. |
| Fullført oppgave | En oppgave som er ferdig eller ikke lenger skal gjøres. Ligger i **Arkiv** i 7 dager og slettes deretter. |
| Hendelse | Noe med fast tidspunkt, for eksempel en jobbvakt eller en håndballkamp. Har tittel, dato, start og slutt, og kan gjentas. Kan ikke fullføres. |
| Økt | Et tidsrom der studenten jobber med en oppgave, for eksempel «Økt 1/3 – Innlevering i markedsføring». Har dato, starttid og sluttid, og hører alltid til én oppgave. Foreslås av KI eller legges inn manuelt. Et ubesvart forslag er en *foreslått økt*. Når studenten har godtatt den, er den en *godtatt økt*. |
| Smart liste | En av de fem listene (Forfalt, I dag, Denne uken, Senere, Ingen frist), beregnet av regler ut fra fristen til oppgaver og datoen til økter. «I dag» viser også dagens hendelser. |
| Kalender | Månedsvisning i appen med oppgaver, økter og hendelser. Ikke en kobling til andre kalendere. |
| Etikett | Fast kategori: Privat, Skole eller Jobb. |
| Prosjekt | Fritekst studenten velger selv, for eksempel «IBE160» eller «Høgskolen i Molde». |
| KI-forslag | Forslag fra Claude til etikett, prioritet, sammendrag og økter. |
| Reserveløsning | Regelbaserte forslag til etikett og prioritet når KI ikke er tilgjengelig. |
| 🔒 | Personvernbryter. På en oppgave: «🔒 Ikke send til KI». På en hendelse: «🔒 Skjul tittel for KI». |

## Funksjoner og krav

Prioritet: Krav uten merke er **Må** og er med i v1. Krav merket **(Bør)** tas med hvis det er tid.

Krav-ID-ene er stabile og står ikke alltid i rekkefølge, fordi nye krav har fått neste ledige nummer der de hører hjemme. EXPERIENCE.md og loggene viser til ID-ene, så de nummereres ikke om.

### Leveranseskiver

v1 bygges i tre skiver, i denne rekkefølgen. Epics og stories følger skivene.

| Skive | Innhold | Krav |
|---|---|---|
| 1 Oppgaveapp | Oppgaver, reserveløsning, smarte lister, filter, sortering, søk, Arkiv, profil og utseende | F1 oppgaver (FR-1–7), F3, F4 unntatt FR-55, F5 unntatt FR-56–57, F7, NFR-1–10 |
| 2 KI og personvern | KI-forslag til felt, samtykke og personvernkontroller | F2 «Forslag til felt» (FR-8–15, FR-62 bare for felt), F6, NFR-11–12 |
| 3 Planlegging | Hendelser, økter og Kalender | F1 hendelser (FR-44–48, FR-64), F2 «Økter» (FR-49–54), FR-55–57 |

**Skive 3 kuttes først.** Uten den er dueNext fortsatt en fungerende oppgaveapp med KI-forslag. Blir tiden knapp innenfor skive 3, kuttes Bør-kravene først (FR-46–47, FR-52–53). Krav i skive 1 og 2 som nevner hendelser eller økter, gjelder fra skive 3 er bygget.

### F1 Oppgaver og hendelser

Studenten oppretter, redigerer og fullfører oppgaver, og legger inn hendelser. Arkiv og sletting står under F5. Når studenten lager noe nytt, velger hun Oppgave eller Hendelse øverst i skjemaet. Realiserer Flyt 1, 2 og 4.

**Oppgavefelt**

| Felt | Påkrevd | Standardverdi | Satt av |
|---|---|---|---|
| Tekst | Ja | – | Studenten |
| Frist | Nei | ingen | Alltid studenten, aldri KI |
| Prosjekt | Nei | tom | Studenten. Fritekst-etikett, ikke et eget objekt (se FR-61) |
| Etikett | Nei | tom | KI foreslår, studenten kan overstyre. Fast verdi: Privat, Skole eller Jobb. Egne navn, som «Høgskolen i Molde», skrives i prosjektfeltet |
| Prioritet | Nei | Middels | KI foreslår (Lav, Middels, Høy), studenten kan overstyre |
| Sammendrag | Nei | tom | KI foreslår, studenten kan overstyre |
| Notater | Nei | tom | Studenten |
| 🔒 Ikke send til KI | Nei | av | Studenten (FR-38) |

**Oppgaver**

- **FR-1** Studenten kan opprette en oppgave ved å skrive inn tekst. Tekst er det eneste påkrevde feltet.
- **FR-2** Oppgaven lagres straks når studenten trykker «Lagre», også når KI-forslag ikke er klare eller ikke er tilgjengelige.
- **FR-3** Felt studenten lar stå tomme, forblir tomme til studenten fyller dem ut selv eller godtar et KI-forslag (F2).
- **FR-4** Prioritet er «Middels» når ingen annen verdi er valgt.
- **FR-5** Frist settes alltid av studenten, og en oppgave kan mangle frist. KI setter aldri frist, heller ikke når den foreslår økter. Oppgaver uten frist vises i lista «Ingen frist» (F4). Eksempel: «Vaske klær» eller «Innlevering i IBE160» lagret uten frist.
- **FR-6** Studenten kan når som helst redigere alle feltene på en lagret oppgave, og kan fjerne fristen helt.
- **FR-7** Studenten kan markere en oppgave som fullført. Den forsvinner da fra de smarte listene (F4) og flyttes til Arkiv (F5). Det gjelder også oppgaver som ikke ble gjort, for eksempel en prøve studenten var syk på.

**Hendelser**

- **FR-44** Studenten kan opprette en hendelse med tittel, dato, starttid og sluttid. Alle fire er påkrevd.
- **FR-45** Er sluttiden før starttiden, slutter hendelsen neste dag. Den vises da som for eksempel «21:00 – 07:30 (+1 dag)». Lik start og slutt er ugyldig.
- **FR-46 (Bør)** En hendelse kan gjentas: Ingen, Hver uke eller Annenhver uke, med sluttdato for gjentakelsen. Uregelmessige tider, for eksempel en turnus, legges inn én og én. Uten FR-46 legges alle hendelser inn én og én.
- **FR-64** Studenten kan endre og slette en hendelse og en enkelt økt. Sletting må bekreftes.
- **FR-47 (Bør, sammen med FR-46)** Endrer eller sletter studenten én forekomst av en gjentakende hendelse, spør appen «Bare denne / Denne og alle senere».
- **FR-48** Hendelser kan ikke fullføres og havner aldri i Arkiv. Dagens hendelser vises øverst i «I dag», sortert etter starttid, og forsvinner derfra når de er over. De teller ikke med i antallet i gruppeoverskriften. Hendelser på andre dager vises bare i Kalender (FR-55).

### F2 KI-forslag og økter

KI foreslår etikett, prioritet og sammendrag, og for oppgaver med frist også økter. Studenten bestemmer alltid selv. KI foreslår aldri frist (FR-5), og flytter aldri noe på egen hånd. Realiserer Flyt 1, 2 og 4.

**Forslag til felt**

- **FR-8** Når en oppgave er lagret, henter appen forslag til etikett, prioritet og sammendrag. Har oppgaven frist, hentes også forslag til økter (FR-49). Dette skjer bare hvis studenten har sagt ja til KI (F6) og oppgaven ikke er merket 🔒 (FR-38). Lagringen venter ikke på forslagene (FR-2).
- **FR-9** Forslagene vises på den lagrede oppgaven, ett per felt og én rad per økt, med knappene «Godta» og «Endre». «Godta alle» godtar alle forslagene på oppgaven.
- **FR-10** «Godta» setter den foreslåtte verdien i feltet. «Endre» lar studenten velge eller skrive en annen verdi.
- **FR-11** Hvert forslag har teksten «KI-forslag» og en annen stil enn godtatte verdier, slik EXPERIENCE.md (KI-forslagsboks) beskriver. En godtatt verdi har ikke merket.
- **FR-12** Svarer ikke studenten på forslagene, beholder oppgaven standardverdiene: tom etikett, prioritet «Middels», tomt sammendrag og ingen økter. Forslagene vises igjen neste gang studenten åpner appen, til hun har svart på dem. Unntak: Foreslåtte økter med en tid som har passert, forkastes uten melding. Er alle øktforslagene forkastet, vises bare «+ Legg til økt».
- **FR-13** Endrer studenten teksten på en lagret oppgave, kommer nye forslag til etikett, prioritet og sammendrag på samme måte. De gamle verdiene beholdes til studenten godtar de nye. Er det allerede godtatte økter, kommer det ikke nye øktforslag.
- **FR-62** Når studenten endrer bare fristen på en lagret oppgave:

  | Tilstand før endringen | Resultat |
  |---|---|
  | Alle tilfeller | Ingen nye forslag til etikett, prioritet og sammendrag |
  | Oppgaven hadde ingen frist og ingen godtatte økter, og får frist | Appen henter øktforslag (FR-49) |
  | Oppgaven har ubesvarte øktforslag, og fristen endres eller fjernes | Forslagene forkastes, og nye hentes ikke. Studenten kan legge inn økter selv (FR-51) |
  | Oppgaven har godtatte økter | Øktene endres ikke. FR-52 gjelder |
- **FR-14** Svaret fra KI kontrolleres før det vises. Ugyldige verdier forkastes, og reserveløsningen brukes i stedet (F3). Et øktforslag som bryter grensene i FR-49, forkastes for seg. De andre forslagene vises som vanlig.
- **FR-15** KI får bare det den trenger:
  - oppgavetekst, notater (ikke når FR-39 er på) og frist
  - hendelser i en begrenset periode fram til fristen: dato og klokkeslett, og tittelen når FR-58 er på og hendelsen ikke er merket «🔒 Skjul tittel for KI»
  - andre godtatte økter i samme periode, bare som «opptatt» med tidspunkt og uten oppgavetekst
  - aldri fornavnet (FR-59), og ingenting fra oppgaver merket «🔒 Ikke send til KI»

  Hendelser og økter sendes bare ved øktforslag og «Foreslå ny tid», for 14 dager fra i dag, men aldri etter fristdagen (Å-8).

**Økter**

- **FR-49** KI foreslår økter for en oppgave med frist. Hvert forslag har dato, starttid og sluttid. Forslagene må holde disse grensene:
  - 1–5 økter per oppgave
  - hver økt varer fra 30 minutter til 3 timer, og ligger mellom kl. 07:00 og 23:00
  - ingen økt i fortiden eller etter fristdagen
  - ingen overlapp med hendelser eller andre godtatte økter
  - ingen økt de første 8 timene etter en hendelse som slutter neste dag (for eksempel en nattevakt). Regelen bruker bare klokkeslett, så den virker også når titlene ikke sendes (FR-58).

  Økter studenten legger inn selv (FR-51), har ikke disse grensene.
- **FR-50** Foreslåtte økter vises ikke i lister og Kalender før studenten har godtatt dem. Når studenten godtar et forslag, sjekkes det på nytt mot hendelser og godtatte økter. Kolliderer det, godtas det likevel, med merket i FR-52 når det kravet er bygget.
- **FR-51** Studenten kan alltid legge til økter selv med «+ Legg til økt» på oppgaven. Uten KI er dette eneste måte å få økter på.
- **FR-52 (Bør)** Appen endrer aldri en godtatt økt automatisk, heller ikke uten FR-52. Kolliderer en hendelse med økta, får den merket «⚠ Kolliderer med <tittel>». Får oppgaven en tidligere frist, får økter etter fristen merket «⚠ Etter fristen». Begge merkene har knappen «Endre tid». Uten FR-52 vises ingen merker. Studenten ser kollisjoner i Kalender og flytter økta med «Endre tid» (FR-64).
- **FR-53 (Bør)** «Foreslå ny tid» er et eget KI-kall på en økt med merke (FR-52). KI foreslår én ny tid innenfor grensene i FR-49, og studenten godtar eller endrer den. Svarer ikke KI, vises «KI svarte ikke. Flytt økta selv med Endre tid.» Uten FR-53 flytter studenten økter med «Endre tid».
- **FR-54** Øktforslag og knappen «Foreslå ny tid» vises bare når KI er på og oppgaven ikke er merket 🔒. Ellers vises bare «Endre tid» og «+ Legg til økt». Svarer ikke KI, kommer det ingen øktforslag (FR-17), og «Foreslå ny tid» gir meldingen i FR-53.

### F3 Reserveløsning

Appen skal fungere uten KI, slik at sensor og andre kan kjøre den uten gruppens API-nøkkel. Avvik i Flyt 1–4.

- **FR-16** Hvis studenten har sagt ja til KI, men API-nøkkelen mangler, Claude ikke svarer innen tidsgrensen i NFR-12, svaret er tomt eller svaret er ugyldig, foreslår en regelbasert reserveløsning etikett og prioritet ut fra nøkkelord i oppgaveteksten.
- **FR-17** Reserveløsningen foreslår ikke sammendrag eller økter. Sammendraget står tomt til studenten skriver det selv, og økter legges inn med «+ Legg til økt» (FR-51).
- **FR-18** Forslag fra reserveløsningen vises på samme måte som KI-forslag (FR-9, FR-10). Forslagene har linjen «Forslag basert på nøkkelord – KI var ikke tilgjengelig», ordrett, og hver forslagsrad er i tillegg merket «regelbasert».
- **FR-19** Har studenten sagt nei til KI (F6), får hun ingen forslag, ingen øktforslag og ingen «Foreslå ny tid». Hun fyller ut feltene og legger inn økter selv.

### F4 Smarte lister, kalender, filter, sortering og søk

Listene beregnes av regler, ikke av KI. Realiserer Flyt 1, 4 og 6.

| Liste | Frist |
|---|---|
| Forfalt | før i dag |
| I dag | i dag |
| Denne uken | i morgen til og med søndag |
| Senere | etter denne uken |
| Ingen frist | ingen frist |

- **FR-20** Appen har fem smarte lister, vist i rekkefølgen i tabellen over, med «Forfalt» øverst.
- **FR-21** Hva som vises i hvilken smart liste:

  | Element | Liste |
  |---|---|
  | Aktiv oppgave | Nøyaktig én liste, bestemt av fristen. Regelen gjelder oppgaven, ikke øktene, som kan ligge i andre lister. |
  | Godtatt økt, ikke passert | Lista for øktas dato, som «Økt n/N – <oppgave>» |
  | Økt som ikke er huket av, når dagen den gjelder, er over | «Forfalt», til den hukes av, flyttes eller slettes (FR-64) |
  | Fullført oppgave og øktene dens | Ingen liste (Arkiv, F5) |
  | Hendelse | Bare «I dag» (FR-48) |

  Antallet i gruppeoverskriften teller oppgaver og økter, ikke hendelser.
- **FR-22** Uka regnes fra mandag til søndag. Er det søndag i dag, er «Denne uken» tom.
- **FR-23** Endrer studenten fristen, flyttes oppgaven straks til riktig liste.
- **FR-24** Standard rekkefølge i en liste er: nærmeste frist først, deretter prioritet (Høy først), deretter opprettelsestidspunkt (eldste først). I «Ingen frist» sorteres oppgavene etter prioritet og deretter opprettelsestidspunkt. Økter sorteres sammen med oppgavene etter dato. På samme dato står øktene først, etter starttid. Dagens hendelser står alltid øverst i «I dag» (FR-48).
- **FR-25** Studenten kan sortere på Frist (standard, FR-24), Prioritet eller Nyeste. Ved Prioritet og Nyeste sorteres en økt etter prioriteten og opprettelsestidspunktet til oppgaven sin. Standard rekkefølge gjelder igjen neste gang lista åpnes.
- **FR-26** Studenten kan filtrere på etikett, prioritet, frist og prosjekt. Etikett velges med filterknapper (Alle / Skole / Jobb / Privat). Prioritet, frist og prosjekt velges i et filterark, og aktive filtre vises som knapper som kan fjernes. Filteret gjelder også Kalender. Økter filtreres etter etiketten, prioriteten, fristen og prosjektet til oppgaven sin. Hendelser vises alltid, uansett filter, fordi de viser når studenten er opptatt.
- **FR-27** Studenten kan søke i alle feltene på en oppgave: tekst, notater, prosjekt og sammendrag.
- **FR-28** Søket gir treff både i aktive og fullførte oppgaver, og hvert treff viser om oppgaven er aktiv eller fullført, og hvilken frist den har. Eksempel: Studenten er usikker på når statistikkprøven er, og om hun allerede har fullført den. Hun søker på «statistikk» og ser oppgaven med frist og status.
- **FR-55** Appen har en egen Kalender-fane med månedsvisning av oppgaver (på fristen), godtatte økter og hendelser. Studenten kan bla mellom måneder og velge en dag for å se dagslista og legge inn noe nytt med dagen ferdig utfylt. Forfalte oppgaver vises på opprinnelig dato i varselfarge, og oppgaver uten frist ligger i en egen seksjon under månedsvisningen. Kalenderen kobles ikke til andre kalendere.

### F5 Arkiv og sletting

Fullført betyr at oppgaven er ferdig eller ikke lenger skal gjøres, for eksempel en prøve studenten var syk på. Ved kontinuasjon eller ny frist legger studenten inn en ny oppgave. Realiserer Flyt 5.

- **FR-29** Fullførte oppgaver ligger i **Arkiv**, som er en egen fane ved siden av Oppgaver og Kalender.
- **FR-30** En fullført oppgave slettes automatisk 7 dager etter at den ble fullført. Blir oppgaven gjenåpnet og fullført på nytt, regnes de 7 dagene fra siste fullføring. Øktene til oppgaven slettes samtidig.
- **FR-31** Hver oppgave i Arkiv viser hvor mange dager det er igjen før den slettes, for eksempel «Slettes om 3 dager».
- **FR-32** Studenten kan angre fullføringen, rett etter avhuking og senere så lenge oppgaven ligger i Arkiv. Oppgaven blir da aktiv igjen og havner i den smarte lista som passer fristen. Øktene kommer tilbake, og passerte økter som ikke er huket av, havner i «Forfalt».
- **FR-33** Studenten kan slette en oppgave både fra de smarte listene og fra Arkiv.
- **FR-34** Før en oppgave slettes, må studenten bekrefte i en «Er du sikker?»-dialog. Øktene slettes sammen med oppgaven, og dialogen sier hvor mange økter som slettes. En slettet oppgave kan ikke gjenopprettes.
- **FR-56** Studenten kan huke av en økt for seg. En avhuket økt blir stående i lista med strek over til dagen er over. Oppgaven er fullført først når selve oppgaven hukes av.
- **FR-57** Fullfører studenten en oppgave som har uferdige økter, spør appen «Du har n økter igjen. Fullføre likevel?». Ved ja følger øktene oppgaven til Arkiv.

### F6 Personvern og egne data

Alle data lagres bare i studentens nettleser. Oppgaver og hendelser sendes via serveren til Claude (Anthropic, USA) bare når studenten har sagt ja til KI, og bare det FR-15 tillater.

v1 er en demo med test- eller fiktive data (se toppen). Da sendes ingen personopplysninger til Anthropic, og det er ingen overføring som må sikres med EUs standardavtaler (SCC) eller vurderes i en overføringsvurdering (TIA). Kravene i denne delen gir likevel studenten kontroll og åpenhet om hva som sendes, og forbereder en senere versjon med ekte data. Før det skjer, gjelder NFR-11. Grunnlag: [research-gdpr-regelverk.md](research-gdpr-regelverk.md) og [research-gdpr-forskning.md](research-gdpr-forskning.md). Dette er ikke juridisk rådgivning.

Alle tekster i denne delen er fastsatt i [EXPERIENCE.md → Personvern og data – fastsatte tekster](../../ux-designs/ux-G43-grafstrom-haugen-sivakumar-2026-11-09/EXPERIENCE.md#personvern-og-data--fastsatte-tekster) og skal brukes ordrett. Personvern og data ligger i Innstillinger, og på PC også i sidemenyen. Realiserer Flyt 3 og 7.

- **FR-35 (Må)** Ved første oppstart spør appen først om fornavn (FR-59), og deretter om studenten vil bruke KI. KI er av til hun har sagt ja. Samtykketeksten sier:
  - at appen er en demo, med demo-advarselen i FR-65
  - hva som sendes (FR-15), og at fornavnet aldri sendes
  - hvem som får det: Anthropic, selskapet bak Claude, i USA
  - hvor lenge: ingen trening av KI-modeller, normalt slettet innen 30 dager, inntil 2 år hvis en forespørsel flagges for brudd på bruksreglene, og at det som er sendt, ikke kan slettes fra appen
  - hvordan 🔒 virker, at hendelsestitler sendes som standard, og at det kan slås av
  - at appen virker fullt ut uten KI, at valget er frivillig og kan endres når som helst, og en lenke til personvernerklæringen

  «Nei» er like lett å velge som «Ja», og ingen av dem er forhåndsvalgt. Samtykket lagres i nettleseren med dato og versjon av teksten. En ny versjon av teksten krever nytt samtykke.
- **FR-36 (Må)** Studenten kan endre KI-valget når som helst i Personvern og data, der samtykkestatusen også vises (for eksempel «Godkjent 9.11.2026 (tekst v2)»). Slår hun på KI etter et «Nei», vises samtykketeksten først. Slår hun av KI, gjelder FR-19.
- **FR-37 (Må)** Når KI er på, viser skjemaet en påminnelse om hva som sendes til KI: under oppgaveteksten, under skrivefeltet på PC og under tittelen på en hendelse. Påminnelsen bruker de fastsatte tekstene i EXPERIENCE.md (KI-påminnelser) og velger variant etter innstillingene (FR-39, FR-58) og 🔒. Når KI er av, vises ingen påminnelse.
- **FR-38 (Må)** Studenten kan slå på «🔒 Ikke send til KI» på en oppgave. Da sendes ingenting fra oppgaven til KI, og hun får ingen forslag, ingen øktforslag og ingen «Foreslå ny tid» på den. Godtatte økter på oppgaven kan likevel sendes som «opptatt» når andre oppgaver planlegges (FR-15). På en hendelse heter bryteren «🔒 Skjul tittel for KI». Da sendes bare tidspunktet, som «opptatt». 🔒 vises med et låsikon på oppgaven eller hendelsen.
- **FR-39 (Må)** Studenten kan velge at notater aldri sendes til KI.
- **FR-58 (Må)** Studenten kan velge om hendelsestitler sendes til KI. Standard er på. Er det av, får KI bare vite når hun er opptatt. Standard er på fordi titlene gir bedre økter: KI ser forskjell på en forelesning og en jobbvakt. Med ekte data kunne titler som «Legetime» være helseopplysninger. Derfor sier samtykketeksten (FR-35) at titlene sendes som standard, og studenten kan skjule én tittel med 🔒 (FR-38) eller alle med denne bryteren. Standarden vurderes på nytt i personvernvurderingen i NFR-11.
- **FR-40 (Må)** «Slett alle data» i Personvern og data sletter alt fra nettleseren etter en bekreftelse: oppgaver, hendelser, økter, fornavn, prosjekter, innstillinger, tema og samtykke. Appen starter deretter på førstegangsoppsettet.
- **FR-41 (Må)** En personvernerklæring på norsk ligger ett klikk unna fra alle skjermbilder. Lenken står nederst på hver side på mobil og nederst i sidemenyen på PC. Erklæringen sier ærlig at tekst som allerede er sendt til Anthropic, ikke kan slettes fra appen. Den forteller også:
  - at appen er en demo som bare skal brukes med test- eller fiktive data (FR-65), og at gruppen ikke lagrer noen data
  - at Anthropic behandler dataene i USA, og normalt sletter dem innen 30 dager, men kan lagre samtaler som flagges for brudd på bruksreglene i inntil 2 år, og lenger hvis loven krever det ([research-anthropic-lagringstid.md](research-anthropic-lagringstid.md))
  - hvilke data som sendes (FR-15)
  - at formålet også er planlegging av økter
  - at det ikke tas automatiske avgjørelser, fordi studenten godtar alt selv
  - at reserveløsningen ikke sender noe
  - at aldersgrensen er 13 år
  - at fornavn, tema og samtykkevalg lagres bare i nettleseren

  Erklæringen er ikke en fullstendig erklæring etter GDPR art. 13, fordi v1 ikke skal behandle personopplysninger. Den må utvides før appen tas i bruk med ekte data (NFR-11).
- **FR-42 (Bør)** Telefonnumre og e-postadresser i oppgavetekst, notater og hendelsestitler erstattes med plassholdere før teksten sendes til KI. Dette er pseudonymisering, ikke anonymisering. Navn maskeres ikke, fordi de er vanskelige å finne sikkert. Til FR-42 er bygget, sier appen «Skriv ikke navn, telefonnummer eller helseopplysninger – appen fjerner dem ikke automatisk.» Når den er bygget, byttes teksten ut (se EXPERIENCE.md).
- **FR-65 (Må)** Appen viser en fast demo-advarsel i førstegangsoppsettet, før KI-valget, og øverst i Personvern og data: at appen er en demo, at den bare skal brukes med test- eller fiktive data, at studenten ikke skal skrive inn ekte personopplysninger, og at tekst kan sendes til Claude (Anthropic) i USA når KI er på. Teksten står ordrett i EXPERIENCE.md. Advarselen vises også når KI er av.
- **FR-43 (Bør)** Studenten kan eksportere alle data til en fil, også hendelser, økter og fornavn, og importere dem igjen. Før fila lagres, advarer appen om at den inneholder alt hun har skrevet. Import erstatter alle data i appen etter en bekreftelse. Samtykket følger ikke med, så KI-valget må besvares på nytt etter import. Importerte oppgaver sender ingenting til KI før teksten endres.

### F7 Profil, utseende og prosjekter

Realiserer Flyt 3.

- **FR-59** Studenten kan legge inn fornavnet sitt i førstegangsoppsettet eller i Innstillinger → Profil. Fornavnet brukes bare i hilsenen («Hei, Ida 👋»), lagres bare i nettleseren og sendes aldri til KI eller serveren. Uten fornavn er hilsenen «Hei 👋».
- **FR-60** Studenten kan velge Lys, Mørk eller Følg systemet (standard). Endringen vises med én gang.
- **FR-63 (Bør)** Studenten kan velge ett av seks fargetemaer. Endringen vises med én gang. Til FR-63 er bygget, brukes standardtemaet fra DESIGN.md.
- **FR-61 (Bør)** Innstillinger → Prosjekter viser alle prosjektnavn som er brukt på oppgaver. Studenten kan slette et prosjektnavn etter en bekreftelse, og navnet fjernes da fra alle oppgaver. Etikettene Skole, Jobb og Privat er faste og kan ikke slettes.

## Ikke-funksjonelle krav

- **NFR-1 Kjørbar for sensor, bare lokalt.** Appen kan startes lokalt etter README uten gruppens API-nøkkel, betalte kontoer eller eksterne tjenester. Uten nøkkel brukes reserveløsningen (F3). v1 kjøres bare lokalt og publiseres ikke på en offentlig adresse, slik at ingen andre kan bruke API-nøkkelen.
- **NFR-2 Nøkkelen er hemmelig.** Kallet til Claude gjøres fra serveren, aldri fra nettleseren. API-nøkkelen ligger bare i `.env.local`, som ikke er i Git. `.env.example` viser hvilke variabler som trengs.
- **NFR-3 Ingen sporing.** Appen har ingen analyseverktøy eller tredjepartsskript. Serveren logger ikke innholdet i oppgaver, hendelser eller økter.
- **NFR-4 Lokal lagring.** Alle data, også fornavn, tema og samtykke, lagres bare i studentens nettleser og er der neste gang hun åpner appen på samme maskin. Gruppen lagrer ingen brukerdata. Det er ingen innlogging, og ingen data lagres i Supabase eller en annen ekstern database. Lar ikke nettleseren appen lagre, viser appen et varsel øverst på alle sider så lenge feilen varer (EXPERIENCE.md → State Patterns, «Lagring feiler»). Appen virker ellers som før.
- **NFR-5 Rask lagring.** Lagring av en oppgave venter aldri på KI (FR-2). Med en mock-KI som svarer etter 10 sekunder vises oppgaven i lista innen 1 sekund etter «Lagre».
- **NFR-6 Testbar uten KI.** Automatiske tester bruker faste mock-svar i stedet for ekte kall til Claude. Mock-svarene dekker minst fire tilfeller: gyldig svar, ugyldig verdi (FR-14), tomt svar og tidsavbrudd (NFR-12). De tre siste skal gi reserveløsningen (FR-16).
- **NFR-7 Testbar tid.** Regler som avhenger av dato og klokkeslett (smarte lister, økter i Forfalt, gjentakende hendelser, sletting etter 7 dager) kan testes med en fast «nå»-tid.
- **NFR-8 Norsk.** All tekst i appen, KI-forslagene og personvernerklæringen er på norsk.
- **NFR-9 Tilgjengelighet.** Alle flater følger WCAG 2.1 AA. Detaljene står i EXPERIENCE.md → Accessibility Floor.
- **NFR-10 Web på mobil og PC.** dueNext er en web-app som fungerer like godt på telefon, nettbrett og PC. Det lages ingen egen app for iOS eller Android.
- **NFR-11 Ny personvernvurdering før ekte data.** v1 brukes bare med test- eller fiktive data, også i demonstrasjonen. Skal appen brukes med ekte data, eller få innlogging eller ekstern lagring (for eksempel Supabase Auth i v2), må personvernet vurderes på nytt før det tas i bruk. Vurderingen må minst avgjøre hvem som er behandlingsansvarlig, overføringsgrunnlaget for Anthropic (SCC) og en eventuell overføringsvurdering (TIA), om en DPIA trengs, og hvordan helseopplysninger i hendelser skal håndteres (FR-58). Samtykketeksten (FR-35) og personvernerklæringen (FR-41) oppdateres etter vurderingen.
- **NFR-12 Grenser for KI-kall.** Et KI-kall avbrytes etter 15 sekunder, og da gjelder FR-16. Appen sender høyst ett forslagskall per lagring, og høyst 10 KI-kall per minutt per nettleser. Kall over grensen sendes ikke, og oppgaven får reserveløsningen. Grensene holder kostnaden lav. Skal appen publiseres offentlig, må det i tillegg være en grense på serveren og et kostnadstak på nøkkelen.

## Suksesskriterier

| Mål | Kriterium |
|---|---|
| KI-etikett | Minst 16 av 20 riktige etiketter i [KI-testsettet](../../../tests/ki-testsett/testsett.json) |
| KI-prioritet | Minst 14 av 20 riktige prioriteringer i KI-testsettet |
| Smarte lister | 20 av 20 riktige lister i KI-testsettet |
| Øktforslag | Alle foreslåtte økter holder grensene i FR-49, og hvert planleggingscase i KI-testsettet får minst én økt. Sjekkes med regler, ikke for hånd. Før skive 3 testes, utvides KI-testsettet med minst 5 planleggingscaser med frist og hendelser, hvorav minst én med nattevakt. |
| Brukervennlighet | Minst 4 av 5 testbrukere oppretter en oppgave og endrer et KI-forslag uten veiledning. Når skive 3 er bygget: minst 4 av 5 legger inn en hendelse og godtar en økt uten veiledning. *Uten veiledning* betyr ingen hjelp fra gruppen i løpet av 5 minutter. |
| Reserveløsning | Alle funksjoner unntatt KI-forslag, øktforslag og «Foreslå ny tid» virker uten API-nøkkel |

**Motmål:**
- Et høyt treff i testsettet må ikke oppnås ved å sende mer data enn nødvendig til KI (FR-15, FR-38, FR-39, FR-58). Hendelser og økter sendes bare for perioden fram til fristen, og bare ved planlegging.
- Testbrukerne skal forstå samtykkedialogen (FR-35) uten å trykke «Ja» bare for å komme videre. Det måles slik: Etter dialogen svarer testbrukeren riktig på to spørsmål: «Hva sendes til KI?» og «Kan det som er sendt, slettes fra appen?». Minst 4 av 5 svarer riktig på begge.
  - **Resultat (brukertest 9.12.2026, story 4.9): ikke nådd, 3 av 5.** Abhira var testleder for fem testbrukere ([resultater-4-9.md](../../brukertest/resultater-4-9.md), notatene i [T1–T5](../../brukertest/resultater/T1.md)). T2, T3 og T4 svarte riktig på begge spørsmålene. T1 svarte feil på det første og svarte ikke på det andre, og T5 svarte feil på det første. Alle fem valgte *Ja, bruk KI*, og ingen åpnet personvernerklæringen. Bare T2 leste hele samtykketeksten, T3 og T4 leste den delvis, og T1 og T5 leste den ikke. De to som svarte feil, er de to som ikke leste teksten, mens alle som leste den, helt eller delvis, svarte riktig. Problemet er derfor ikke at teksten er uklar, men at den blir hoppet over, noe som er kjent fra samtykkedialoger. Med fem testbrukere kan testen ikke si om en kortere tekst eller en annen utforming ville fått flere til å lese.
  - **Beslutning (gruppemøtet 11.12.2026):** samtykketeksten endres ikke i v1, fordi den er versjonert og en endring rett før fristen krever ny tekstversjon og nye tester. Å gjøre de to viktigste punktene (hva som sendes til KI, og at det ikke kan slettes fra appen) mer synlige i dialogen er ført som forbedring til v2.

### Status etter v1 (2026-12-12)

Kravene over er ikke endret etter byggingen. Tabellen viser hvordan v1 står mot suksesskriteriene og motmålene.

| Mål | Resultat | Nådd? | Kilde |
|---|---|---|---|
| KI-etikett | 16 av 20 med en gratismodell hos OpenRouter (2026-12-12). Tre oppgaver fikk ikke svar i tide og teller som bom. Claude er ikke målt, fordi Anthropic-kontoen ikke har kreditt og faglærer sa 2026-11-30 at gruppa ikke skal betale for API-kall. | Ja med gratismodellen, Claude ikke målt | [KI-testsettet, story 4.8](../../../tests/ki-testsett/README.md#story-48-måling-av-ki-forslagene) |
| KI-prioritet | 5 av 20 i samme måling. De fleste gale forslagene var for høye. Prompten vurderer hvor nær fristen er, mens fasiten følger konsekvensen hvis fristen glipper. | Nei med gratismodellen, Claude ikke målt | Samme |
| Smarte lister | 20 av 20 riktige lister i KI-testsettet. | Ja | `tests/kjerne/smarte-lister.test.ts` |
| Øktforslag | KI-testsettet har 6 planleggingscaser, én med nattevakt. Reglene i FR-49 sjekkes i kjernen, og mock-svarene viser at gyldige økter godtas og at økter som bryter FR-49, forkastes. Økter fra en ekte modell er ikke målt. | Delvis (reglene ja, KI ikke målt) | [Planleggingscaser](../../../tests/ki-testsett/README.md#planleggingscaser), `tests/ki-testsett/planleggingscaser.test.ts` |
| Brukervennlighet | Oppgave og KI-forslag: 5 av 5. Hendelse og økt (skive 3): 5 av 5. Testbrukerne så regelbaserte forslag, ikke forslag fra Claude. | Ja | [Brukertest 4.9 og 6.7](../../brukertest/resultater-4-9.md) |
| Reserveløsning | Alle funksjoner unntatt KI-forslag, øktforslag og «Foreslå ny tid» virker uten API-nøkkel. E2e-testene kjører uten nøkkel, med mock-KI (`KI_MOCK=1`) og reserveløsningen. Reserveforslagene gir 19 av 20 riktige etiketter og 15 av 20 riktige prioriteringer i KI-testsettet (målt 2026-12-11). | Ja | [README](../../../README.md), [reservemålingen](../../../tests/ki-testsett/README.md#reserveløsningen) |
| Motmål: ikke mer data enn nødvendig | Ikke målt som tall. Reglene i FR-15, FR-38, FR-39 og FR-58 ligger i kjernen og er testet, blant annet at 🔒-oppgaver ikke sendes og at kalenderutdraget bare dekker 14 dager. | Ja (sikret med regler og tester) | `tests/kjerne/ki-forslag.test.ts`, `tests/kjerne/ki-kontroll.test.ts` |
| Motmål: samtykket forstås | 3 av 5 (mål: minst 4 av 5). Se resultatet og beslutningen over. | Nei | [Brukertest 4.9](../../brukertest/resultater-4-9.md) |

KI-delen er bygget for Claude, men Claude er ikke målt med ekte kall. Etikett og prioritet er målt én gang med en gratismodell hos OpenRouter (avvik 27), som er en proof-of-concept. Tallene sier ikke hvordan Claude ville gjort det.

## Utenfor scope

- Sekundærmålgruppen (enkeltpersoner og små team). Kan bli en utvidelse senere.
- Innlogging, brukerkontoer og synkronisering mellom enheter. Supabase Auth eller annen ekstern lagring kan bli aktuelt i v2, etter NFR-11.
- Ekte brukerdata. v1 brukes og demonstreres bare med test- eller fiktive data.
- Egne etiketter. Egne navn skrives i prosjektfeltet.
- KI-forslag til frist
- Automatisk omplanlegging av økter (FR-52)
- Automatisk henting fra Canvas, Teams eller andre systemer
- Deling og samarbeid mellom brukere
- Mobilapp for iOS eller Android, varsler og påminnelser
- Kalenderintegrasjon (import fra eller eksport til Google Kalender, Outlook o.l.). Kalendervisningen i appen er med (FR-55).

## Åpne spørsmål

| # | Spørsmål | Avgjøres i |
|---|---|---|
| Å-1 | ~~Hvilken Claude-modell skal brukes?~~ Avgjort 2026-11-26: Claude Sonnet 5.5 (`claude-sonnet-5-5`), se [arkitekturen](../../architecture/architecture-G43-grafstrom-haugen-sivakumar-2026-11-26/ARCHITECTURE-SPINE.md) AD-7. | – |
| Å-2 | ~~Hvor lenge lagrer Anthropic API-data, og er Anthropic sertifisert under EU-US Data Privacy Framework?~~ Avklart 2026-11-02: inntil 30 dager, ikke DPF-sertifisert, overføring med SCC. Lagringstiden står i FR-35 og FR-41. Overføringsgrunnlaget er ikke relevant så lenge v1 bare bruker fiktive data (NFR-11). | – |
| Å-3 | ~~Hvem i gruppen er formelt behandlingsansvarlig i personvernerklæringen?~~ Lukket 2026-11-26: ikke relevant for v1, som bare bruker fiktive data. Avgjøres i vurderingen i NFR-11. | – |
| Å-4 | ~~Hvordan skal navn finnes til maskeringen (FR-42)?~~ Avgjort 2026-11-11: navn maskeres ikke. FR-42 gjelder telefonnumre og e-post. | – |
| Å-5 | ~~Lagring i nettleseren: localStorage eller IndexedDB?~~ Avgjort 2026-11-26: localStorage, ett versjonert dokument (arkitekturen AD-3). | – |
| Å-6 | ~~Skal gruppen skrive en kort overføringsvurdering (TIA)?~~ Lukket 2026-11-26: ikke relevant for v1, fordi ingen personopplysninger sendes når bare fiktive data brukes. TIA, DPIA og helseopplysninger i hendelser (art. 9) vurderes i NFR-11 før ekte data. | – |
| Å-7 | ~~Hvilke nøkkelord bruker reserveløsningen (FR-16)?~~ Avgjort i story 2.1 (brukt av reserveløsningen i 4.7): nøkkelordlista står i `kjerne/reserve.ts` og i [spec 2.1](../../stories/spec-2-1-regelbaserte-forslag-fra-nokkelord.md) (Decisions). Målt mot KI-testsettet: 19 av 20 etiketter og 15 av 20 prioriteringer (2026-12-11). | – |
| Å-8 | ~~Hvor mange dager fram til fristen sendes hendelser og økter for (FR-15)?~~ Avgjort 2026-11-26: 14 dager fra i dag, aldri etter fristdagen (arkitekturen AD-9). | – |
