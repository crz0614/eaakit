import AxeBuilder from "@axe-core/playwright";
import type { Page } from "playwright";
import { criterionLabel, en301549FromWcag, wcagFromAxeTags } from "../mapping.js";
import type { Finding, Impact } from "../types.js";

export const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

function asImpact(value: string | null | undefined): Impact {
  if (value === "critical" || value === "serious" || value === "moderate" || value === "minor") {
    return value;
  }
  return "moderate";
}

export async function runAxeScan(page: Page): Promise<{
  findings: Finding[];
  passCount: number;
  incompleteCount: number;
}> {
  const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
  const findings: Finding[] = [];

  for (const violation of results.violations) {
    const wcag = wcagFromAxeTags(violation.tags);
    const nodes = violation.nodes.length > 0 ? violation.nodes : [{ target: ["html"], html: "", failureSummary: violation.help }];
    for (const node of nodes) {
      const selector = Array.isArray(node.target) ? node.target.join(" ") : String(node.target ?? "html");
      findings.push({
        id: `axe:${violation.id}:${selector}`,
        engine: "axe",
        source: "static",
        impact: asImpact(violation.impact),
        wcag,
        en301549: en301549FromWcag(wcag),
        criterion: criterionLabel(wcag),
        title: violation.help,
        description: node.failureSummary || violation.description,
        selector,
        html: node.html,
        help: violation.helpUrl,
        remediation: `${violation.help}. ${violation.description} Review the failed node and update markup, names, roles, or contrast so the control meets ${criterionLabel(wcag)}.`,
      });
    }
  }

  return {
    findings,
    passCount: results.passes.length,
    incompleteCount: results.incomplete.length,
  };
}
