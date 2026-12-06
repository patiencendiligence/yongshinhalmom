/** Pure helpers for the paid, split-generation "deep reading". */
export interface DeepSection { title: string; instruction: string }

/** PAID_DEEP_SECTIONS env: JSON array of { "title": "...", "instruction": "..." } (max 30). */
export function parseDeepSections(raw: string | undefined | null): DeepSection[] {
  if (!raw || !raw.trim()) return [];
  try {
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    const out: DeepSection[] = [];
    const seen = new Set<string>();
    for (const item of data.slice(0, 30)) {
      const title = typeof item?.title === "string" ? item.title.trim() : "";
      const instruction = typeof item?.instruction === "string" ? item.instruction.trim() : "";
      if (!title || !instruction || seen.has(title)) continue;
      seen.add(title);
      out.push({ title, instruction });
    }
    return out;
  } catch {
    return [];
  }
}

function flatten(value: unknown): string {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.map(flatten).filter(Boolean).join("\n");
  if (value && typeof value === "object") {
    return Object.entries(value as Record<string, unknown>).map(([k, v]) => `- ${k}: ${flatten(v)}`).join("\n");
  }
  return "";
}

/**
 * Memo text that is passed back by the client. Token markers are removed so that nothing in it
 * can ever be interpreted as a prompt placeholder; length is capped.
 */
export function sanitizeMemo(value: unknown, max = 4000): string | null {
  const text = flatten(value)
    .replace(/\$\{[^}]*\}|\{\{[^}]*\}\}|\$\{|\{\{|\}\}/g, "")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
  if (text.length < 20) return null;
  return text.slice(0, max);
}

export const kstYear = (now: Date = new Date()) => new Date(now.getTime() + 9 * 3600 * 1000).getUTCFullYear();
export const kstDate = (now: Date = new Date()) => new Date(now.getTime() + 9 * 3600 * 1000).toISOString().slice(0, 10);
