import { getFreshAccessToken } from "../lib/supabase";
import { Language } from "../lib/translations";
import { DeepApiError, DeepOutline, DeepStore, SectionResult } from "../lib/deepRunner";
import { ReportResult, getReport, getUserPillars } from "./geminiService";

type Pillars = { yearPillar: string; monthPillar: string; dayPillar: string; timePillar: string };

const deepMemoRequests = new Map<string, Promise<string>>();

// KST date keeps the stored progress valid for the day the titles/years were generated for
const kstDay = () => new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);

export function deepStoreKey(pillars: Pillars, lang: Language): string {
  return `yongshin_deep_v1:${lang}:${pillars.yearPillar}${pillars.monthPillar}${pillars.dayPillar}${pillars.timePillar}:${kstDay()}`;
}

export function loadDeepStore(key: string): DeepStore {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        const memo = typeof parsed.memo === "string" && parsed.memo.trim().length >= 20 ? parsed.memo.trim() : undefined;
        return { memo, sections: parsed.sections || {} };
      }
    }
  } catch { /* ignore */ }
  return { sections: {} };
}

export function saveDeepStore(key: string, store: DeepStore): void {
  try { window.localStorage.setItem(key, JSON.stringify(store)); } catch { /* quota: keep going without persistence */ }
}

export function clearDeepStore(key: string): void {
  try { window.localStorage.removeItem(key); } catch { /* ignore */ }
}

async function authHeaders(): Promise<Record<string, string>> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const token = await Promise.race([
    getFreshAccessToken(),
    new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error("authentication timed out")), 12000);
    }),
  ]).finally(() => {
    if (timer) clearTimeout(timer);
  });
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function post(path: string, body: unknown, timeoutMs: number): Promise<any> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(await authHeaders()) },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) throw new DeepApiError(res.status, String(json?.error || res.statusText || res.status));
    return json;
  } catch (e: any) {
    if (e instanceof DeepApiError) throw e;
    throw new DeepApiError(0, e?.name === "AbortError" ? "timeout" : String(e?.message || e));
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchDeepOutline(lang: Language): Promise<DeepOutline> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(`/api/deep/outline?lang=${lang === "en" ? "en" : "ko"}`, {
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
    if (!res.ok) return { enabled: false, count: 0, titles: [] };
    const data = await res.json();
    if (data?.enabled && Number.isInteger(data.count) && Array.isArray(data.titles)) return data as DeepOutline;
  } catch { /* fall through */ }
  finally {
    clearTimeout(timer);
  }
  return { enabled: false, count: 0, titles: [] };
}

export async function fetchDeepMemo(pillars: Pillars, lang: Language): Promise<string> {
  const json = await post("/api/deep/memo", { pillars, lang }, 45000);
  if (typeof json?.memo !== "string" || json.memo.trim().length < 20) throw new DeepApiError(502, "memo failed");
  return json.memo;
}

export function fetchOrCreateDeepMemo(key: string, pillars: Pillars, lang: Language): Promise<string> {
  const existing = deepMemoRequests.get(key);
  if (existing) return existing;

  const request = fetchDeepMemo(pillars, lang).then((memo) => {
    const store = loadDeepStore(key);
    saveDeepStore(key, { ...store, memo });
    return memo;
  });
  deepMemoRequests.set(key, request);
  const clearRequest = () => {
    if (deepMemoRequests.get(key) === request) deepMemoRequests.delete(key);
  };
  void request.then(clearRequest, clearRequest);
  return request;
}

export function clearDeepMemoRequest(key: string): void {
  deepMemoRequests.delete(key);
}

export async function fetchDeepSection(pillars: Pillars, lang: Language, index: number, memo: string): Promise<SectionResult> {
  const json = await post("/api/deep/section", { pillars, lang, index, memo }, 48000);
  if (typeof json?.title !== "string" || typeof json?.content !== "string") throw new DeepApiError(502, "section failed");
  return { title: json.title, content: json.content };
}

/**
 * Builds the starting point of a paid reading: the standard report that is already on screen (or a
 * fresh one) plus an empty `analysis` that the deep sections fill in one by one.
 * Returns null when the deep reading is not available, so the caller falls back to the old flow.
 */
export async function prepareDeepReport(
  userData: any,
  lang: Language,
  onScreen: ReportResult | null,
  cachedSimple: ReportResult | null
): Promise<ReportResult | null> {
  const outline = await fetchDeepOutline(lang);
  if (!outline.enabled) return null;
  const pillars = getUserPillars(userData);
  if (!pillars) return null;
  const usable = (r: ReportResult | null) => !!r && r.level === "simple" && Array.isArray(r.sections) && r.sections.length > 0 && !r.isAbuse;
  const base = usable(onScreen) ? onScreen! : usable(cachedSimple) ? cachedSimple! : await getReport(userData, lang, "simple");
  if (!base || base.isAbuse || !Array.isArray(base.sections)) return null;
  return {
    ...base,
    level: "detailed",
    pendingPayment: false,
    analysis: {},
    deepPending: true,
    deepKey: deepStoreKey(pillars, lang),
    deepKeys: [],
    deepProgress: { total: outline.count, done: 0, failed: [], running: true, titles: outline.titles },
    deepCtx: {
      pillars,
      inputHash: JSON.stringify({ birthDate: userData.birthDate, birthTime: userData.birthTime, isLunar: userData.isLunar, gender: userData.gender }),
      year: userData.targetYear || new Date().getFullYear(),
    },
  };
}
