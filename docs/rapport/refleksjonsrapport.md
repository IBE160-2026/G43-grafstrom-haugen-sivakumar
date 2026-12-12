# Refleksjonsrapport – Programmering med KI

> **Utkast laget med Claude Code 2026-12-09 fra malen i Canvas og sporene i repoet.**

> Fakta, tall og lenker er hentet fra repoet. Avsnitt merket ✏️ er refleksjon som gruppa må skrive eller bekrefte selv, særlig 7.4, som er individuell. Fjern denne boksen og alle ✏️-merker før levering.

# 1. Gruppeinformasjon

**Gruppenavn:** G43 (repo: `G43-grafstrom-haugen-sivakumar`)

**Gruppemedlemmer:**

- Lena S Grafstrom – ✏️ [Student-ID]
- Sabrina Haugen – ✏️ [Student-ID]
- Abhira Sivakumar – ✏️ [Student-ID]
- Stine-Sofie Wisnes Olsen – ✏️ [Student-ID]

**Dato:** 15.12.2026

**Repository:** ✏️ [https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar]

# 2. Utviklingsprosessen

## 2.1 Oversikt over prosjektet

Vi har laget **dueNext**, en norsk oppgaveapp for studenter som har skole, jobb og privatliv på samme liste. Tesen er: *KI foreslår, regler sorterer, studenten bestemmer.*

Studenten skriver oppgaven med egne ord, og appen foreslår etikett (Skole, Jobb eller Privat), prioritet og et kort sammendrag. Studenten godtar eller endrer hvert forslag. Regler sorterer oppgavene i smarte lister: Forfalt, I dag, Denne uken, Senere og Ingen frist. I tillegg har appen hendelser (forelesninger, vakter, også gjentakende), en kalender med månedsvisning, og arbeidsøkter som KI kan foreslå rundt hendelsene og fram mot fristen.

Personvern var et hovedmål. KI brukes bare etter samtykke. Oppgaver kan merkes «🔒 Ikke send til KI», telefonnumre og e-post maskeres før sending, og alt lagres bare i nettleseren. Appen virker også helt uten KI: da lager en regelbasert reserveløsning forslag ut fra nøkkelord.

Hovedmålet var å la studenten bruke mindre tid på å sortere og prioritere, og mer tid på selve oppgavene, uten å gi fra seg kontrollen til KI. Se [README](https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/blob/main/README.md) og [product brief](https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/blob/main/docs/product-brief.md).

## 2.2 Arbeidsmetodikk

**Fordeling av oppgaver.** Arbeidet ble delt i 6 epics og 50 stories ([epics.md](https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/blob/main/docs/epics.md)). Stories ble fordelt i fire spor etter avhengigheter, og hver story hadde én eier. Eier og status står i [sprint-status.yaml](https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/blob/main/docs/stories/sprint-status.yaml). 29.11 fordelte vi resten på nytt, fordi to spor var ferdige og to hadde mye igjen («Ny fordeling 2026-11-29» i epics.md). Vi jobbet i par for gjennomganger: Abhira og Lena gikk gjennom hverandres stories, og Sabrina og Stine gjorde det samme. En story var ferdig først når en annen i gruppa hadde godkjent den.

**Verktøy for samarbeid.**

- **Git og GitHub:** Fram til 4.12 jobbet vi direkte på `main`. Det ga rebase-konflikter når flere jobbet parallelt, og commit-hasher i loggene ble feil etter rebase. Fra 4.12 gikk kodeendringene gjennom en egen gren og en pull request. Noen logger og endringer i denne rapporten ble fortsatt lagt rett på `main`.
- **Teams:** til møter og avklaringer.
- **Zoom:** til brukertesten. «Gi kontroll» i Teams virket ikke med testbrukere utenfor HiMolde, så alle fem testbrukerne styrte testlederens skjerm med fjernstyring i Zoom.
- **Felles filer i repoet som «issue tracker»:** `.logs/<person>/issues.md` for egne åpne punkter og [deferred-work.md](https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/blob/main/docs/stories/deferred-work.md) for felles punkter som ble utsatt.

**Samarbeidet i Teams.** Store deler av planleggingen ble gjort på «én skjerm». Abhira delte skjermen i Teams, og vi tok de fleste beslutningene sammen, både i product brief, PRD, design og arkitektur. Vi møttes omtrent annenhver uke og fordelte oppgaver mellom møtene. Fordi alle beslutningene ble tatt sammen og på én PC, var det lite som sto i konflikt i starten. Det ble vanskeligere i implementasjonen. Da delte vi arbeidet mellom oss etter epics og stories, og jobbet hver for oss på egen maskin. Når flere jobbet nesten samtidig, kom `pull` og `push` i konflikt med hverandre. Det var en av grunnene til at vi gikk over til egne grener og pull requests fra 4.12.

**Bruk av KI-verktøy.** Alle fire brukte Claude Code i terminalen med metoden BMAD (se 2.3). KI ble brukt i alle faser: til å skrive og validere planleggingsdokumentene, til å skrive spec og kode for hver story, til kodegjennomgang og til retrospektiver. Hver KI-økt ble avsluttet med en sesjonslogg (Oppgave, Plan, Resultat, Åpne punkter) med skillen `sesjonslogg` fra faglærer. Det finnes omtrent 170 slike logger i `.logs/`. Promptene fra øktene ligger i [docs/prompts/](https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/tree/main/docs/prompts), og en samlet oversikt over sporene står i [prosess-og-ki-bruk.md](https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/blob/main/docs/prosess-og-ki-bruk.md).

## 2.3 Teknologi og verktøy

