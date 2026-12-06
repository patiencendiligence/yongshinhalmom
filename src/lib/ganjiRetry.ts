import { findForeignGanji } from "./ganjiGuard.js";

export interface FixForeignGanjiOptions<T> {
  parsed: T;
  /** Pillars the response may mention (the four pillars, plus today's pillar for the daily guide). */
  allowed: Array<string | undefined>;
  /** How long the first generation took, in ms. */
  firstAttemptMs: number;
  /** Asks the model again; `note` is appended to the original prompt. Returns null on failure. */
  regenerate: (note: string) => Promise<T | null>;
  enabled?: boolean;
  /** Skip the retry when the first attempt was already slower than this (serverless time limits). */
  maxFirstMs?: number;
  /** Give up on the retry after this long and keep the original response. */
  timeoutMs?: number;
  tag?: string;
  log?: (message: string) => void;
}

/**
 * If the response mentions pillar names that are not in the input, ask once more.
 * Never makes things worse: any failure, timeout or non-improvement keeps the original response.
 */
export async function fixForeignGanji<T>(o: FixForeignGanjiOptions<T>): Promise<T> {
  const log = o.log ?? (() => {});
  const tag = o.tag ?? "Ganji Guard";
  try {
    if (o.enabled === false) return o.parsed;
    const bad = findForeignGanji(o.parsed, o.allowed);
    if (bad.length === 0) return o.parsed;
    log(`[${tag}] foreign pillar names found: ${bad.join(", ")} (first attempt ${o.firstAttemptMs}ms)`);
    if (o.firstAttemptMs > (o.maxFirstMs ?? 20000)) {
      log(`[${tag}] retry skipped: first attempt was too slow`);
      return o.parsed;
    }
    const note =
      `[수정 요청]\n직전 응답에 입력 원국에 없는 간지명(${bad.join(", ")})이 들어 있었다. ` +
      `입력된 원국과 오늘 일진에 없는 간지명은 쓰지 말고, 같은 JSON 구조로 전체를 다시 작성한다.`;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<null>((resolve) => {
      timer = setTimeout(() => resolve(null), o.timeoutMs ?? 25000);
    });
    let retried: T | null = null;
    try {
      retried = await Promise.race([o.regenerate(note).catch(() => null), timeout]);
    } finally {
      if (timer) clearTimeout(timer);
    }
    if (!retried) {
      log(`[${tag}] retry failed or timed out; keeping the original response`);
      return o.parsed;
    }
    const badAgain = findForeignGanji(retried, o.allowed);
    if (badAgain.length < bad.length) {
      log(`[${tag}] retry improved the response (${bad.length} -> ${badAgain.length})`);
      return retried;
    }
    log(`[${tag}] retry did not improve; keeping the original response`);
    return o.parsed;
  } catch {
    return o.parsed;
  }
}
