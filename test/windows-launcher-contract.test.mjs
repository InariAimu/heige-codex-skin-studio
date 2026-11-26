import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const repositoryRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const execFileAsync = promisify(execFile);

async function source(relativePath) {
  return readFile(join(repositoryRoot, relativePath), "utf8");
}

function functionBody(text, name, nextName) {
  const start = text.indexOf(`function ${name}`);
  const end = text.indexOf(`function ${nextName}`, start + 1);
  assert.ok(start >= 0 && end > start, `${name} source boundaries must exist`);
  return text.slice(start, end);
}

test("Windows Start Menu and legacy enable names are session-only apply", async () => {
  const [startMenu, installer, applyWrapper, enableWrapper, entrypoints] = await Promise.all([
    source("scripts/windows/lib/start-menu.ps1"),
    source("scripts/windows/install.ps1"),
    source("scripts/windows/apply.ps1"),
    source("scripts/windows/enable-skin.ps1"),
    source("scripts/windows/lib/entrypoints.ps1"),
  ]);
  const prepare = functionBody(
    startMenu,
    "Prepare-HeiGeStartMenuShortcut",
    "Publish-HeiGeStartMenuShortcut",
  );
  const applyFlow = functionBody(
    entrypoints,
    "Invoke-HeiGeApplyFlow",
    "Invoke-HeiGeEnableSkinFlow",
  );
  const enableFlow = functionBody(
    entrypoints,
    "Invoke-HeiGeEnableSkinFlow",
    "Invoke-HeiGePauseFlow",
  );

  assert.match(prepare, /scripts\\windows\\apply\.bat/);
  assert.doesNotMatch(prepare, /\$target\s*=.*enable-skin\.bat/);
  assert.match(startMenu, /IShellLinkW/);
  assert.match(startMenu, /IPersistFile/);
  assert.match(startMenu, /UnmanagedType\.LPWStr/);
  assert.match(startMenu, /UnicodeShellLinkV1/);
  assert.match(startMenu, /SHSimpleIDListFromPath/);
  assert.match(startMenu, /SetIDList\(simpleIdList\)/);
  assert.match(startMenu, /FreeCoTaskMem\(simpleIdList\)/);
  assert.match(startMenu, /persistence\.Save\(path, false\)/);
  assert.doesNotMatch(startMenu, /persistence\.SaveCompleted\(/);
  assert.doesNotMatch(startMenu, /WScript\.Shell/);
  assert.match(installer, /\$targetPath\s*=\s*Join-Path\s+\$InstallRoot\s+"scripts\\windows\\apply\.bat"/);
  assert.doesNotMatch(applyWrapper, /\$Theme\s*=\s*"miku-488137"/);
  assert.match(applyWrapper, /PSBoundParameters\.ContainsKey\("Theme"\)/);
  assert.match(entrypoints, /"--prefer-stored"/);
  assert.doesNotMatch(applyFlow, /set-persistence|Invoke-HeiGeEnableSkinFlow/);
  assert.match(enableWrapper, /Invoke-HeiGeEnableSkinFlow/);
  assert.match(enableWrapper, /当前会话/);
  assert.match(enableWrapper, /Codex 顶部.*皮肤常驻.*开关/);
  assert.doesNotMatch(enableWrapper, /已.*开启常驻/);
  assert.match(enableFlow, /Invoke-HeiGeApplyFlow/);
  assert.doesNotMatch(enableFlow, /set-persistence|Register-HeiGe|ScheduledTask/);
  assert.match(applyFlow, /PersistenceChanged\s*=\s*\$false/);
});

test("Windows Start Menu migration trusts only the exact owned legacy launcher", async () => {
  const startMenu = await source("scripts/windows/lib/start-menu.ps1");
  const owned = functionBody(
    startMenu,
    "Get-HeiGeOwnedStartMenuShortcutObservation",
    "Get-HeiGeStartMenuTransactionPaths",
  );
  assert.match(owned, /apply\.bat/);
  assert.match(owned, /enable-skin\.bat/);
  assert.match(owned, /Get-HeiGeShortcutObservation/g);
  assert.doesNotMatch(owned, /wildcard|like|regex/i);
});

test("Windows PowerShell finds the main renderer among multiple CDP targets", {
  skip: process.platform !== "win32",
}, async (t) => {
  const mainUrl = "app://-/index.html";
  const targets = [
    { type: "page", url: `${mainUrl}?initialRoute=%2Favatar-overlay` },
    { type: "webview", url: mainUrl },
  ];
  const server = createServer((_request, response) => response.end(JSON.stringify(targets)));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });

  const powershell = join(process.env.SystemRoot, "System32", "WindowsPowerShell", "v1.0", "powershell.exe");
  const probe = async () => {
    const { stdout } = await execFileAsync(powershell, [
      "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-Command",
      ". $env:HEIGE_TEST_RENDERER_COMMON; Test-HeiGeCodexMainRenderer -Port $env:HEIGE_TEST_RENDERER_PORT",
    ], {
      env: {
        ...process.env,
        HEIGE_TEST_RENDERER_COMMON: join(repositoryRoot, "scripts", "windows", "lib", "common.ps1"),
        HEIGE_TEST_RENDERER_PORT: String(server.address().port),
      },
      timeout: 10_000,
      windowsHide: true,
    });
    return stdout.trim();
  };
  assert.equal(await probe(), "False");
  targets.push({ type: "page", url: mainUrl });
  assert.equal(await probe(), "True");
});
