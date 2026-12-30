import { bilingual, messagesFor, verdictLabel, ZH } from "../i18n.js";
import type { AuditResult, Finding, Lang } from "../types.js";
import { escapeHtml } from "./escape.js";

function findingBlock(finding: Finding, lang: Lang): string {
  const m = messagesFor(lang);
  return `<article class="finding impact-${escapeHtml(finding.impact)}">
    <header>
      <span class="badge">${escapeHtml(finding.impact)}</span>
      <h3>${escapeHtml(finding.title)}</h3>
    </header>
    <p>${escapeHtml(finding.description)}</p>
    <dl>
      <div><dt>${escapeHtml(m.selector)}</dt><dd><code>${escapeHtml(finding.selector)}</code></dd></div>
      <div><dt>${escapeHtml(m.references)}</dt><dd>${escapeHtml(finding.criterion)} · ${escapeHtml(finding.en301549.join(", "))}</dd></div>
      <div><dt>${escapeHtml(m.remediation)}</dt><dd>${escapeHtml(finding.remediation)}</dd></div>
    </dl>
  </article>`;
}

function sectionFindings(title: string, findings: Finding[], lang: Lang): string {
  const m = messagesFor(lang);
  if (findings.length === 0) {
    return `<section><h2>${escapeHtml(title)}</h2><p class="empty">${escapeHtml(m.noFindings)}</p></section>`;
  }
  return `<section><h2>${escapeHtml(title)}</h2>${findings.map((finding) => findingBlock(finding, lang)).join("\n")}</section>`;
}

function reportBody(result: AuditResult, lang: Lang): string {
  const m = messagesFor(lang);
  const date = new Date(result.timestamp).toISOString().slice(0, 10);
  return `
  <header class="hero">
    <p class="kicker">${escapeHtml(result.brand)}</p>
    <h1>${escapeHtml(m.reportTitle)}</h1>
    <p class="lede">${escapeHtml(m.evidenceReport)}</p>
    <p class="verdict verdict-${result.verdict.replaceAll(" ", "-").toLowerCase()}">${escapeHtml(m.verdict)}: <strong>${escapeHtml(verdictLabel(result.verdict, lang))}</strong></p>
  </header>
  <section class="meta">
    <div><span>${escapeHtml(m.preparedBy)}</span><strong>${escapeHtml(result.brand)}</strong></div>
    <div><span>${escapeHtml(m.preparedFor)}</span><strong>${escapeHtml(result.client)}</strong></div>
    <div><span>${escapeHtml(m.contact)}</span><strong>${escapeHtml(result.contactEmail)}</strong></div>
    <div><span>${escapeHtml(m.jurisdiction)}</span><strong>${escapeHtml(result.jurisdiction)}</strong></div>
    <div><span>${escapeHtml(m.assessmentDate)}</span><strong>${escapeHtml(date)}</strong></div>
    <div><span>${escapeHtml(m.target)}</span><strong>${escapeHtml(result.target)}</strong></div>
  </section>
  <section>
    <h2>${escapeHtml(m.scorecard)}</h2>
    <div class="scores">
      <div><span>${escapeHtml(m.staticScore)}</span><strong>${result.scorecard.staticScore}</strong></div>
      <div><span>${escapeHtml(m.dynamicScore)}</span><strong>${result.scorecard.dynamicScore}</strong></div>
      <div><span>${escapeHtml(m.overallScore)}</span><strong>${result.scorecard.overallScore}</strong></div>
    </div>
    <ul class="checks">
      ${result.dynamicChecks
        .map(
          (check) =>
            `<li class="${check.passed ? "pass" : "fail"}"><strong>${escapeHtml(check.name)}</strong> — ${check.passed ? "PASS" : "FAIL"} (${escapeHtml(check.wcag.map((c) => `WCAG ${c}`).join(", "))})</li>`,
        )
        .join("")}
    </ul>
  </section>
  ${sectionFindings(m.staticFindings, result.staticFindings, lang)}
  ${sectionFindings(m.dynamicFindings, result.dynamicFindings, lang)}
  <section class="evidence">
    <h2>${escapeHtml(m.screenshots)}</h2>
    <p>${escapeHtml(result.screenshots.capturedAt)}</p>
    <figure>
      <figcaption>${escapeHtml(m.desktop)}</figcaption>
      <img alt="${escapeHtml(m.desktop)}" src="data:image/png;base64,${result.screenshots.desktopPngBase64}" />
    </figure>
    <figure>
      <figcaption>${escapeHtml(m.mobile)}</figcaption>
      <img alt="${escapeHtml(m.mobile)}" src="data:image/png;base64,${result.screenshots.mobilePngBase64}" />
    </figure>
  </section>
  <footer>
    <p>${escapeHtml(m.printHint)}</p>
    <p>${escapeHtml(m.disclaimer)}</p>
    <p>${escapeHtml(result.assessmentMethod)}</p>
  </footer>`;
}

