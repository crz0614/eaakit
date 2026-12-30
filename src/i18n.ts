import type { Lang, Verdict } from "./types.js";

export interface Messages {
  reportTitle: string;
  statementTitle: string;
  evidenceReport: string;
  preparedBy: string;
  preparedFor: string;
  contact: string;
  jurisdiction: string;
  assessmentDate: string;
  target: string;
  verdict: string;
  scorecard: string;
  staticScore: string;
  dynamicScore: string;
  overallScore: string;
  staticFindings: string;
  dynamicFindings: string;
  noFindings: string;
  selector: string;
  remediation: string;
  references: string;
  screenshots: string;
  desktop: string;
  mobile: string;
  printHint: string;
  conformanceStatus: string;
  nonAccessible: string;
  feedback: string;
  enforcement: string;
  method: string;
  fullyCompliant: string;
  partiallyCompliant: string;
  notCompliant: string;
  disclaimer: string;
}

const EN: Messages = {
  reportTitle: "EAA Compliance Evidence Report",
  statementTitle: "Accessibility Statement",
  evidenceReport: "White-label compliance evidence for the European Accessibility Act",
  preparedBy: "Prepared by",
  preparedFor: "Prepared for",
  contact: "Feedback contact",
  jurisdiction: "Jurisdiction",
  assessmentDate: "Assessment date",
  target: "Audited target",
  verdict: "EAA readiness verdict",
  scorecard: "WCAG 2.2 AA scorecard",
  staticScore: "Static axe-core score",
  dynamicScore: "Dynamic interaction score",
  overallScore: "Overall score",
  staticFindings: "Static WCAG 2.2 AA findings",
  dynamicFindings: "Dynamic EAA interaction findings",
  noFindings: "No findings in this category.",
  selector: "Selector",
  remediation: "Remediation",
  references: "References",
  screenshots: "Timestamped visual evidence",
  desktop: "Desktop viewport",
  mobile: "Mobile viewport",
  printHint: "Use the browser Print dialog and choose Save as PDF to export this evidence report.",
  conformanceStatus: "Conformance status",
  nonAccessible: "Non-accessible content",
  feedback: "Feedback and contact information",
  enforcement: "Enforcement procedure",
  method: "Preparation of this statement",
  fullyCompliant: "fully compliant",
  partiallyCompliant: "partially compliant",
  notCompliant: "not compliant",
  disclaimer:
    "This automated assessment supports EAA / EN 301 549 readiness. It does not replace a full manual WCAG audit or legal advice.",
};

const ZH: Messages = {
  reportTitle: "EAA 合规证据报告",
  statementTitle: "无障碍声明",
  evidenceReport: "面向《欧洲无障碍法案》的白标合规证据",
  preparedBy: "编制机构",
  preparedFor: "客户",
  contact: "反馈联系邮箱",
  jurisdiction: "司法辖区",
  assessmentDate: "评估日期",
  target: "审计对象",
  verdict: "EAA 就绪结论",
  scorecard: "WCAG 2.2 AA 记分卡",
  staticScore: "静态 axe-core 得分",
  dynamicScore: "动态交互得分",
  overallScore: "综合得分",
  staticFindings: "静态 WCAG 2.2 AA 发现问题",
  dynamicFindings: "动态 EAA 交互发现问题",
  noFindings: "本类别未发现问题。",
  selector: "选择器",
  remediation: "整改建议",
  references: "参考条款",
  screenshots: "带时间戳的视觉证据",
  desktop: "桌面视口",
  mobile: "移动视口",
  printHint: "请使用浏览器打印对话框并选择“另存为 PDF”以导出本证据报告。",
  conformanceStatus: "符合性状态",
  nonAccessible: "尚无法访问的内容",
  feedback: "反馈与联系方式",
  enforcement: "执行程序",
  method: "本声明的编制方法",
  fullyCompliant: "完全符合",
  partiallyCompliant: "部分符合",
  notCompliant: "不符合",
  disclaimer: "本自动化评估用于支持 EAA / EN 301 549 就绪度，不能替代完整的人工 WCAG 审计或法律意见。",
};

export function messagesFor(lang: Lang): Messages {
  if (lang === "zh") return ZH;
  return EN;
}

export function bilingual(lang: Lang): boolean {
  return lang === "bilingual";
}

export function verdictLabel(verdict: Verdict, lang: Lang): string {
  if (lang !== "zh") return verdict;
  if (verdict === "CONFORMANT") return "符合（CONFORMANT）";
  if (verdict === "PARTIALLY CONFORMANT") return "部分符合（PARTIALLY CONFORMANT）";
  return "不符合（NON-CONFORMANT）";
}

export function statementStatusLabel(
  status: "fully compliant" | "partially compliant" | "not compliant",
  lang: Lang,
): string {
  const m = messagesFor(lang);
  if (status === "fully compliant") return m.fullyCompliant;
  if (status === "partially compliant") return m.partiallyCompliant;
  return m.notCompliant;
}

export { EN, ZH };
