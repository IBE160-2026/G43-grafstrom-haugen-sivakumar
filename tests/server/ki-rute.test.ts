import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/ki/route";
import { hentClaudeSvar } from "@/server/claude";
import { kiSvarSkjema } from "@/kjerne/ki-kontrakt";
import gyldig from "@/tests/ki-testsett/mock/gyldig.json";
import okterBryterFr49 from "@/tests/ki-testsett/mock/okter-bryter-fr49.json";
import nyTidMock from "@/tests/ki-testsett/mock/ny-tid.json";
import okterGyldig from "@/tests/ki-testsett/mock/okter-gyldig.json";
import planleggingscaser from "@/tests/ki-testsett/planleggingscaser.json";
import ugyldig from "@/tests/ki-testsett/mock/ugyldig.json";

vi.mock("@/server/claude", async (importOriginal) => {
  const ekte = await importOriginal<typeof import("@/server/claude")>();
  return { ...ekte, hentClaudeSvar: vi.fn(ekte.hentClaudeSvar) };
});

const utdrag = {
  oppgave: { tekst: "Les kapittel 3", frist: "2026-11-06" },
  nå: "2026-11-03T09:05",
};

const ALLE_FELT = {
  type: "forslag",
  ønsker: { felt: ["etikett", "prioritet", "sammendrag"], økter: false },
  utdrag,
};

function forespørsel({
  host = "127.0.0.1:3001",
  mock,
  body = JSON.stringify(ALLE_FELT),
  signal,
}: {
  host?: string | null;
  mock?: string;
  body?: string;
  signal?: AbortSignal;
} = {}): Request {
  const headers = new Headers({ "content-type": "application/json" });
  if (host !== null) headers.set("host", host);
  if (mock !== undefined) headers.set("x-ki-mock", mock);
  return new Request("http://127.0.0.1:3001/api/ki", {
    method: "POST",
    headers,
    body,
    signal,
  });
}

async function les(svar: Response): Promise<unknown> {
  const innhold: unknown = await svar.json();
  expect(kiSvarSkjema.safeParse(innhold).success).toBe(true);
  return innhold;
}

const konsoll = ["log", "info", "warn", "error", "debug"] as const;

beforeEach(() => {
  vi.stubEnv("KI_MOCK", "1");
  vi.mocked(hentClaudeSvar).mockReset();
  for (const metode of konsoll) vi.spyOn(console, metode);
});