- **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4
- **Tilstand og validering:** Zustand (butikken), Zod (kontrakten for KI-svar og lagringsformatet)
- **Backend:** en serverrute i Next.js (`/api/ki`) som kaller Claude API med `@anthropic-ai/sdk`. Nøkkelen ligger bare på serveren i `.env.local`.
- **Database:** ingen. Data lagres i nettleseren (`localStorage`) i et versjonert format med migrering (story 1.2). Det var et bevisst valg etter tilbakemeldingen på briefen: innlogging og synkronisering ville gitt mye ekstra arbeid og mer personvernrisiko.
- **KI i appen:** Claude API (Anthropic), med en mock for testing (`KI_MOCK=1`) og en regelbasert reserveløsning (`kjerne/reserve.ts`)
- **KI-verktøy i utviklingen:** Claude Code (Claude Opus)
- **Metode:** BMAD v6, et rammeverk med faste «skills» for hver fase: `bmad-product-brief`, `bmad-prd`, `bmad-ux`, `bmad-architecture`, `bmad-create-epics-and-stories`, `bmad-build`, `bmad-code-review`, `bmad-walkthrough` og `bmad-retrospective`
- **Testing:** Vitest (enhetstester for kjernen, butikken og serveren), Playwright med axe (ende-til-ende og tilgjengelighet på mobil og PC), og et eget KI-testsett med 20 oppgavetekster og planleggingscaser ([tests/ki-testsett/](https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/blob/main/tests/ki-testsett/README.md))
- **Andre verktøy:** VS Code, Git og GitHub, ESLint (med egne regler som håndhever arkitekturen), Teams og Zoom

## 2.4 Utviklingsfaser

**Fase 1: Planlegging (september – 26. november)**

Planleggingen gikk i fem steg. Hvert steg ble laget med KI, og hvert dokument ble brukt som grunnlag for det neste.

1. **Product brief** ([product-brief.md](https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/blob/main/docs/product-brief.md)). Første versjon beskrev problemet (oppgaver spredt i Canvas, Teams og egne notater), løsningen (KI foreslår tre felt, regler håndterer frister og smarte lister) og suksesskriterier. Faglærer ga tilbakemelding 6.10 ([tilbakemelding-product-brief.md](https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/blob/main/tilbakemelding-product-brief.md)). Det som var bra, var den tydelige kjerneopplevelsen og skillet mellom regler og KI. De tre viktigste endringene vi ble bedt om å gjøre:
  - gjøre suksesskriteriene testbare, for eksempel med et fast testsett på 20 oppgavetekster
  - avklare om innlogging trengs i v1
  - legge en plan for språkmodellen, nøkkelen og hva som skjer når KI ikke svarer, slik at sensor kan kjøre appen uten vår nøkkel

Vi reviderte briefen 29.10: Claude API som språkmodell, ingen innlogging (bare lokal lagring), testbare suksesskriterier, fem smarte lister og faste etiketter. Samme dag laget vi KI-testsettet med 20 oppgavetekster og forventet etikett og prioritet, og `.env.example` for nøkkelen.

2. **PRD** ([prd.md](https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/blob/main/docs/prds/prd-G43-grafstrom-haugen-sivakumar-2026-11-02/prd.md)). PRD-en ble laget 2.11 med `bmad-prd`, med briefen og tilbakemeldingen som grunnlag. Alle promptene fra økta er lagret ordrett, med hva Claude gjorde etter hver ([prompts.md](https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/blob/main/docs/prds/prd-G43-grafstrom-haugen-sivakumar-2026-11-02/prompts.md)). KI-en laget også fire research-notater om personvern (GDPR, Anthropics lagringstid og dataoverføring), og beslutningene ble ført i en logg (`.memlog.md`). PRD-en ble validert tre ganger med en kvalitetsrubrikk. Første validering ga 6 høye funn, blant annet at det var uklart hva som skulle til for at økter og hendelser var ferdige. Alle ble rettet før neste runde. Den ferdige PRD-en har 65 funksjonelle krav (FR) og 12 ikke-funksjonelle krav (NFR), og krav-ID-ene ble brukt videre i epics, specer og kode.

Faglærer ga tilbakemelding på PRD-en 12.11 ([tilbakemelding-prd.md](https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/blob/main/docs/prds/prd-G43-grafstrom-haugen-sivakumar-2026-11-02/tilbakemelding-prd.md)). Det som fungerte, var ærlige avveininger (særlig FR-58), testbare grenser og reserveløsningen. Den største risikoen var størrelsen: briefen var vurdert som «enkel», mens PRD-en nå hadde 64 FR-er med hendelser, økter og kalender, og bare 8 var merket Bør. Vi fulgte rådet og la inn **tre leveranseskiver** med en avtalt kuttrekkefølge: (1) oppgaver, lister og reserveløsning, (2) personvern og KI-forslag, (3) hendelser, økter og kalender, som skulle kuttes først. Vi gjorde også flere krav målbare, koblet brukerreisene til kravene og la til grenser for KI-kallet (tidsfrist og kallgrense, NFR-12).

3. **UX** ([DESIGN.md](https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/blob/main/docs/ux-designs/ux-G43-grafstrom-haugen-sivakumar-2026-11-09/DESIGN.md) og [EXPERIENCE.md](https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/blob/main/docs/ux-designs/ux-G43-grafstrom-haugen-sivakumar-2026-11-09/EXPERIENCE.md)). UX-arbeidet 9.–11.11 ga mockups, brukerreiser og fastsatte tekster. Det var her prosjektet vokste mest (se refleksjonsspørsmål 2 under). Valgene som avvek fra PRD-en, 26 i alt, ble samlet i [prd-avvik.md](https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/blob/main/docs/ux-designs/ux-G43-grafstrom-haugen-sivakumar-2026-11-09/prd-avvik.md) og tatt inn i PRD-en 11.11.
4. **Arkitektur** ([ARCHITECTURE-SPINE.md](https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/blob/main/docs/architecture/architecture-G43-grafstrom-haugen-sivakumar-2026-11-26/ARCHITECTURE-SPINE.md)). 17 arkitekturbeslutninger (AD-1 til AD-17), for eksempel at kjernelogikken skal være ren (ingen nettleser-API-er, «nå» sendes inn som parameter) og at bare `lib/storage` får røre `localStorage`. Flere av reglene håndheves av ESLint.
5. **Epics og stories** ([epics.md](https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/blob/main/docs/epics.md)). 6 epics og 50 stories med akseptansekriterier, arbeidsdeling i spor og en tidsplan fram til 15.12 med et sjekkpunkt 9.12.

