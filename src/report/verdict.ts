import type { DynamicCheckResult, Finding, Scorecard, Verdict } from "../types.js";

function penalty(findings: Finding[]): number {
  return findings.reduce((sum, finding) => {
    if (finding.impact === "critical") return sum + 25;
    if (finding.impact === "serious") return sum + 15;
    if (finding.impact === "moderate") return sum + 8;
    return sum + 3;
  }, 0);
}

export function deriveVerdict(staticFindings: Finding[], dynamicFindings: Finding[]): Verdict {
  const all = [...staticFindings, ...dynamicFindings];
  if (all.some((finding) => finding.impact === "critical" || finding.impact === "serious")) {
    return "NON-CONFORMANT";
  }
  if (all.length > 0) return "PARTIALLY CONFORMANT";
  return "CONFORMANT";
}

export function deriveStatementStatus(
  verdict: Verdict,
): "fully compliant" | "partially compliant" | "not compliant" {
  if (verdict === "CONFORMANT") return "fully compliant";
  if (verdict === "PARTIALLY CONFORMANT") return "partially compliant";
  return "not compliant";
}

export function buildScorecard(
  staticFindings: Finding[],
  dynamicFindings: Finding[],
  dynamicChecks: DynamicCheckResult[],
  axePassCount: number,
): Scorecard {
  const all = [...staticFindings, ...dynamicFindings];
  const staticScore = Math.max(0, Math.min(100, 100 - penalty(staticFindings)));
  const passed = dynamicChecks.filter((check) => check.passed).length;
  const dynamicScore = Math.round((passed / Math.max(dynamicChecks.length, 1)) * 100);
  const overallScore = Math.round(staticScore * 0.6 + dynamicScore * 0.4);
  void axePassCount;
  return {
    staticScore,
    dynamicScore,
    overallScore,
    staticViolations: staticFindings.length,
    dynamicViolations: dynamicFindings.length,
    critical: all.filter((finding) => finding.impact === "critical").length,
    serious: all.filter((finding) => finding.impact === "serious").length,
    moderate: all.filter((finding) => finding.impact === "moderate").length,
    minor: all.filter((finding) => finding.impact === "minor").length,
  };
}

export function hasStrictFailures(findings: Finding[]): boolean {
  return findings.some((finding) => finding.impact === "critical" || finding.impact === "serious");
}
