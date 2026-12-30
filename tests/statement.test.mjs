import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { runAudit } from "../dist/auditor/index.js";
import { renderHtmlReport, renderMarkdownReport, renderStatementHtml, renderStatementMarkdown } from "../dist/report/index.js";
import { fixtures } from "./helpers.mjs";

describe("report and statement generators", () => {
  it("maps a failing audit onto a non-compliant EU Accessibility Statement", async () => {
    const result = await runAudit({
      target: fixtures.bad,
      brand: "Northshore Digital",
      client: "Broken Shop",
      contactEmail: "hello@northshore.example",
      jurisdiction: "FR",
      lang: "bilingual",
    });

    const statementMd = renderStatementMarkdown(result);
    const statementHtml = renderStatementHtml(result);
    const reportHtml = renderHtmlReport(result);
    const reportMd = renderMarkdownReport(result);

    assert.match(statementMd, /not compliant|不符合/);
    assert.match(statementMd, /hello@northshore.example/);
    assert.match(statementMd, /FR/);
    assert.match(statementMd, /Broken Shop/);
    assert.match(statementHtml, /Accessibility Statement/);
    assert.match(reportHtml, /EAA Compliance Evidence Report/);
    assert.match(reportHtml, /NON-CONFORMANT/);
    assert.match(reportHtml, /@media print/);
    assert.match(reportMd, /White-label|EAA|合规/);
    assert.equal(result.statementStatus, "not compliant");
  });
});