**Hvordan vi brukte KI i planleggingen.** KI var mer enn en skrivehjelp. Den stilte spørsmål om det vi ikke hadde bestemt, la fram valg med konsekvenser og validerte dokumentene mot en rubrikk. Vi tok beslutningene. Prompten «Nei. Lag PRD» (prompt 4 i prompts.md) startet PRD-økta, og resten av økta var en dialog der KI-en spurte og vi svarte. Faglærers tilbakemeldinger var også laget med KI-støtte, men det var vi som vurderte og innarbeidet dem.

**Refleksjonsspørsmålene fra tilbakemeldingen på PRD-en.**

*1. FR-58 begrunner standarden «titler sendes». Hvordan kom vi fram til avveiningen, hva foreslo KI-assistenten, og hva endret vi selv?*

FR-58 handler om at titlene på hendelser (for eksempel «Nattevakt» eller «Legetime») sendes til KI som standard, slik at KI kan foreslå bedre økter, for eksempel ikke rett etter en nattevakt. Valget ble tatt i UX-arbeidet og er ført som «gruppas valg, bevisst avveining» i beslutningsloggen. KI-assistenten viste konsekvensene: samtykket, personvernerklæringen og «Hva sendes til KI» måtte nevne hendelser, og det måtte finnes en måte å holde en tittel unna på. Det ble til «🔒 Skjul tittel for KI» og en bryter i Personvern og data. I valideringen av PRD-en beholdt vi standarden, men flyttet forbeholdet om personvernkonsekvensvurdering (DPIA) til NFR-11, fordi v1 bare skal brukes med fiktive data. I gruppa var alle enige om at titlene skulle sendes som standard. Det vi la til selv, var at studenten alltid skal kunne holde en tittel unna KI med låsen. Vi ville valgt det samme i dag, fordi KI ikke er like nyttig som hjelp hvis den ikke får se titlene.

*2. PRD-en vokste fra briefens «enkle» oppgaveapp til hendelser, økter og kalender. Hvem tok initiativet, og hvordan vurderte vi om vi rakk å teste det?*

Utvidelsen kom fra brukerreisene gruppa selv fortalte i UX-arbeidet: Ida, som legger inn håndballkamp og jobbvakt og vil ha innleveringen delt i økter, og Sara, som har turnus i praksis og hjemmeeksamen. Bak reisene lå en tanke vi hadde i gruppa: mange studenter har deltidsjobb ved siden av studiet, og jobben tar tid som ellers kunne gått til skolearbeid. Da holder det ikke å vite hva som haster. Studenten må også tenke over hvordan uka legges opp, slik at det faktisk blir tid til oppgavene rundt vaktene. KI-assistenten merket at reisene innførte funksjonalitet utenfor PRD-en, og foreslo å ta den inn som avvik. Gruppa valgte en enkel variant: KI foreslår økter, studenten godtar eller endrer hver, og ingen automatisk omplanlegging. Initiativet var altså vårt, mens KI-en gjorde det lett å si ja, fordi den skrev ut konsekvensene raskt. Testbarheten vurderte vi først etter faglærers tilbakemelding: leveranseskiver med skive 3 kuttes først, et sjekkpunkt 9.12, et utvidet KI-testsett med planleggingscaser og en egen brukertest for planlegging (6.7). Til slutt ble alle tre skivene bygget. Vi er veldig fornøyde med utvidelsen. Hendelser og økter gjør det enklere for studenten å fordele oppgavene sine utover uka, og Kalender gir bedre oversikt. Utvidelsene gjør appen ryddigere og bedre for brukeren, og i brukertesten klarte alle fem å legge inn en hendelse og godta en økt uten hjelp.

**Fase 2: Utvikling (26. november – 15. desember)**

Planleggingen ga få og store dokumentcommits, mens hver story ga mange små. Derfor ligger de fleste commitene i ukene 48–50.

Hver story fulgte samme løp med KI:

1. **Spec før kode.** `bmad-build` skrev en spec med intensjon, grenser, en I/O-matrise og oppgaver. Spørsmål KI-en ikke kunne avgjøre, ble lagt fram som valg (for eksempel «1A, 2B»), og eieren bestemte. Specen ble låst før koden ble skrevet. Det er over 50 specer i [stories/](https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/tree/main/docs/stories).
2. **Kode og tester.** KI-en skrev koden og testene i akseptansekriteriene.
3. **Gjennomgang.** En annen i gruppa kjørte `bmad-code-review`, der flere KI-gjennomgåere ser på diffen hver for seg, eller `bmad-walkthrough`, og testet i nettleseren på mobil og PC. Hvert funn ble vurdert som rettet, utsatt eller avvist i en «Review Triage Log» i specen.
4. **Godkjenning** som egen commit, og status `done` i sprint-status.yaml.

Etter epicene kjørte vi retrospektiver med `bmad-retrospective` ([Epic 1](https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/blob/main/docs/stories/epic-1-retro-2026-12-01.md), [2](https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/blob/main/docs/stories/epic-2-retro-2026-12-01.md), [3](https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/blob/main/docs/stories/epic-3-retro-2026-12-01.md), [4](https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/blob/main/docs/stories/epic-4-retro-2026-12-10.md), [5](https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/blob/main/docs/stories/epic-5-retro-2026-12-04.md), [6](https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/blob/main/docs/stories/epic-6-retro-2026-12-10.md)). De ga tiltak med eier, for eksempel ESLint-regler for arkitekturen og felles knappestiler.

