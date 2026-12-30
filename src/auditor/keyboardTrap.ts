import type { Page } from "playwright";
import type { DynamicCheckResult, Finding } from "../types.js";
import { FOCUSABLE_SELECTOR, installCssPath } from "./browserUtils.js";

export async function runKeyboardTrapAudit(page: Page): Promise<DynamicCheckResult> {
  const findings: Finding[] = [];
  await installCssPath(page);

  const inventory = await page.evaluate((selector) => {
    const path = (globalThis as unknown as { eaakitCssPath: (n: Element) => string }).eaakitCssPath;
    const nodes = Array.from(document.querySelectorAll(selector)) as HTMLElement[];
    const visible = nodes.filter((el) => {
      const style = getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      return style.display !== "none" && style.visibility !== "hidden" && rect.width + rect.height > 0;
    });
    return visible.map((el) => path(el));
  }, FOCUSABLE_SELECTOR);

  await page.evaluate(() => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    document.body.setAttribute("tabindex", "-1");
    document.body.focus();
  });

  const sequence: string[] = [];
  for (let i = 0; i < 36; i += 1) {
    await page.keyboard.press("Tab");
    const current = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body || el === document.documentElement) return "body";
      return (globalThis as unknown as { eaakitCssPath: (n: Element) => string }).eaakitCssPath(el);
    });
    sequence.push(current);
  }

  const stuck = sequence.find((sel, idx) => idx >= 5 && sequence.slice(idx - 5, idx + 1).every((v) => v === sel && v !== "body"));
  if (stuck) {
    findings.push(trapFinding(stuck, "Repeated Tab presses never moved focus away from this control."));
  }

  const unique = new Set(sequence.filter((s) => s !== "body"));
  if (inventory.length >= 3 && unique.size > 0 && unique.size < inventory.length) {
    const tail = sequence.slice(-12);
    const tailUnique = new Set(tail.filter((s) => s !== "body"));
    const cycling = tail.length >= 8 && tailUnique.size > 0 && tailUnique.size <= Math.min(4, inventory.length - 1);
    const missed = inventory.filter((sel) => !unique.has(sel));
    if (cycling && missed.length > 0) {
      findings.push(
        trapFinding(
          [...tailUnique][0] ?? "unknown",
          `Tab focus cycled among ${tailUnique.size} control(s) and never reached ${missed.slice(0, 3).join(", ")}.`,
        ),
      );
    }
  }

  return {
    id: "keyboard-trap",
    name: "Keyboard Trap Detector",
    wcag: ["2.1.2"],
    passed: findings.length === 0,
    findings,
  };
}

function trapFinding(selector: string, description: string): Finding {
  return {
    id: `keyboard-trap:${selector}`,
    engine: "keyboard-trap",
    source: "dynamic",
    impact: "critical",
    wcag: ["2.1.2"],
    en301549: ["EN 301 549 9.2.1.2"],
    criterion: "WCAG 2.1.2",
    title: "Keyboard trap detected",
    description,
    selector,
    help: "https://www.w3.org/WAI/WCAG22/Understanding/no-keyboard-trap.html",
    remediation:
      "Ensure Tab and Shift+Tab can always leave every widget. Do not cancel Tab unless you provide an documented escape such as Escape, and restore focus afterwards.",
  };
}
