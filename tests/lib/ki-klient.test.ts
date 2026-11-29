import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { kiSvarSkjema, type Forespørsel, type KiSvar } from "@/kjerne/ki-kontrakt";
import { lagKallgrense } from "@/lib/ki/kallgrense";
import { TIDSFRIST_MS, lagSpørKi } from "@/lib/ki/klient";

const utdrag = {
  oppgave: { tekst: "Les kapittel 3", frist: "2026-11-06" },
  nå: "2026-11-03T09:05",
};

const FORSLAG: Forespørsel = {
  type: "forslag",
  ønsker: { felt: ["etikett", "prioritet", "sammendrag"], økter: false },
  utdrag,
};

const NY_TID: Forespørsel = { type: "nyTid", øktId: "ø1", utdrag };

const OK: KiSvar = {
  type: "ok",
  felt: { etikett: "Skole", prioritet: "Høy", sammendrag: "Les kapittel 3 før fristen." },
  økter: [],
  forkastet: [],
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

/** `fetch` som svarer med det samme hver gang. */
function stubFetch(svar: () => Response | Promise<Response>) {
  const falsk = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(async () => svar());
  vi.stubGlobal("fetch", falsk);
  return falsk;
}

/** Ny klient med egen kallgrense, så testene ikke deler vindu. */
function nyKlient() {
  return lagSpørKi(lagKallgrense(() => Date.now()));
}

/** Gir signalet fra en egen kontroller, så testen kan utløse tidsavbruddet. */
function styrtTidsavbrudd() {
  const kontroller = new AbortController();
  const spion = vi.spyOn(AbortSignal, "timeout").mockReturnValue(kontroller.signal);
  return {
    spion,
    utløs: () => kontroller.abort(new DOMException("Tiden gikk ut", "TimeoutError")),
  };
}

const ventLitt = () => new Promise((r) => setTimeout(r, 0));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("spørKi sender forespørselen (4.4)", () => {
  it("POST til /api/ki med JSON og AbortSignal.timeout(15000)", async () => {
    const timeout = vi.spyOn(AbortSignal, "timeout");
    const falsk = stubFetch(() => json(OK));
    await nyKlient()(FORSLAG);

    expect(TIDSFRIST_MS).toBe(15_000);
    expect(timeout).toHaveBeenCalledWith(15000);
    expect(falsk).toHaveBeenCalledTimes(1);
    const [url, init] = falsk.mock.calls[0];
    expect(url).toBe("/api/ki");
    expect(init?.method).toBe("POST");
    expect(init?.headers).toEqual({ "content-type": "application/json" });
    expect(JSON.parse(init?.body as string)).toEqual(FORSLAG);
    expect(init?.signal).toBe(timeout.mock.results[0].value);
  });

  it("sender ingen x-ki-mock-header", async () => {
    const falsk = stubFetch(() => json(OK));
    await nyKlient()(FORSLAG);
    const headers = new Headers(falsk.mock.calls[0][1]?.headers);
    expect(headers.has("x-ki-mock")).toBe(false);
  });
});

describe("matrisen", () => {
  it("gyldig: 200 med ok som passer gir samme ok", async () => {
    stubFetch(() => json(OK));
    expect(await nyKlient()(FORSLAG)).toEqual(OK);
  });

  it("gyldig nyTid: 200 med én økt gir samme ok", async () => {
    const svar: KiSvar = {
      type: "ok",
      felt: {},
      økter: [{ dato: "2026-11-04", start: "10:00", slutt: "11:00" }],
      forkastet: [],
    };
    stubFetch(() => json(svar));
    expect(await nyKlient()(NY_TID)).toEqual(svar);
  });

  it("reserve fra serveren: 200 med reserve: tomt", async () => {
    stubFetch(() => json({ type: "reserve", årsak: "tomt" }));
    expect(await nyKlient()(FORSLAG)).toEqual({ type: "reserve", årsak: "tomt" });
  });

  it("reserve fra serveren: 400 med reserve: ugyldig", async () => {
    stubFetch(() => json({ type: "reserve", årsak: "ugyldig" }, 400));
    expect(await nyKlient()(FORSLAG)).toEqual({ type: "reserve", årsak: "ugyldig" });
  });

  it("tidsavbrudd: ingen svar innen 15 s gir reserve: tidsavbrudd", async () => {
    const { spion, utløs } = styrtTidsavbrudd();
    // Som ekte fetch: avviser med grunnen når signalet avbryter.
    vi.stubGlobal(
      "fetch",
      vi.fn(
        (_url: string, init?: RequestInit) =>
          new Promise<Response>((_, reject) => {
            init?.signal?.addEventListener("abort", () => reject(init.signal?.reason));
          }),
      ),
    );
    const svar = nyKlient()(FORSLAG);
    await ventLitt();
    utløs();
    expect(await svar).toEqual({ type: "reserve", årsak: "tidsavbrudd" });
    expect(spion).toHaveBeenCalledWith(15000);
  });

  it("treg body: headere kommer, body-en ikke innen 15 s, gir tidsavbrudd", async () => {
    const { utløs } = styrtTidsavbrudd();
    const evig = new ReadableStream<Uint8Array>({
      start(k) {
        k.enqueue(new TextEncoder().encode('{"type":'));
      },
    });
    const falsk = stubFetch(() => new Response(evig, { status: 200 }));
    const svar = nyKlient()(FORSLAG);
    await ventLitt();
    expect(falsk).toHaveBeenCalledTimes(1);
    utløs();
    expect(await svar).toEqual({ type: "reserve", årsak: "tidsavbrudd" });
  });

  it.each([
    ["HTML", () => new Response("<html>feil</html>", { status: 200 })],
    ["tom body", () => new Response("", { status: 200 })],
    ["ok uten felt", () => json({ type: "ok" })],
    ["ukjent årsak", () => json({ type: "reserve", årsak: "noe-annet" })],
  ])("ikke JSON eller feil form (%s) ved 200 gir reserve: ugyldig", async (_navn, svar) => {
    stubFetch(svar);
    expect(await nyKlient()(FORSLAG)).toEqual({ type: "reserve", årsak: "ugyldig" });
  });

  it("passer ikke: ok med felt som ikke var ønsket gir reserve: ugyldig", async () => {
    stubFetch(() => json(OK));
    const bareEtikett: Forespørsel = {
      type: "forslag",
      ønsker: { felt: ["etikett"], økter: false },
      utdrag,
    };
    expect(await nyKlient()(bareEtikett)).toEqual({ type: "reserve", årsak: "ugyldig" });
  });

  it.each([
    ["403 med tom body", () => new Response(null, { status: 403 })],
    ["500 med HTML", () => new Response("<html>500</html>", { status: 500 })],
    ["500 med ok uten felt", () => json({ type: "ok" }, 500)],
  ])("feil vert eller serverfeil (%s) gir reserve: api-feil", async (_navn, svar) => {
    stubFetch(svar);
    expect(await nyKlient()(FORSLAG)).toEqual({ type: "reserve", årsak: "api-feil" });
  });

  const brutt = (status: number) => () =>
    new Response(
      new ReadableStream({
        start(k) {
          k.error(new TypeError("brutt"));
        },
      }),
      { status },
    );

  it("body-en feiler (ikke tidsavbrudd) ved 200 gir reserve: ugyldig", async () => {
    stubFetch(brutt(200));
    expect(await nyKlient()(FORSLAG)).toEqual({ type: "reserve", årsak: "ugyldig" });
  });

  it("body-en feiler (ikke tidsavbrudd) ved 500 gir reserve: api-feil", async () => {
    stubFetch(brutt(500));
    expect(await nyKlient()(FORSLAG)).toEqual({ type: "reserve", årsak: "api-feil" });
  });

  it("nettverksfeil: fetch avviser med TypeError gir reserve: api-feil", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("Failed to fetch");
      }),
    );
    expect(await nyKlient()(FORSLAG)).toEqual({ type: "reserve", årsak: "api-feil" });
  });
});