Ved slutten av prosjektet hadde `main` over 740 commits, over 1300 enhetstester og over 900 ende-til-ende-tester som var grønne. Brukertesten (4.9 og 6.7) ble kjørt 9.12 med fem testbrukere ([testmanus-4-9.md](https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/blob/main/docs/brukertest/testmanus-4-9.md)). Abhira var testleder for alle fem, og testbrukerne styrte testlederens skjerm over Zoom. Målet var minst 4 av 5 på hvert punkt:

| Mål | Resultat |
|---|---|
| Opprette en oppgave og endre et KI-forslag uten hjelp innen 5 minutter | 5 av 5 (median 2:22), nådd |
| Forstå samtykket (riktig svar på begge spørsmålene) | 3 av 5, **ikke nådd** |
| Legge inn en hendelse og godta en økt uten hjelp innen 5 minutter (6.7) | 5 av 5 (median 2:17), nådd |

De to som svarte feil om samtykket, hadde ikke lest teksten, mens alle som leste den helt eller delvis, svarte riktig. Problemet er altså at teksten blir hoppet over, ikke at den er uklar. Tre av fem (T1, T2 og T5) sa også selv at de sjelden leser samtykketekster og ofte godtar dem uten å lese, også T2, som leste hele teksten under testen. Det viktigste funnet i bruken var at tre av fem trykket på *Fullfør* i oppgavedetaljen da de ville gå tilbake, slik at oppgaven havnet i Arkiv. To skrev fristen i tittelen før de fant fristfeltet. Alle fem la inn vakten som hendelse, fant den i Kalender og fant øktforslagene via ✦-prikken uten hjelp. Testen har klare begrensninger: forslagene kom fra den regelbaserte reserveløsningen og en forberedt importfil, ikke fra ekte KI, og fem testbrukere gir et bilde av de vanligste problemene, ikke sikre tall. Alle resultater og funn står i [resultater-4-9.md](https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/blob/main/docs/brukertest/resultater-4-9.md).

# 3. Utfordringer og løsninger

## 3.1 Tekniske utfordringer

**Utfordring 1: Ingen ekte kall til Claude**

- **Problem:** KI-delen er bygget for Claude API, men kontoen hadde ikke kreditt. Det eneste ekte kallet (29.11) ga en feil om for lav kreditt. Faglærer bestemte 30.11 at gruppa ikke skulle betale for API-kall. Dermed ble ikke forslagene fra Claude målt mot testsettet (story 4.8), der målet var minst 16 av 20 riktige etiketter og 14 av 20 prioriteringer.
- **Løsning:** Vi hadde allerede planlagt for at KI kunne mangle, etter tilbakemeldingen på briefen. Appen har en mock for tester og en regelbasert reserveløsning som brukes når KI ikke svarer. Reserveløsningen ble målt mot testsettet: 19 av 20 riktige etiketter og 15 av 20 riktige prioriteringer. Begrensningen er dokumentert i [README for KI-testsettet](https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/blob/main/tests/ki-testsett/README.md) og [spec 4.3](https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/blob/main/docs/stories/spec-4-3-claude-kallet.md). Øktforslagene i brukertesten kom fra en forberedt importfil, siden reserveløsningen aldri foreslår økter. 8.12 koblet vi appen til en gratismodell hos OpenRouter ([story 4.11](https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/blob/main/docs/stories/spec-4-11-openrouter-proof-of-concept.md)) og fikk ekte KI-forslag på noen fiktive oppgaver. 12.12 målte vi gratismodellen mot testsettet: 16 av 20 etiketter (nådd) og bare 5 av 20 prioriteringer (ikke nådd). Tre oppgaver fikk ikke svar i tide og teller som bom. Det er én kjøring med én modell og sier ikke hvordan Claude ville gjort det ([målingen](https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/blob/main/tests/ki-testsett/README.md)).
- **KI sin rolle:** KI skrev både integrasjonen, mocken og reserveløsningen, og hjalp oss å skrive begrensningen ærlig. Men KI kunne ikke løse at selve tjenesten ikke var tilgjengelig. Integrasjonen med Claude er ferdig, men vi har ikke sett den virke med ekte svar.

**Utfordring 2: Tid, dato og sommertid**

- **Problem:** Hendelser kan gå over midnatt (nattevakter), gjentas hver uke eller annenhver uke, og økter skal ikke kollidere med dem. Tester som avhenger av klokka, blir ustabile, og sommertid gir hull.
- **Løsning:** Arkitekturen krever at «nå» sendes inn som parameter i kjernen, og Vitest er låst til tidssonen Europe/Oslo. Nattevakter regnes til neste dag. Et kjent hull på 30 minutter ved overgang til sommertid er godtatt og dokumentert. Serier lagres som vanlige rader (maks ett år), slik at resten av appen ikke trengte å forstå serier.
- **KI sin rolle:** KI-gjennomgangene fant ekte feil her, blant annet en uendelig løkke etter år 9999 i gjentakende hendelser (5.7), og et femsifret årstall i fristfeltet som ga en Lagre-knapp som ikke gjorde noe (1.6). Samtidig viste retrospektivet for Epic 5 at to regler som hver var riktige, ikke passet sammen: Kalender viser en nattevakt bare på startdagen, mens kollisjonsmerket regner den inn i neste dag. Det fanget ingen av gjennomgangene av de enkelte storyene.

**Utfordring 3: Ulike maskiner og miljøer**

