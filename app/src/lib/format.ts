const SMALL = new Set(["a", "an", "the", "and", "or", "of", "to", "in", "on", "for", "at", "by", "with"]);

const ACRONYMS = new Set(["api", "ai", "hr", "it", "id", "ui", "ux", "faq", "kpi", "crm", "sla", "sql", "gdpr", "ceo", "cfo", "cto", "qa", "seo", "sop", "okr", "b2b", "b2c", "saas", "pdf"]);

/** The API stores titles lower-cased; this puts them back into readable Title Case. */
export function titleCase(input?: string): string {
  if (!input) return "";
  return input
    .trim()
    .split(/\s+/)
    .map((w, i) => (ACRONYMS.has(w.toLowerCase()) ? w.toUpperCase() : i > 0 && SMALL.has(w.toLowerCase()) ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
}

export function initials(input?: string): string {
  const parts = (input ?? "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

export function greeting(date = new Date()): string {
  const h = date.getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

export function plural(n: number, one: string, many = `${one}s`) {
  return `${n} ${n === 1 ? one : many}`;
}

export const isObjectId = (v: string) => /^[a-f\d]{24}$/i.test(v.trim());
