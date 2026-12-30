import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { runAudit } from "../auditor/index.js";
import { renderHtmlReport, renderStatementHtml, renderStatementMarkdown } from "../report/index.js";
import type { AuditRequest, AuditResult, Lang } from "../types.js";

interface JobState {
  status: "idle" | "running" | "success" | "failure";
  error?: string;
  result?: AuditResult;
  reportHtml?: string;
  statementHtml?: string;
  statementMarkdown?: string;
}

const state: JobState = { status: "idle" };

function publicDir(): string {
  const here = dirname(fileURLToPath(import.meta.url));
  const candidates = [join(here, "..", "public"), join(here, "..", "..", "public"), join(process.cwd(), "public")];
  for (const candidate of candidates) {
    if (existsSync(join(candidate, "index.html"))) return candidate;
  }
  return candidates[0]!;
}

function send(res: ServerResponse, status: number, body: string | Buffer, type: string): void {
  res.writeHead(status, {
    "content-type": type,
    "cache-control": "no-store",
    "access-control-allow-origin": "*",
  });
  res.end(body);
}

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  send(res, status, JSON.stringify(payload), "application/json; charset=utf-8");
}

async function readBody(req: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  return Buffer.concat(chunks).toString("utf8");
}

function parseLang(value: unknown): Lang {
  return value === "zh" || value === "bilingual" ? value : "en";
}

async function handleAudit(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (state.status === "running") {
    sendJson(res, 409, { error: "An audit is already running." });
    return;
  }
  let payload: AuditRequest;
  try {
    payload = JSON.parse(await readBody(req)) as AuditRequest;
  } catch {
    sendJson(res, 400, { error: "Request body must be JSON." });
    return;
  }
  if (!payload.target || typeof payload.target !== "string") {
    sendJson(res, 400, { error: "target is required." });
    return;
  }

  state.status = "running";
  state.error = undefined;
  try {
    const result = await runAudit({
      target: payload.target,
      brand: payload.brand,
      client: payload.client,
      contactEmail: payload.contactEmail,
      jurisdiction: payload.jurisdiction,
      lang: parseLang(payload.lang),
    });
    state.status = "success";
    state.result = result;
    state.reportHtml = renderHtmlReport(result);
    state.statementHtml = renderStatementHtml(result);
    state.statementMarkdown = renderStatementMarkdown(result);
    sendJson(res, 200, {
      status: state.status,
      result,
      reportHtml: state.reportHtml,
      statementHtml: state.statementHtml,
      statementMarkdown: state.statementMarkdown,
    });
  } catch (error) {
    state.status = "failure";
    state.error = error instanceof Error ? error.message : String(error);
    sendJson(res, 500, { status: state.status, error: state.error });
  }
}

function serveStatic(urlPath: string, res: ServerResponse): void {
  const root = publicDir();
  const relative = urlPath === "/" ? "/index.html" : urlPath;
  const filePath = join(root, relative.replace(/^\/+/, ""));
  if (!filePath.startsWith(root) || !existsSync(filePath)) {
    send(res, 404, "Not found", "text/plain; charset=utf-8");
    return;
  }
  const ext = extname(filePath);
  const type =
    ext === ".html"
      ? "text/html; charset=utf-8"
      : ext === ".css"
        ? "text/css; charset=utf-8"
        : ext === ".js"
          ? "text/javascript; charset=utf-8"
          : "application/octet-stream";
  send(res, 200, readFileSync(filePath), type);
}

export async function startServe(port: number): Promise<{ close: () => Promise<void>; port: number }> {
  const server = createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", `http://127.0.0.1:${port}`);
    try {
      if (req.method === "OPTIONS") {
        res.writeHead(204, {
          "access-control-allow-origin": "*",
          "access-control-allow-headers": "content-type",
          "access-control-allow-methods": "GET,POST,OPTIONS",
        });
        res.end();
        return;
      }
      if (url.pathname === "/api/health") {
        sendJson(res, 200, { ok: true, service: "eaakit", status: state.status });
        return;
      }
      if (url.pathname === "/api/status") {
        sendJson(res, 200, {
          status: state.status,
          error: state.error ?? null,
          result: state.result ?? null,
          reportHtml: state.reportHtml ?? null,
          statementHtml: state.statementHtml ?? null,
          statementMarkdown: state.statementMarkdown ?? null,
        });
        return;
      }
      if (url.pathname === "/api/audit" && req.method === "POST") {
        await handleAudit(req, res);
        return;
      }
      if (url.pathname === "/api/report") {
        if (!state.reportHtml) {
          sendJson(res, 404, { error: "No report yet." });
          return;
        }
        send(res, 200, state.reportHtml, "text/html; charset=utf-8");
        return;
      }
      if (url.pathname === "/api/statement") {
        if (!state.statementHtml) {
          sendJson(res, 404, { error: "No statement yet." });
          return;
        }
        send(res, 200, state.statementHtml, "text/html; charset=utf-8");
        return;
      }
      serveStatic(url.pathname, res);
    } catch (error) {
      sendJson(res, 500, { error: error instanceof Error ? error.message : String(error) });
    }
  });

  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", () => resolve());
  });
  process.stdout.write(`EAAKit Web UI running at http://127.0.0.1:${port}/\n`);
  return {
    port,
    close: () =>
      new Promise((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      }),
  };
}

export function getServeState(): JobState {
  return state;
}
