import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { afterEach, describe, expect, it, vi } from "vitest";

const require = createRequire(import.meta.url);
const { createKeyStore } = require("../desktop/key-store.cjs");
const { generateReflection } = require("../desktop/provider-service.cjs");

const temporaryDirectories = [];
const defaultModels = {
  openai: "gpt-5.6",
  grok: "grok-4.3",
  deepseek: "deepseek-v4-flash",
  gemini: "gemini-2.5-flash-lite",
};

function createFixture() {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "constellation-key-test-"));
  temporaryDirectories.push(directory);
  const safeStorage = {
    isEncryptionAvailable: () => true,
    encryptStringAsync: async (plain) => Buffer.from(`encrypted:${plain}`, "utf8"),
    decryptStringAsync: async (buffer) =>
      ({
        result: buffer.toString("utf8").replace(/^encrypted:/, ""),
        shouldReEncrypt: false,
      }),
  };
  const filePath = path.join(directory, "providers.enc.json");
  return {
    filePath,
    store: createKeyStore({ filePath, safeStorage, defaultModels }),
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  for (const directory of temporaryDirectories.splice(0)) {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

describe("encrypted provider key store", () => {
  it("saves an encrypted key, reports only status, and decrypts only for use", async () => {
    const { filePath, store } = createFixture();
    const status = await store.save({
      provider: "gemini",
      apiKey: "private-test-key",
      model: "gemini-2.5-flash-lite",
    });

    expect(status.selectedProvider).toBe("gemini");
    expect(status.providers.gemini.configured).toBe(true);
    expect(JSON.stringify(status)).not.toContain("private-test-key");
    expect(fs.readFileSync(filePath, "utf8")).not.toContain("private-test-key");
    await expect(store.getActive()).resolves.toMatchObject({
      provider: "gemini",
      apiKey: "private-test-key",
    });
  });

  it("passes the string returned inside Electron's async decrypt result to providers", async () => {
    const { store } = createFixture();
    await store.save({
      provider: "openai",
      apiKey: "decrypted-test-key",
      model: "gpt-5.6",
    });
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({
          output: [
            {
              type: "message",
              content: [{ type: "output_text", text: "Connection ready." }],
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const config = await store.getActive();
    await expect(
      generateReflection(config, { kind: "test" }),
    ).resolves.toBe("Connection ready.");

    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe(
      "Bearer decrypted-test-key",
    );
  });

  it("removes a saved key without changing constellation data", async () => {
    const { store } = createFixture();
    await store.save({
      provider: "openai",
      apiKey: "temporary-key",
      model: "gpt-5.6",
    });
    const status = await store.remove("openai");
    expect(status.providers.openai.configured).toBe(false);
    expect((await store.getActive()).apiKey).toBe("");
  });

  it("refuses plaintext persistence when secure storage is unavailable", async () => {
    const directory = fs.mkdtempSync(
      path.join(os.tmpdir(), "constellation-key-test-"),
    );
    temporaryDirectories.push(directory);
    const store = createKeyStore({
      filePath: path.join(directory, "providers.enc.json"),
      safeStorage: { isEncryptionAvailable: () => false },
      defaultModels,
    });
    await expect(
      store.save({ provider: "openai", apiKey: "never-plaintext", model: "gpt-5.6" }),
    ).rejects.toThrow(/secure storage is unavailable/i);
  });
});
