import type { Page } from "playwright";
import type { DynamicCheckResult, Finding } from "../types.js";

export async function runTargetSizeAudit(page: Page): Promise<DynamicCheckResult> {
  const undersized = await page.evaluate(() => {
    const selector = "a[href], button, input, [role='button']";
    const nodes = Array.from(document.querySelectorAll(selector)) as HTMLElement[];

    type Target = {
      el: HTMLElement;
      selector: string;
      width: number;
      height: number;
      cx: number;
      cy: number;
      inline: boolean;
      html: string;
    };

    const cssPath = (el: HTMLElement): string => {
      if (el.id) return `#${CSS.escape(el.id)}`;
      return el.tagName.toLowerCase();
    };

    const visible = (el: HTMLElement): boolean => {
      const style = getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      if (style.display === "none" || style.visibility === "hidden") return false;
      if (Number.parseFloat(style.opacity) === 0) return false;
      if (el.getAttribute("aria-hidden") === "true") return false;
      if ((el as HTMLButtonElement).disabled) return false;
      return rect.width > 0 && rect.height > 0;
    };

    const isInlineTextLink = (el: HTMLElement): boolean => {
      if (el.tagName.toLowerCase() !== "a") return false;
      const style = getComputedStyle(el);
      if (style.display !== "inline") return false;
      const parent = el.parentElement;
      if (!parent) return false;
      const text = (parent.textContent ?? "").replace(el.textContent ?? "", "").trim();
      return text.length > 0;
    };

    const targets: Target[] = nodes.filter(visible).map((el) => {
      const rect = el.getBoundingClientRect();
      return {
        el,
        selector: cssPath(el),
        width: rect.width,
        height: rect.height,
        cx: rect.left + rect.width / 2,
        cy: rect.top + rect.height / 2,
        inline: isInlineTextLink(el),
        html: el.outerHTML.slice(0, 240),
      };
    });

    const circleHitsTarget = (target: Target, other: Target): boolean => {
      const radius = 12;
      const rect = other.el.getBoundingClientRect();
      const closestX = Math.max(rect.left, Math.min(target.cx, rect.right));
      const closestY = Math.max(rect.top, Math.min(target.cy, rect.bottom));
      const distance = Math.hypot(target.cx - closestX, target.cy - closestY);
      if (distance < radius) return true;
      const otherUndersized = other.width < 24 || other.height < 24;
      if (otherUndersized) {
        const centers = Math.hypot(target.cx - other.cx, target.cy - other.cy);
        return centers < 24;
      }
      return false;
    };

    const flagged: Array<{ selector: string; width: number; height: number; html: string }> = [];
    for (const target of targets) {
      if (target.width >= 24 && target.height >= 24) continue;
      if (target.inline) continue;
      const spaced = targets
        .filter((other) => other.el !== target.el)
        .every((other) => !circleHitsTarget(target, other));
      if (spaced && (target.width < 24 || target.height < 24)) {
        // SC 2.5.8 spacing exception: 24px circle does not intersect another target.
        continue;
      }
      flagged.push({
        selector: target.selector,
        width: Math.round(target.width * 10) / 10,
        height: Math.round(target.height * 10) / 10,
        html: target.html,
      });
    }
    return flagged;
  });

  const findings: Finding[] = undersized.map((item) => ({
    id: `target-size:${item.selector}`,
    engine: "target-size",
    source: "dynamic",
    impact: "serious",
    wcag: ["2.5.8"],
    en301549: ["EN 301 549 9.2.5.8"],
    criterion: "WCAG 2.5.8",
    title: "Interactive target smaller than 24×24 CSS pixels",
    description: `${item.selector} measures ${item.width}×${item.height}px, below the WCAG 2.2 SC 2.5.8 minimum target size.`,
    selector: item.selector,
    html: item.html,
    help: "https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html",
    remediation:
      "Increase the control hit area to at least 24×24 CSS pixels, or provide equivalent spacing so a 24px circle around the target does not intersect another target. Inline text links are exempt.",
  }));

  return {
    id: "target-size",
    name: "WCAG 2.2 Target Size Minimum",
    wcag: ["2.5.8"],
    passed: findings.length === 0,
    findings,
  };
}
