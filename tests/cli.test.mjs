import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { fixtures, runCli, tempDir } from "./helpers.mjs";

describe("eaakit CLI", () => {
  it("exits 2 in --strict mode for the non-conformant fixture", async () => {
    const outDir = tempDir();
    const out = join(outDir, "report.json");
    const statement = join(outDir, "statement.html");
    const result = await runCli([
      "audit",
      fixtures.bad,
      "--brand",
      "Northshore Digital",
      "--client",
      "Broken Shop",
      "--contact-email",
      "a11y@broken.example",
      "--jurisdiction",
      "DE",
      "--lang",
      "en",
      "--format",
      "json",
      "--out",
      out,
      "--statement-out",
      statement,
      "--strict",
    ]);
    assert.equal(result.code, 2, result.stderr || result.stdout);
    const report = JSON.parse(readFileSync(out, "utf8"));
    assert.equal(report.verdict, "NON-CONFORMANT");
    const html = readFileSync(statement, "utf8");
    assert.match(html, /Accessibility Statement/);
    assert.match(html, /not compliant|NON-CONFORMANT/);
  });

  it("exits 0 in --strict mode for the conformant fixture", async () => {
    const outDir = tempDir();
    const out = join(outDir, "report.html");
    const result = await runCli([
      "audit",
      fixtures.good,
      "--format",
      "html",
      "--out",
      out,
      "--strict",
    ]);
    assert.equal(result.code, 0, result.stderr || result.stdout);
    const html = readFileSync(out, "utf8");
    assert.match(html, /CONFORMANT/);
    assert.match(html, /EAA Compliance Evidence Report/);
  });
});
