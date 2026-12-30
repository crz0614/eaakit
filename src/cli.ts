#!/usr/bin/env node
import { Command } from "commander";
import { resolve } from "node:path";
import { runAudit, hasBlockingFailures } from "./auditor/index.js";
import { defaultOutPath, renderReport, writeOutput, writeStatement } from "./report/index.js";
import { startServe } from "./serve/server.js";
import type { Lang, ReportFormat } from "./types.js";

function parseLang(value: string): Lang {
  if (value === "en" || value === "zh" || value === "bilingual") return value;
  throw new Error(`Unsupported --lang ${value}. Use en, zh, or bilingual.`);
}

function parseFormat(value: string): ReportFormat {
  if (value === "html" || value === "json" || value === "md" || value === "statement") return value;
  throw new Error(`Unsupported --format ${value}. Use html, json, md, or statement.`);
}

const program = new Command();
program
  .name("eaakit")
  .description("Local-first EAA / EN 301 549 and WCAG 2.2 AA audit CLI")
  .version("1.0.0");

program
  .command("audit")
  .argument("<url|local-dir>", "Live URL, localhost, staging URL, or static directory")
  .option("--brand <agency-name>", "White-label agency name", "EAAKit")
  .option("--client <company-name>", "Client or company name", "Client")
  .option("--contact-email <email>", "Accessibility feedback email", "accessibility@example.eu")
  .option("--jurisdiction <eu-country-or-EU>", "EU country or EU", "EU")
  .option("--lang <lang>", "en, zh, or bilingual", "en")
  .option("--format <format>", "html, json, md, or statement", "html")
  .option("--out <path>", "Output path for the selected format")
  .option("--statement-out <path>", "Optional simultaneous EU Accessibility Statement export")
  .option("--strict", "Exit with code 2 on any critical or serious failure", false)
  .action(async (target: string, options: Record<string, string | boolean>) => {
    try {
      const lang = parseLang(String(options.lang ?? "en"));
      const format = parseFormat(String(options.format ?? "html"));
      const result = await runAudit({
        target,
        brand: String(options.brand ?? "EAAKit"),
        client: String(options.client ?? "Client"),
        contactEmail: String(options.contactEmail ?? "accessibility@example.eu"),
        jurisdiction: String(options.jurisdiction ?? "EU"),
        lang,
      });

      const out = resolve(defaultOutPath(format, options.out ? String(options.out) : undefined));
      writeOutput(out, renderReport(result, format));
      process.stdout.write(`Wrote ${format} report to ${out}\n`);
      process.stdout.write(`Verdict: ${result.verdict}\n`);

      if (options.statementOut) {
        const written = writeStatement(result, resolve(String(options.statementOut)));
        for (const file of written) process.stdout.write(`Wrote statement to ${file}\n`);
      }

      if (options.strict && hasBlockingFailures(result)) {
        process.stderr.write("Strict mode: critical or serious WCAG 2.2 AA / EAA failures found.\n");
        process.exitCode = 2;
      }
    } catch (error) {
      process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
      process.exitCode = 1;
    }
  });

program
  .command("serve")
  .option("--port <port>", "Local Web UI port", "8789")
  .action(async (options: { port: string }) => {
    const port = Number.parseInt(options.port, 10);
    if (!Number.isFinite(port) || port <= 0) {
      process.stderr.write("Invalid --port\n");
      process.exitCode = 1;
      return;
    }
    await startServe(port);
  });

await program.parseAsync(process.argv);
