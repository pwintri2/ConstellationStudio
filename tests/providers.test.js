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

describe.each([
  {
    name: "xAI invalid-key details returned with HTTP 400",
    status: 400,
    body: { code: "invalid-argument", error: "Incorrect API key provided" },
    code: "authentication",
  },
  {
    name: "Gemini API_KEY_INVALID details returned in an array",
    status: 400,
    body: [
      {
        error: {
          code: 400,
          status: "INVALID_ARGUMENT",
          details: [{ reason: "API_KEY_INVALID" }],
        },
      },
    ],
    code: "authentication",
  },
  {
    name: "standard HTTP authentication failure",
    status: 401,
    body: { error: { type: "authentication_error" } },
    code: "authentication",
  },
  {
    name: "insufficient provider balance",
    status: 402,
    body: { error: { type: "insufficient_balance" } },
    code: "billing",
  },
  {
    name: "project or team permission failure",
    status: 403,
    body: { error: { status: "PERMISSION_DENIED" } },
    code: "permission_denied",
  },
  {
    name: "model unavailable",
    status: 404,
    body: { error: { code: "model_not_found" } },
    code: "model_unavailable",
  },
  {
    name: "invalid request fields",
    status: 422,
    body: { error: { type: "invalid_request_error" } },
    code: "invalid_request",
  },
  {
    name: "rate or quota limit",
    status: 429,
    body: { error: { code: "rate_limit_exceeded" } },
    code: "rate_limit",
  },
  {
    name: "temporary provider outage",
    status: 503,
    body: { error: { type: "server_error" } },
    code: "provider_unavailable",
  },
])("provider error classification: $name", ({ status, body, code }) => {
  it(`maps HTTP ${status} to ${code}`, async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(JSON.stringify(body), {
          status,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );

    await expect(
      generateReflection(
        { provider: "openai", model: "gpt-5.6", apiKey: "provider-secret" },
        { kind: "test" },
      ),
    ).rejects.toMatchObject({ code, status });
  });
});
