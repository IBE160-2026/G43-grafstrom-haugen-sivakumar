/**
 * Lager importfila til del 3 i brukertesten (6.7, se testmanus-4-9.md).
 *
 * Uten ekte KI får testbrukerne ingen øktforslag: reserveløsningen gir aldri
 * økter, og mock-svarene har faste datoer som er passert på testdagen.
 * Fila gir derfor en oppgave med tre øktforslag fram i tid, regnet fra
 * testdagen. Bare fiktive data.
 *
 * Bruk (på testdagen, eller dagen før med den datoen):
 *   node docs/brukertest/lag-testdata-6-7.mjs 2026-12-10
 * Uten dato brukes dagens dato. Fila skrives til docs/brukertest/testdata-6-7.json.
 */
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/** `YYYY-MM-DD` for dagen `dager` etter `testdag`, regnet i lokal tid. */
function etter(testdag, dager) {
  const [år, måned, dag] = testdag.split("-").map(Number);
  const d = new Date(år, måned - 1, dag + dager);
  const to = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${to(d.getMonth() + 1)}-${to(d.getDate())}`;
}

/** Første dag mandag–fredag etter `testdag`, så forelesningen ikke havner i helga. */
function nesteUkedag(testdag) {
  for (let dager = 1; ; dager++) {
    const dato = etter(testdag, dager);
    const ukedag = new Date(`${dato}T12:00:00`).getDay();
    if (ukedag !== 0 && ukedag !== 6) return dato;
  }
}

/** Dokumentet som importeres, med datoene regnet fra `testdag` (`YYYY-MM-DD`). */
export function testdata(testdag, nå = new Date()) {
  const opprettet = nå.toISOString();
  const oppgave = (id, tekst, frist, endring = {}) => ({
    id,
    tekst,
    frist,
    prosjekt: null,
    etikett: "Skole",
    prioritet: "Middels",
    sammendrag: null,
    notater: null,
    skjultForKi: false,
    createdAt: opprettet,
    fullført: null,
    forslag: null,
    ventendeKall: null,
    ...endring,
  });
  const hendelse = (id, tittel, dato, start, slutt) => ({
    id,
    tittel,
    dato,
    start,
    slutt,
    skjulTittelForKi: false,
    seriesId: null,
    gjentakelse: null,
    createdAt: opprettet,
  });

  return {
    schemaVersion: 1,
    oppgaver: [
      oppgave("test-eksamen", "Les til eksamen i statistikk", etter(testdag, 7), {
        prioritet: "Høy",
        forslag: {
          felt: {},
          økter: [
            { id: "test-forslag-1", dato: etter(testdag, 1), start: "14:00", slutt: "16:00" },
            { id: "test-forslag-2", dato: etter(testdag, 2), start: "17:00", slutt: "19:00" },
            { id: "test-forslag-3", dato: etter(testdag, 4), start: "17:00", slutt: "19:00" },
          ],
        },
      }),
      oppgave("test-lab", "Skriv labrapport i kjemi", etter(testdag, 10)),
      oppgave("test-gave", "Kjøp bursdagsgave til Ola", etter(testdag, 3), { etikett: "Privat", prioritet: "Lav" }),
    ],
    økter: [],
    hendelser: [hendelse("test-forelesning", "Forelesning statistikk", nesteUkedag(testdag), "08:15", "10:00")],
    innstillinger: { modus: "system", tema: "blå", sendAldriNotater: false, sendHendelsestitler: true },
    profil: null,
    samtykke: null,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const iDag = new Date();
  const testdag = process.argv[2] ?? etter(`${iDag.getFullYear()}-${iDag.getMonth() + 1}-${iDag.getDate()}`, 0);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(testdag)) {
    console.error("Skriv datoen som YYYY-MM-DD, for eksempel 2026-12-10.");
    process.exit(1);
  }
  const fil = fileURLToPath(new URL("./testdata-6-7.json", import.meta.url));
  writeFileSync(fil, `${JSON.stringify(testdata(testdag), null, 2)}\n`);
  console.log(`Skrev ${fil} for testdagen ${testdag}.`);
}
