import { afterEach, describe, expect, it, vi } from "vitest";
import { analyzePlantPhotoServer } from "@/lib/analyze-plant.server";
import { DEMO_DIAGNOSIS } from "@/lib/demo-diagnosis";
import { plantDiagnosisSchema, isTrustedSourceUrl } from "@/lib/plant-diagnosis";

const IMAGE = "data:image/jpeg;base64,AAAA";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("demo diagnosis", () => {
  it("is valid against the real diagnosis schema", () => {
    expect(plantDiagnosisSchema.safeParse(DEMO_DIAGNOSIS).success).toBe(true);
  });

  it("only cites trusted source domains", () => {
    for (const source of DEMO_DIAGNOSIS.trustedSources) {
      expect(isTrustedSourceUrl(source.url)).toBe(true);
    }
  });
});

describe("analyzePlantPhotoServer without an API key", () => {
  it("returns the labelled demo sample and never calls the network", async () => {
    vi.stubEnv("OPENAI_API_KEY", "");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const result = await analyzePlantPhotoServer(IMAGE);

    expect(result).toEqual({ ok: true, diagnosis: DEMO_DIAGNOSIS, demo: true });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("analyzePlantPhotoServer with an API key", () => {
  it("does not mark real answers as demo", async () => {
    vi.stubEnv("OPENAI_API_KEY", "test-key");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          output: [
            {
              type: "message",
              content: [{ type: "output_text", text: JSON.stringify(DEMO_DIAGNOSIS) }],
            },
          ],
        }),
      }),
    );

    const result = await analyzePlantPhotoServer(IMAGE);

    expect(result.ok).toBe(true);
    expect(result).not.toHaveProperty("demo");
  });

  it("returns a friendly error when the AI call fails", async () => {
    vi.stubEnv("OPENAI_API_KEY", "test-key");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 500 }));

    const result = await analyzePlantPhotoServer(IMAGE);

    expect(result).toEqual({ ok: false, error: expect.stringMatching(/unavailable/i) });
  });

  it("rejects an AI answer that does not match the schema", async () => {
    vi.stubEnv("OPENAI_API_KEY", "test-key");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          output: [{ type: "message", content: [{ type: "output_text", text: '{"foo":1}' }] }],
        }),
      }),
    );

    const result = await analyzePlantPhotoServer(IMAGE);

    expect(result).toEqual({ ok: false, error: expect.stringMatching(/incomplete/i) });
  });
});

function mockAiText(text: string) {
  vi.stubEnv("OPENAI_API_KEY", "test-key");
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        output: [{ type: "message", content: [{ type: "output_text", text }] }],
      }),
    }),
  );
}

describe("analyzePlantPhotoServer error handling", () => {
  it("asks the user to wait when the API answers 429", async () => {
    vi.stubEnv("OPENAI_API_KEY", "test-key");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 429 }));

    const result = await analyzePlantPhotoServer(IMAGE);

    expect(result).toEqual({ ok: false, error: expect.stringMatching(/too many/i) });
  });

  it("reports a refusal without exposing the model's text", async () => {
    vi.stubEnv("OPENAI_API_KEY", "test-key");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          output: [
            { type: "message", content: [{ type: "refusal", refusal: "internal refusal text" }] },
          ],
        }),
      }),
    );

    const result = await analyzePlantPhotoServer(IMAGE);

    expect(result).toEqual({ ok: false, error: expect.stringMatching(/could not be analyzed/i) });
    expect(JSON.stringify(result)).not.toContain("internal refusal text");
  });

  it("handles an empty output list", async () => {
    vi.stubEnv("OPENAI_API_KEY", "test-key");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => ({}) }));

    const result = await analyzePlantPhotoServer(IMAGE);

    expect(result).toEqual({ ok: false, error: expect.stringMatching(/no diagnosis/i) });
  });

  it("gives invalid JSON its own clear error and does not log a crash", async () => {
    mockAiText("this is not json {");
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const result = await analyzePlantPhotoServer(IMAGE);

    expect(result).toEqual({ ok: false, error: expect.stringMatching(/could not be read/i) });
    expect(errorSpy).not.toHaveBeenCalled();
    errorSpy.mockRestore();
  });

  it("returns a friendly error when the network call throws", async () => {
    vi.stubEnv("OPENAI_API_KEY", "test-key");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network down")));
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const result = await analyzePlantPhotoServer(IMAGE);

    expect(result).toEqual({ ok: false, error: expect.stringMatching(/something went wrong/i) });
    errorSpy.mockRestore();
  });

  it("filters untrusted source links from a valid diagnosis", async () => {
    const evil = {
      name: "Blog",
      organization: "Random",
      url: "https://evil.example.com/x",
      note: "n",
    };
    mockAiText(
      JSON.stringify({
        ...DEMO_DIAGNOSIS,
        trustedSources: [evil, ...DEMO_DIAGNOSIS.trustedSources],
      }),
    );

    const result = await analyzePlantPhotoServer(IMAGE);

    expect(result.ok).toBe(true);
    if (result.ok) {
      const urls = result.diagnosis.trustedSources.map((s) => s.url);
      expect(urls).not.toContain(evil.url);
      expect(urls.length).toBeGreaterThanOrEqual(2);
      for (const url of urls) expect(isTrustedSourceUrl(url)).toBe(true);
    }
  });
});
