import type { Page } from "playwright";
import type { DynamicCheckResult, Finding } from "../types.js";
import { installCssPath } from "./browserUtils.js";

export async function runReducedMotionAudit(page: Page, url: string): Promise<DynamicCheckResult> {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.waitForTimeout(200);
  await installCssPath(page);

  const animated = await page.evaluate(() => {
    const path = (globalThis as unknown as { eaakitCssPath: (n: Element) => string }).eaakitCssPath;
    const flagged: Array<{ selector: string; animation: string; html: string }> = [];
    for (const el of Array.from(document.querySelectorAll("*")) as HTMLElement[]) {
      const style = getComputedStyle(el);
      const duration = style.animationDuration
        .split(",")
        .map((part) => Number.parseFloat(part) || 0)
        .some((value) => value > 0);
      const infinite = style.animationIterationCount.split(",").some((part) => part.trim() === "infinite");
      const name = style.animationName;
      if (!duration || !infinite || !name || name === "none") continue;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) continue;
      flagged.push({
        selector: path(el),
        animation: `${name} ${style.animationDuration} ${style.animationIterationCount}`,
        html: el.outerHTML.slice(0, 240),
      });
    }
    return flagged;
  });

  const findings: Finding[] = animated.map((item) => ({
    id: `reduced-motion:${item.selector}`,
    engine: "reduced-motion",
    source: "dynamic",
    impact: "serious",
    wcag: ["2.3.3", "2.2.2"],
    en301549: ["EN 301 549 9.2.2.2", "EN 301 549 clause 9"],
    criterion: "WCAG 2.3.3 / 2.2.2 (EAA motion)",
    title: "Infinite animation ignores prefers-reduced-motion",
    description: `${item.selector} still runs “${item.animation}” when prefers-reduced-motion: reduce is enabled.`,
    selector: item.selector,
    html: item.html,
    help: "https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html",
    remediation:
      "Wrap non-essential motion in @media (prefers-reduced-motion: reduce) and disable infinite animations, parallax, and autoplaying decorative motion for those users.",
  }));

  return {
    id: "reduced-motion",
    name: "Reduced Motion Respect",
    wcag: ["2.3.3", "2.2.2"],
    passed: findings.length === 0,
    findings,
  };
}