describe("kallgrensen i klienten", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-29T12:00:00.000Z"));
  });

  it("grense nådd: 10 kall for 30 s siden, kall nr. 11 gir kallgrense uten fetch", async () => {
    const falsk = stubFetch(() => json(OK));
    const spørKi = nyKlient();
    for (let i = 0; i < 10; i++) expect(await spørKi(FORSLAG)).toEqual(OK);
    vi.advanceTimersByTime(30_000);
    const timeout = vi.spyOn(AbortSignal, "timeout");

    expect(await spørKi(FORSLAG)).toEqual({ type: "reserve", årsak: "kallgrense" });
    expect(falsk).toHaveBeenCalledTimes(10);
    expect(timeout).not.toHaveBeenCalled();
  });

  it("vinduet glir: kall 1 for 60 s siden og 9 nyere gir nytt kall", async () => {
    const falsk = stubFetch(() => json(OK));
    const spørKi = nyKlient();
    await spørKi(FORSLAG);
    vi.advanceTimersByTime(10_000);
    for (let i = 0; i < 9; i++) await spørKi(FORSLAG);
    vi.advanceTimersByTime(50_000);

    expect(await spørKi(FORSLAG)).toEqual(OK);
    expect(falsk).toHaveBeenCalledTimes(11);
  });

  it("nyTid teller: 6 forslag + 4 nyTid gir kallgrense", async () => {
    const falsk = stubFetch(() => json({ type: "reserve", årsak: "tomt" }));
    const spørKi = nyKlient();
    for (let i = 0; i < 6; i++) await spørKi(FORSLAG);
    for (let i = 0; i < 4; i++) await spørKi(NY_TID);

    expect(await spørKi(FORSLAG)).toEqual({ type: "reserve", årsak: "kallgrense" });
    expect(await spørKi(NY_TID)).toEqual({ type: "reserve", årsak: "kallgrense" });
    expect(falsk).toHaveBeenCalledTimes(10);
  });

  it("mislykkede kall teller også, siden de ble sendt", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("Failed to fetch");
      }),
    );
    const spørKi = nyKlient();
    for (let i = 0; i < 10; i++) {
      expect(await spørKi(FORSLAG)).toEqual({ type: "reserve", årsak: "api-feil" });
    }
    expect(await spørKi(FORSLAG)).toEqual({ type: "reserve", årsak: "kallgrense" });
  });

  it("stoppede kall teller ikke: 10 sendt, 5 stoppet, 60 s etter det første sendes neste", async () => {
    const falsk = stubFetch(() => json(OK));
    const spørKi = nyKlient();
    for (let i = 0; i < 10; i++) await spørKi(FORSLAG);
    for (let i = 0; i < 5; i++) {
      vi.advanceTimersByTime(10_000);
      expect(await spørKi(FORSLAG)).toEqual({ type: "reserve", årsak: "kallgrense" });
    }
    vi.advanceTimersByTime(10_000);

    expect(await spørKi(FORSLAG)).toEqual(OK);
    expect(falsk).toHaveBeenCalledTimes(11);
  });

  it("standardklienten spørKi har én kallgrense for fanen", async () => {
    vi.resetModules();
    const { spørKi } = await import("@/lib/ki/klient");
    const falsk = stubFetch(() => json(OK));
    for (let i = 0; i < 10; i++) await spørKi(i % 2 === 0 ? FORSLAG : NY_TID);
    expect(await spørKi(FORSLAG)).toEqual({ type: "reserve", årsak: "kallgrense" });
    expect(falsk).toHaveBeenCalledTimes(10);
  });
});

describe("spørKi avviser aldri", () => {
  const utfall: [string, () => void][] = [
    ["fetch kaster synkront", () => vi.stubGlobal("fetch", () => { throw new Error("boom"); })],
    ["fetch avviser med noe som ikke er Error", () => vi.stubGlobal("fetch", () => Promise.reject("tekst"))],
    ["AbortSignal.timeout kaster", () => {
      vi.spyOn(AbortSignal, "timeout").mockImplementation(() => { throw new Error("boom"); });
      stubFetch(() => json(OK));
    }],
    ["body-en feiler", () => stubFetch(() => new Response(new ReadableStream({
      start(k) { k.error(new TypeError("brutt")); },
    }), { status: 200 }))],
    ["fetch gir ikke en Response", () => vi.stubGlobal("fetch", async () => null)],
  ];

  it.each(utfall)("%s gir et gyldig KiSvar", async (_navn, oppsett) => {
    oppsett();
    const svar = await nyKlient()(FORSLAG);
    expect(kiSvarSkjema.safeParse(svar).success).toBe(true);
    expect(svar.type).toBe("reserve");
  });
});
