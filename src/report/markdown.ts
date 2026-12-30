import { messagesFor, verdictLabel } from "../i18n.js";
import type { AuditResult, Finding, Lang } from "../types.js";
import { escapeMd } from "./escape.js";

function findingMd(finding: Finding): string {
  return [
    `### ${finding.title}`,
    "",
    `- Impact: **${finding.impact}**`,
    `- Engine: \`${finding.engine}\``,
    `- Selector: \`${finding.selector}\``,
    `- References: ${finding.criterion}; ${finding.en301549.join(", ")}`,
    `- Detail: ${finding.description}`,
    `- Remediation: ${finding.remediation}`,
    "",
  ].join("\n");
}

function body(result: AuditResult, lang: Lang): string {
  const m = messagesFor(lang);
  const lines = [
    `# ${m.reportTitle}`,
    "",
    `${m.preparedBy}: **${escapeMd(result.brand)}**  `,
    `${m.preparedFor}: **${escapeMd(result.client)}**  `,
    `${m.contact}: ${result.contactEmail}  `,
    `${m.jurisdiction}: ${result.jurisdiction}  `,
    `${m.assessmentDate}: ${result.timestamp}  `,
    `${m.target}: ${result.target}`,
    "",
    `## ${m.verdict}`,
    "",
    `**${verdictLabel(result.verdict, lang)}**`,
    "",
    `## ${m.scorecard}`,
    "",
    `| ${m.staticScore} | ${m.dynamicScore} | ${m.overallScore} |`,
    `| --- | --- | --- |`,
    `| ${result.scorecard.staticScore} | ${result.scorecard.dynamicScore} | ${result.scorecard.overallScore} |`,
    "",
    ...result.dynamicChecks.map(
      (check) => `- ${check.name}: ${check.passed ? "PASS" : "FAIL"} (${check.wcag.join(", ")})`,
    ),
    "",
    `## ${m.staticFindings}`,
    "",
    result.staticFindings.length ? result.staticFindings.map(findingMd).join("\n") : m.noFindings,
    "",
    `## ${m.dynamicFindings}`,
    "",
    result.dynamicFindings.length ? result.dynamicFindings.map(findingMd).join("\n") : m.noFindings,
    "",
    `_${m.disclaimer}_`,
    "",
  ];
  return lines.join("\n");
}

export function renderMarkdownReport(result: AuditResult): string {
  if (result.lang === "bilingual") {
    return `${body(result, "en")}\n\n---\n\n${body(result, "zh")}`;
  }
  return body(result, result.lang);
}
