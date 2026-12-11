import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type Forespørsel, kiSvarSkjema } from "@/kjerne/ki-kontrakt";
import { kontrollerModellsvar } from "@/kjerne/ki-kontroll";
import {
  hentOpenRouterSvar,
  OPENROUTER_URL,
  STANDARDMODELL,
} from "@/server/openrouter";
import { SYSTEMPROMPT } from "@/server/systemprompt";
import gyldig from "@/tests/ki-testsett/mock/gyldig.json";

const forespørsel: Forespørsel = {
  type: "forslag",
  ønsker: { felt: ["etikett", "prioritet", "sammendrag"], økter: false },
  utdrag: {
    oppgave: { tekst: "Les kapittel 3", frist: "2026-11-06" },
    nå: "2026-11-03T09:05",
  },
};

type Hent = typeof fetch;

/** Falsk `fetch` der svaret lages av `svar`. */
function falskHent(svar: (url: string, init: RequestInit) => Response | Promise<Response>) {
  const hent = vi.fn(async (url: string | URL | Request, init?: RequestInit) =>
    svar(String(url), init ?? {}),
  );
  return { hent: hent as unknown as Hent, kall: hent };
}

/** Et OpenRouter-svar med ett valg. */
function fullføring(
  message: Record<string, unknown>,
  finish_reason: string | null = "stop",
): Response {
  return Response.json({ choices: [{ finish_reason, message }] });
}

/** `fetch` som venter til signalet avbrytes, slik ekte `fetch` gjør. */
function ventTilAvbrudd(_url: string, init: RequestInit): Promise<Response> {
  return new Promise((_ok, avvis) => {
    init.signal?.addEventListener(
      "abort",
      () => avvis(new DOMException("avbrutt", "AbortError")),
      { once: true },
    );
  });
}

function kjør(hent: Hent, signal = new AbortController().signal) {
  return hentOpenRouterSvar(forespørsel, signal, hent);
}

const konsoll = ["log", "info", "warn", "error", "debug"] as const;

beforeEach(() => {
  vi.stubEnv("OPENROUTER_API_KEY", "sk-or-test");
  vi.stubEnv("OPENROUTER_MODEL", "");
  for (const metode of konsoll) vi.spyOn(console, metode);
});

