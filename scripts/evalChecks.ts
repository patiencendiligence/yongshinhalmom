import { findForeignGanji } from "../src/lib/ganjiGuard";

export const REPORT_TITLES = [
  "전체 대운", "입력 연도 운세", "전체 오행 해석", "전체 건강 관리 습관",
  "전체 관계 및 상호작용 스타일", "전체 커리어 및 자원 관리 방향성", "전체 생활 개선 가이드", "해당 연도 월별 상세 세운",
];
export const DAILY_HEADERS = ["오늘의 전반적인 흐름", "오늘 조심할 것", "오늘 좋은 기운", "오늘의 성공운/재물운", "오늘의 애정운", "오늘의 로또운"];
const RATINGS = ["아주 좋음", "좋음", "비교적 좋음", "보통", "비교적 좋지 않음", "좋지 않음", "주의"];
const TAGS = ["귀인", "천을", "도화", "화개", "반안", "역마", "지살", "문창", "월덕", "천덕"];
const BANNED_ADDRESS = /고객님|당신|귀하/g;
const BANNED_TERMS = /일간|용신|희신|격국|십성|신강|신약/g;
// old-fortune-teller endings (하게체/하라체): ~네, ~게(나), ~세, ~나, ~구먼, ~구나, ~거라, ~니라, ~일세, ~는가 ...
const ENDING = /(네|게|세|나|구먼|구나|하라|거라|니라|지|군|걸|구려|는가|인가)[.!?…"')\]]*$/;
// modern polite endings the persona should NOT use: ~습니다, ~해요, ~에요, ~세요
const POLITE = /(습니다|ㅂ니다|해요|에요|예요|세요|어요|아요)[.!?…"')\]]*$/;

export interface Pillars { yearPillar: string; monthPillar: string; dayPillar: string; timePillar: string }

const allText = (v: unknown): string => (typeof v === "string" ? v : Array.isArray(v) ? v.map(allText).join("\n") : v && typeof v === "object" ? Object.values(v).map(allText).join("\n") : "");
const sentences = (t: string) => t.split(/(?<=[.!?…])\s+|\n+/).map((s) => s.trim()).filter((s) => s.length > 3);
const toneRatio = (t: string) => { const s = sentences(t); return s.length ? s.filter((x) => ENDING.test(x)).length / s.length : 0; };
const politeRatio = (t: string) => { const s = sentences(t); return s.length ? s.filter((x) => POLITE.test(x)).length / s.length : 0; };

export function checkReport(json: any, p: Pillars) {
  const sections: any[] = Array.isArray(json?.sections) ? json.sections : [];
  const titles = sections.map((s) => String(s?.title ?? ""));
  const monthly = sections.find((s) => /월별|세운/.test(String(s?.title ?? "")));
  const months = new Set<number>();
  for (const m of String(monthly?.content ?? "").matchAll(/(\d{1,2})\s*월/g)) { const n = +m[1]; if (n >= 1 && n <= 12) months.add(n); }
  const text = allText(json);
  const foreign = findForeignGanji(json, [p.yearPillar, p.monthPillar, p.dayPillar, p.timePillar]);
  return {
    jsonOk: !!json && typeof json === "object",
    titlesOk: REPORT_TITLES.every((t, i) => titles.includes(t)) && sections.length >= REPORT_TITLES.length,
    sectionCount: sections.length,
    monthsFound: months.size,
    summaryLen: String(json?.summary ?? "").length,
    foreignGanji: foreign.length,
    bannedAddress: (text.match(BANNED_ADDRESS) || []).length,
    bannedTerms: (text.match(BANNED_TERMS) || []).length,
    toneRatio: +toneRatio(text).toFixed(2),
    politeRatio: +politeRatio(text).toFixed(2),
    chars: text.length,
  };
}

export function checkDaily(json: any, p: Pillars, todayPillar: string) {
  const content = String(json?.content ?? json?.sections?.[0]?.content ?? "");
  const lines = content.split("\n");
  const idx = DAILY_HEADERS.map((h) => lines.findIndex((l) => l.startsWith("###") && l.includes(h)));
  const inOrder = idx.every((i, k) => i >= 0 && (k === 0 || i > idx[k - 1]));
  const flow = /###\s*오늘의 전반적인 흐름\s*\[?(\d{1,3})\]?\s*점?\s*\/\s*\[?([^,\]\n]+?)\]?\s*,\s*\[?([^\]\n]+?)\]?\s*$/m.exec(content);
  const score = flow ? +flow[1] : -1;
  const parts = idx.map((i, k) => (i < 0 ? "" : lines.slice(i + 1, k + 1 < idx.length && idx[k + 1] > i ? idx[k + 1] : undefined).join(" ")));
  const counts = parts.map((x) => sentences(x).length);
  return {
    jsonOk: !!json && typeof json === "object",
    dateFirstLine: /^\d{4}-\d{2}-\d{2}$/.test((lines[0] || "").trim()),
    headersInOrder: inOrder,
    flowParsable: !!flow && score >= 0 && score <= 100 && RATINGS.includes(flow[2].trim()) && TAGS.includes(flow[3].trim()),
    sectionLenOk: counts.length === 6 && counts.every((n) => n >= 2 && n <= 5),
    foreignGanji: findForeignGanji(json, [p.yearPillar, p.monthPillar, p.dayPillar, p.timePillar, todayPillar]).length,
    bannedAddress: (content.match(BANNED_ADDRESS) || []).length,
    toneRatio: +toneRatio(content).toFixed(2),
    politeRatio: +politeRatio(content).toFixed(2),
    chars: content.length,
  };
}
