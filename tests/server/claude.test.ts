import {
  AnthropicError,
  APIConnectionError,
  APIConnectionTimeoutError,
  APIError,
  APIUserAbortError,
} from "@anthropic-ai/sdk";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type Forespørsel, kiSvarSkjema } from "@/kjerne/ki-kontrakt";
import { kontrollerModellsvar } from "@/kjerne/ki-kontroll";
import { type Claudeklient, hentClaudeSvar } from "@/server/claude";
import { PROMPTVERSJON, SYSTEMPROMPT } from "@/server/systemprompt";
import gyldig from "@/tests/ki-testsett/mock/gyldig.json";

/**
 * Opsjonene den ekte klienten lages med. SDK-en leser og trimmer selv
 * `ANTHROPIC_API_KEY`, så headeren alene viser ikke om koden sender nøkkelen
 * eksplisitt og trimmet.
 */
const klientopsjoner = vi.hoisted(() => [] as unknown[]);

vi.mock("@anthropic-ai/sdk", async (importOriginal) => {
  const ekte = await importOriginal<typeof import("@anthropic-ai/sdk")>();
  class RegistrerendeKlient extends ekte.default {
    constructor(opsjoner?: ConstructorParameters<typeof ekte.default>[0]) {
      klientopsjoner.push(opsjoner);
      super(opsjoner);
    }
  }
  return { ...ekte, default: RegistrerendeKlient, Anthropic: RegistrerendeKlient };
});

const forespørsel: Forespørsel = {
  type: "forslag",
  ønsker: { felt: ["etikett", "prioritet", "sammendrag"], økter: false },
  utdrag: {
    oppgave: { tekst: "Les kapittel 3", frist: "2026-11-06" },
    nå: "2026-11-03T09:05",
  },
};

type Parse = Claudeklient["messages"]["parse"];

/** Falsk klient der `parse` gjør det `svar` sier. */
function falskKlient(svar: (params: unknown, opts: { signal: AbortSignal }) => unknown) {
  const parse = vi.fn(async (params: unknown, opts: { signal: AbortSignal }) =>
    svar(params, opts),
  );
  const klient = { messages: { parse: parse as unknown as Parse } };
  return { klient, parse };
}

function melding(stop_reason: string, parsed_output: unknown) {
  return { stop_reason, parsed_output, content: [] };
}

/** `parse` som venter til signalet avbrytes, slik SDK-en gjør. */
function ventTilAvbrudd(_params: unknown, { signal }: { signal: AbortSignal }) {
  return new Promise((_ok, avvis) => {
    signal.addEventListener("abort", () => avvis(new APIUserAbortError()), {
      once: true,
    });
  });
}

const konsoll = ["log", "info", "warn", "error", "debug"] as const;

beforeEach(() => {
  vi.stubEnv("ANTHROPIC_API_KEY", "sk-test");
  for (const metode of konsoll) vi.spyOn(console, metode);
});

