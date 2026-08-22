"use strict";

const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const MAX_STORE_BYTES = 64 * 1024;
const PROVIDERS = new Set(["openai", "grok", "deepseek", "gemini"]);

function emptyStore(defaultModels) {
  return {
    version: 1,
    selectedProvider: "openai",
    models: { ...defaultModels },
    keys: {},
  };
}

function safeModel(value, fallback) {
  if (typeof value !== "string") {
    return fallback;
  }
  const trimmed = value.trim();
  return /^[a-zA-Z0-9._:/-]{1,100}$/.test(trimmed) ? trimmed : fallback;
}

function normalizeStore(value, defaultModels) {
  const fallback = emptyStore(defaultModels);
  if (!value || typeof value !== "object") {
    return fallback;
  }

  const selectedProvider = PROVIDERS.has(value.selectedProvider)
    ? value.selectedProvider
    : fallback.selectedProvider;
  const models = {};
  for (const provider of PROVIDERS) {
    models[provider] = safeModel(value.models?.[provider], defaultModels[provider]);
  }

  const keys = {};
  for (const provider of PROVIDERS) {
    const encrypted = value.keys?.[provider];
    if (typeof encrypted === "string" && encrypted.length <= 32_768) {
      keys[provider] = encrypted;
    }
  }

  return { version: 1, selectedProvider, models, keys };
}

async function readStore(filePath, defaultModels) {
  try {
    const stats = await fs.promises.lstat(filePath);
    if (!stats.isFile() || stats.isSymbolicLink() || stats.size > MAX_STORE_BYTES) {
      return emptyStore(defaultModels);
    }
    const raw = await fs.promises.readFile(filePath, "utf8");
    return normalizeStore(JSON.parse(raw), defaultModels);
  } catch (error) {
    if (error?.code !== "ENOENT") {
      console.error("[Constellation Studio] Encrypted settings could not be read.");
    }
    return emptyStore(defaultModels);
  }
}

async function writeStore(filePath, value) {
  const directory = path.dirname(filePath);
  await fs.promises.mkdir(directory, { recursive: true, mode: 0o700 });
  const temporary = path.join(
    directory,
    `.provider-settings.${process.pid}.${crypto.randomUUID()}.tmp`,
  );
  const content = JSON.stringify(value, null, 2);
  await fs.promises.writeFile(temporary, content, {
    encoding: "utf8",
    flag: "wx",
    mode: 0o600,
  });
  try {
    await fs.promises.rename(temporary, filePath);
    await fs.promises.chmod(filePath, 0o600);
  } catch (error) {
    await fs.promises.unlink(temporary).catch(() => {});
    throw error;
  }
}

function createKeyStore({ filePath, safeStorage, defaultModels }) {
  function encryptionAvailable() {
    return Boolean(
      safeStorage &&
        typeof safeStorage.isEncryptionAvailable === "function" &&
        safeStorage.isEncryptionAvailable(),
    );
  }

  function requireEncryption() {
    if (!encryptionAvailable()) {
      throw new Error(
        "macOS secure storage is unavailable. The key was not saved.",
      );
    }
  }

  async function getStore() {
    return readStore(filePath, defaultModels);
  }

  async function status() {
    const store = await getStore();
    const providers = {};
    for (const provider of PROVIDERS) {
      providers[provider] = {
        configured: Boolean(store.keys[provider]),
        model: store.models[provider],
      };
    }
    return {
      available: true,
      secureStorageAvailable: encryptionAvailable(),
      selectedProvider: store.selectedProvider,
      providers,
    };
  }

  async function save({ provider, apiKey, model, makeActive = true }) {
    if (!PROVIDERS.has(provider)) {
      throw new Error("Unknown AI provider.");
    }
    if (typeof apiKey !== "string" || apiKey.length > 1_024) {
      throw new Error("The API key is not valid.");
    }

    const store = await getStore();
    store.models[provider] = safeModel(model, defaultModels[provider]);
    if (apiKey.trim()) {
      requireEncryption();
      const encrypted =
        typeof safeStorage.encryptStringAsync === "function"
          ? await safeStorage.encryptStringAsync(apiKey.trim())
          : safeStorage.encryptString(apiKey.trim());
      store.keys[provider] = encrypted.toString("base64");
    }
    if (makeActive) {
      store.selectedProvider = provider;
    }
    await writeStore(filePath, store);
    return status();
  }

  async function remove(provider) {
    if (!PROVIDERS.has(provider)) {
      throw new Error("Unknown AI provider.");
    }
    const store = await getStore();
    delete store.keys[provider];
    await writeStore(filePath, store);
    return status();
  }

  async function getActive() {
    const store = await getStore();
    const provider = store.selectedProvider;
    const encrypted = store.keys[provider];
    if (!encrypted) {
      return {
        provider,
        model: store.models[provider],
        apiKey: "",
      };
    }
    requireEncryption();
    let apiKey;
    try {
      const buffer = Buffer.from(encrypted, "base64");
      if (typeof safeStorage.decryptStringAsync === "function") {
        const decrypted = await safeStorage.decryptStringAsync(buffer);
        apiKey =
          typeof decrypted === "string" ? decrypted : decrypted?.result;
      } else {
        apiKey = safeStorage.decryptString(buffer);
      }
      if (typeof apiKey !== "string" || !apiKey.trim() || apiKey.length > 1_024) {
        throw new Error("Invalid decrypted key.");
      }
    } catch {
      throw new Error(
        "The saved key could not be unlocked. Remove it and save it again.",
      );
    }
    return { provider, model: store.models[provider], apiKey };
  }

  return { status, save, remove, getActive };
}

module.exports = { createKeyStore };
