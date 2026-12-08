/**
 * Client-side orchestrator for the split "deep reading": memo first, then the sections with limited
 * concurrency. Sections are revealed in reading order (a section appears once all earlier ones are
 * done); whatever finished is always shown at the end, even if some sections failed.
 * Everything with side effects is injected, so the logic is testable without a browser.
 */
export interface DeepOutline { enabled: boolean; count: number; titles: string[] }
export interface SectionResult { title: string; content: string }
export interface DeepStore { memo?: string; sections: Record<number, SectionResult> }
export interface DeepProgress {
  total: number;
  done: number;
  failed: number[];
  running: boolean;
  titles: string[];
  stage?: "memo" | "sections";
  error?: string;
}
export interface DeepUpdate { analysis: Record<string, string>; keys: string[]; progress: DeepProgress; complete: boolean }

export class DeepApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export interface DeepRunnerDeps {
  fetchOutline: () => Promise<DeepOutline>;
  fetchMemo: () => Promise<string>;
  fetchSection: (index: number, memo: string) => Promise<SectionResult>;
  load: () => DeepStore;
  save: (store: DeepStore) => void;
  onUpdate: (update: DeepUpdate) => void;
  isCancelled: () => boolean;
  concurrency?: number;
  retries?: number;
  sleep?: (ms: number) => Promise<void>;
}

const FATAL = new Set([400, 401, 402, 403, 404]);

export async function runDeepReading(deps: DeepRunnerDeps): Promise<DeepUpdate | null> {
  const sleep = deps.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const concurrency = deps.concurrency ?? 1;
  const retries = deps.retries ?? 1;

  const outline = await deps.fetchOutline();
  if (!outline.enabled || outline.count < 1) {
    const unavailable: DeepUpdate = {
      analysis: {},
      keys: [],
      complete: false,
      progress: {
        total: 1,
        done: 0,
        failed: [0],
        running: false,
        titles: [],
        error: "deep reading unavailable",
      },
    };
    if (!deps.isCancelled()) deps.onUpdate(unavailable);
    return null;
  }
  const total = outline.count;
  const store = deps.load();
  store.sections = store.sections || {};
  const failed = new Set<number>();
  let fatalError: string | undefined;
  let stage: "memo" | "sections" = store.memo ? "sections" : "memo";

  const build = (running: boolean, final: boolean): DeepUpdate => {
    const analysis: Record<string, string> = {};
    const keys: string[] = [];
    for (let i = 0; i < total; i++) {
      const s = store.sections[i];
      if (!s) {
        if (final || failed.has(i)) continue;
        break;
      }
      analysis[s.title] = s.content;
      keys.push(s.title);
    }
    const done = Object.keys(store.sections).length;
    return {
      analysis, keys,
      complete: done >= total,
      progress: { total, done, failed: [...failed].sort((a, b) => a - b), running, titles: outline.titles, stage, error: fatalError },
    };
  };
  const publish = (running: boolean, final = false) => { if (!deps.isCancelled()) deps.onUpdate(build(running, final)); };

  publish(true);
  if (deps.isCancelled()) return null;

  const withRetry = async <T,>(task: () => Promise<T>, maxRetries = retries): Promise<T> => {
    let lastError: unknown;
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      if (deps.isCancelled()) throw new Error("cancelled");
      try { return await task(); } catch (e: any) {
        lastError = e;
        if (e instanceof DeepApiError && (FATAL.has(e.status) || e.status >= 500 || /timeout|timed out/i.test(e.message))) throw e;
        if (attempt < maxRetries) await sleep(1200 * (attempt + 1));
      }
    }
    throw lastError;
  };

  try {
    if (!store.memo) {
      store.memo = await withRetry(() => deps.fetchMemo(), Math.min(retries, 1));
      deps.save(store);
    }
    stage = "sections";
    publish(true);

    const memo = store.memo!;
    const queue: number[] = [];
    for (let i = 0; i < total; i++) if (!store.sections[i]) queue.push(i);

    let consecutiveFailures = 0;
    const worker = async () => {
      while (queue.length && !deps.isCancelled() && !fatalError) {
        const index = queue.shift()!;
        try {
          const result = await withRetry(() => deps.fetchSection(index, memo));
          consecutiveFailures = 0;
          store.sections[index] = result;
          deps.save(store);
          publish(true);
        } catch (e: any) {
          if (deps.isCancelled()) return;
          if (e instanceof DeepApiError && e.status === 400 && /memo/i.test(e.message)) {
            delete store.memo;
            deps.save(store);
          }
          if (e instanceof DeepApiError && FATAL.has(e.status)) {
            fatalError = e.message || String(e.status);
            failed.add(index);
            return;
          }
          failed.add(index);
          consecutiveFailures += 1;
          const doneCount = Object.keys(store.sections).length;
          if (doneCount === 0 || consecutiveFailures >= 2) {
            fatalError = e?.message ? String(e.message) : "section generation failed";
            return;
          }
          publish(true);
        }
      }
    };
    await Promise.all(Array.from({ length: Math.min(concurrency, queue.length) }, worker));
  } catch (e: any) {
    if (!deps.isCancelled()) {
      fatalError = e instanceof DeepApiError ? e.message || String(e.status) : "memo failed";
      for (let i = 0; i < total; i++) if (!store.sections[i]) failed.add(i);
    }
  }
  if (deps.isCancelled()) return null;
  // anything not done at this point failed (e.g. skipped after a fatal error)
  for (let i = 0; i < total; i++) if (!store.sections[i]) failed.add(i);
  const last = build(false, true);
  deps.onUpdate(last);
  return last;
}
