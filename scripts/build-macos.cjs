"use strict";

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

if (process.platform !== "darwin") {
  throw new Error("The macOS bundle can only be built on macOS.");
}

const projectDirectory = path.resolve(__dirname, "..");
const outputDirectory = path.join(
  os.homedir(),
  "Library",
  "Caches",
  "ConstellationStudioBuild",
  "release",
);
const target = process.argv.includes("--dmg") ? "dmg" : "dir";
const builder = path.join(
  projectDirectory,
  "node_modules",
  ".bin",
  "electron-builder",
);

fs.mkdirSync(outputDirectory, { recursive: true, mode: 0o700 });

const result = spawnSync(
  builder,
  ["--mac", target, "--arm64", `--config.directories.output=${outputDirectory}`],
  {
    cwd: projectDirectory,
    encoding: "utf8",
    stdio: "inherit",
  },
);

if (result.error) {
  throw result.error;
}
if (result.status !== 0) {
  process.exitCode = result.status ?? 1;
} else {
  process.stdout.write(`Constellation Studio build output: ${outputDirectory}\n`);
}
