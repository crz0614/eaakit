import type { Page } from "playwright";
import type { DynamicCheckResult, Finding } from "../types.js";
import { installCssPath } from "./browserUtils.js";

interface FocusSnapshot {
  selector: string;
  tag: string;
  hiddenReason: string | null;
  missingFocusIndicator: boolean;
  html: string;
}

async function snapshotActive(page: Page): Promise<FocusSnapshot | null> {
  await installCssPath(page);
  return page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    if (!el || el === document.body || el === document.documentElement) return null;
    const style = getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    const reasons: string[] = [];
    if (style.display === "none") reasons.push("display:none");
    if (style.visibility === "hidden" || style.visibility === "collapse") reasons.push("visibility:hidden");
    if (Number.parseFloat(style.opacity) === 0) reasons.push("opacity:0");
    if (el.getAttribute("aria-hidden") === "true" || el.closest("[aria-hidden='true']")) {
      reasons.push("aria-hidden");
    }
    if (el.hasAttribute("inert") || el.closest("[inert]")) reasons.push("inert");
    if (rect.width < 1 || rect.height < 1) reasons.push("zero-size");
    const offscreen =
      rect.bottom < 0 ||
      rect.right < 0 ||
      rect.top > (window.innerHeight || 0) + 2 ||
      rect.left > (window.innerWidth || 0) + 2;
    if (offscreen) reasons.push("off-screen");

    const outlineVisible =
      style.outlineStyle !== "none" && Number.parseFloat(style.outlineWidth || "0") >= 1;
    const shadowVisible = Boolean(style.boxShadow && style.boxShadow !== "none");
    const missingFocusIndicator = reasons.length === 0 && !outlineVisible && !shadowVisible;

    return {
      selector: (globalThis as unknown as { eaakitCssPath: (n: Element) => string }).eaakitCssPath(el),
      tag: el.tagName.toLowerCase(),
      hiddenReason: reasons.length ? reasons.join(", ") : null,
      missingFocusIndicator,
      html: el.outerHTML.slice(0, 240),
    };
  });
}

function ghostFinding(snap: FocusSnapshot, reason: string): Finding {
  return {
    id: `focusghost:${snap.selector}:${reason}`,
    engine: "focusghost",
    source: "dynamic",
    impact: "serious",
    wcag: ["2.4.3", "2.4.7", "2.4.11"],
    en301549: ["EN 301 549 9.2.4.3", "EN 301 549 9.2.4.7", "EN 301 549 9.2.4.11"],
    criterion: "WCAG 2.4.3, 2.4.7, 2.4.11",
    title: "Ghost or invisible keyboard focus",
    description: `Keyboard focus landed on ${snap.selector} (${reason}). Users who navigate with Tab cannot see where they are.`,
    selector: snap.selector,
    html: snap.html,
    help: "https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html",
    remediation:
      "Remove hidden, off-screen, aria-hidden, or inert controls from the tab order (tabindex=\"-1\" or do not render them). Keep a visible 2px+ focus indicator on every keyboard-focusable control.",
  };
}

export async function runFocusGhostAudit(page: Page): Promise<DynamicCheckResult> {
  const findings: Finding[] = [];
  const seen = new Set<string>();

  await page.evaluate(() => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    document.body.setAttribute("tabindex", "-1");
    document.body.focus();
  });

  for (let i = 0; i < 40; i += 1) {
    await page.keyboard.press("Tab");
    const snap = await snapshotActive(page);
    if (!snap) continue;
    const key = `${snap.selector}|${snap.hiddenReason ?? ""}|${snap.missingFocusIndicator}`;
    if (seen.has(key)) {
      if (seen.size > 1 && i > 8) break;
      continue;
    }
    seen.add(key);
    if (snap.hiddenReason) {
      findings.push(ghostFinding(snap, snap.hiddenReason));
    } else if (snap.missingFocusIndicator) {
      findings.push(ghostFinding(snap, "no visible focus indicator"));
    }
  }

  const clickables = page.locator("button, [role='button'], a[href]").first();
  if (await clickables.count()) {
    try {
      await clickables.click({ timeout: 1500 });
      const after = await snapshotActive(page);
      if (after?.hiddenReason) {
        findings.push(ghostFinding(after, `post-interaction ${after.hiddenReason}`));
      }
    } catch {
      // Clicking is best-effort; tab walk remains the primary evidence.
    }
  }

  return {
    id: "focusghost",
    name: "Ghost Focus Detector",
    wcag: ["2.4.3", "2.4.7", "2.4.11"],
    passed: findings.length === 0,
    findings,
  };
}