export function renderHtmlReport(result: AuditResult): string {
  const lang = result.lang;
  const title = messagesFor(lang === "zh" ? "zh" : "en").reportTitle;
  const body =
    lang === "bilingual"
      ? `${reportBody({ ...result, lang: "en" }, "en")}<hr class="lang-split" />${reportBody({ ...result, lang: "zh" }, "zh")}`
      : reportBody(result, lang);
  void bilingual;
  void ZH;

  return `<!DOCTYPE html>
<html lang="${lang === "zh" ? "zh-Hans" : "en"}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)} — ${escapeHtml(result.client)}</title>
  <style>
    :root { --ink:#142033; --muted:#4b5b70; --line:#d7deea; --bg:#f4f1ea; --card:#fff; --fail:#9b1c1c; --pass:#0f6b3c; --accent:#0b3a67; }
    * { box-sizing: border-box; }
    body { margin:0; font: 16px/1.5 "Iowan Old Style", "Palatino Linotype", Palatino, serif; color: var(--ink); background: var(--bg); }
    main { max-width: 920px; margin: 0 auto; padding: 40px 28px 80px; }
    .hero { background: var(--accent); color: #f7f1e3; padding: 32px; border-radius: 18px; }
    .kicker { letter-spacing: .14em; text-transform: uppercase; font: 12px/1.2 ui-sans-serif, system-ui, sans-serif; }
    h1,h2,h3 { font-family: ui-sans-serif, system-ui, sans-serif; line-height: 1.2; }
    h1 { font-size: 2rem; margin: 8px 0; }
    .lede { opacity: .9; }
    .verdict { display:inline-block; margin-top: 12px; padding: 8px 12px; border-radius: 999px; background: #fff; color: var(--ink); }
    .verdict-non-conformant { color: var(--fail); }
    .verdict-conformant { color: var(--pass); }
    .meta, .scores { display:grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; margin: 24px 0; }
    .meta div, .scores div, .finding, figure { background: var(--card); border: 1px solid var(--line); border-radius: 12px; padding: 14px; }
    .meta span, .scores span { display:block; color: var(--muted); font: 12px/1.3 ui-sans-serif, system-ui, sans-serif; text-transform: uppercase; letter-spacing: .06em; }
    .scores strong { font-size: 2rem; }
    .checks { padding-left: 18px; }
    .checks .fail { color: var(--fail); }
    .checks .pass { color: var(--pass); }
    .finding { margin: 12px 0; }
    .finding header { display:flex; gap: 10px; align-items:center; }
    .badge { font: 11px/1 ui-sans-serif, system-ui, sans-serif; text-transform: uppercase; letter-spacing: .08em; padding: 4px 8px; border-radius: 999px; background:#f3e6d4; }
    .impact-critical .badge, .impact-serious .badge { background:#f8d0d0; }
    dl { display:grid; gap: 8px; }
    dt { font: 12px/1.3 ui-sans-serif, system-ui, sans-serif; color: var(--muted); }
    dd { margin: 0; }
    code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: .9em; }
    img { max-width: 100%; height: auto; border: 1px solid var(--line); }
    .lang-split { margin: 48px 0; border: 0; border-top: 2px dashed var(--line); }
    footer { color: var(--muted); font-size: .95rem; }
    @media print {
      body { background: #fff; }
      main { padding: 0; max-width: none; }
      .hero, .finding, .meta div, .scores div, figure { break-inside: avoid; }
      a { color: inherit; text-decoration: none; }
    }
  </style>
</head>
<body>
  <main>
    ${body}
  </main>
</body>
</html>`;
}
