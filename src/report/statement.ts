import { messagesFor, statementStatusLabel } from "../i18n.js";
import type { AuditResult, Finding, Lang } from "../types.js";
import { escapeHtml } from "./escape.js";

function uniqueIssues(findings: Finding[]): Finding[] {
  const seen = new Set<string>();
  const out: Finding[] = [];
  for (const finding of findings) {
    const key = `${finding.engine}:${finding.title}:${finding.selector}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(finding);
  }
  return out;
}

function enforcementNote(jurisdiction: string, lang: Lang): string {
  if (lang === "zh") {
    return `如果您就无障碍问题联系我们后未获得满意答复，可向 ${jurisdiction} 的主管监管机构提出申诉。欧盟成员国根据《欧洲无障碍法案》指定了国家执行机构。`;
  }
  return `If you contact us about an accessibility barrier and are not satisfied with the response, you may escalate the matter to the competent enforcement body in ${jurisdiction}. EU Member States designate national authorities under the European Accessibility Act.`;
}

function statementMarkdownBody(result: AuditResult, lang: Lang): string {
  const m = messagesFor(lang);
  const issues = uniqueIssues([...result.staticFindings, ...result.dynamicFindings]);
  const date = result.timestamp.slice(0, 10);
  const status = statementStatusLabel(result.statementStatus, lang);
  const issueLines =
    issues.length === 0
      ? [lang === "zh" ? "- 本次评估未记录已知的不合规项。" : "- No known non-accessible items were recorded in this assessment."]
      : issues.map(
          (finding) =>
            `- ${finding.title} (${finding.criterion}; ${finding.selector}) — ${finding.remediation}`,
        );

  if (lang === "zh") {
    return [
      `# ${result.client} ${m.statementTitle}`,
      "",
      `${result.client} 致力于依据《欧洲无障碍法案》、EN 301 549 与 WCAG 2.2 AA 提升数字服务的无障碍性。`,
      "",
      `## ${m.conformanceStatus}`,
      "",
      `本网站/应用目前 **${status}** WCAG 2.2 AA。评估结论：${result.verdict}。`,
      "",
      `## ${m.nonAccessible}`,
      "",
      ...issueLines,
      "",
      `## ${m.feedback}`,
      "",
      `请将无障碍反馈发送至 ${result.contactEmail}。我们会在合理期限内回复。`,
      "",
      `## ${m.enforcement}`,
      "",
      enforcementNote(result.jurisdiction, lang),
      "",
      `## ${m.method}`,
      "",
      `本声明编制于 ${date}。评估方法：${result.assessmentMethod}`,
      "",
      `编制机构：${result.brand}`,
      "",
    ].join("\n");
  }

  return [
    `# Accessibility Statement for ${result.client}`,
    "",
    `${result.client} is committed to making its digital service accessible in line with the European Accessibility Act, EN 301 549, and WCAG 2.2 AA.`,
    "",
    `## Conformance status`,
    "",
    `This service is currently **${status}** with WCAG 2.2 AA. The latest EAAKit verdict is **${result.verdict}**.`,
    "",
    `## Non-accessible content`,
    "",
    "The following items are known to be non-accessible or not yet fully assessed:",
    "",
    ...issueLines,
    "",
    `## Feedback and contact information`,
    "",
    `Please send accessibility feedback to ${result.contactEmail}. We aim to respond within a reasonable time.`,
    "",
    `## Enforcement procedure`,
    "",
    enforcementNote(result.jurisdiction, lang),
    "",
    `## Preparation of this statement`,
    "",
    `This statement was prepared on ${date}. Assessment method: ${result.assessmentMethod}`,
    "",
    `Prepared by ${result.brand} for jurisdiction ${result.jurisdiction}.`,
    "",
  ].join("\n");
}

export function renderStatementMarkdown(result: AuditResult): string {
  if (result.lang === "bilingual") {
    return `${statementMarkdownBody(result, "en")}\n\n---\n\n${statementMarkdownBody(result, "zh")}`;
  }
  return statementMarkdownBody(result, result.lang === "zh" ? "zh" : "en");
}

function statementHtmlBody(result: AuditResult, lang: Lang): string {
  const md = statementMarkdownBody(result, lang);
  const html = md
    .split("\n")
    .map((line) => {
      if (line.startsWith("# ")) return `<h1>${escapeHtml(line.slice(2))}</h1>`;
      if (line.startsWith("## ")) return `<h2>${escapeHtml(line.slice(3))}</h2>`;
      if (line.startsWith("- ")) return `<li>${escapeHtml(line.slice(2))}</li>`;
      if (!line.trim()) return "";
      return `<p>${escapeHtml(line).replaceAll("**", "")}</p>`;
    })
    .join("\n")
    .replace(/(<li>.*<\/li>\n?)+/g, (block) => `<ul>${block}</ul>`);
  return html;
}

export function renderStatementHtml(result: AuditResult): string {
  const lang = result.lang;
  const body =
    lang === "bilingual"
      ? `${statementHtmlBody(result, "en")}<hr />${statementHtmlBody(result, "zh")}`
      : statementHtmlBody(result, lang === "zh" ? "zh" : "en");
  return `<!DOCTYPE html>
<html lang="${lang === "zh" ? "zh-Hans" : "en"}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Accessibility Statement — ${escapeHtml(result.client)}</title>
  <style>
    body { margin: 0; font: 17px/1.6 Georgia, serif; color: #1b2430; background: #f7f4ee; }
    main { max-width: 760px; margin: 0 auto; padding: 48px 24px 80px; background: #fff; }
    h1,h2 { font-family: ui-sans-serif, system-ui, sans-serif; }
    h1 { font-size: 2rem; }
    a { color: #0b3a67; }
    @media print { body { background: #fff; } main { padding: 0; } }
  </style>
</head>
<body>
  <main>
    ${body}
  </main>
</body>
</html>`;
}
