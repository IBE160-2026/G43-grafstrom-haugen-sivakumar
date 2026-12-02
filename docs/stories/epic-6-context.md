# Epic 6 Context: Økter planlagt med KI

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Studenten planlegger når hun skal jobbe med en oppgave. Hun legger inn økter selv eller godtar øktforslag fra KI, som legges utenom hendelsene (vakter, kamper, nattevakter). Hun huker av økter og ser dem i smartlistene og i Kalender. Øktene følger oppgaven når den fullføres, gjenopprettes eller slettes. Epicen avsluttes med en brukertest av planleggingen (hendelse + godta økt). Den er skive 3, som kuttes først, og Bør-storyene 6.8 og 6.9 kuttes før resten. Appen skal virke fullt ut uten KI: «+ Legg til økt» er alltid tilgjengelig.

**KI-situasjonen nå (2026-12-01):** Faglærer har sagt at gruppa ikke skal betale for kall til Anthropic-API-et. Appen kjører derfor med reserveløsningen og mock-svar, og reserven gir aldri øktforslag. 6.5 er bygd og testet mot mock-svar, og 6.6 er bygd mot mock-svar og venter på gjennomgang. Om 6.9 skal kuttes eller gjøres mindre, venter på gruppa. De manuelle øktene berøres ikke.

## Stories

- Story 6.1: Legge til en økt selv
- Story 6.2: Endre, slette og huke av en økt
- Story 6.3: Fullføre og slette oppgaver med økter
- Story 6.4: Øktgrenser i kjernen
- Story 6.5: KI foreslår økter
- Story 6.6: Godta øktforslag
- Story 6.7: Brukertest av planlegging
- Story 6.8 (Bør): Merker på økter som kolliderer eller ligger etter fristen
- Story 6.9 (Bør): Foreslå ny tid

## Requirements & Constraints

- **Grenser for KI-forslag:** 1–5 økter (flere gir bare de 5 første), hver på 30 min–3 t, innenfor kl. 07:00–23:00, ikke i fortiden eller etter fristdagen, ingen overlapp med hendelser, godtatte økter eller andre forslag i samme svar, og ingen økt de første 8 timene etter en hendelse som slutter neste dag. Nattevaktregelen bruker bare klokkeslett. Manuelle økter har ingen av grensene.
- KI setter aldri frist. Øktforslag gjelder bare oppgaver med frist som ikke er passert.
- **Lister:** En godtatt økt står i lista for sin dato som «Økt n/N – <oppgave>» med tid, teller i gruppeantallet (hendelser gjør ikke det) og står først på samme dato etter starttid. Ved Prioritet, Nyeste og filter følger økta oppgaven. En økt som ikke er huket av når dagen er over, står i «Forfalt».
- **Avhuking og livssyklus:** En økt hukes av for seg og står med strek over til dagen er over. Oppgaven fullføres bare når selve oppgaven hukes av, og med uferdige økter spør appen «Du har n økter igjen. Fullføre likevel?». Øktene følger oppgaven til Arkiv og tilbake. Slettes oppgaven, slettes øktene.
- **Når øktforslag hentes:** ved første lagring med frist; når en oppgave uten frist og uten godtatte økter får frist; ved ny tekst eller ny frist når oppgaven har frist og verken godtatte eller ubesvarte øktforslag. Endret eller fjernet frist forkaster ubesvarte øktforslag uten melding, og nye hentes ikke. Oppgaver med godtatte økter får aldri nye øktforslag.
- **Godtak:** Foreslåtte økter vises ikke i lister eller Kalender før de er godtatt. Et forslag godtas alltid, også når det kolliderer. Kollisjon med en hendelse vises etterpå som merket fra 6.8. Overlapp med en annen økt gir verken merke eller melding. Godtak av ett forslag og en manuelt lagt til økt fjerner ikke de andre ubesvarte forslagene. Ubesvarte øktforslag med passert tid forkastes uten melding. Er alle forkastet, vises bare «+ Legg til økt».
- **Uten KI:** Når KI er av, studenten har sagt nei eller oppgaven har 🔒, vises ingen øktforslag og ingen *Foreslå ny tid*, bare «+ Legg til økt» og *Endre tid*. Godtatte økter på 🔒-oppgaver kan likevel sendes som «opptatt».
- **Merker (Bør):** «⚠ Kolliderer med <tittel>» og «⚠ Etter fristen» i varselfarge, så lenge tilstanden varer. Uten frist ingen «Etter fristen», og to økter som overlapper, gir ikke merke. Appen endrer aldri en godtatt økt selv.
- **Foreslå ny tid (Bør):** én ny tid innenfor grensene. Svarer ikke KI, eller kommer `reserve`: «KI svarte ikke. Flytt økta selv med Endre tid.»
- **Suksesskriterier:** Måling av øktforslag mot ekte Claude er erstattet av Vitest mot planleggingscasene (seks caser) og dokumentert som begrensning. Brukertest: minst 4 av 5 legger inn en hendelse og godtar en økt uten hjelp innen 5 minutter, med fiktive data.
- Norsk, WCAG 2.1 AA, farge aldri eneste signal (merker har ⚠ og tekst), og fastsatte tekster brukes ordrett.

## Technical Decisions

