import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { startServe } from "../dist/serve/server.js";
import { fixtures } from "./helpers.mjs";

describe("eaakit serve API", () => {
  it("serves the UI and audits a local directory through the real backend", async () => {
    const port = 18000 + Math.floor(Math.random() * 1000);
    const server = await startServe(port);
    try {
      const health = await fetch(`http://127.0.0.1:${port}/api/health`);
      assert.equal(health.status, 200);
      const healthJson = await health.json();
      assert.equal(healthJson.ok, true);

      const home = await fetch(`http://127.0.0.1:${port}/`);
      assert.equal(home.status, 200);
      const html = await home.text();
      assert.match(html, /EAAKit/);
      assert.match(html, /Run EAA audit/);

      const idle = await fetch(`http://127.0.0.1:${port}/api/status`);
      const idleJson = await idle.json();
      assert.ok(["idle", "success", "failure"].includes(idleJson.status));

      const audit = await fetch(`http://127.0.0.1:${port}/api/audit`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          target: fixtures.good,
          brand: "Northshore Digital",
          client: "Clean Shop",
          contactEmail: "a11y@clean.example",
          jurisdiction: "EU",
          lang: "en",
        }),
      });
      assert.equal(audit.status, 200);
      const payload = await audit.json();
      assert.equal(payload.status, "success");
      assert.equal(payload.result.client, "Clean Shop");
      assert.match(payload.reportHtml, /EAA Compliance Evidence Report/);
      assert.match(payload.statementMarkdown, /Accessibility Statement/);

      const report = await fetch(`http://127.0.0.1:${port}/api/report`);
      assert.equal(report.status, 200);
      assert.match(await report.text(), /WCAG 2.2 AA/);
    } finally {
      await server.close();
    }
  });
});
