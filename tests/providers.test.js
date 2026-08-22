import { createRequire } from "node:module";
import { afterEach, describe, expect, it, vi } from "vitest";

const require = createRequire(import.meta.url);
const { generateReflection } = require("../desktop/provider-service.cjs");

afterEach(() => {
  vi.unstubAllGlobals();
});

function responseFor(provider) {
  if (provider === "deepseek") {
    return { choices: [{ message: { content: "A possible response." } }] };
  }
  if (provider === "gemini") {
    return {
      steps: [
        { type: "model_output", content: [{ type: "text", text: "A possible response." }] },
      ],
    };
  }
  return {
    output: [
      { type: "message", content: [{ type: "output_text", text: "A possible response." }] },
    ],
  };
}

const cases = [
  {
    provider: "openai",
    model: "gpt-5.6",
    endpoint: "https://api.openai.com/v1/responses",
  },
  {
    provider: "grok",
    model: "grok-4.3",
    endpoint: "https://api.x.ai/v1/responses",
  },
  {
    provider: "deepseek",
    model: "deepseek-v4-flash",
    endpoint: "https://api.deepseek.com/chat/completions",
  },
  {
    provider: "gemini",
    model: "gemini-2.5-flash-lite",
    endpoint: "https://generativelanguage.googleapis.com/v1beta/interactions",
  },
];

describe.each(cases)("$provider provider adapter", ({ provider, model, endpoint }) => {
  it("uses the documented endpoint and keeps remote storage disabled", async () => {
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify(responseFor(provider)), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      generateReflection(
        { provider, model, apiKey: "provider-secret" },
        { kind: "test" },
      ),
    ).resolves.toBe("A possible response.");

    const [url, options] = fetchMock.mock.calls[0];
    const body = JSON.parse(options.body);
    expect(url).toBe(endpoint);
    expect(body.model).toBe(model);
    if (provider !== "deepseek") {
      expect(body.store).toBe(false);
    } else {
      expect(body.thinking).toEqual({ type: "disabled" });
    }
    if (provider === "gemini") {
      expect(options.headers["x-goog-api-key"]).toBe("provider-secret");
    } else {
      expect(options.headers.Authorization).toBe("Bearer provider-secret");
    }
  });
});

it("blocks crisis material before any provider request", async () => {
  const fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  await expect(
    generateReflection(
      { provider: "openai", model: "gpt-5.6", apiKey: "provider-secret" },
      {
        kind: "interview",
        figure: { name: "Me", type: "Person" },
        question: "I am in immediate danger and need crisis help",
      },
    ),
  ).rejects.toMatchObject({ code: "safety_notice" });
  expect(fetchMock).not.toHaveBeenCalled();
});
