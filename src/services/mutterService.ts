import type { MutterResponse } from "../lib/mutterPicker";

export type MutterFetchResult =
  | { status: "ok"; mutter: MutterResponse }
  | { status: "disabled" }
  | { status: "error" };

/** Fetches one mutter line from the server. Never throws; failures simply mean "no mutter". */
export async function fetchMutter(
  params: { lang: string; last: number; hour: number },
  timeoutMs = 4000
): Promise<MutterFetchResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const qs = new URLSearchParams({
      lang: params.lang === "en" ? "en" : "ko",
      last: String(params.last),
      hour: String(params.hour),
    });
    const res = await fetch(`/api/mutter?${qs.toString()}`, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });
    if (res.status === 204 || res.status === 404) return { status: "disabled" };
    if (!res.ok) return { status: "error" };
    const data = await res.json();
    if (data && typeof data.text === "string" && typeof data.index === "number") {
      return { status: "ok", mutter: data as MutterResponse };
    }
    return { status: "error" };
  } catch {
    return { status: "error" };
  } finally {
    clearTimeout(timer);
  }
}
