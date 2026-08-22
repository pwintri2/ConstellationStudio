"use strict";

const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld(
  "constellationDesktop",
  Object.freeze({
    platform: "macOS",
    getProviderStatus: () => ipcRenderer.invoke("providers:get-status"),
    saveProvider: (configuration) =>
      ipcRenderer.invoke("providers:save", configuration),
    removeProvider: (provider) =>
      ipcRenderer.invoke("providers:remove", provider),
    testProvider: () => ipcRenderer.invoke("providers:test"),
    generateReflection: (payload) =>
      ipcRenderer.invoke("reflection:generate", payload),
  }),
);
