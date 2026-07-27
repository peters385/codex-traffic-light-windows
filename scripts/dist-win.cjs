const { spawnSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const packageVersion = require(path.join(root, "package.json")).version;
const env = {
  ...process.env,
  ELECTRON_CACHE: process.env.ELECTRON_CACHE || path.join(root, ".electron-cache"),
  ELECTRON_BUILDER_CACHE:
    process.env.ELECTRON_BUILDER_CACHE || path.join(root, ".electron-builder-cache"),
  ELECTRON_MIRROR: process.env.ELECTRON_MIRROR || "https://npmmirror.com/mirrors/electron/",
};

function runNode(script, args) {
  const result = spawnSync(process.execPath, [script, ...args], {
    cwd: root,
    env,
    stdio: "inherit",
  });

  if (result.error) {
    console.error(result.error.message);
    process.exit(1);
  }

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

runNode(path.join(root, "node_modules", "vite", "bin", "vite.js"), ["build"]);
runNode(path.join(root, "node_modules", "electron-builder", "cli.js"), ["--win", "nsis", "--publish", "never"]);

const extensionSource = path.join(root, "browser-extension");
const extensionArchive = path.join(
  root,
  "release",
  `Codex.Traffic.Light.Web.Extension.${packageVersion}.zip`,
);
fs.mkdirSync(path.dirname(extensionArchive), { recursive: true });
const archiveResult = spawnSync(
  "powershell.exe",
  [
    "-NoProfile",
    "-Command",
    "Compress-Archive -Path (Join-Path $env:CTL_EXTENSION_SOURCE '*') -DestinationPath $env:CTL_EXTENSION_ARCHIVE -Force",
  ],
  {
    cwd: root,
    env: {
      ...env,
      CTL_EXTENSION_SOURCE: extensionSource,
      CTL_EXTENSION_ARCHIVE: extensionArchive,
    },
    stdio: "inherit",
  },
);
if (archiveResult.error || archiveResult.status !== 0) {
  console.error(archiveResult.error ? archiveResult.error.message : "Failed to package the browser extension.");
  process.exit(archiveResult.status || 1);
}
