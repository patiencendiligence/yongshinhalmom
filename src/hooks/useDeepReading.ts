import { useCallback, useEffect, useRef, useState } from "react";
import { ReportResult, getUserPillars } from "../services/geminiService";
import { runDeepReading } from "../lib/deepRunner";
import {
  fetchOrCreateDeepMemo, fetchDeepOutline, fetchDeepSection, loadDeepStore, saveDeepStore, clearDeepStore, clearDeepMemoRequest,
} from "../services/deepReadingService";
import { storageService } from "../services/storageService";
import { Language } from "../lib/translations";

interface Options {
  report: ReportResult | null;
  setReport: React.Dispatch<React.SetStateAction<ReportResult | null>>;
  /** Only a fallback for reports created before `deepCtx` existed. */
  userData?: any;
  lang: Language;
}

/** Writes the paid deep sections into `report.analysis` one by one, in the background. */
export function useDeepReading({ report, setReport, userData, lang }: Options) {
  const reportRef = useRef(report);
  reportRef.current = report;
  const runRef = useRef<{ key: string; cancelled: boolean } | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const current = reportRef.current;
    if (!current || !current.deepPending || current.level !== "detailed" || !current.deepKey) return;
    if (runRef.current && runRef.current.key === current.deepKey && !runRef.current.cancelled) return;
    // Everything comes from the report itself (deepCtx), so the writer also starts when the report was
    // built from data passed in directly (login/payment return, saved profile...) and `userData` is empty.
    const ctx = current.deepCtx ?? (userData
      ? {
          pillars: getUserPillars(userData),
          inputHash: JSON.stringify({ birthDate: userData.birthDate, birthTime: userData.birthTime, isLunar: userData.isLunar, gender: userData.gender }),
          year: userData.targetYear || new Date().getFullYear(),
        }
      : null);
    const pillars = ctx?.pillars;
    if (!ctx || !pillars) {
      // never leave the progress card spinning when the writer cannot start
      const key = current.deepKey;
      setReport((prev) =>
        prev && prev.deepKey === key && prev.deepProgress
          ? { ...prev, deepProgress: { ...prev.deepProgress, running: false, error: "missing deep context" } }
          : prev
      );
      return;
    }

    const run = { key: current.deepKey, cancelled: false };
    runRef.current = run;
    void runDeepReading({
      fetchOutline: () => current.deepProgress?.total && current.deepProgress.titles.length
        ? Promise.resolve({
            enabled: true,
            count: current.deepProgress.total,
            titles: current.deepProgress.titles,
          })
        : fetchDeepOutline(lang),
      fetchMemo: () => fetchOrCreateDeepMemo(run.key, pillars, lang),
      fetchSection: (index, memo) => fetchDeepSection(pillars, lang, index, memo),
      load: () => loadDeepStore(run.key),
      save: (store) => saveDeepStore(run.key, store),
      isCancelled: () => run.cancelled,
      onUpdate: (update) => {
        setReport((prev) =>
          prev && prev.deepKey === run.key
            ? { ...prev, analysis: update.analysis, deepKeys: update.keys, deepPending: !update.complete, deepProgress: update.complete ? undefined : update.progress }
            : prev
        );
        if (update.complete && reportRef.current) {
          const finalReport: ReportResult = {
            ...reportRef.current, level: "detailed", pendingPayment: false,
            analysis: update.analysis, deepKeys: update.keys, deepPending: false, deepProgress: undefined,
          };
          try {
            storageService.setReportCache({
              inputHash: ctx.inputHash,
              year: ctx.year,
              level: "detailed",
              date: new Date().toISOString().split("T")[0],
              result: finalReport,
            });
          } catch (e) {
            console.warn("[Deep] Failed to cache the finished reading:", e);
          }
          clearDeepStore(run.key);
        }
      },
    }).catch((e: any) => {
      console.warn("[Deep] Reading stopped:", e);
      if (run.cancelled) return;
      const errMsg = e?.message ? String(e.message) : "deep reading failed";
      setReport((prev) =>
        prev && prev.deepKey === run.key && prev.deepProgress
          ? {
              ...prev,
              deepProgress: {
                ...prev.deepProgress,
                running: false,
                error: prev.deepProgress.error || errMsg,
              },
            }
          : prev
      );
    });
  }, [report?.deepKey, report?.deepPending, tick, userData, lang, setReport]);

  // stop when the report is cleared or replaced
  useEffect(() => {
    const run = runRef.current;
    if (run && (!report || report.deepKey !== run.key)) {
      run.cancelled = true;
      runRef.current = null;
    }
  }, [report]);

  const retry = useCallback(() => {
    const key = reportRef.current?.deepKey;
    if (key) clearDeepMemoRequest(key);
    if (runRef.current) {
      runRef.current.cancelled = true;
      runRef.current = null;
    }
    setReport((prev) => (prev && prev.deepProgress ? { ...prev, deepProgress: { ...prev.deepProgress, running: true, failed: [], error: undefined } } : prev));
    setTick((n) => n + 1);
  }, [setReport]);

  return { retry };
}
