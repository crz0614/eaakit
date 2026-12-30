import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { runAudit } from "../dist/auditor/index.js";
import { fixtures } from "./helpers.mjs";

describe("EAA audit engine", () => {
  it("flags static and dynamic failures on the non-conformant fixture", async () => {
    const result = await runAudit({
      target: fixtures.bad,
      brand: "Northshore Digital",
      client: "Broken Shop",
      contactEmail: "a11y@broken.example",
      jurisdiction: "IE",
      lang: "en",
    });

    assert.equal(result.verdict, "NON-CONFORMANT");
    assert.ok(result.staticFindings.length > 0, "expected axe-core static findings");
    assert.ok(
      result.staticFindings.some((finding) => /alt|contrast|image/i.test(`${finding.title} ${finding.description} ${finding.id}`)),
      "expected contrast or alt text violations",
    );
    assert.ok(
      result.dynamicFindings.some((finding) => finding.engine === "focusghost"),
      "expected ghost focus finding",
    );
    assert.ok(
      result.dynamicFindings.some((finding) => finding.engine === "target-size"),
      "expected 24x24 target size finding",
    );
    assert.ok(
      result.dynamicFindings.some((finding) => finding.engine === "keyboard-trap"),
      "expected keyboard trap finding",
    );
    assert.ok(
      result.dynamicFindings.some((finding) => finding.engine === "reduced-motion"),
      "expected reduced motion finding",
    );
    assert.ok(result.screenshots.desktopPngBase64.length > 100);
    assert.ok(result.screenshots.mobilePngBase64.length > 100);
    assert.equal(result.dynamicChecks.length, 5);
  });

  it("passes the clean conformant fixture", async () => {
    const result = await runAudit({
      target: fixtures.good,
      brand: "Northshore Digital",
      client: "Clean Shop",
      contactEmail: "a11y@clean.example",
      jurisdiction: "EU",
      lang: "en",
    });

    const blocking = [...result.staticFindings, ...result.dynamicFindings].filter(
      (finding) => finding.impact === "critical" || finding.impact === "serious",
    );
    assert.equal(
      blocking.length,
      0,
      `clean fixture should not have critical/serious findings: ${blocking.map((f) => `${f.engine}:${f.title}:${f.selector}`).join("; ")}`,
    );
    assert.equal(result.verdict, "CONFORMANT");
    assert.ok(result.dynamicChecks.every((check) => check.passed));
  });
});
