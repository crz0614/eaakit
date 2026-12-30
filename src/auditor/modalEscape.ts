import type { Page } from "playwright";
import type { DynamicCheckResult, Finding } from "../types.js";
import { installCssPath } from "./browserUtils.js";

export async function runModalEscapeAudit(page: Page): Promise<DynamicCheckResult> {
  const findings: Finding[] = [];

  await installCssPath(page);
  const openDialogs = await page.evaluate(() => {
    const path = (globalThis as unknown as { eaakitCssPath: (n: Element) => string }).eaakitCssPath;
    const nodes = Array.from(
      document.querySelectorAll("dialog[open], [role='dialog'], [role='alertdialog']"),
    ) as HTMLElement[];
    return nodes
      .filter((el) => {
        const style = getComputedStyle(el);
        const rect = el.getBoundingClientRect();
        const hidden = style.display === "none" || style.visibility === "hidden" || Number.parseFloat(style.opacity) === 0;
        return !hidden && rect.width > 0 && rect.height > 0;
      })
      .map((el) => ({
        selector: path(el),
        html: el.outerHTML.slice(0, 240),
      }));
  });

  for (const dialog of openDialogs) {
    const before = await page.evaluate(() => {
      const active = document.activeElement as HTMLElement | null;
      return active && active !== document.body ? active.id || active.tagName : "";
    });

    await page.keyboard.press("Escape");
    await page.waitForTimeout(150);

    const stillOpen = await page.evaluate((selector) => {
      const el = document.querySelector(selector) as HTMLElement | null;
      if (!el) return false;
      const style = getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      const hidden =
        style.display === "none" ||
        style.visibility === "hidden" ||
        Number.parseFloat(style.opacity) === 0 ||
        (el instanceof HTMLDialogElement && !el.open);
      return !hidden && rect.width > 0 && rect.height > 0;
    }, dialog.selector);

    if (stillOpen) {
      findings.push({
        id: `modal-escape:${dialog.selector}:open`,
        engine: "modal-escape",
        source: "dynamic",
        impact: "serious",
        wcag: ["2.1.2", "2.4.3"],
        en301549: ["EN 301 549 9.2.1.2", "EN 301 549 9.2.4.3"],
        criterion: "WCAG 2.1.2, 2.4.3",
        title: "Dialog does not close on Escape",
        description: `An open dialog (${dialog.selector}) stayed visible after Escape. Keyboard users can become trapped in overlay content.`,
        selector: dialog.selector,
        html: dialog.html,
        help: "https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/",
        remediation:
          "Close modal dialogs when Escape is pressed, hide the overlay from the accessibility tree, and restore focus to the control that opened the dialog.",
      });
      continue;
    }

    const focusRestored = await page.evaluate(() => {
      const active = document.activeElement as HTMLElement | null;
      if (!active) return false;
      const dialog = active.closest("dialog, [role='dialog'], [role='alertdialog']");
      return !dialog;
    });

    if (!focusRestored) {
      findings.push({
        id: `modal-escape:${dialog.selector}:focus`,
        engine: "modal-escape",
        source: "dynamic",
        impact: "serious",
        wcag: ["2.4.3"],
        en301549: ["EN 301 549 9.2.4.3"],
        criterion: "WCAG 2.4.3",
        title: "Dialog closed without restoring focus",
        description: `Escape dismissed ${dialog.selector}, but keyboard focus stayed inside the closed dialog${before ? ` (previously ${before})` : ""}.`,
        selector: dialog.selector,
        html: dialog.html,
        help: "https://www.w3.org/WAI/WCAG22/Understanding/focus-order.html",
        remediation: "After closing a dialog, return focus to the trigger or another logical place in the page tab order.",
      });
    }
  }

  return {
    id: "modal-escape",
    name: "Modal / Dialog Escape Key Check",
    wcag: ["2.1.2", "2.4.3"],
    passed: findings.length === 0,
    findings,
  };
}
