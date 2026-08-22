"use strict";

const fs = require("node:fs");
const path = require("node:path");
const {
  app,
  BrowserWindow,
  Menu,
  dialog,
  ipcMain,
  protocol,
  safeStorage,
  session,
  shell,
} = require("electron");
const { createKeyStore } = require("./key-store.cjs");
const {
  DEFAULT_MODELS,
  ProviderError,
  generateReflection,
} = require("./provider-service.cjs");

const PRODUCT_NAME = "Constellation Studio";
const PROJECT_ROOT = path.resolve(__dirname, "..");
const PRELOAD_PATH = path.join(__dirname, "preload.cjs");
const DIST_DIRECTORY = path.join(PROJECT_ROOT, "dist");
const DEV_URL = process.env.VITE_DEV_SERVER_URL || "";
const APP_ORIGIN = "constellation://app";
const APP_ENTRY_URL = `${APP_ORIGIN}/index.html`;

protocol.registerSchemesAsPrivileged([
  {
    scheme: "constellation",
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
    },
  },
]);

app.setName(PRODUCT_NAME);
const userDataDirectory = path.join(app.getPath("appData"), PRODUCT_NAME);
app.setPath("userData", userDataDirectory);

const keyStore = createKeyStore({
  filePath: path.join(userDataDirectory, "provider-settings.enc.json"),
  safeStorage,
  defaultModels: DEFAULT_MODELS,
});

let mainWindow = null;

function safeError(error) {
  if (error instanceof ProviderError) {
    return { ok: false, code: error.code, message: error.message };
  }
  const safeMessages = [
    "macOS secure storage is unavailable. The key was not saved.",
    "The saved key could not be unlocked. Remove it and save it again.",
    "The API key is not valid.",
    "Unknown AI provider.",
  ];
  const knownMessage =
    error instanceof Error && safeMessages.includes(error.message)
      ? error.message
      : "Secure settings could not be updated. No API key was exposed.";
  return {
    ok: false,
    code: "unexpected",
    message: knownMessage,
  };
}

function isTrustedAppUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    if (DEV_URL) {
      return parsed.origin === new URL(DEV_URL).origin;
    }
    return parsed.protocol === "constellation:" && parsed.hostname === "app";
  } catch {
    return false;
  }
}

function contentTypeFor(filePath) {
  return {
    ".css": "text/css; charset=utf-8",
    ".html": "text/html; charset=utf-8",
    ".ico": "image/x-icon",
    ".js": "text/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".png": "image/png",
    ".svg": "image/svg+xml",
  }[path.extname(filePath).toLowerCase()] || "application/octet-stream";
}

function resolveAppResource(rawUrl) {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== "constellation:" || parsed.hostname !== "app") {
    return null;
  }
  const relativePath = decodeURIComponent(parsed.pathname)
    .replace(/^\/+/, "")
    .replaceAll("\\", "/");
  const requestedPath = path.resolve(
    DIST_DIRECTORY,
    relativePath || "index.html",
  );
  const trustedPrefix = `${DIST_DIRECTORY}${path.sep}`;
  return requestedPath.startsWith(trustedPrefix) ? requestedPath : null;
}

function installAppProtocol() {
  protocol.handle("constellation", async (request) => {
    let filePath;
    try {
      filePath = resolveAppResource(request.url);
    } catch {
      return new Response("Bad request", { status: 400 });
    }
    if (!filePath) {
      return new Response("Not found", { status: 404 });
    }
    try {
      const file = await fs.promises.readFile(filePath);
      return new Response(file, {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
          "Content-Type": contentTypeFor(filePath),
          "X-Content-Type-Options": "nosniff",
        },
      });
    } catch (error) {
      return new Response(error?.code === "ENOENT" ? "Not found" : "Unavailable", {
        status: error?.code === "ENOENT" ? 404 : 500,
      });
    }
  });
}

function isSafeExternalUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    return ["https:", "http:", "mailto:"].includes(parsed.protocol);
  } catch {
    return false;
  }
}

function secureWebContents(contents) {
  contents.setWindowOpenHandler(({ url }) => {
    if (isSafeExternalUrl(url)) {
      void shell.openExternal(url);
    }
    return { action: "deny" };
  });

  contents.on("will-navigate", (event, url) => {
    if (isTrustedAppUrl(url)) {
      return;
    }
    event.preventDefault();
    if (isSafeExternalUrl(url)) {
      void shell.openExternal(url);
    }
  });

  contents.on("will-redirect", (event, url) => {
    if (isTrustedAppUrl(url)) {
      return;
    }
    event.preventDefault();
  });

  contents.on("will-attach-webview", (event) => event.preventDefault());
}