afterEach(() => {
  for (const metode of konsoll) expect(console[metode]).not.toHaveBeenCalled();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("hentOpenRouterSvar: kallet", () => {
  it("sender til fast URL med Bearer-nøkkel, standardmodell og systemprompt", async () => {
    vi.stubEnv("OPENROUTER_API_KEY", "  sk-or-test\n");
    const { hent, kall } = falskHent(() =>
      fullføring({ content: JSON.stringify(gyldig.svar) }),
    );
    await kjør(hent);

    expect(kall).toHaveBeenCalledTimes(1);
    const [url, init] = kall.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://openrouter.ai/api/v1/chat/completions");
    expect(url).toBe(OPENROUTER_URL);
    expect(init.method).toBe("POST");
    const headers = new Headers(init.headers);
    expect(headers.get("authorization")).toBe("Bearer sk-or-test");
    expect(init.signal).toBeInstanceOf(AbortSignal);
    // Nøkkelen skal aldri følge en omdirigering.
    expect(init.redirect).toBe("error");

    const body = JSON.parse(String(init.body)) as {
      model: string;
      messages: { role: string; content: string }[];
      response_format: {
        type: string;
        json_schema: { name: string; strict: boolean; schema: { required: string[] } };
      };
      provider: { require_parameters: boolean };
    };
    expect(body.model).toBe(STANDARDMODELL);
    expect(STANDARDMODELL).toMatch(/:free$/);
    expect(body.messages).toEqual([
      { role: "system", content: SYSTEMPROMPT },
      {
        role: "user",
        content: JSON.stringify({ ønsker: forespørsel.ønsker, utdrag: forespørsel.utdrag }),
      },
    ]);
    expect(body.response_format.type).toBe("json_schema");
    expect(body.response_format.json_schema.name).toBe("modellsvar");
    expect(body.response_format.json_schema.strict).toBe(true);
    expect(body.response_format.json_schema.schema.required).toEqual(
      expect.arrayContaining(["felt", "økter"]),
    );
    expect(body.provider).toEqual({ require_parameters: true });
    expect(body).not.toHaveProperty("models");
  });

  it("OPENROUTER_MODEL (trimmet) overstyrer standardmodellen", async () => {
    vi.stubEnv("OPENROUTER_MODEL", "  leverandør/modell:free ");
    const { hent, kall } = falskHent(() =>
      fullføring({ content: JSON.stringify(gyldig.svar) }),
    );
    await kjør(hent);
    const init = kall.mock.calls[0][1] as RequestInit;
    expect(JSON.parse(String(init.body)).model).toBe("leverandør/modell:free");
  });

  it.each(["", "   "])("OPENROUTER_MODEL %j gir standardmodellen", async (modell) => {
    vi.stubEnv("OPENROUTER_MODEL", modell);
    const { hent, kall } = falskHent(() =>
      fullføring({ content: JSON.stringify(gyldig.svar) }),
    );
    await kjør(hent);
    const init = kall.mock.calls[0][1] as RequestInit;
    expect(JSON.parse(String(init.body)).model).toBe(STANDARDMODELL);
  });
});

describe("hentOpenRouterSvar: utfall", () => {
  it("gyldig svar gir svar og ok etter kontrollen", async () => {
    const { hent } = falskHent(() =>
      fullføring({ content: JSON.stringify(gyldig.svar) }),
    );
    const resultat = await kjør(hent);
    expect(resultat).toEqual({ type: "svar", svar: gyldig.svar });
    if (resultat.type !== "svar") throw new Error("ventet svar");
    expect(
      kiSvarSkjema.parse(kontrollerModellsvar(forespørsel, resultat.svar)),
    ).toMatchObject({ type: "ok" });
  });

  it("ugyldig JSON gir svar null, og kontrollen gir ugyldig", async () => {
    const { hent } = falskHent(() => fullføring({ content: "Her er forslaget: {" }));
    const resultat = await kjør(hent);
    expect(resultat).toEqual({ type: "svar", svar: null });
    expect(kontrollerModellsvar(forespørsel, null)).toEqual({
      type: "reserve",
      årsak: "ugyldig",
    });
  });

  it.each([
    ["uten choices", Response.json({})],
    ["tom choices", Response.json({ choices: [] })],
    ["uten content", fullføring({})],
    ["content null", fullføring({ content: null })],
    ["body som ikke er JSON", new Response("ikke json", { status: 200 })],
  ])("%s gir svar null", async (_navn, respons) => {
    const { hent } = falskHent(() => respons);
    expect(await kjør(hent)).toEqual({ type: "svar", svar: null });
  });

  it("JSON med feil form går videre, og kontrollen gir ugyldig", async () => {
    const { hent } = falskHent(() => fullføring({ content: '{"hei":1}' }));
    const resultat = await kjør(hent);
    expect(resultat).toEqual({ type: "svar", svar: { hei: 1 } });
    if (resultat.type !== "svar") throw new Error("ventet svar");
    expect(kontrollerModellsvar(forespørsel, resultat.svar)).toEqual({
      type: "reserve",
      årsak: "ugyldig",
    });
  });

  it("finish_reason content_filter gir avvist", async () => {
    const { hent } = falskHent(() =>
      fullføring({ content: JSON.stringify(gyldig.svar) }, "content_filter"),
    );
    expect(await kjør(hent)).toEqual({ type: "reserve", årsak: "avvist" });
  });

  it("message.refusal gir avvist", async () => {
    const { hent } = falskHent(() =>
      fullføring({ content: null, refusal: "Kan ikke hjelpe med dette." }),
    );
    expect(await kjør(hent)).toEqual({ type: "reserve", årsak: "avvist" });
  });

  it.each([400, 401, 402, 429, 500, 503])(
    "HTTP %i gir api-feil uten at innholdet leses",
    async (status) => {
      const respons = Response.json({ error: { message: "hemmelig" } }, { status });
      const json = vi.spyOn(respons, "json");
      const text = vi.spyOn(respons, "text");
      const { hent, kall } = falskHent(() => respons);
      expect(await kjør(hent)).toEqual({ type: "reserve", årsak: "api-feil" });
      expect(kall).toHaveBeenCalledTimes(1);
      expect(json).not.toHaveBeenCalled();
      expect(text).not.toHaveBeenCalled();
    },
  );

  it("200 med error i body gir api-feil", async () => {
    const { hent } = falskHent(() =>
      Response.json({ error: { code: 502, message: "oppstrøms" } }),
    );
    expect(await kjør(hent)).toEqual({ type: "reserve", årsak: "api-feil" });
  });

  it.each([
    ["finish_reason error", { finish_reason: "error", message: { content: null } }],
    [
      "error i valget",
      { finish_reason: "stop", error: { code: 502 }, message: { content: null } },
    ],
  ])("%s gir api-feil", async (_navn, valg) => {
    const { hent } = falskHent(() => Response.json({ choices: [valg] }));
    expect(await kjør(hent)).toEqual({ type: "reserve", årsak: "api-feil" });
  });

  it("nettverksfeil gir api-feil etter ett forsøk", async () => {
    const { hent, kall } = falskHent(() => {
      throw new TypeError("fetch failed");
    });
    expect(await kjør(hent)).toEqual({ type: "reserve", årsak: "api-feil" });
    expect(kall).toHaveBeenCalledTimes(1);
  });

  it.each(["", "  "])("tom nøkkel %j gir ingen-nokkel uten kall", async (nøkkel) => {
    vi.stubEnv("OPENROUTER_API_KEY", nøkkel);
    const { hent, kall } = falskHent(() =>
      fullføring({ content: JSON.stringify(gyldig.svar) }),
    );
    expect(await kjør(hent)).toEqual({ type: "reserve", årsak: "ingen-nokkel" });
    expect(kall).not.toHaveBeenCalled();
  });

  it("uten nøkkel brukes ikke ANTHROPIC_API_KEY, og globalt fetch kalles ikke", async () => {
    vi.stubEnv("OPENROUTER_API_KEY", "");
    vi.stubEnv("ANTHROPIC_API_KEY", "sk-ant-test");
    const fetch = vi.spyOn(globalThis, "fetch");
    expect(
      await hentOpenRouterSvar(forespørsel, new AbortController().signal),
    ).toEqual({ type: "reserve", årsak: "ingen-nokkel" });
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe("hentOpenRouterSvar: frist og avbrudd", () => {
  it("fristen på 13 000 ms avbryter kallet (falsk tid)", async () => {
    vi.useFakeTimers();
    // Node sin AbortSignal.timeout bruker ikke de falske timerne.
    const timeout = vi
      .spyOn(AbortSignal, "timeout")
      .mockImplementation((ms: number) => {
        const kontroll = new AbortController();
        setTimeout(
          () => kontroll.abort(new DOMException("frist", "TimeoutError")),
          ms,
        );
        return kontroll.signal;
      });
    const { hent, kall } = falskHent(ventTilAvbrudd);
    let ferdig = false;
    const løfte = kjør(hent).then((resultat) => {
      ferdig = true;
      return resultat;
    });

    expect(timeout).toHaveBeenCalledWith(13_000);
    await vi.advanceTimersByTimeAsync(12_999);
    expect(ferdig).toBe(false);
    const signal = (kall.mock.calls[0][1] as RequestInit).signal as AbortSignal;
    expect(signal.aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(signal.aborted).toBe(true);
    expect(await løfte).toEqual({ type: "reserve", årsak: "tidsavbrudd" });
  });

  it("lukket forespørsel avbryter kallet uten å vente", async () => {
    vi.useFakeTimers();
    const kontroll = new AbortController();
    const { hent } = falskHent(ventTilAvbrudd);
    let ferdig = false;
    const løfte = kjør(hent, kontroll.signal).then((resultat) => {
      ferdig = true;
      return resultat;
    });
    await vi.advanceTimersByTimeAsync(1_000);
    expect(ferdig).toBe(false);
    kontroll.abort();
    expect(await løfte).toEqual({ type: "reserve", årsak: "tidsavbrudd" });
  });

  it("avbrudd mens svaret leses gir tidsavbrudd", async () => {
    const kontroll = new AbortController();
    const { hent } = falskHent(() => {
      const respons = new Response("{}", { status: 200 });
      vi.spyOn(respons, "json").mockImplementation(async () => {
        kontroll.abort();
        throw new DOMException("avbrutt", "AbortError");
      });
      return respons;
    });
    expect(await kjør(hent, kontroll.signal)).toEqual({
      type: "reserve",
      årsak: "tidsavbrudd",
    });
  });
});
