# Prompter fra Lenas KI-økter

Promptene Lena skrev til Claude Code i prosjektet, fra 27. november til 8. desember 2026, i den rekkefølgen de ble skrevet. Promptene er gjengitt ordrett, også med skrivefeil.

| | |
|---|---|
| **Verktøy** | Claude Code (Claude Opus) med BMAD-skillene i `.claude/skills/` |
| **Kilde** | Prompthistorikken Claude Code lagrer lokalt på Lenas PC (`history.jsonl`). Hentet ut 2026-12-08. Historikken på PC-en starter 27. november |
| **Hva Claude gjorde** | Står i sesjonsloggene i [`.logs/lena-grafstrom/`](../../.logs/lena-grafstrom/), i specene i [`docs/stories/`](../stories/) og i commit-historikken |
| **Tidssone** | Norsk tid |

## Hva som er tatt med og utelatt

- **Med:** prompts som styrte arbeidet: bestillinger («start 3.2», «gå gjennom story 2.5»), spørsmål, beslutninger i specene («1A, 2B, behold»), godkjenninger etter manuell test i nettleseren («alt ser bra ut, godkjenn 2.2») og korrigeringer av KI.
- **Utelatt som unødvendig:** rene git-kommandoer («git pull», «push det»), start og stopp av dev-serveren og åpning av appen eller filer, spørsmål om fremdrift («er den ferdig?», «hvordan går det»), statusspørsmål («hva skal jeg gjøre nå»), korte bekreftelser («ja», «neste» i en gjennomgang), meldinger om verktøyet (innlogging, `/clear`, installasjon, Turbopack-feil og skallkommandoer) og en testmelding fra september. Prompten om sensorveiledningen er også utelatt. Av 299 meldinger står 128 igjen.
- **Personlig eller hemmelig:** promptene inneholder ingen API-nøkler, e-postadresser, telefonnumre eller innlimt tekst. De er lest gjennom før publisering.
- Svarene fra Claude er ikke med, fordi de er lange og står oppsummert i loggene.

Korte svar som «1A, 2A, behold det samlet» er valg Lena tok mellom alternativene Claude la fram i en spec. Hva valgene betyr, står under «Beslutninger» i specen for storyen. «Godkjenn og fortsett» godkjenner specen, så Claude kan skrive koden. Valg Lena tok ved å klikke på et alternativ i en spørsmålsdialog fra Claude, står ikke i historikken. De står i specene og sesjonsloggene.

## 2026-11-27

- **13:39** abhira jobbet en del med sin del (A) igår, jeg skal gjøre del B i stories/epic. kan du fortelle hva jeg bør gjøre nå?
- **13:49** kjør sjekkene for meg
- **13:57** ja, godkjenn 1.1
- **13:59** start gjennomgang av 1.2
- **14:03** kan du fikse alle feilene?
- **14:05** kan du flytte studieliste ut av prosjektet, og legge den en annen plass?
- **14:06** ja, godkjenn 1.2
- **14:09** start gjennomgang av 1.3
- **14:11** ja, godkjenn 1.3
- **14:13** er det min oppgave? og hva skal jeg gjøre før sabrina/stine/abhira må fortsette?
- **14:14** ja, start 1.4
- **14:22** 1a, 2b, behold hele
- **14:23** godkjenn og fortsett
- **14:45** start 1.8
- **14:53** B tenker jeg, så det ikke er for mye informasjon
- **14:56** godkjenn og fortsett
- **15:09** kan du skrive en oppsummering som jeg kan videresende til de andre 3 om hva de må gjøre nå?
- **15:10** kortere oppsummering takk

## 2026-11-28

- **11:18** ja, start gjennomgangen av 1.5
- **11:21** myk opp kanten og godkjenn 1.5
- **11:24** kan jeg se hvordan det ser ut så langt?
- **11:36** ja, start 3.2
- **11:39** 1A, behold
- **11:46** godkjenn og fortsett
- **12:01** start 3.3
- **12:06** start 2.8
- **12:14** vent på gjennomgangen
- **12:20** gi meg en kort oppsummering jeg kan skrive til jentene
- **12:25** start 2.7
- **13:10** alt ser veldig bra ut! jeg har testet å omstarte siden, og fargene og navn beholdes som sist!
- **13:13** ja, alt er i orden
- **13:19** start 3.3
- **13:21** godkjenn og fortsett
- **13:50** hva er e2e?

## 2026-11-29

