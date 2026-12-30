import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import type { AuditResult, ReportFormat } from "../types.js";
import { renderHtmlReport } from "./html.js";
import { renderMarkdownReport } from "./markdown.js";
import { renderStatementHtml, renderStatementMarkdown } from "./statement.js";

export { renderHtmlReport } from "./html.js";
export { renderMarkdownReport } from "./markdown.js";
export { renderStatementHtml, renderStatementMarkdown } from "./statement.js";
export { deriveVerdict, deriveStatementStatus, buildScorecard } from "./verdict.js";

export function renderReport(result: AuditResult, format: ReportFormat): string {
  if (format === "json") return `${JSON.stringify(result, null, 2)}\n`;
  if (format === "md") return renderMarkdownReport(result);
  if (format === "statement") return renderStatementHtml(result);
  return renderHtmlReport(result);
}

export function defaultOutPath(format: ReportFormat, out?: string): string {
  if (out) return out;
  if (format === "json") return "eaakit-out/report.json";
  if (format === "md") return "eaakit-out/report.md";
  if (format === "statement") return "eaakit-out/statement.html";
  return "eaakit-out/report.html";
}

export function writeOutput(path: string, contents: string): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, contents, "utf8");
}

export function writeStatement(result: AuditResult, statementOut: string): string[] {
  const written: string[] = [];
  const ext = extname(statementOut).toLowerCase();
  if (ext === ".md") {
    writeOutput(statementOut, renderStatementMarkdown(result));
    written.push(statementOut);
    return written;
  }
  if (ext === ".html" || ext === ".htm") {
    writeOutput(statementOut, renderStatementHtml(result));
    written.push(statementOut);
    return written;
  }
  const htmlPath = join(statementOut, "accessibility-statement.html");
  const mdPath = join(statementOut, "accessibility-statement.md");
  writeOutput(htmlPath, renderStatementHtml(result));
  writeOutput(mdPath, renderStatementMarkdown(result));
  written.push(htmlPath, mdPath);
  return written;
}
