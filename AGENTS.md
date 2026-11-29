<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Sesjonslogg

Når en oppgave eller økt avsluttes, før sluttoppsummeringen, bruk `sesjonslogg`-skillen: dokumenter Oppgave + Plan + Resultat + åpne punkter i `.logs/<bruker>/`, og før åpne punkter i `.logs/<bruker>/issues.md`. Skillen committer loggfila lokalt; push gjør du selv. Gruppens egne regler for commit og språk gjelder foran dette.

## Hva skal jeg gjøre

Når noen spør «hva skal jeg gjøre» eller lignende: finn ut hvem brukeren er (git-brukernavn eller mappa i `.logs/`), og les deretter fordelingen under «Arbeidsdeling og tidsplan» i `docs/epics.md` (tabellen «Ny fordeling 2026-11-29» gjelder først) og eierkommentarene i `docs/stories/sprint-status.yaml`. Svar med brukerens egne stories i rekkefølge, hva hver venter på, hvilke gjennomganger brukeren skal gjøre, og de åpne punktene i `.logs/<bruker>/issues.md`.