- **Problem:** Lena kunne ikke kjøre Vitest lokalt, fordi Windows Application Control blokkerte en avhengighet (rolldown). En test feilet på Windows på grunn av linjeskift (CRLF), parallelle e2e-tester fikk tidsavbrudd, og Next.js måtte oppgraderes av sikkerhetshensyn rett etter første story. På testdagen var npm-registeret blokkert på det vanlige nettverket.
- **Løsning:** Færre parallelle e2e-tester (`workers: 2`), tester som tåler begge linjeskift, og et tiltak fra retrospektivet om at hver gjennomgang skal kjøre testene lokalt og skrive resultatet i loggen. Til brukertesten kjørte vi appen fra en egen kopi (git worktree) av den avtalte commiten.
- **KI sin rolle:** KI var god til å finne årsaken når feilmeldingen var tydelig. Den kunne ikke gjøre noe med at maskinen blokkerte programmet.

## 3.2 Samarbeidsutfordringer

- **Skjev fordeling.** Etter den første fordelingen var to spor ferdige lenge før de to andre. Vi fordelte på nytt 29.11 etter avhengighetene. I Epic 5 bygget Stine seks av sju stories og Sabrina gikk gjennom alle seks. Det ga én gjennomgåer med god oversikt, men også en flaskehals (tiltak 4 i retro Epic 5).
- **Ujevn dybde i gjennomgangene.** Retrospektivet for Epic 1 viste at Abhira fant feil i 3 av 3 stories hun gikk gjennom, mens Lena ikke fant feil i 5 av 5. En del av forklaringen var at Lena ikke kunne kjøre testene lokalt. Tiltaket ble at hver gjennomgang kjører testene og skriver resultatet i loggen.
- **Arbeid direkte på** `main`**.** Rebase-konflikter og feil commit-hasher i loggene. Løsning: pull requests fra 4.12.
- **Beslutninger som ble liggende.** Noen spørsmål til gruppa sto åpne lenge, for eksempel fasiten for prioritet på oppgave 6 og 7 i testsettet. Åpne punkter i `issues.md` gjorde at de ikke ble glemt, men de ble heller ikke alltid avgjort.

✏️ *Legg til egne erfaringer: kommunikasjon, tidspress, hvordan uenighet ble løst.*

## 3.3 KI-spesifikke utfordringer

- **Mange falske funn i kodegjennomgangen.** KI-gjennomgangene ga ofte mange funn. Mange var feil eller irrelevante. I gjennomgangen av 6.6 ble 1 funn rettet og 24 avvist, og i 4.6 ble 4 rettet og 16 avvist. Vi måtte vurdere hvert funn selv. Det tvang oss til å forstå koden, men det tok tid.
- **Feil i bokføringen.** KI skrev noen ganger feil antall avviste funn eller glemte å merke et funn som løst (retro Epic 5). Gjennomgåerne fanget det.
- **Spec og kode som ikke stemte.** I 6.8 ga første gjennomgang `bad_spec`: specen var uklar, så koden ble feil. Specen ble rettet, og koden ble laget på nytt. Det viste at kvaliteten på koden aldri ble bedre enn specen.
- **For lett å si ja.** KI gjorde det raskt å legge til funksjoner og skrive ut konsekvenser, og det bidro til at omfanget vokste (se refleksjonsspørsmål 2).
- **Store filer.** Butikken (`lib/store/index.ts`) vokste til nesten 900 linjer, fordi hver story la til litt. Oppdelingen er satt som tiltak for en eventuell v2.

**Hvordan vi håndterte det:** spec før kode, gjennomgang av et annet menneske, tester som skal feile når logikken fjernes («mutasjonssjekker»), og at vi skrev ned hver beslutning og hvert avvist funn med begrunnelse.

# 4. Kritisk vurdering av KI sin påvirkning

## 4.1 Fordeler med KI-assistanse

**Effektivitet og produktivitet:**

På omtrent tre uker bygget fire studenter en app med 50 planlagte stories, over 1300 enhetstester og over 900 ende-til-ende-tester. Uten KI ville vi ikke rukket skive 3 (hendelser, økter og kalender).
Planleggingsdokumentene gikk raskt: PRD-en ble laget på én kveld og validert tre ganger - dette muligens fordi vi satt sammen og gjorde arbeidet på én skjerm. 
Rutinearbeid gikk raskest: tester, skjemaer, tekster, dokumentasjon og logger.

**Læring og forståelse:**

BMAD tvang oss til å tenke gjennom krav, arkitektur og akseptansekriterier før koden. Vi lærte hvordan en utviklingsprosess henger sammen, fra brief til retrospektiv.
Vi lærte personvernbegreper (samtykke, behandlingsgrunnlag, DPIA, dataoverføring) gjennom research-notatene i PRD-arbeidet, spesielt da vi i utgangspunktet hadde stort fokus på dette. 
Vi lærte også å bruke Git bedre. I starten jobbet vi direkte på `main`, men senere gikk vi over til egne grener og pull requests, slik at vi kunne gå gjennom hverandres endringer før de ble slått sammen. Det ble ryddigere og ga færre konflikter.

**Kvalitet på koden:**

- Kodegjennomgangen med flere KI-gjennomgåere fant ekte feil, som det femsifrede årstallet (1.6), maskeringen av to telefonnumre etter hverandre (4.10) og den uendelige løkka (5.7).
- KI foreslo tester som feiler uten rettingen, og automatiske tilgjengelighetstester med axe.
- Arkitekturreglene ble håndhevet med ESLint, slik at KI-en ikke kunne bryte dem uten at vi så det.

## 4.2 Begrensninger og ulemper

**Kvalitet og pålitelighet:**