afterEach(() => {
  for (const metode of konsoll) expect(console[metode]).not.toHaveBeenCalled();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("hentClaudeSvar: kallet", () => {
  it("sender riktig modell, effort, format og melding uten fallbacks", async () => {
    const { klient, parse } = falskKlient(() =>
      melding("end_turn", gyldig.svar),
    );
    await hentClaudeSvar(forespørsel, new AbortController().signal, klient);

    expect(parse).toHaveBeenCalledTimes(1);
    const [params, opts] = parse.mock.calls[0] as [
      Record<string, unknown> & {
        output_config: { effort: string; format: { type: string } };
        messages: { role: string; content: string }[];
      },
      { signal: AbortSignal },
    ];
    expect(params.model).toBe("claude-sonnet-5-5");
    expect(params.output_config.effort).toBe("low");
    expect(params.output_config.format.type).toBe("json_schema");
    expect(params).not.toHaveProperty("fallbacks");
    expect(params).not.toHaveProperty("thinking");
    expect(params).not.toHaveProperty("betas");
    expect(params.system).toBe(SYSTEMPROMPT);
    expect(params.messages).toHaveLength(1);
    expect(params.messages[0].role).toBe("user");
    expect(JSON.parse(params.messages[0].content)).toEqual({
      ønsker: forespørsel.type === "forslag" ? forespørsel.ønsker : null,
      utdrag: forespørsel.utdrag,
    });
    expect(opts.signal).toBeInstanceOf(AbortSignal);
  });

  it("formatet krever både felt og økter", async () => {
    const { klient, parse } = falskKlient(() =>
      melding("end_turn", gyldig.svar),
    );
    await hentClaudeSvar(forespørsel, new AbortController().signal, klient);
    const params = parse.mock.calls[0][0] as {
      output_config: { format: { schema: { required: string[] } } };
    };
    expect(params.output_config.format.schema.required).toEqual(
      expect.arrayContaining(["felt", "økter"]),
    );
  });
});

describe("hentClaudeSvar: utfall", () => {
  it("gyldig svar gir svar og ok etter kontrollen", async () => {
    const { klient } = falskKlient(() => melding("end_turn", gyldig.svar));
    const resultat = await hentClaudeSvar(
      forespørsel,
      new AbortController().signal,
      klient,
    );
    expect(resultat).toEqual({ type: "svar", svar: gyldig.svar });
    if (resultat.type !== "svar") throw new Error("ventet svar");
    const kiSvar = kontrollerModellsvar(forespørsel, resultat.svar);
    expect(kiSvarSkjema.parse(kiSvar)).toMatchObject({ type: "ok" });
  });

  it.each(["", "  "])("tom nøkkel %j gir ingen-nokkel uten kall", async (nøkkel) => {
    vi.stubEnv("ANTHROPIC_API_KEY", nøkkel);
    const { klient, parse } = falskKlient(() => melding("end_turn", gyldig.svar));
    expect(
      await hentClaudeSvar(forespørsel, new AbortController().signal, klient),
    ).toEqual({ type: "reserve", årsak: "ingen-nokkel" });
    expect(parse).not.toHaveBeenCalled();
  });

  it("uten nøkkel lages ingen klient og ingenting sendes", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    vi.stubEnv("ANTHROPIC_AUTH_TOKEN", "token-som-ikke-skal-brukes");
    const fetch = vi.spyOn(globalThis, "fetch");
    expect(
      await hentClaudeSvar(forespørsel, new AbortController().signal),
    ).toEqual({ type: "reserve", årsak: "ingen-nokkel" });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("ekte klient: fast vert, eksplisitt nøkkel, ingen nye forsøk og ingen logging", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "sk-test");
    vi.stubEnv("ANTHROPIC_AUTH_TOKEN", "token-som-ikke-skal-brukes");
    vi.stubEnv("ANTHROPIC_BASE_URL", "https://feil.example");
    vi.stubEnv("ANTHROPIC_LOG", "debug");
    const fetch = vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
      Response.json(
        { type: "error", error: { type: "api_error", message: "feil" } },
        { status: 500 },
      ),
    );
    expect(
      await hentClaudeSvar(forespørsel, new AbortController().signal),
    ).toEqual({ type: "reserve", årsak: "api-feil" });
    expect(fetch).toHaveBeenCalledTimes(1);
    const [url, init] = fetch.mock.calls[0];
    expect(String(url instanceof Request ? url.url : url)).toMatch(
      /^https:\/\/api\.anthropic\.com/,
    );
    const headers = new Headers(
      url instanceof Request ? url.headers : (init?.headers as HeadersInit),
    );
    // SDK 1.14 sender API-nøkkelen som `Authorization: Bearer`, ikke `x-api-key`.
    // Nøkkelen, ikke `ANTHROPIC_AUTH_TOKEN`, skal stå der.
    expect(headers.get("authorization")).toBe("Bearer sk-test");
    expect(headers.has("x-api-key")).toBe(false);
  });

  it("ekte klient: nøkkelen gis eksplisitt og trimmet til klienten", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "  sk-test\n");
    vi.stubEnv("ANTHROPIC_AUTH_TOKEN", "token-som-ikke-skal-brukes");
    klientopsjoner.length = 0;
    const fetch = vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
      Response.json(
        { type: "error", error: { type: "api_error", message: "feil" } },
        { status: 500 },
      ),
    );
    expect(
      await hentClaudeSvar(forespørsel, new AbortController().signal),
    ).toEqual({ type: "reserve", årsak: "api-feil" });
    expect(klientopsjoner).toHaveLength(1);
    expect(klientopsjoner[0]).toMatchObject({
      apiKey: "sk-test",
      baseURL: "https://api.anthropic.com",
      maxRetries: 0,
      logLevel: "off",
    });
    expect(klientopsjoner[0]).not.toHaveProperty("authToken");
    const [url, init] = fetch.mock.calls[0];
    const headers = new Headers(
      url instanceof Request ? url.headers : (init?.headers as HeadersInit),
    );
    expect(headers.get("authorization")).toBe("Bearer sk-test");
  });

  it("refusal gir avvist", async () => {
    const { klient } = falskKlient(() => melding("refusal", null));
    expect(
      await hentClaudeSvar(forespørsel, new AbortController().signal, klient),
    ).toEqual({ type: "reserve", årsak: "avvist" });
  });

  it("parsed_output null gir svar null, og kontrollen gir ugyldig", async () => {
    const { klient } = falskKlient(() => melding("end_turn", null));
    const resultat = await hentClaudeSvar(
      forespørsel,
      new AbortController().signal,
      klient,
    );
    expect(resultat).toEqual({ type: "svar", svar: null });
    expect(kontrollerModellsvar(forespørsel, null)).toEqual({
      type: "reserve",
      årsak: "ugyldig",
    });
  });

  it("parse-feil (AnthropicError) gir svar null", async () => {
    const { klient } = falskKlient(() => {
      throw new AnthropicError("Failed to parse structured output: x");
    });
    expect(
      await hentClaudeSvar(forespørsel, new AbortController().signal, klient),
    ).toEqual({ type: "svar", svar: null });
  });

  it.each([
    ["401", APIError.generate(401, undefined, "nøkkel", new Headers())],
    ["429", APIError.generate(429, undefined, "grense", new Headers())],
    ["500", APIError.generate(500, undefined, "feil", new Headers())],
    ["tilkoblingsfeil", new APIConnectionError({ message: "nede" })],
  ])("%s gir api-feil etter ett forsøk", async (_navn, feil) => {
    const { klient, parse } = falskKlient(() => {
      throw feil;
    });
    expect(
      await hentClaudeSvar(forespørsel, new AbortController().signal, klient),
    ).toEqual({ type: "reserve", årsak: "api-feil" });
    expect(parse).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["APIUserAbortError", new APIUserAbortError()],
    ["APIConnectionTimeoutError", new APIConnectionTimeoutError()],
  ])("%s gir tidsavbrudd", async (_navn, feil) => {
    const { klient } = falskKlient(() => {
      throw feil;
    });
    expect(
      await hentClaudeSvar(forespørsel, new AbortController().signal, klient),
    ).toEqual({ type: "reserve", årsak: "tidsavbrudd" });
  });

  it("andre feil kastes videre til ruta", async () => {
    const { klient } = falskKlient(() => {
      throw new TypeError("uventet");
    });
    await expect(
      hentClaudeSvar(forespørsel, new AbortController().signal, klient),
    ).rejects.toThrow(TypeError);
  });
});