function createWindow() {
  const window = new BrowserWindow({
    title: PRODUCT_NAME,
    width: 1_420,
    height: 920,
    minWidth: 760,
    minHeight: 620,
    show: false,
    backgroundColor: "#24132d",
    titleBarStyle: "hiddenInset",
    trafficLightPosition: { x: 18, y: 18 },
    webPreferences: {
      preload: PRELOAD_PATH,
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      nodeIntegrationInWorker: false,
      webSecurity: true,
      allowRunningInsecureContent: false,
      devTools: !app.isPackaged,
      spellcheck: true,
    },
  });

  mainWindow = window;
  secureWebContents(window.webContents);

  window.once("ready-to-show", () => window.show());
  window.on("closed", () => {
    if (mainWindow === window) {
      mainWindow = null;
    }
  });

  const loadPromise = window.loadURL(DEV_URL || APP_ENTRY_URL);
  void loadPromise.catch((error) => {
    const detail = error instanceof Error ? error.message : String(error);
    console.error(`[Constellation Studio] Interface load failed: ${detail}`);
    dialog.showErrorBox(
      "Constellation Studio could not open",
      "The interface did not load. Quit the app and open it again.",
    );
  });
  return window;
}

function buildMenu() {
  return Menu.buildFromTemplate([
    {
      label: PRODUCT_NAME,
      submenu: [
        { role: "about" },
        { type: "separator" },
        { role: "services" },
        { type: "separator" },
        { role: "hide" },
        { role: "hideOthers" },
        { role: "unhide" },
        { type: "separator" },
        { role: "quit" },
      ],
    },
    {
      label: "File",
      submenu: [{ role: "close" }],
    },
    {
      label: "Edit",
      submenu: [
        { role: "undo" },
        { role: "redo" },
        { type: "separator" },
        { role: "cut" },
        { role: "copy" },
        { role: "paste" },
        { role: "pasteAndMatchStyle" },
        { role: "delete" },
        { role: "selectAll" },
      ],
    },
    {
      label: "View",
      submenu: [
        ...(app.isPackaged
          ? []
          : [
              { role: "reload" },
              { role: "toggleDevTools" },
              { type: "separator" },
            ]),
        { role: "resetZoom" },
        { role: "zoomIn" },
        { role: "zoomOut" },
        { type: "separator" },
        { role: "togglefullscreen" },
      ],
    },
    {
      label: "Window",
      submenu: [{ role: "minimize" }, { role: "zoom" }, { role: "front" }],
    },
    {
      role: "help",
      submenu: [
        {
          label: "Safety & scope…",
          click: () => {
            void dialog.showMessageBox({
              type: "info",
              title: "A symbolic reflection tool",
              message:
                "Constellation Studio is not therapy, diagnosis, or a source of objective truth.",
              detail:
                "Generated replies are imaginative prompts. In immediate danger or crisis, contact local emergency services, a crisis line, or a qualified professional.",
            });
          },
        },
      ],
    },
  ]);
}

function registerIpcHandlers() {
  function assertTrustedSender(event) {
    const senderUrl = event.senderFrame?.url || event.sender?.getURL?.() || "";
    if (!isTrustedAppUrl(senderUrl)) {
      throw new ProviderError("untrusted_sender", "The request was not accepted.");
    }
  }

  ipcMain.handle("providers:get-status", async (event) => {
    try {
      assertTrustedSender(event);
      return { ok: true, ...(await keyStore.status()) };
    } catch (error) {
      return safeError(error);
    }
  });

  ipcMain.handle("providers:save", async (event, configuration) => {
    try {
      assertTrustedSender(event);
      const status = await keyStore.save({
        provider: configuration?.provider,
        apiKey: configuration?.apiKey ?? "",
        model: configuration?.model,
        makeActive: true,
      });
      return { ok: true, ...status };
    } catch (error) {
      return safeError(error);
    }
  });

  ipcMain.handle("providers:remove", async (event, provider) => {
    try {
      assertTrustedSender(event);
      const status = await keyStore.remove(provider);
      return { ok: true, ...status };
    } catch (error) {
      return safeError(error);
    }
  });

  ipcMain.handle("providers:test", async (event) => {
    try {
      assertTrustedSender(event);
      const config = await keyStore.getActive();
      const text = await generateReflection(config, { kind: "test" }, 15_000);
      return { ok: true, text, provider: config.provider, model: config.model };
    } catch (error) {
      return safeError(error);
    }
  });

  ipcMain.handle("reflection:generate", async (event, payload) => {
    try {
      assertTrustedSender(event);
      const config = await keyStore.getActive();
      if (!config.apiKey) {
        return {
          ok: true,
          mode: "demo",
          provider: config.provider,
          model: config.model,
        };
      }
      const text = await generateReflection(config, payload);
      return {
        ok: true,
        mode: "ai",
        text,
        provider: config.provider,
        model: config.model,
      };
    } catch (error) {
      return safeError(error);
    }
  });
}

const hasLock = app.requestSingleInstanceLock();

if (!hasLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (!mainWindow) {
      createWindow();
    }
    if (mainWindow?.isMinimized()) {
      mainWindow.restore();
    }
    mainWindow?.show();
    mainWindow?.focus();
  });

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") {
      app.quit();
    }
  });

  app.whenReady().then(() => {
    installAppProtocol();
    session.defaultSession.setPermissionCheckHandler(() => false);
    session.defaultSession.setPermissionRequestHandler(
      (_webContents, _permission, callback) => callback(false),
    );
    app.setAboutPanelOptions({
      applicationName: PRODUCT_NAME,
      applicationVersion: app.getVersion(),
      version: app.getVersion(),
      copyright: "A private symbolic reflection space.",
    });
    Menu.setApplicationMenu(buildMenu());
    registerIpcHandlers();
    createWindow();
  });
}
