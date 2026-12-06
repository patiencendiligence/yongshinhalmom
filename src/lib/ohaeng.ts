/**
 * Five-element (오행) distribution computed from the four pillars, so the model does not
 * have to count characters itself. Basis: the 8 characters (heavenly stem + earthly branch
 * of each available pillar). Hidden stems (지장간) and seasonal weighting are NOT included.
 * Pillars may be Hanja (庚午) or Hangul (경오).
 */
export type Element = "wood" | "fire" | "earth" | "metal" | "water";

const STEM_ELEMENT: Record<string, Element> = {
  갑: "wood", 을: "wood", 병: "fire", 정: "fire", 무: "earth", 기: "earth", 경: "metal", 신: "metal", 임: "water", 계: "water",
  甲: "wood", 乙: "wood", 丙: "fire", 丁: "fire", 戊: "earth", 己: "earth", 庚: "metal", 辛: "metal", 壬: "water", 癸: "water",
};
const BRANCH_ELEMENT: Record<string, Element> = {
  인: "wood", 묘: "wood", 사: "fire", 오: "fire", 진: "earth", 술: "earth", 축: "earth", 미: "earth", 신: "metal", 유: "metal", 해: "water", 자: "water",
  寅: "wood", 卯: "wood", 巳: "fire", 午: "fire", 辰: "earth", 戌: "earth", 丑: "earth", 未: "earth", 申: "metal", 酉: "metal", 亥: "water", 子: "water",
};
const STEM_HANJA: Record<string, string> = {
  갑: "甲", 을: "乙", 병: "丙", 정: "丁", 무: "戊", 기: "己", 경: "庚", 신: "辛", 임: "壬", 계: "癸",
};
const STEM_KO: Record<string, string> = Object.fromEntries(Object.entries(STEM_HANJA).map(([k, v]) => [v, k]));

const ORDER: Element[] = ["wood", "fire", "earth", "metal", "water"];
const LABEL: Record<Element, string> = { wood: "목(木)", fire: "화(火)", earth: "토(土)", metal: "금(金)", water: "수(水)" };

export interface OhaengResult {
  counts: Record<Element, number>;
  percent: Record<Element, number>;
  dayMaster: string;
  strongest: string;
  weakest: string;
}

function pillarChars(p: unknown): [string, string] | null {
  if (typeof p !== "string") return null;
  const chars = Array.from(p.replace(/\s+/g, ""));
  if (chars.length < 2) return null;
  const [stem, branch] = chars;
  return STEM_ELEMENT[stem] && BRANCH_ELEMENT[branch] ? [stem, branch] : null;
}

export function calcOhaeng(pillars: {
  yearPillar?: string; monthPillar?: string; dayPillar?: string; timePillar?: string;
}): OhaengResult | null {
  const counts: Record<Element, number> = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
  let total = 0;
  for (const p of [pillars.yearPillar, pillars.monthPillar, pillars.dayPillar, pillars.timePillar]) {
    const c = pillarChars(p);
    if (!c) continue;
    counts[STEM_ELEMENT[c[0]]]++;
    counts[BRANCH_ELEMENT[c[1]]]++;
    total += 2;
  }
  const day = pillarChars(pillars.dayPillar);
  if (total === 0 || !day) return null;

  // largest-remainder rounding so the five integers sum to exactly 100
  const raw = ORDER.map((e) => ({ e, v: (counts[e] / total) * 100 }));
  const percent = {} as Record<Element, number>;
  let used = 0;
  raw.forEach(({ e, v }) => { percent[e] = Math.floor(v); used += percent[e]; });
  [...raw].sort((a, b) => (b.v - Math.floor(b.v)) - (a.v - Math.floor(a.v)))
    .slice(0, 100 - used).forEach(({ e }) => { percent[e]++; });

  const max = Math.max(...ORDER.map((e) => counts[e]));
  const min = Math.min(...ORDER.map((e) => counts[e]));
  const names = (n: number) => ORDER.filter((e) => counts[e] === n).map((e) => `${LABEL[e]} ${percent[e]}%`).join("·");
  const stemKo = STEM_KO[day[0]] || day[0];
  const stemHanja = STEM_HANJA[stemKo] || day[0];
  return {
    counts,
    percent,
    dayMaster: `${stemKo}(${stemHanja}) - ${LABEL[STEM_ELEMENT[day[0]]]}`,
    strongest: `가장 강한 오행: ${names(max)}`,
    weakest: `가장 약한 오행: ${names(min)}`,
  };
}
