# OpenRouter som proof-of-concept

## 2026-12-02 kl. 18:34 — Abhira

### Oppgave
Faglærer anbefalte å sette opp OpenRouter med en billig modell som proof-of-concept for KI i appen. Gruppa vil beholde Claude-koden, men vise reserveløsningen i demoen. Abhira spurte om det er slik nå, om det må betales, og hvor mye arbeid det blir.

### Plan
- Sjekket `server/claude.ts`, `app/api/ki/route.ts`, `.env.example` og personverntekstene i `kjerne/tekster.ts`.
- Sjekket OpenRouters grenser for gratismodeller (docs: limits og FAQ).

### Resultat
- Slik er det nå: uten nøkkel gir serveren `reserve: ingen-nokkel`, så demoen viser reserveløsningen; med Anthropic-nøkkel og kreditt brukes Claude.
- Gratismodeller (`:free`) på OpenRouter: 50 forespørsler per døgn og 20 per minutt uten kjøp. Det holder til demo og én kjøring av KI-testsettet.
- Foreslått som proof-of-concept: `server/openrouter.ts` (fetch, samme `Modellresultat`), valg i ruta med `KI_LEVERANDØR=openrouter` og `OPENROUTER_API_KEY`, to variabler i `.env.example`, enhetstester og en kort spec (ny liten story i Epic 4). Kjernen, UI, samtykketeksten, ferdige stories og brukertesten endres ikke. Bare fiktive data, bare gruppa slår det på.

### Åpne punkter
- Venter på svar fra Sabrina og Lena om OpenRouter som proof-of-concept (eier: helst Sabrina, KI-sporet).
