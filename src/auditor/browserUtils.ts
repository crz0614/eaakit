import type { Page } from "playwright";

export const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type='hidden'])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
  "[role='button']",
  "summary",
].join(",");

export async function installCssPath(page: Page): Promise<void> {
  await page.evaluate(() => {
    const g = globalThis as unknown as { eaakitCssPath?: (el: Element) => string };
    g.eaakitCssPath = (el: Element): string => {
      if (!el || el.nodeType !== 1) return "";
      const htmlEl = el as HTMLElement;
      if (htmlEl.id) return `#${CSS.escape(htmlEl.id)}`;
      const parts: string[] = [];
      let node: HTMLElement | null = htmlEl;
      while (node && node.nodeType === 1 && parts.length < 6) {
        let part = node.tagName.toLowerCase();
        if (node.id) {
          parts.unshift(`#${CSS.escape(node.id)}`);
          break;
        }
        const parent: HTMLElement | null = node.parentElement;
        if (parent) {
          const currentTag = node.tagName;
          const same = Array.from(parent.children).filter((child) => (child as HTMLElement).tagName === currentTag);
          if (same.length > 1) {
            part += `:nth-of-type(${same.indexOf(node) + 1})`;
          }
        }
        parts.unshift(part);
        node = parent;
      }
      return parts.join(" > ");
    };
  });
}

export function cssPathExpr(): string {
  return `(globalThis).eaakitCssPath`;
}