- **Datamodell:** Godtatte og manuelle økter ligger i samlingen `økter` med `oppgaveId`, `dato`, `start`, `slutt`, `kilde: "ki" | "manuell"` og `avhuket` (ISO-tidsstempel eller `null`). Foreslåtte økter ligger bare i `oppgave.forslag.økter` som `{ id, dato, start, slutt }`. Godta eller Endre fjerner forslaget, og `forslag` blir `null` når felt og økter er tomme. Ingen ny skjemaversjon.
- Å fullføre eller gjenåpne en oppgave endrer aldri øktene. Hvor de vises, avledes av `oppgave.fullført`.
- **Rene regler i `kjerne/`:** grenser, n/N, liste- og forfaltsplassering og merker regnes ut og lagres aldri. «Nå» kommer som parameter. Ingen kollisjon lagres ved godtak: merket regnes ut ved visning mot dagens hendelser, så også hendelser lagt inn mens kallet pågikk, fanges.
- **KI-utløsere:** Bare kommandoer starter kall, etter `kjerne/ki-trigger.ts`. Én lagring gir høyst ett `forslag`-kall, og skive 3 legger ikke til nye kall utenom Bør-kallet `{ type: "nyTid", øktId, utdrag }`. `mottaKiSvar` forkaster øktene hvis fristen er endret siden kallet startet, men bruker feltene.
- **Kontrakt og kontroll:** Svaret er `{ type: "ok", felt, økter, forkastet }` eller `{ type: "reserve", årsak }`. Serveren forkaster økter som bryter grensene én og én, med `utdrag.nå` som «nå». Uten frist i utdraget beholdes ingen økter (gjelder også `nyTid`; 6.9 må avgjøre). Alle kall teller i kallgrensen (10 per 60 s per fane).
- **Utdrag til KI:** hendelser og andre godtatte økter fra i dag fram til fristdagen (høyst 14 dager). Økter sendes bare som «opptatt». Hendelsestitler bare når `sendHendelsestitler` er på og hendelsen ikke har 🔒. Aldri fornavn eller noe fra 🔒-oppgaver.
- `vedlikehold(nå)` (oppstart og hver time) forkaster øktforslag som har startet. Et forslag kan likevel ligge til neste kjøring, så visning og godtak må sjekke passert tid selv.
- **Tester:** Vitest med fast «nå». Mock-valgene `okter-gyldig` og `okter-bryter-fr49` har faste datoer i november 2026, så e2e må låse klokka (`page.clock`) og bruke fristen og kalenderen fra casen. Playwright for Flyt 1 (godta økter), Flyt 5 og som Bør Flyt 4 og Flyt 2.

## UX & Interaction Patterns

- **Øktkort** (`session-card`): «Økt n/N – <oppgave>» med tid og avkrysningsring (bryter). Trykk åpner oppgavedetaljen, der hver økt har «…»-meny med *Endre tid* og *Slett* («Slette økta? Det kan ikke angres.»).
- **«+ Legg til økt»** står alltid i detaljen og åpner et lite skjema for dag og tid, som *Endre tid* gjenbruker.
- **Foreslått økt-rad** (`suggested-session-row`) i KI-boksen under «✦ Foreslåtte økter» med ukedag, dato og tid, for eksempel «Man 7. des 08:00–10:00» (kort ukedag med stor forbokstav, forkortet måned som i fristteksten, tankestrek uten mellomrom i tiden, året bare når det er et annet år). Dette avviker fra UX-eksempelet «Man 08:00–10:00», fordi perioden er opptil 14 dager og samme ukedag kan komme to ganger. *Godta* / *Endre* per rad, og *Godta alle* godtar også øktene.
- *Endre* på et øktforslag åpner øktskjemaet utfylt med forslagets dag og tid. *Lagre* godtar forslaget med den nye tiden (`kilde: "ki"`, uten FR-49-grenser), og *Avbryt* lar forslaget stå. ✦-prikken teller også ubesvarte øktforslag, men ikke passerte.
- **Merket «regelbasert» og reservelinjen:** Merket står på hver regelbaserte rad. Linjen «Forslag basert på nøkkelord – KI var ikke tilgjengelig» vises bare når alle radene er regelbaserte. Har KI svart, men ett felt ble forkastet og fikk reserveforslag, står bare merket på den raden. Øktrader kommer alltid fra KI og får aldri merket.
- **Kalender:** bare godtatte økter, som hul ring på mobil og med klokkeslett på PC. Skjermlesertekst per dag teller økter.
- **Dialoger:** fokusfelle, Esc = *Avbryt*, *Avbryt* har standardfokus ved sletting, og fokus går tilbake. Sletting med økter: «Oppgaven og n økter slettes. Det kan ikke angres.».
- **Øktvarsel (Bør)** (`session-warning`): ⚠ og tekst i varselfarge, *Endre tid*, og *Foreslå ny tid* bare når KI er på og oppgaven ikke har 🔒.
- Det finnes ingen fremdriftsstrek for økter.

## Cross-Story Dependencies

- Ferdige: 6.1–6.5, 6.8 og Kalender-visningen av økter (egne små stories etter 5.6). Merkene fra 6.8 står på øktkortene i lister og i dagslista i Kalender, ikke i rutenettet.
- 6.6 (done, godkjent av Stine 2026-12-02) → 6.5 og 6.1. Den utvider KI-boksen og *Godta alle* fra 4.6 og bruker merkene fra 6.8 for kollisjon etter godtak.
- 6.7 → 6.6 og utvider testmanuset fra 4.9 (Stine har ansvaret, alle deltar).
- 6.9 (Bør) → 6.8. Åpent: om varigheten sendes i `nyTid`, om prompten skal si at `økter` er tom uten periode, og hva som gjelder for oppgaver uten frist.
- 🔒 på oppgaver, `kiErPå` og bryteren «Send hendelsestitler til KI» kommer fra Epic 3 og 5.3.
