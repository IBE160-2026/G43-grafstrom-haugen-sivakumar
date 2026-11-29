import { expect, test } from "@playwright/test";

const forespørsel = {
  type: "forslag",
  ønsker: { felt: ["etikett", "prioritet", "sammendrag"], økter: false },
  utdrag: {
    oppgave: { tekst: "Les kapittel 3", frist: "2026-11-06" },
    nå: "2026-11-03T09:05",
  },
};

// Ruta er lik på mobil og PC, så den testes bare én gang.
test.skip(({ isMobile }) => isMobile, "API-ruta er lik på alle skjermer");

test("/api/ki gir gyldig mock-svar uten header", async ({ request }) => {
  const svar = await request.post("/api/ki", { data: forespørsel });
  expect(svar.status()).toBe(200);
  expect(await svar.json()).toEqual({
    type: "ok",
    felt: {
      etikett: "Skole",
      prioritet: "Høy",
      sammendrag: "Lese kapittel 3 før forelesningen fredag",
    },
    økter: [],
    forkastet: [],
  });
});

test("/api/ki forkaster ugyldig etikett fra mock", async ({ request }) => {
  const svar = await request.post("/api/ki", {
    data: forespørsel,
    headers: { "x-ki-mock": "ugyldig" },
  });
  expect(svar.status()).toBe(200);
  expect(await svar.json()).toMatchObject({
    type: "ok",
    felt: { prioritet: "Høy" },
    forkastet: ["etikett"],
  });
});
