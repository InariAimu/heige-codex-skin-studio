import test from "node:test";

// These suites exercise POSIX/macOS filesystem and lifecycle contracts. Keep
// them active on Linux (the main Node CI gate) and macOS, but register them as
// skipped on Windows where chmod, Unix symlinks, launchd, and zsh semantics do
// not exist or cannot be reproduced reliably.
const WINDOWS_POSIX_SKIP_REASON = "POSIX/macOS contract is not applicable on Windows";

function skipPosixTestOnWindows(name, optionsOrFn, maybeFn) {
  if (typeof optionsOrFn === "function") {
    return test(name, { skip: WINDOWS_POSIX_SKIP_REASON }, optionsOrFn);
  }
  return test(name, {
    ...optionsOrFn,
    skip: optionsOrFn?.skip || WINDOWS_POSIX_SKIP_REASON,
  }, maybeFn);
}

export const posixTest = process.platform === "win32" ? skipPosixTestOnWindows : test;
