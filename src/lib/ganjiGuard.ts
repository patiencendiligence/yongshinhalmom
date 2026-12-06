/**
 * Detects heavenly-stem/earthly-branch names (간지) in a model response that are NOT among the
 * allowed pillars. Deliberately narrow to avoid false positives: plain words such as "갑자기"
 * or "임신" are NOT flagged. A name is flagged only when
 *   (a) it is written in Hanja (e.g. 丙午), or
 *   (b) it is next to a pillar word: "병오 일주" / "일주는 병오" (일주·월주·년주·연주·시주).
 */
const STEMS_KO = "갑을병정무기경신임계";
const BRANCHES_KO = "자축인묘진사오미신유술해";
const STEMS_HJ = "甲乙丙丁戊己庚辛壬癸";
const BRANCHES_HJ = "子丑寅卯辰巳午未申酉戌亥";

// the 60 valid combinations: stem and branch indices must have the same parity
const VALID_KO = new Set<string>();
const HJ_TO_KO: Record<string, string> = {};
for (let i = 0; i < 60; i++) {
  const ko = STEMS_KO[i % 10] + BRANCHES_KO[i % 12];
  VALID_KO.add(ko);
  HJ_TO_KO[STEMS_HJ[i % 10] + BRANCHES_HJ[i % 12]] = ko;
}

const NAME = `[${STEMS_KO}][${BRANCHES_KO}]`;
const PILLAR_WORD = "(?:일주|월주|년주|연주|시주)";
const BEFORE = new RegExp(`(${NAME})\\s*${PILLAR_WORD}`, "g");
const AFTER = new RegExp(`${PILLAR_WORD}(?:은|는|이|가|를|의|로|인|에서)?\\s*(${NAME})`, "g");
const HANJA = new RegExp(`[${STEMS_HJ}][${BRANCHES_HJ}]`, "g");

export function toKoreanGanji(name: string): string {
  const chars = Array.from((name || "").replace(/\s+/g, ""));
  const two = chars.slice(0, 2).join("");
  return HJ_TO_KO[two] || two;
}

function collectStrings(value: unknown, out: string[]): void {
  if (typeof value === "string") out.push(value);
  else if (Array.isArray(value)) value.forEach((v) => collectStrings(v, out));
  else if (value && typeof value === "object") Object.values(value as object).forEach((v) => collectStrings(v, out));
}

/** Returns the distinct foreign names found (in Hangul). Empty array = clean. */
export function findForeignGanji(response: unknown, allowedPillars: Array<string | undefined>): string[] {
  const allowed = new Set(allowedPillars.filter(Boolean).map((p) => toKoreanGanji(p as string)));
  const texts: string[] = [];
  collectStrings(response, texts);
  const found = new Set<string>();
  const add = (name: string) => { if (VALID_KO.has(name) && !allowed.has(name)) found.add(name); };
  for (const text of texts) {
    for (const m of text.matchAll(BEFORE)) add(m[1]);
    for (const m of text.matchAll(AFTER)) add(m[1]);
    for (const m of text.matchAll(HANJA)) { const ko = HJ_TO_KO[m[0]]; if (ko) add(ko); }
  }
  return [...found];
}