- Mange falske funn i gjennomgangene (se 3.3).
- De enkle reglene i reserveløsningen traff bedre enn KI-modellen vi målte, særlig på prioritet (15 mot 5 av 20). En trolig årsak er at prompten ber KI se på hvor nær fristen er, mens fasiten følger konsekvensen hvis fristen glipper. Vi endret ikke prompten etterpå for å få bedre tall. Målingen viser hvorfor studenten må kunne endre hvert forslag.
- Regler som hver for seg var riktige, men som ikke passet sammen (nattevakter i Kalender og kollisjonsmerket).
- Tekster i koden som ikke var ført inn i UX-dokumentet (retro Epic 5).
- Vi oppdaget dette med menneskelig gjennomgang, testing i nettleseren og retrospektiver som så på flere stories samtidig.

**Avhengighet og forståelse:**

- Vi forsto ikke alltid alle detaljene i koden KI skrev, særlig i den store butikken. Enkelte ganger var det også enklere å følge KIs anbefaling, selv om vi ikke forsto hele koden.
- De fleste funnene fra KI-gjennomgåerne holdt ikke da vi sjekket dem mot koden. For å avvise et funn måtte vi forstå koden godt nok til å si at det var feil, og det kunne vi ikke overlate til KI.
- KI kunne gjøre skade uten å si fra. Da øktene i story 6.1 ble bygget i flere deler, slettet KI to tester fra første del. Det ble først oppdaget i gjennomgangen.
- Da KI tok feil, måtte vi finne ut av det selv. I gjennomgangen av 6.6 avviste vi 24 av 25 funn, og det tvang oss til å lese koden. I 6.8 ble koden feil fordi specen var uklar (bad_spec), så vi rettet specen og lot KI lage koden på nytt. Feilen med nattevakter i Kalender og kollisjonsmerket ble ikke funnet i gjennomgangen av hver story. Den kom først fram i retrospektivet for Epic 5, der vi brukte KI til å se på flere stories samtidig.

**Kreativitet og problemløsning:**

- KI la ofte fram ferdige valg (1A, 1B, 2A …). Det gjorde beslutningene raske, men vi tenkte sjeldnere på alternativer som ikke sto på lista.
- Den kreative utvidelsen (hendelser og økter) kom fra oss, fra brukerreisene vi fortalte. KI begrenset den ikke, men den hjalp oss heller ikke å si nei.
- Da vi gikk gjennom fasiten i KI-testsettet (story 4.8), foreslo KI å endre forventet prioritet på to oppgaver. Ett av forslagene ville gitt bedre tall for reserveløsningen. Vi tok forslagene ut, fordi fasiten skal følge regelen og ikke resultatet.
- Gruppa bestemte selv regelen for prioritet (konsekvensen hvis fristen glipper).
- Knappene «Tilbake» og «Fullfør» i oppgavedetaljen ble endret etter analyse av brukertestene og diskusjon i gruppa, ikke etter et KI-forslag.

## 4.3 Sammenligning: Med og uten KI

- **Hva ville vært annerledes:** Uten KI ville vi laget en mindre app, trolig bare skive 1 og 2 (oppgaver, smarte lister, personvern og KI-forslag), med langt færre tester og mindre dokumentasjon.
- **Vanskeligere uten KI:** dokumentasjon, tester, personvernvurderinger og tidsreglene for hendelser og økter.
- **Lettere uten KI:** Vi hadde forstått hver linje bedre, og vi hadde brukt mindre tid på å vurdere funn som var feil. Omfanget ville trolig holdt seg nærmere briefen.
- **Sluttresultatet:** Med KI ble appen større og bedre testet enn vi kunne laget alene. Det negative var at vi forsto hver del mindre grundig og i dybden. Integrasjonen med Claude har vi aldri sett virke med ekte svar, og butikken ble for stor. Vi mener resultatet er bedre med KI, men det holder fordi vi hadde tester og menneskelig gjennomgang. KI alene hadde absolutt ikke holdt, og det viser arbeidet her.

## 4.4 Samlet vurdering

KI var en positiv faktor fordi vi bygget en prosess rundt den og brukte den som støtte (spec før kode, gjennomgang av oss, tester og logger). Den viktigste lærdommen er at KI gjør det raskt å lage kode, men ikke nødvendigvis riktig kode. Det er fortsatt mye vi ikke kan fullt ut selv, selv om resultatet ble slik det ble, og KI har skrevet en enorm mengde kode i dette arbeidet. Kvaliteten kom fra kravene, testene og gjennomgangen, ikke fra KI alene.

# 5. Etiske implikasjoner

## 5.1 Ansvar og eierskap

- Vi er ansvarlige for koden, også den KI skrev. Hver story hadde en menneskelig eier som bestemte valgene i specen, og en annen person som godkjente den. Det er spor etter hvem som tok hvilke beslutninger, i specene, sprint-status.yaml og loggene.
- Kvalitet sikret vi med tester, gjennomgang og arkitekturregler (se 4.1).
- Opphavsrett: ✏️ *Diskuter. Hvem eier kode som KI har skrevet? Hva med kode KI kan ha lært fra åpne kilder?*

## 5.2 Transparens

- Vi mener det skal være åpent at KI er brukt. Vi har dokumentert promptene ordrett ([docs/prompts/](https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/tree/main/docs/prompts), [prompts.md](https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/blob/main/docs/prds/prd-G43-grafstrom-haugen-sivakumar-2026-11-02/prompts.md)), om lag 170 sesjonslogger, beslutninger i hver spec og en Review Triage Log for hvert funn fra KI-gjennomgangen. [prosess-og-ki-bruk.md](https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/blob/main/docs/prosess-og-ki-bruk.md) viser hvor sporene ligger.
- Commits laget av KI er merket med «Co-Authored-By: Claude».
- Uten åpenhet kan ingen vurdere hva studentene faktisk kan, og feil i KI-kode kan bli stående fordi ingen vet at de bør se etter dem.

## 5.3 Påvirkning på læring og kompetanse

