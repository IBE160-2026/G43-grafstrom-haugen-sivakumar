# Prompter fra Stines KI-økter

Promptene Stine skrev til Claude Code i prosjektet, fra 29. oktober til 4. desember 2026, i den rekkefølgen de ble skrevet. Promptene er gjengitt ordrett, også med skrivefeil.

| | |
|---|---|
| **Verktøy** | Claude Code (Claude Opus) med BMAD-skillene i `.claude/skills/` |
| **Kilde** | Prompthistorikken Claude Code lagrer lokalt på Stines PC (`history.jsonl`). Hentet ut 2026-12-08. Historikken på PC-en starter 29. oktober |
| **Hva Claude gjorde** | Står i sesjonsloggene i [`.logs/stine-olsen/`](../../.logs/stine-olsen/), i specene i [`docs/stories/`](../stories/) og i commit-historikken |
| **Tidssone** | Norsk tid |

## Hva som er tatt med og utelatt

- **Med:** prompts som styrte arbeidet: bestillinger («start story 5.1 med bmad-build», «kjør bmad-code-review på 4.4»), spørsmål, beslutninger i specene («1A, 2A, 3A»), valg etter en kodegjennomgang («ta 1 som anbefalt») og korrigeringer av KI («eneste punktet jeg ville rettet på er nr 2»).
- **Utelatt som unødvendig:** rene git-kommandoer («git pull», «push det»), spørsmål om fremdrift («hvordan går det med agenten?», «si fra når den er ferdig»), statusspørsmål («hva skal jeg gjøre nå»), korte bekreftelser («ja», «ja, kjør») og meldinger om verktøyet (innlogging, `/clear`, `npm install`, nytt vindu, GitHub CLI) og en testmelding. Av 270 meldinger står 98 igjen.
- **Personlig eller hemmelig:** promptene inneholder ingen API-nøkler, e-postadresser, telefonnumre eller innlimt tekst. De er lest gjennom før publisering.
- Svarene fra Claude er ikke med, fordi de er lange og står oppsummert i loggene.

«Hva anbefaler du» er tatt med fordi det viser hvordan Stine brukte KI: Stine ba om en anbefaling før valget mellom alternativene Claude la fram, og godtok eller endret den. Korte svar som «1A, 2A, 3A» eller «A, behold» er valg mellom alternativene i en spec. Hva valgene betyr, står under «Beslutninger» i specen for storyen. Valg Stine tok ved å klikke på et alternativ i en spørsmålsdialog fra Claude, står ikke i historikken. De står i specene og sesjonsloggene.

## 2026-10-29

- **18:35** er det mulig å fjerne mappen som heter project- brief. den mappen som er tom

## 2026-11-27

- **18:21** er dette en oppgave i forhold til min del?
- **18:23** start med gjennomgangen av 3.1
- **18:28** hva er kine oppgaver? fått beskjed om å gjennnomgå 3.1 del 1, og fortsette med 2.1, 5.1, 5.2, og 6.4
- **18:29** fullfør gjennomgangen av 3.1 først
- **19:32** kan du vurdere del 1
- **19:33** ja, godkjenn og noter det
- **19:36** ja, start på story 2.1
- **19:37** ja, bruk underagenter
- **19:43** hva anbefaler du
- **19:44** ja, godkjenn og fortsett
- **19:57** start story 5.1 med bmad-build
- **19:59** hva anbefaler du?
- **20:17** start story 5.2 med bmad-build
- **20:21** hva anbefaler du
- **20:31** start story 6.4 med bmad-build
- **20:46** skriv en melding til gruppa om det de må vite

## 2026-11-28

