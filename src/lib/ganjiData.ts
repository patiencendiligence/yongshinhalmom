/**
 * Calendar-based helpers that need nothing but the four pillars (no gender / birth date):
 * Hanja forms, hidden stems (지장간), yearly pillars (세운) and a rough age estimate.
 */
const STEMS_KO = "갑을병정무기경신임계";
const STEMS_HJ = "甲乙丙丁戊己庚辛壬癸";
const BRANCHES_KO = "자축인묘진사오미신유술해";
const BRANCHES_HJ = "子丑寅卯辰巳午未申酉戌亥";

// hidden stems per branch, in the usual order (residual, middle, main)
const JIJANGGAN: Record<string, string> = {
  子: "壬癸", 丑: "癸辛己", 寅: "戊丙甲", 卯: "甲乙", 辰: "乙癸戊", 巳: "戊庚丙",
  午: "丙己丁", 未: "丁乙己", 申: "戊壬庚", 酉: "庚辛", 戌: "辛丁戊", 亥: "戊甲壬",
};

const mod = (n: number, m: number) => ((n % m) + m) % m;

function split(pillar: unknown): [string, string] | null {
  if (typeof pillar !== "string") return null;
  const chars = Array.from(pillar.replace(/\s+/g, ""));
  return chars.length >= 2 ? [chars[0], chars[1]] : null;
}

/** 0..59 index in the sexagenary cycle, or -1 when the pillar is not a valid 간지 (Hangul or Hanja). */
export function pillarIndex(pillar: unknown): number {
  const c = split(pillar);
  if (!c) return -1;
  let s = STEMS_KO.indexOf(c[0]); if (s < 0) s = STEMS_HJ.indexOf(c[0]);
  let b = BRANCHES_KO.indexOf(c[1]); if (b < 0) b = BRANCHES_HJ.indexOf(c[1]);
  if (s < 0 || b < 0 || s % 2 !== b % 2) return -1;
  for (let i = 0; i < 60; i++) if (i % 10 === s && i % 12 === b) return i;
  return -1;
}

export const isValidPillar = (p: unknown) => pillarIndex(p) >= 0;

function nameAt(i: number) {
  return { ko: STEMS_KO[i % 10] + BRANCHES_KO[i % 12], hj: STEMS_HJ[i % 10] + BRANCHES_HJ[i % 12] };
}

export function toHanjaPillar(pillar: unknown): string {
  const i = pillarIndex(pillar);
  return i < 0 ? "" : nameAt(i).hj;
}

/** Yearly pillar (세운) of a calendar year, in Hangul. 2026 -> 병오, 2027 -> 정미. */
export function yearPillarOf(year: number): string {
  return nameAt(mod(year - 4, 60)).ko;
}

/** Birth year is ambiguous by 60 years from the pillar alone, so assume an age between 15 and 74. */
export function estimateAge(yearPillar: unknown, nowYear: number, minAge = 15, maxAge = 74): number | null {
  const idx = pillarIndex(yearPillar);
  if (idx < 0) return null;
  for (let age = minAge; age <= maxAge; age++) if (mod(nowYear - age - 4, 60) === idx) return age;
  return null;
}

export function seunPillars(nowYear: number, count = 10): string[] {
  return Array.from({ length: count }, (_, k) => yearPillarOf(nowYear + k));
}

function fmt(p: string): string {
  const i = pillarIndex(p);
  return i < 0 ? "" : `${nameAt(i).ko}(${nameAt(i).hj})`;
}

export interface PillarSet { yearPillar?: string; monthPillar?: string; dayPillar?: string; timePillar?: string }

/** Token values for the deep-reading prompts. Everything is derived from the pillars and today's year. */
export function buildDeepContext(pillars: PillarSet, nowYear: number): Record<string, string> {
  const labels: Array<[string, keyof PillarSet]> = [["년지", "yearPillar"], ["월지", "monthPillar"], ["일지", "dayPillar"], ["시지", "timePillar"]];
  const jj = labels.map(([label, key]) => {
    const c = split(pillars?.[key]); const hj = toHanjaPillar(pillars?.[key]);
    if (!c || !hj) return "";
    const branch = hj[1];
    const stems = Array.from(JIJANGGAN[branch] || "");
    return `${label} ${branch}: ${stems.join("·")}(정기 ${stems[stems.length - 1] ?? ""})`;
  }).filter(Boolean).join(" / ");
  const age = estimateAge(pillars?.yearPillar, nowYear);
  return {
    yearPillarHanja: toHanjaPillar(pillars?.yearPillar),
    monthPillarHanja: toHanjaPillar(pillars?.monthPillar),
    dayPillarHanja: toHanjaPillar(pillars?.dayPillar),
    timePillarHanja: toHanjaPillar(pillars?.timePillar),
    jijanggan: jj || "미상",
    seunList: seunPillars(nowYear, 10).map((p, k) => `${nowYear + k}년: ${fmt(p)}`).join(", "),
    age: age === null ? "미상" : `약 ${age}세`,
    ageNote: age === null ? "나이를 알 수 없다. 나이를 단정하지 않는다."
      : "원국만으로 추정한 나이이며 ±1세 오차가 있고, 15~74세를 가정했다. 구체적인 나이를 단정하지 말고 '지금 ○○세 전후'처럼 쓴다.",
    nowYear: String(nowYear),
    nextYear: String(nowYear + 1),
    daewoonList: "제공되지 않음",
    currentDaewoon: "제공되지 않음",
  };
}