- ✏️ *Hvilke ferdigheter risikerer dere å ikke utvikle? For eksempel å skrive kode fra blankt ark, feilsøke uten hjelp, lese dokumentasjon.*
- Ferdigheter vi trente mer: å skrive presise krav, å vurdere kode kritisk, å teste og å ta beslutninger.

## 5.4 Arbeidsmarkedet

- ✏️ *Gruppas egne refleksjoner.* Stikkord fra prosjektet: Rollene vi faktisk hadde, var produkteier (bestemme), gjennomgåer (vurdere) og tester. Selve skrivingen av kode var den delen KI gjorde mest av.

## 5.5 Datasikkerhet og personvern

- **Hva vi delte med KI-verktøyet:** kildekoden, planleggingsdokumentene og fiktive testdata. Ingen ekte personopplysninger og ingen API-nøkler (nøkkelen ligger i `.env.local`, som er utelatt fra Git).
- **I appen:** Personvern var en egen epic (Epic 3). Appen spør om samtykke før noe sendes til KI, sender bare et utdrag (ikke hele lista), maskerer telefonnumre og e-post, lar studenten holde oppgaver og titler unna KI med 🔒, og lagrer alt lokalt. Avveiningen i FR-58 (titler sendes som standard) er beskrevet i 2.4.
- **Samtykke som ikke blir lest:** I brukertesten forsto bare 3 av 5 samtykket, og tre av fem sa at de sjelden leser samtykketekster. Det stemmer med forskningen. I et eksperiment med 543 studenter hoppet 74 % over personvernerklæringen, og nesten alle godtok vilkår med åpenbart urimelige klausuler ([Obar og Oeldorf-Hirsch, 2020](https://doi.org/10.1080/1369118X.2018.1486870)). I en undersøkelse blant 5 101 amerikanere sa 56 % at de alltid, nesten alltid eller ofte godtar personvernerklæringer uten å lese dem ([Pew Research Center, 2023](https://www.pewresearch.org/internet/2023/10/18/how-americans-view-data-privacy/)). Et samtykke få leser, er et svakt grunnlag. Derfor er det viktig at appen også verner brukeren uten at teksten er lest: KI kan slås av, 🔒 holder oppgaver unna, og bare et utdrag sendes.
- **Begrensning:** v1 skal bare brukes med fiktive data. Spørsmålene om behandlingsansvarlig og overføringsvurdering (TIA) ble derfor trukket (NFR-11).
- **Risiko ved KI-verktøy:** Koden og dokumentene sendes til en ekstern tjeneste. I et ekte prosjekt må man vite hva tjenesten lagrer, hvor lenge og hvor, og aldri sende hemmeligheter eller persondata.

# 6. Teknologiske implikasjoner

## 6.1 Kodekvalitet og vedlikehold

- Specene, kommentarene med krav-ID (FR, AD) og testene gjør det mulig å forstå hvorfor koden er som den er, også for andre enn den som laget den.
- Men KI-kode vokser: butikken ble nesten 900 linjer, og noen mønstre ble kopiert i stedet for gjenbrukt (Esc-lytteren i to detaljvisninger). Retrospektivene fanget dette, men ikke alt er ryddet.
- Feilsøking: ✏️ *Erfaringer med å debugge KI-kode.*

## 6.2 Standarder og beste praksis

- KI fulgte stort sett arkitekturen fordi reglene sto i dokumentene og ble håndhevet med ESLint. Uten slike regler ville den lett brukt `localStorage` eller klokka direkte der det ikke var lov.
- Prosjektet brukte en ny versjon av Next.js med endringer KI ikke kjente fra treningsdataene. Vi la derfor inn en instruks i `AGENTS.md` om å lese dokumentasjonen som følger med pakken før koden skrives.
- Next.js måtte oppgraderes av sikkerhetshensyn rett etter første story. KI valgte ikke selv den sikre versjonen.

## 6.3 Fremtidig utvikling

- ✏️ *Gruppas egne refleksjoner.* Forslag til anbefalinger: skriv krav og akseptansekriterier før koden, la et menneske godkjenne alt, ha tester som feiler når logikken fjernes, og logg beslutningene.

# 7. Konklusjon og læring

## 7.1 Viktigste lærdommer

✏️ *Velg og omformuler. Forslag fra sporene i repoet:*

1. KI er bare så god som specen. Uklare krav ga feil kode (6.8), og spec før kode lønte seg.
2. Menneskelig gjennomgang er nødvendig. KI-gjennomgangene fant ekte feil, men også mange falske, og bare et menneske kunne skille dem.
3. Planlegg for at KI kan mangle. Reserveløsningen reddet appen da vi ikke kunne bruke ekte KI-kall.
4. Omfang må styres aktivt. KI gjør det lett å si ja til mer, og leveranseskivene med kuttrekkefølge var det som holdt prosjektet på sporet.
5. Dokumentasjon underveis (logger, beslutninger, issues) gjør det mulig å samarbeide og å forklare i ettertid hva som skjedde.

## 7.2 Hva ville dere gjort annerledes?

- **Tekniske valg:** Vi ville avklart tilgangen til KI før vi bygget KI-delen. Først 29.11 oppdaget vi at kontoen manglet kreditt, og en gratis løsning via OpenRouter kom først 8.12. Med en gratismodell fra starten kunne vi målt KI-forslagene tidlig og oppdaget at prompten og fasiten fulgte ulike regler for prioritet, ikke tre dager før fristen. Vi ville også delt opp butikken (`lib/store/index.ts`) tidlig, før den vokste til nesten 900 linjer.
- **Bruk av KI:** Vi ville satt tydeligere grenser for omfanget fra starten, fordi KI gjorde det for lett å si ja til mer. Vi ville også latt KI se på flere stories samtidig tidligere. Feilen med nattevakter i Kalender og kollisjonsmerket ble først funnet i retrospektivet, fordi hver gjennomgang bare så på én story.
- **Samarbeid og organisering:** Vi er fornøyde med samarbeidet, og med hvordan vi har jobbet sammen siden starten. Vi har jobbet jevnt, både sammen i Teams og hver for oss med daglige oppdateringer til hverandre. Det eneste vi ville endret, er å bruke pull requests fra første dag i stedet for fra 4.12.

## 7.3 Anbefalinger

- **Råd om effektiv bruk av KI:** Bruk en metode (som BMAD) slik at KI jobber etter samme oppskrift hver gang. Gi KI faste regler den sjekkes mot (lint, tester).
- **Fallgruver:** Ikke godta funn eller kode uten å forstå dem. Ikke la omfanget vokse fordi KI gjør det lett.
- **Beste praksis vi oppdaget:** spec før kode, gjennomgang i par, sesjonslogger og en felles liste over åpne punkter.

## 7.4 Personlig refleksjon (individuelt)

✏️ *Hver skriver sin egen. Stikkordene under er bare hva repoet viser om rollen deres, ikke refleksjonen.*

**Lena S Grafstrom:** Jeg synes dette prosjektet har vært veldig spennende og lærerikt. Jeg har fått bedre innsikt i programmering, i hvordan KI kan brukes til å lage programmer, og i verktøy som VS Code, terminalen og GitHub. Det vanskeligste for meg har vært å koordinere arbeidet og å finne fram i VS Code. Samtidig er jeg positivt overrasket over hvor «enkelt» det er å lage en app med KI i et programmeringsverktøy. Claude har vært flink til å forklare, anbefale og forstå hva vi ønsket og endret underveis, og jeg har lært mye om hvordan jeg bruker KI på best mulig måte. Jeg er også veldig takknemlig for gruppa vår. Vi har samarbeidet godt og hjulpet hverandre, og vi har vært overraskende enige om både hva vi ville lage og veien dit. Prosjektet har vært givende, og det er helt klart noe jeg gjerne vil lære mer om.

**Sabrina Haugen:** ✏️ *Roller i repoet: bygget blant annet 4.3, 4.4, 4.5, 4.6, 6.5, 6.6 og 6.9, og skrev spec 4.1. Gikk gjennom Stines stories, blant annet hele Epic 5.*

**Abhira Sivakumar:** Jeg synes arbeidet med dueNext har vært en fin innføring i hvordan vi bruker KI gjennom en hel systemutvikling fra start til et produkt. Jeg har blant annet lært at utviklingen ikke nødvendigvis handler om at man har fasiten fra starten, med tanke på at flere av valgene vi har tatt underveis, har gjort at vi har måttet ta noen steg tilbake for å unngå at prosjektet ble for stort. Det at vi la til et kutt i leveranseskiven, gjorde ikke nødvendigvis produktet mindre, men bedre og mer konkret. Jeg merket også at jeg til tider lente meg på KIs avgjørelser i starten, men stilte flere spørsmål til det KI hadde tenkt etter hvert. Det er klart det er en risiko for å bli passiv når man har KI-en som gjerne gir sine egne forslag og anbefalinger. Jeg har lært masse om å jobbe i gruppe i dette faget, og gruppen har gjort en svært god jobb sammen og samarbeidet godt for å få det produktet vi har fått nå, med gode innspill og diskusjoner!

**Stine-Sofie Wisnes Olsen:** ✏️ *Roller i repoet: bygget blant annet kjernereglene (2.1, 5.1, 5.2, 6.4), 4.1 og Epic 5 (5.3–5.5, 5.7), og skrev testmanuset for 6.7. Gikk gjennom Sabrinas stories.*

# 8. Vedlegg

- **GitHub-repo:** [https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar]
- **Skjermbilder:** [Oppgaver på PC](https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/blob/main/docs/bilder/oppgaver-pc.png), [Kalender på PC](https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/blob/main/docs/bilder/kalender-pc.png), [Oppgaver på mobil](https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/blob/main/docs/bilder/oppgaver-mobil.png)
- **Planlegging:** [product brief](https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/blob/main/docs/product-brief.md), [tilbakemelding på briefen](https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/blob/main/tilbakemelding-product-brief.md), [PRD](https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/blob/main/docs/prds/prd-G43-grafstrom-haugen-sivakumar-2026-11-02/prd.md), [tilbakemelding på PRD-en](https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/blob/main/docs/prds/prd-G43-grafstrom-haugen-sivakumar-2026-11-02/tilbakemelding-prd.md), [UX](https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/blob/main/docs/ux-designs/ux-G43-grafstrom-haugen-sivakumar-2026-11-09/EXPERIENCE.md), [arkitektur](https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/blob/main/docs/architecture/architecture-G43-grafstrom-haugen-sivakumar-2026-11-26/ARCHITECTURE-SPINE.md), [epics](https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/blob/main/docs/epics.md)
- **Prosess og KI-bruk:** [prosess-og-ki-bruk.md](https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/blob/main/docs/prosess-og-ki-bruk.md), [prompts](https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/tree/main/docs/prompts), [sprint-status.yaml](https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/blob/main/docs/stories/sprint-status.yaml), retrospektiver i [stories/](https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/tree/main/docs/stories)
- **Testing:** [KI-testsett](https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/blob/main/tests/ki-testsett/README.md), [testmanus for brukertesten](https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/blob/main/docs/brukertest/testmanus-4-9.md), [resultater fra brukertesten](https://github.com/IBE160-2026/G43-grafstrom-haugen-sivakumar/blob/main/docs/brukertest/resultater-4-9.md)

**Ordantall:** ✏️ [Ca. antall ord, regnes når teksten er ferdig]

**Forventet lengde:** 3000–5000 ord
