import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { chromium, type Browser, type Page } from "playwright";
import type { AuditRequest, AuditResult, DynamicCheckResult, Finding, Lang, ReportMeta } from "../types.js";
import { AXE_TAGS, runAxeScan } from "./axeScan.js";
import { installCssPath } from "./browserUtils.js";
import { runFocusGhostAudit } from "./focusghost.js";
import { runKeyboardTrapAudit } from "./keyboardTrap.js";
import { runModalEscapeAudit } from "./modalEscape.js";
import { runReducedMotionAudit } from "./reducedMotion.js";
import { isHttpUrl, isLocalDirectory, startStaticServer, type StaticServer } from "./staticServer.js";
import { runTargetSizeAudit } from "./targetSize.js";
import { buildScorecard, deriveStatementStatus, deriveVerdict } from "../report/verdict.js";

const VERSION = "1.0.0";

export interface ResolvedTarget {
  original: string;
  url: string;
  server?: StaticServer;
}

export async function resolveTarget(target: string): Promise<ResolvedTarget> {
  const trimmed = target.trim();
  if (!trimmed) throw new Error("Audit target is required.");
  if (isHttpUrl(trimmed)) {
    return { original: trimmed, url: trimmed };
  }
  const asPath = resolve(trimmed);
  if (isLocalDirectory(asPath)) {
    const server = await startStaticServer(asPath);
    return { original: trimmed, url: server.url, server };
  }
  if (existsSync(asPath)) {
    throw new Error(`Target is a file. Pass a URL or a static directory: ${trimmed}`);
  }
  throw new Error(`Target is neither an http(s) URL nor a local directory: ${trimmed}`);
}

async function captureScreenshots(page: Page): Promise<AuditResult["screenshots"]> {
  await page.setViewportSize({ width: 1280, height: 800 });
  const desktop = await page.screenshot({ fullPage: true, type: "png" });
  await page.setViewportSize({ width: 390, height: 844 });
  const mobile = await page.screenshot({ fullPage: true, type: "png" });
  await page.setViewportSize({ width: 1280, height: 800 });
  return {
    desktopPngBase64: desktop.toString("base64"),
    mobilePngBase64: mobile.toString("base64"),
    capturedAt: new Date().toISOString(),
  };
}

async function load(page: Page, url: string): Promise<void> {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45000 });
  await page.waitForTimeout(150);
  await installCssPath(page);
}

export async function runAudit(request: AuditRequest): Promise<AuditResult> {
  const lang: Lang = request.lang ?? "en";
  const meta: ReportMeta = {
    brand: request.brand?.trim() || "EAAKit",
    client: request.client?.trim() || "Client",
    contactEmail: request.contactEmail?.trim() || "accessibility@example.eu",
    jurisdiction: request.jurisdiction?.trim() || "EU",
    lang,
  };

  const resolved = await resolveTarget(request.target);
  let browser: Browser | undefined;
  try {
    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    await load(page, resolved.url);

    const screenshots = await captureScreenshots(page);
    const axe = await runAxeScan(page);
    const targetSize = await runTargetSizeAudit(page);

    await load(page, resolved.url);
    const focusghost = await runFocusGhostAudit(page);

    await load(page, resolved.url);
    const keyboardTrap = await runKeyboardTrapAudit(page);

    await load(page, resolved.url);
    const modalEscape = await runModalEscapeAudit(page);

    const reducedMotion = await runReducedMotionAudit(page, resolved.url);

    const dynamicChecks: DynamicCheckResult[] = [
      focusghost,
      keyboardTrap,
      modalEscape,
      targetSize,
      reducedMotion,
    ];
    const dynamicFindings: Finding[] = dynamicChecks.flatMap((check) => check.findings);
    const staticFindings = axe.findings;
    const verdict = deriveVerdict(staticFindings, dynamicFindings);
    const scorecard = buildScorecard(staticFindings, dynamicFindings, dynamicChecks, axe.passCount);

    return {
      tool: "EAAKit",
      version: VERSION,
      target: resolved.original,
      resolvedUrl: resolved.url,
      timestamp: new Date().toISOString(),
      brand: meta.brand,
      client: meta.client,
      contactEmail: meta.contactEmail,
      jurisdiction: meta.jurisdiction,
      lang,
      verdict,
      statementStatus: deriveStatementStatus(verdict),
      scorecard,
      staticFindings,
      dynamicFindings,
      dynamicChecks,
      axe: {
        violationCount: staticFindings.length,
        passCount: axe.passCount,
        incompleteCount: axe.incompleteCount,
        tags: AXE_TAGS,
      },
      screenshots,
      assessmentMethod:
        "Automated EAAKit assessment using axe-core WCAG 2.0/2.1/2.2 A/AA rules plus five dynamic interaction audits (ghost focus, keyboard trap, modal Escape, target size, reduced motion).",
    };
  } finally {
    await browser?.close();
    await resolved.server?.close();
  }
}

export function hasBlockingFailures(result: AuditResult): boolean {
  return [...result.staticFindings, ...result.dynamicFindings].some(
    (finding) => finding.impact === "critical" || finding.impact === "serious",
  );
}