- **01:54** start gjennomgangen av 1.7
- **01:58** alt ser bra ut, godkjenn 1.7
- **13:18** 2.2 ja
- **13:24** alt ser bra ut, godkjenn 2.2
- **13:29** start gjennomgangen av 2.3
- **13:58** kan du gjøre punkt 2
- **14:00** ser bra ut
- **14:01** godkjenner
- **14:01** start gjennomgangen av 2.4
- **14:05** det ser bra ut
- **14:06** godkjenn med knappene øverst
- **14:07** start 3.4
- **14:12** 1A, 2A, behold det samlet
- **14:13** godkjenn og fortsett
- **15:04** kjempefint. ser bra ut. push til git
- **15:05** stopp serveren, start 3.5
- **15:07** godkjenn og fortsett
- **15:26** 3.6 start
- **15:27** godkjenn og fortsett
- **16:16** kjempefint. det fungerte godt. push til git
- **16:18** start 3.7
- **16:26** 1A, 2A, behold det samlet
- **16:27** godkjenn og fortsett
- **16:51** ser bra ut
- **16:53** gå gjennom 4.2
- **16:58** kan du fikse alle "gjør"
- **16:59** godkjenner
- **21:07** kan du fordele alt som er igjen uten eier mellom oss 4
- **21:15** fin fordeling. kan du lagre det, pushe det til github så de andre kan spørre "hva skal jeg gjøre" også får de sin egen fordeling sendt
- **21:18** gå gjennom story 2.5
- **21:21** kan du teste det i nettleseren for meg
- **22:09** yes alt fungerer, godkjenner
- **22:11** start på story 4.10
- **22:22** godkjenn og fortsett
- **22:45** 2.6 kjør
- **22:55** alt fungerer, godkjenner
- **22:58** start på e2e-testen for KI-bryteren
- **23:03** neida de vet hva de skal gjøre. start med 4.3 du
- **23:04** så vi må betale penger?
- **23:06** ja vent med dette.
- **23:11** har vi alle API nøkkel?`
- **23:15** ja abhira forsetter med 4.3 isteden. push til git
- **23:20** da er det nok bedre abhira kjører 4.8 pgså, hvis den krever API

## 2026-11-30

- **15:22** hei. da tenker jeg vi fortsetter. hvordan fungerer det med testingen? skal dette deles med noen privat som får en link og gir tilbakemelding?
- **15:28** okei venter med testene. vi må vell gjøre ferdgi alt først?
- **15:32** ja, ta 4.8
- **15:36** gjør det du anbefaler
- **15:38** rett linja i testmanuset
- **15:44** alt fungerte, godkjenn 4.7
- **15:46** skriv specen for 5.6
- **15:49** 1B, 2B, behold
- **15:50** godkjenn og stopp
- **19:40** ja, ta 6.1
- **19:46** alt fungerte, godkjenn 6.1
- **19:56** skriv KORT melding til gruppa med hva jeg venter på
- **21:01** ja, ta 6.2
- **21:02** alt fungerte, godkjenn 6.2
- **22:31** start gjennomgang av 6.3
- **22:34** alt ok, godkjenn 6.3

## 2026-12-01

- **12:01** vis meg endringene Abhira gjorde i testmanus 4.9
- **12:02** godta forslagene og rydd manuset
- **12:06** ja, start bmad-build på 5.6
- **13:39** 6.8 da
- **14:39** hva anbefaler du?
- **14:39** ja, godkjenn og stopp
- **14:40** /bmad-build docs/stories/spec-6-8-merker-pa-okter-som-kolliderer-eller-ligger-etter-fristen.md
- **16:19** /bmad-walkthrough docs/stories/spec-okter-i-kalender-rutenett.md
- **16:22** gjør det du anbefaler
- **16:25** godkjenn, men noter begge punktene til Abhira

## 2026-12-02

- **05:38** git pull og start gjennomgangen av Kalender del 2
- **05:41** alt virker, godkjenn del 2 og rettingen
- **05:43** ta retro-tiltaket med knappestilene
- **05:52** push og ta tiltak 7 med bekreftelsesdialogen
- **06:04** push og ta neste retro-tiltak
- **06:08** ta de tre små og begrunn tekstsjekken
- **13:43** skriv beskjeden til Abhira
- **13:51** sendt, lukk punktene i issues.md
- **13:52** push og skriv beskjedene til Stine og Sabrina
- **13:53** sendt, lukk punktene i issues.md
- **13:53** push og skriv beskjeden til gruppa
- **13:55** sendt, lukk punktene i issues.md
- **16:49** ja, gå gjennom del 3 i testmanuset
- **16:51** ja skrik kort mld til stine
- **16:53** sendt, legg det inn i issues.md

## 2026-12-06

- **20:34** ja, kryss dem av

## 2026-12-08

- **15:21** jeg ønsker å prøve brukertesten selv som en test med gruppen for å se hvordan testbrukerne gjør det. kan du åpne den?
- **15:31** vi har planlagt å kjøre brukertesten 10.12.Abhira kjører alle 5. rekker vi resten før innlevering 15.12. Rekker vi å sette opp en openrouter også?
- **15:36** hva menes med tellingen? kan du endre til at abhira teller opp og fyller ut 11-12.12.
- **15:37** ja, rett de også
- **15:38** vi ønsker å sette opp openrouter, med de 4 betingelsene. bør vi sette det opp før eller etter brukertesten?
- **15:42** gruppen er enig om at vi bruker 7fc7cd7 som commit for brukertest 4.9, siden hele e2e-suiten er grønn der.
- **15:43** hva var del 3 vi måtte endre på?
- **15:44** endre datoene slik at det blir rett for testene 10.12
- **16:02** ja, lag docs/prompts/lena.md
