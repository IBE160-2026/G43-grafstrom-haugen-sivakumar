---
name: dueNext – avvik fra PRD
status: applied
created: 2026-11-11
sources:
  - docs/prds/prd-G43-grafstrom-haugen-sivakumar-2026-11-02/prd.md
  - docs/ux-designs/ux-G43-grafstrom-haugen-sivakumar-2026-11-09/DESIGN.md
  - docs/ux-designs/ux-G43-grafstrom-haugen-sivakumar-2026-11-09/EXPERIENCE.md
---

# dueNext – avvik fra PRD

Denne fila samler valgene fra UX-arbeidet ([DESIGN.md](DESIGN.md) og [EXPERIENCE.md](EXPERIENCE.md)) som avviker fra PRD-en. Alle avvikene ble innarbeidet i PRD-en 2026-11-11.

| # | Endring | Berørt i PRD |
|---|---|---|
| 1 | **Hendelser** som egen type med start, slutt og gjentakelse (Ingen / Hver uke / Annenhver uke). Slutt før start = neste dag. Endre/Slett på én forekomst spør «Bare denne / Denne og alle senere». | Ny funksjon. Begreper, F1, F4 |
| 2 | **KI-foreslåtte økter** (enkel variant, ingen automatisk omplanlegging) og **«Foreslå ny tid»** som eget KI-kall. Ingen øktforslag og ingen «Foreslå ny tid» med KI av, KI utilgjengelig eller 🔒. Da finnes bare manuelle økter. | F2, F3, FR-5 presiseres (KI setter fortsatt aldri frist), FR-19, suksesskriterier, KI-testsett |
| 3 | **Mer data til KI:** frist, hendelser (dato, tid og tittel), eksisterende økter som «opptatt», begrenset til en periode fram til fristen | FR-15, FR-35, FR-37, FR-41, motmål |
| 4 | FR-38 «privat» heter **«🔒 Ikke send til KI»** (unngår forveksling med etiketten Privat). Gjelder også hendelser, men med egen etikett **«🔒 Skjul tittel for KI»**, fordi tidspunktet fortsatt sendes. 🔒 betyr ingen KI for oppgaven, heller ikke omplanlegging. | FR-38 |
| 5 | Ny innstilling **«Send hendelsestitler til KI»**, standard på | FR-39 / ny FR |
| 6 | **Økters livssyklus** (EXPERIENCE.md → KI-planlegging): økter i smartlister og gruppeantall, passerte økter i Forfalt, økter følger oppgaven til Arkiv og tilbake, slettes med oppgaven | FR-21, FR-30, FR-32, FR-34 |
| 7 | **Kalender**-visning i appen (ikke integrasjon) | Utenfor scope-lista, F4 |
| 8 | Smartlister: **Forfalt øverst** | FR-20 |
| 9 | «Fullførte» heter **Arkiv** og er egen fane | FR-29 |
| 10 | **Profil** med lokalt fornavn, som aldri sendes til KI eller serveren | F6, personvernerklæring |
| 11 | **Prosjekter** kan slettes i Innstillinger | F1 |
| 12 | **Utseende**: Lys / Mørk / Følg systemet og 6 temaer | Ny |
| 13 | Personvern og data ligger i Innstillinger. Lenken «Personvernerklæring» står nederst på hver side (mobil) og nederst i sidemenyen (PC), se EXPERIENCE.md → Information Architecture. Sidemenyen har også «Personvern og data». | F6, FR-41 |
| 14 | **Filter:** etikett som filterknapper, prioritet, frist og prosjekt i et «☰ Filter»-ark. Kravet er oppfylt; løsningen dokumenteres. | FR-26 |
| 15 | **Sortering:** valgene er Frist (standard) / Prioritet / Nyeste | FR-25 |
| 16 | **Reserveløsningen:** PRD-teksten «Forslag basert på nøkkelord – KI var ikke tilgjengelig» brukes ordrett. I tillegg får hver rad merket «regelbasert». | FR-18 |
| 17 | **Ny samtykketekst** (EXPERIENCE.md → Personvern og data – fastsatte tekster): uttrykkelig samtykke til helseopplysninger, også i hendelser, SCC og Anthropic Ireland, inntil 2 år, lenke til erklæringen, frivillighet og tilbaketrekking. Samtykket lagres med dato og tekstversjon. | FR-35 |
| 18 | **KI-påminnelse** i tre varianter, også for hendelser og skrivefeltet | FR-37 |
| 19 | **Slett alle data** omfatter hendelser, økter, fornavn, tema, prosjekter og samtykke, og appen går til Førstegangsoppsett | FR-40 |
| 20 | **Eksport/import** omfatter hendelser, økter og fornavn. Import **erstatter** alle data etter bekreftelse, og importerte oppgaver sender ingenting til KI før teksten endres. Eksport har advarsel. | FR-43 |
| 21 | Skissens «Navn, telefon og e-post sendes aldri» er forkastet. Teksten er «Skriv ikke navn, telefonnummer eller helseopplysninger – appen fjerner dem ikke automatisk.» til FR-42 eventuelt bygges. FR-42 bør også gjelde hendelsestitler. | FR-42 |
| 22 | **Personvernerklæringen** nevner planlegging som formål, ingen automatiske avgjørelser, at reserveløsningen ikke sender noe, aldersgrense 13 år og lokal lagring av fornavn, tema og samtykke | FR-41 |
| 23 | Serveren logger heller ikke **hendelser og økter** | NFR-3 |
| 24 | Mer data med mulig art. 9-innhold må tas med i overføringsvurderingen og en eventuell DPIA | Å-6 |

