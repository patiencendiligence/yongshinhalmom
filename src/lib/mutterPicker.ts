/**
 * Pure helpers for the idle NPC "mutter" feature.
 * The phrase list is NOT stored in the repo: the server reads it from the MUTTER_LINES env var
 * (a JSON array) and serves one line at a time via GET /api/mutter.
 *
 * MUTTER_LINES format: [{ "ko": "...", "en": "...", "face": "worry", "when": "morning" }, ...]
 *   face (optional): "angry" | "worry" | "smile" | "wow"     when (optional): "morning" | "night"
 */
export type MutterFace = "angry" | "worry" | "smile" | "wow";
export type MutterPart = "morning" | "night";

export interface MutterLine {
  ko: string;
  en: string;
  face?: MutterFace;
  when?: MutterPart;
}

export interface MutterResponse {
  index: number;
  text: string;
  face?: MutterFace;
}

const FACES: readonly string[] = ["angry", "worry", "smile", "wow"];
const PARTS: readonly string[] = ["morning", "night"];

export function parseMutterLines(raw: string | undefined | null): MutterLine[] {
  if (!raw || !raw.trim()) return [];
  try {
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    const lines: MutterLine[] = [];
    for (const item of data) {
      if (!item || typeof item.ko !== "string" || typeof item.en !== "string") continue;
      if (!item.ko.trim() || !item.en.trim()) continue;
      const line: MutterLine = { ko: item.ko, en: item.en };
      if (typeof item.face === "string" && FACES.includes(item.face)) line.face = item.face as MutterFace;
      if (typeof item.when === "string" && PARTS.includes(item.when)) line.when = item.when as MutterPart;
      lines.push(line);
    }
    return lines;
  } catch {
    return [];
  }
}

export function partOfDay(hour: number): MutterPart | null {
  if (hour >= 5 && hour < 11) return "morning";
  if (hour >= 22 || hour < 5) return "night";
  return null;
}

/** Picks a random eligible line (time of day respected), avoiding `lastIndex` when possible. */
export function pickMutterFrom(
  lines: MutterLine[],
  lang: "ko" | "en",
  lastIndex: number,
  hour: number,
  random: () => number = Math.random
): MutterResponse | null {
  const part = partOfDay(hour);
  const eligible = (skipLast: boolean) => {
    const pool: number[] = [];
    lines.forEach((line, index) => {
      if (skipLast && index === lastIndex) return;
      if (line.when && line.when !== part) return;
      pool.push(index);
    });
    return pool;
  };
  let pool = eligible(true);
  if (pool.length === 0) pool = eligible(false);
  if (pool.length === 0) return null;
  const index = pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))];
  const line = lines[index];
  const out: MutterResponse = { index, text: lang === "en" ? line.en : line.ko };
  if (line.face) out.face = line.face;
  return out;
}

/** Request-level wrapper used by the API route (validates the query string). */
export function mutterFromQuery(
  lines: MutterLine[],
  query: Record<string, unknown>,
  random: () => number = Math.random,
  nowUtc: Date = new Date()
): MutterResponse | null {
  const lang = query.lang === "en" ? "en" : "ko";
  const last = Number.parseInt(String(query.last), 10);
  let hour = Number.parseInt(String(query.hour), 10);
  if (!Number.isFinite(hour) || hour < 0 || hour > 23) hour = (nowUtc.getUTCHours() + 9) % 24;
  return pickMutterFrom(lines, lang, Number.isFinite(last) ? last : -1, hour, random);
}