- **16:28** gå igjennom del 2 av 3.1 med bmad-code-review
- **16:32** hva anbefaler du
- **16:34** kan du lese merknadene fra sabrina i spesifiksjonene for 2.1, 5.1, 5.2 og 6.4
- **16:35** lukk punktene og rett de små tingene
- **16:38** ja, start 2.5
- **16:41** 1b, 2a, behold
- **16:42** hva anbefaler du
- **16:43** ja, godkjenn og stopp
- **16:46** /bmad-build docs/stories/spec-2-5-filtrere-og-sortere.md
- **17:17** skriv en melding til Sabrina om 3.1 og 4.1
- **17:21** /bmad-build story 1.6
- **17:25** hva anbefaler du
- **17:27** hv atenker du om de fem valgene i design notes? har et gruppemeldem sett på dette
- **17:30** eneste punktet jeg ville rettet på er nr 2
- **17:31** godkjenn og stopp
- **17:33** /bmad-build docs/stories/spec-1-6-opprette-en-oppgave.md
- **18:02** hva ambefeler du
- **18:06** ja, kjør bmad-build på 4.1
- **18:20** lag en kort oppsummering jeg kan sende til gruppen min

## 2026-11-29

- **20:27** kjør bmad-code-review på 4.4
- **20:55** hva mener du angeånde studielisten? forstår ikke
- **20:59** påvrikes noe om jeg flytter den?
- **20:59** ja flytt den men ikke slett
- **22:08** kjør bmad-code-review på 4.3
- **22:18** ja, start spec for 5.3
- **22:25** hva anbefaler du?
- **22:25** 1A, 2A, 3A
- **22:27** hva anbefaler du
- **22:28** /bmad-build docs/stories/spec-5-3-legge-inn-en-hendelse.md
- **22:29** hva ambefaler du
- **22:30** ok, kjør 1

## 2026-11-30

- **11:11** ja sjekk og review 4.5
- **11:30** ja, kryss dem av og start 5.4
- **11:35** A, A, A, behold
- **11:38** hva anbefaler du
- **11:38** ok, kjør 1
- **12:13** start 5.5
- **12:16** A, behold
- **12:18** velger 2 jeg. skal jeg ta clear og skrive inn linken?
- **12:19** /bmad-build docs/stories/spec-5-5-endre-og-slette-en-hendelse.md
- **13:12** rett funnene Sabrina fant i 5.3
- **13:20** så alt er rettet?
- **13:20** ja, kjør hele e2e og push
- **13:36** ja, start gjennomgangen av 4.6
- **13:42** hva anbefaler du
- **13:46** hva anbefaler du
- **13:46** ja kjør 1
- **13:53** hva anbefaler du
- **15:59** må sabrina reviewe før noe annet kan bli gjort
- **16:01** kan jeg reviewe eller må sabrina?
- **16:16** kunne ikke jeg starte 5.7?
- **16:18** /bmad-build 5.7.
- **16:23** hva anbefaler du
- **20:52** godkjenn og stopp
- **20:57** gå gjennom 4.3
- **21:02** hva anbefaler du
- **21:05** kan begrensingen rettes på i etterkant ?

## 2026-12-01

- **10:07** ja, start med 5.4
- **10:11** svar på funnene i 5.7-specen
- **16:46** ja, start med 5.5
- **16:56** går det ann å rette feilene og så pushe? er vel ikke første gang 5.5 er på review?
- **16:57** ja, gå gjennom 6.5
- **17:02** hva anbefaler du

## 2026-12-02

- **09:58** begynn på gjennomgangen av 6.6
- **10:08** rett specen for 5.7
- **10:11** begynn på testmanuset for 6.7
- **10:23** punkt 2.2 og 2.5 er vel ikke mine punkter?
- **10:24** ja, se på hva 2.5 dekker i dag
- **10:54** ja, skriv testene
- **11:06** ja, start byggingen av 5.7
- **17:02** ja, rett kollisjonen i testdataene
- **17:05** ja, ta Lenas småpunkter i del 3
- **17:07** kan teste 6.6. hva gjør jeg da?

## 2026-12-03

- **09:30** ja, start på rettingene i 5.7
- **09:40** start gjennomgangen av 6.9
- **09:40** ja, start agentene
- **09:54** ta 1 som anbefalt
- **16:26** ja, ta forslagene inn i testmanuset

## 2026-12-04

- **10:53** se over PR-ene
- **10:54** ja, godkjenn PR-ene med kommentar
- **11:01** abhira tar punkt 1