describe("hentClaudeSvar: frist og avbrudd", () => {
  it("fristen på 13 000 ms avbryter kallet (falsk tid)", async () => {
    vi.useFakeTimers();
    // Node sin AbortSignal.timeout bruker ikke de falske timerne, så den
    // erstattes med en som gjør det.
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
    const { klient, parse } = falskKlient(ventTilAvbrudd);
    let ferdig = false;
    const løfte = hentClaudeSvar(
      forespørsel,
      new AbortController().signal,
      klient,
    ).then((resultat) => {
      ferdig = true;
      return resultat;
    });

    expect(timeout).toHaveBeenCalledWith(13_000);
    await vi.advanceTimersByTimeAsync(12_999);
    expect(ferdig).toBe(false);
    const signal = (parse.mock.calls[0][1] as { signal: AbortSignal }).signal;
    expect(signal.aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(signal.aborted).toBe(true);
    expect(await løfte).toEqual({ type: "reserve", årsak: "tidsavbrudd" });
  });

  it("lukket forespørsel avbryter kallet uten å vente", async () => {
    vi.useFakeTimers();
    const kontroll = new AbortController();
    const { klient, parse } = falskKlient(ventTilAvbrudd);
    let ferdig = false;
    const løfte = hentClaudeSvar(forespørsel, kontroll.signal, klient).then(
      (resultat) => {
        ferdig = true;
        return resultat;
      },
    );
    await vi.advanceTimersByTimeAsync(1_000);
    expect(ferdig).toBe(false);
    kontroll.abort();
    await vi.advanceTimersByTimeAsync(0);
    expect(ferdig).toBe(true);
    const signal = (parse.mock.calls[0][1] as { signal: AbortSignal }).signal;
    expect(signal.aborted).toBe(true);
    expect(await løfte).toEqual({ type: "reserve", årsak: "tidsavbrudd" });
  });
});

describe("systemprompten (6.9)", () => {
  it("beskriver varighet i nyTid, og PROMPTVERSJON er 2", () => {
    // Selve instruksen for øktId, ikke bare feltlista: periode, hendelser, opptatt og varighet.
    const øktId = SYSTEMPROMPT.match(/ved øktId [^;]*;/)?.[0] ?? "";
    expect(øktId).toContain("høyst én økt");
    expect(øktId).toContain("i perioden uten å overlappe hendelser eller opptatt tid");
    expect(øktId).toContain("med samme varighet som varighet når den finnes");
    expect(PROMPTVERSJON).toBe("2");
  });
});
