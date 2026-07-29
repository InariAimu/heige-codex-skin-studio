import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const POSIX_ONLY_SUITES = [
  "background-handshake.test.mjs",
  "install-state-participant.test.mjs",
  "install-transaction-crash.test.mjs",
  "install-transaction.test.mjs",
  "legacy-migration-coordinator.test.mjs",
  "live-macos-acceptance-adapters.test.mjs",
  "live-macos-acceptance.mjs",
  "macos-app-repair.test.mjs",
  "macos-install-coordinator.test.mjs",
  "macos-install-journal.test.mjs",
  "macos-launch-agent.test.mjs",
  "macos-launcher.test.mjs",
  "macos-state-root.test.mjs",
  "scripts.test.mjs",
  "skill-package.test.mjs",
];

test("POSIX and macOS suites use the Windows skip gate", async () => {
  for (const file of POSIX_ONLY_SUITES) {
    const source = await readFile(new URL(file, import.meta.url), "utf8");
    assert.match(
      source,
      /import \{ posixTest as test \} from "\.\/helpers\/platform-test\.mjs";/,
      `${file} must use the platform test gate`,
    );
    assert.doesNotMatch(source, /import test from "node:test";/);
  }
});

test("the platform gate skips only Windows hosts", async () => {
  const source = await readFile(new URL("helpers/platform-test.mjs", import.meta.url), "utf8");
  assert.match(source, /process\.platform === "win32"/);
  assert.match(source, /POSIX\/macOS contract is not applicable on Windows/);
  assert.doesNotMatch(source, /process\.platform !== "darwin"/);
});