afterEach(() => {
  for (const metode of konsoll) expect(console[metode]).not.toHaveBeenCalled();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("POST /api/ki: vert", () => {
  it.each(["example.com", "127.0.0.2:3000", "localhost.example.com", "", "ikke en vert/"])(
    "avviser Host %j med 403 og tom body",
    async (host) => {
      const request = forespørsel({ host });
      const json = vi.spyOn(request, "json");
      const text = vi.spyOn(request, "text");
      const svar = await POST(request);
      expect(svar.status).toBe(403);
      expect(await svar.text()).toBe("");
      expect(json).not.toHaveBeenCalled();
      expect(text).not.toHaveBeenCalled();
      expect(request.bodyUsed).toBe(false);
    },
  );

  it("avviser manglende Host", async () => {
    const request = forespørsel({ host: null });
    request.headers.delete("host");
    const svar = await POST(request);
    expect(svar.status).toBe(403);
  });

  it.each(["localhost:3001", "127.0.0.1", "localhost", "127.0.0.1:3000"])(
    "behandler Host %j",
    async (host) => {
      const svar = await POST(forespørsel({ host }));
      expect(svar.status).toBe(200);
      expect(await les(svar)).toMatchObject({ type: "ok" });
    },
  );
});

describe("POST /api/ki: ugyldig forespørsel", () => {
  it.each([
    ["ikke JSON", "{ikke json"],
    ["tom body", ""],
    ["feil form", JSON.stringify({ type: "forslag" })],
    [
      "hendelser uten ønsker.økter",
      JSON.stringify({
        ...ALLE_FELT,
        utdrag: {
          ...utdrag,
          hendelser: [{ dato: "2026-11-04", start: "10:00", slutt: "11:00" }],
        },
      }),
    ],
  ])("%s gir 400 reserve: ugyldig", async (_navn, body) => {
    const svar = await POST(forespørsel({ body }));
    expect(svar.status).toBe(400);
    expect(await les(svar)).toEqual({ type: "reserve", årsak: "ugyldig" });
  });

  it("ukjent x-ki-mock gir 400 reserve: ugyldig", async () => {
    const svar = await POST(forespørsel({ mock: "feil" }));
    expect(svar.status).toBe(400);
    expect(await les(svar)).toEqual({ type: "reserve", årsak: "ugyldig" });
  });
});

describe("POST /api/ki: mockvalg", () => {
  const gyldigSvar = {
    type: "ok",
    felt: gyldig.svar.felt,
    økter: [],
    forkastet: [],
  };

  it.each([
    ["uten header", undefined, gyldigSvar],
    ["gyldig", "gyldig", gyldigSvar],
    [
      "ugyldig",
      "ugyldig",
      {
        type: "ok",
        felt: { prioritet: "Høy", sammendrag: ugyldig.svar.felt.sammendrag },
        økter: [],
        forkastet: ["etikett"],
      },
    ],
    ["tomt", "tomt", { type: "reserve", årsak: "tomt" }],
    ["tidsavbrudd", "tidsavbrudd", { type: "reserve", årsak: "tidsavbrudd" }],
  ])("%s", async (_navn, mock, forventet) => {
    const svar = await POST(forespørsel({ mock }));
    expect(svar.status).toBe(200);
    expect(await les(svar)).toEqual(forventet);
  });

  it("tidsavbrudd svarer uten å vente", async () => {
    vi.useFakeTimers();
    const svar = await POST(forespørsel({ mock: "tidsavbrudd" }));
    expect(await les(svar)).toEqual({ type: "reserve", årsak: "tidsavbrudd" });
  });

  it("treg-10s gir gyldig etter 10 s", async () => {
    vi.useFakeTimers();
    let ferdig = false;
    const løfte = POST(forespørsel({ mock: "treg-10s" })).then((svar) => {
      ferdig = true;
      return svar;
    });
    await vi.advanceTimersByTimeAsync(9_999);
    expect(ferdig).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    const svar = await løfte;
    expect(svar.status).toBe(200);
    expect(await les(svar)).toEqual(gyldigSvar);
  });

  it("treg-10s venter ikke ferdig når forespørselen avbrytes", async () => {
    vi.useFakeTimers();
    const kontroll = new AbortController();
    let ferdig = false;
    const løfte = POST(forespørsel({ mock: "treg-10s", signal: kontroll.signal })).then(
      (svar) => {
        ferdig = true;
        return svar;
      },
    );
    await vi.advanceTimersByTimeAsync(1_000);
    expect(ferdig).toBe(false);
    kontroll.abort();
    await vi.advanceTimersByTimeAsync(0);
    expect(ferdig).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
    const svar = await løfte;
    expect(await les(svar)).toEqual({ type: "reserve", årsak: "tidsavbrudd" });
  });
});

describe("POST /api/ki: mockvalg med økter (6.5)", () => {
  /** Forslagskallet med økter for en planleggingscase. */
  function medØkter(id: number): string {
    const c = planleggingscaser.caser.find((x) => x.id === id)!;
    return JSON.stringify({
      type: "forslag",
      ønsker: { felt: ["etikett", "prioritet", "sammendrag"], økter: true },
      utdrag: {
        oppgave: c.oppgave,
        nå: c.nå,
        periode: { fra: c.nå.slice(0, 10), til: c.oppgave.frist },
        hendelser: c.hendelser.map(({ dato, start, slutt }) => ({ dato, start, slutt })),
        opptatt: c.godtatteØkter,
      },
    });
  }

  it("okter-gyldig mot case 1: alle tre øktene", async () => {
    const svar = await POST(forespørsel({ mock: "okter-gyldig", body: medØkter(okterGyldig.planleggingscase) }));
    expect(svar.status).toBe(200);
    expect(await les(svar)).toEqual({
      type: "ok",
      felt: okterGyldig.svar.felt,
      økter: okterGyldig.svar.økter,
      forkastet: [],
    });
  });

  it("okter-bryter-fr49 mot case 2: onsdagsøkta er forkastet", async () => {
    const [mandag, , torsdag] = okterBryterFr49.svar.økter;
    const svar = await POST(
      forespørsel({ mock: "okter-bryter-fr49", body: medØkter(okterBryterFr49.planleggingscase) }),
    );
    expect(await les(svar)).toEqual({
      type: "ok",
      felt: okterBryterFr49.svar.felt,
      økter: [mandag, torsdag],
      forkastet: [],
    });
  });

  it("okter-gyldig uten ønsker.økter: øktene droppes", async () => {
    const svar = await POST(forespørsel({ mock: "okter-gyldig" }));
    expect(await les(svar)).toMatchObject({ type: "ok", felt: okterGyldig.svar.felt, økter: [] });
  });

  it("ny-tid mot case 1: nyTid med varighet gir én økt (6.9)", async () => {
    const c = planleggingscaser.caser.find((x) => x.id === nyTidMock.planleggingscase)!;
    const body = JSON.stringify({
      type: "nyTid",
      øktId: "x1",
      varighet: 120,
      utdrag: {
        oppgave: c.oppgave,
        nå: c.nå,
        periode: { fra: c.nå.slice(0, 10), til: c.oppgave.frist },
        hendelser: c.hendelser.map(({ dato, start, slutt }) => ({ dato, start, slutt })),
        opptatt: c.godtatteØkter,
      },
    });
    const svar = await POST(forespørsel({ mock: "ny-tid", body }));
    expect(await les(svar)).toEqual({ type: "ok", felt: {}, økter: nyTidMock.svar.økter, forkastet: [] });
  });

  it("tidsavbrudd på et kall med økter: reserve uten økter", async () => {
    const svar = await POST(forespørsel({ mock: "tidsavbrudd", body: medØkter(1) }));
    expect(await les(svar)).toEqual({ type: "reserve", årsak: "tidsavbrudd" });
  });
});

describe("POST /api/ki: uten KI_MOCK", () => {
  it.each([undefined, "ugyldig", "feil"])(
    "gir reserve: ingen-nokkel og ignorerer x-ki-mock %j",
    async (mock) => {
      vi.stubEnv("KI_MOCK", "");
      vi.stubEnv("ANTHROPIC_API_KEY", "");
      const svar = await POST(forespørsel({ mock }));
      expect(svar.status).toBe(200);
      expect(await les(svar)).toEqual({ type: "reserve", årsak: "ingen-nokkel" });
    },
  );

  it("bare KI_MOCK=1 slår på mocken", async () => {
    vi.stubEnv("KI_MOCK", "true");
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    const svar = await POST(forespørsel());
    expect(await les(svar)).toEqual({ type: "reserve", årsak: "ingen-nokkel" });
  });
});

describe("POST /api/ki: mock og Claude", () => {
  it("KI_MOCK=1 med nøkkel bruker mocken og kaller ikke Claude", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "sk-test");
    // Svikter vakten, når testen likevel aldri nettet.
    vi.mocked(hentClaudeSvar).mockResolvedValueOnce({
      type: "reserve",
      årsak: "api-feil",
    });
    const svar = await POST(forespørsel());
    expect(await les(svar)).toMatchObject({ type: "ok" });
    expect(hentClaudeSvar).not.toHaveBeenCalled();
  });

  it("NODE_ENV=production ignorerer KI_MOCK og x-ki-mock", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    const svar = await POST(forespørsel({ mock: "ugyldig" }));
    expect(svar.status).toBe(200);
    expect(await les(svar)).toEqual({ type: "reserve", årsak: "ingen-nokkel" });
    expect(hentClaudeSvar).toHaveBeenCalledTimes(1);
  });

  it("NODE_ENV=production med nøkkel bruker Claude, ikke x-ki-mock", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("ANTHROPIC_API_KEY", "sk-test");
    vi.mocked(hentClaudeSvar).mockResolvedValueOnce({
      type: "svar",
      svar: gyldig.svar,
    });
    const svar = await POST(forespørsel({ mock: "tomt" }));
    expect(svar.status).toBe(200);
    expect(await les(svar)).toMatchObject({ type: "ok", felt: gyldig.svar.felt });
    expect(hentClaudeSvar).toHaveBeenCalledTimes(1);
  });

  it("Claude-grenen får forespørselen og signalet", async () => {
    vi.stubEnv("KI_MOCK", "");
    vi.mocked(hentClaudeSvar).mockResolvedValueOnce({
      type: "svar",
      svar: gyldig.svar,
    });
    const request = forespørsel();
    const svar = await POST(request);
    expect(await les(svar)).toMatchObject({ type: "ok", felt: gyldig.svar.felt });
    expect(hentClaudeSvar).toHaveBeenCalledWith(ALLE_FELT, request.signal);
  });
});

describe("POST /api/ki: uventede feil", () => {
  it("gir 200 reserve: api-feil uten logging", async () => {
    const request = forespørsel();
    vi.spyOn(request.headers, "get").mockImplementation((navn: string) => {
      if (navn === "host") return "127.0.0.1:3001";
      throw new Error("uventet");
    });
    const svar = await POST(request);
    expect(svar.status).toBe(200);
    expect(await les(svar)).toEqual({ type: "reserve", årsak: "api-feil" });
  });
});
