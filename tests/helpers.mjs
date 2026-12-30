import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startStaticServer } from "../dist/auditor/staticServer.js";

export const fixtures = {
  bad: join(process.cwd(), "fixtures", "nonconformant"),
  good: join(process.cwd(), "fixtures", "conformant"),
};

export async function withFixtureServer(dir, fn) {
  const server = await startStaticServer(dir);
  try {
    return await fn(server);
  } finally {
    await server.close();
  }
}

export function tempDir(prefix = "eaakit-") {
  return mkdtempSync(join(tmpdir(), prefix));
}

export function runCli(args, options = {}) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [join(process.cwd(), "dist", "cli.js"), ...args], {
      cwd: options.cwd ?? process.cwd(),
      env: process.env,
    });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => {
      stdout += chunk;
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });
    child.on("close", (code) => resolve({ code, stdout, stderr }));
  });
}