## Avvik fra UX etter 2026-11-11

| # | Endring | Berørt |
|---|---|---|
| 25 | **Foreslått økt-rad** (`suggested-session-row`) viser datoen i tillegg til ukedagen: «Man 7. des 08:00–10:00» i stedet for eksempelet «Man 08:00–10:00» i DESIGN.md og EXPERIENCE.md. Perioden for øktforslag er opptil 14 dager, så samme ukedag kan komme to ganger. Året vises bare når det er et annet år (spec 6.6, beslutning 3B, Sabrina 2026-12-02). | DESIGN.md, EXPERIENCE.md (UX-DR23). Ikke PRD-en |

## Godtatte avvik fra PRD i det som er bygget

| # | Avvik | Berørt i PRD |
|---|---|---|
| 26 | **Importerte oppgaver kan sende til KI før teksten endres.** FR-43 sier at importerte oppgaver ikke sender noe til KI før teksten endres. Etter 6.5 gir en endret frist et øktkall (`TABELL.frist` i `kjerne/ki-trigger.ts`), og appen skiller ikke importerte oppgaver fra andre. Det skjer bare etter at studenten har svart ja til KI på nytt etter importen (samtykket følger ikke med, `kjerne/import.ts`). Å rette det krever et merke på oppgaven og dermed ny skjemaversjon. Godtatt av Abhira 2026-12-02 etter retrospektiven for Epic 3 (`docs/stories/epic-3-retro-2026-12-01.md`); PRD-en revideres senere. | FR-43 |
| 27 | **OpenRouter som proof-of-concept for KI-kallet** (spec 4.11). Med `KI_LEVERANDOR=openrouter` hentes KI-forslagene fra en gratismodell hos OpenRouter i stedet for Claude fra Anthropic, fordi gruppa ikke betaler for API-kall (faglærer 2026-11-30). Personverntekstene (samtykke, demo-advarsel, erklæring og «Lagring» i innstillingene) nevner fortsatt Anthropic og endres ikke. Kallet sender ikke `data_collection: "deny"`, så leverandøren kan trene på det som sendes. Derfor er det av som standard og brukes bare med fiktive data. Sensor kan slå det på med sin egen gratisnøkkel (endret 2026-12-11, til godkjenning hos gruppa). Kontrollen i kjernen og reserveløsningen er uendret. Vedtatt av gruppa 2026-12-08, beslutninger av Lena 2026-12-08. | AD-7, FR-35, FR-41, NFR-3 (leverandør) |
| 28 | **«✦» vises også på sammendrag studenten har skrevet selv.** DESIGN.md sier at oppgavekortet viser et *godtatt KI-sammendrag* med «✦». Skriver studenten sammendraget selv i *Endre*, vises det også med «✦» i detaljen og på kortet, som om det kom fra KI. Feilen fantes før 4.6, fordi *Endre* har hatt feltet Sammendrag siden 1.7 (gjennomgang av 4.6, funn B3, se `docs/stories/deferred-work.md`). Å rette det krever at oppgaven lagrer hvor sammendraget kom fra, og dermed ny skjemaversjon. Godtatt for v1 av gruppa på møtet 2026-12-11 (sak 2a). | Ikke PRD-en. DESIGN.md (`task-card`) |
| 29 | **«Tilbake» med tekst og *Fullfør* som sekundærknapp.** I brukertest 4.9 trykket tre av fem testbrukere (T1, T2, T4) på *Fullfør* i oppgavedetaljen da de ville gå tilbake eller lagre, og oppgaven havnet i Arkiv (`docs/brukertest/resultater-4-9.md`). Tilbakepila var bare et ikon, mens *Fullfør* var en stor primærknapp. Gruppa vedtok 2026-12-11 (sak 1c, alternativ A og B) at pila får den synlige teksten «Tilbake», og at *Fullfør* får sekundærstil med samme ord og hake. Abhira bestemte samme dag at «Tilbake» med tekst gjelder alle fire sidene med tilbakepil (oppgavedetaljen, hendelsesdetaljen, skjemaet Ny/Endre og Personvern og data), som går lenger enn vedtaket. *Slett* beholder farestil, og *Fullfør* i dialogen «Fullføre likevel?» er fortsatt primær (spec `docs/stories/spec-1c-fullfor-og-tilbake.md`). | Ikke PRD-en. DESIGN.md (`detail-panel`: «*Fullfør* (primær)») og mockupen `mockups/key-detalj.html` |
