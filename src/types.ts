export type Lang = "en" | "zh" | "bilingual";
export type ReportFormat = "html" | "json" | "md" | "statement";
export type Verdict = "CONFORMANT" | "PARTIALLY CONFORMANT" | "NON-CONFORMANT";
export type Impact = "critical" | "serious" | "moderate" | "minor";
export type FindingSource = "static" | "dynamic";
export type EngineId =
  | "axe"
  | "focusghost"
  | "keyboard-trap"
  | "modal-escape"
  | "target-size"
  | "reduced-motion";

export interface AuditRequest {
  target: string;
  brand?: string;
  client?: string;
  contactEmail?: string;
  jurisdiction?: string;
  lang?: Lang;
}

export interface Finding {
  id: string;
  engine: EngineId;
  source: FindingSource;
  impact: Impact;
  wcag: string[];
  en301549: string[];
  criterion: string;
  title: string;
  description: string;
  selector: string;
  html?: string;
  help: string;
  remediation: string;
}

export interface DynamicCheckResult {
  id: EngineId;
  name: string;
  wcag: string[];
  passed: boolean;
  findings: Finding[];
}

export interface Scorecard {
  staticScore: number;
  dynamicScore: number;
  overallScore: number;
  staticViolations: number;
  dynamicViolations: number;
  critical: number;
  serious: number;
  moderate: number;
  minor: number;
}

export interface ScreenshotEvidence {
  desktopPngBase64: string;
  mobilePngBase64: string;
  capturedAt: string;
}

export interface AuditResult {
  tool: "EAAKit";
  version: string;
  target: string;
  resolvedUrl: string;
  timestamp: string;
  brand: string;
  client: string;
  contactEmail: string;
  jurisdiction: string;
  lang: Lang;
  verdict: Verdict;
  statementStatus: "fully compliant" | "partially compliant" | "not compliant";
  scorecard: Scorecard;
  staticFindings: Finding[];
  dynamicFindings: Finding[];
  dynamicChecks: DynamicCheckResult[];
  axe: {
    violationCount: number;
    passCount: number;
    incompleteCount: number;
    tags: string[];
  };
  screenshots: ScreenshotEvidence;
  assessmentMethod: string;
}

export interface ReportMeta {
  brand: string;
  client: string;
  contactEmail: string;
  jurisdiction: string;
  lang: Lang;
}
