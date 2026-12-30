const WCAG_TO_EN: Record<string, string> = {
  "1.1.1": "9.1.1.1",
  "1.2.1": "9.1.2.1",
  "1.2.2": "9.1.2.2",
  "1.2.3": "9.1.2.3",
  "1.2.4": "9.1.2.4",
  "1.2.5": "9.1.2.5",
  "1.3.1": "9.1.3.1",
  "1.3.2": "9.1.3.2",
  "1.3.3": "9.1.3.3",
  "1.3.4": "9.1.3.4",
  "1.3.5": "9.1.3.5",
  "1.4.1": "9.1.4.1",
  "1.4.2": "9.1.4.2",
  "1.4.3": "9.1.4.3",
  "1.4.4": "9.1.4.4",
  "1.4.5": "9.1.4.5",
  "1.4.10": "9.1.4.10",
  "1.4.11": "9.1.4.11",
  "1.4.12": "9.1.4.12",
  "1.4.13": "9.1.4.13",
  "2.1.1": "9.2.1.1",
  "2.1.2": "9.2.1.2",
  "2.1.4": "9.2.1.4",
  "2.2.1": "9.2.2.1",
  "2.2.2": "9.2.2.2",
  "2.3.1": "9.2.3.1",
  "2.4.1": "9.2.4.1",
  "2.4.2": "9.2.4.2",
  "2.4.3": "9.2.4.3",
  "2.4.4": "9.2.4.4",
  "2.4.5": "9.2.4.5",
  "2.4.6": "9.2.4.6",
  "2.4.7": "9.2.4.7",
  "2.4.11": "9.2.4.11",
  "2.5.1": "9.2.5.1",
  "2.5.2": "9.2.5.2",
  "2.5.3": "9.2.5.3",
  "2.5.4": "9.2.5.4",
  "2.5.7": "9.2.5.7",
  "2.5.8": "9.2.5.8",
  "3.1.1": "9.3.1.1",
  "3.1.2": "9.3.1.2",
  "3.2.1": "9.3.2.1",
  "3.2.2": "9.3.2.2",
  "3.2.3": "9.3.2.3",
  "3.2.4": "9.3.2.4",
  "3.2.6": "9.3.2.6",
  "3.3.1": "9.3.3.1",
  "3.3.2": "9.3.3.2",
  "3.3.3": "9.3.3.3",
  "3.3.4": "9.3.3.4",
  "3.3.7": "9.3.3.7",
  "3.3.8": "9.3.3.8",
  "4.1.2": "9.4.1.2",
  "4.1.3": "9.4.1.3",
};

export function wcagFromAxeTags(tags: string[]): string[] {
  const found = new Set<string>();
  for (const tag of tags) {
    if (!/^wcag\d{3,4}$/.test(tag)) continue;
    const digits = tag.slice(4);
    if (digits.length === 3) {
      found.add(`${digits[0]}.${digits[1]}.${digits[2]}`);
    } else if (digits.length === 4) {
      found.add(`${digits[0]}.${digits[1]}.${digits.slice(2)}`);
    }
  }
  return [...found];
}

export function en301549FromWcag(criteria: string[]): string[] {
  const clauses = new Set<string>();
  for (const criterion of criteria) {
    const mapped = WCAG_TO_EN[criterion];
    clauses.add(mapped ? `EN 301 549 ${mapped}` : "EN 301 549 clause 9");
  }
  if (clauses.size === 0) clauses.add("EN 301 549 clause 9");
  return [...clauses];
}

export function criterionLabel(criteria: string[]): string {
  if (criteria.length === 0) return "WCAG 2.2 AA";
  return criteria.map((c) => `WCAG ${c}`).join(", ");
}
