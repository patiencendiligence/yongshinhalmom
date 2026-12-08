import React, { useEffect, useState } from "react";
import type { DeepProgress } from "../lib/deepRunner";

interface Props {
  progress: DeepProgress;
  lang: "ko" | "en" | string;
  onRetry?: () => void;
}

/** Shown under the report while the paid deep sections are being written one by one. */
export default function DeepProgressCard({ progress, lang, onRetry }: Props) {
  const ko = lang !== "en";
  const total = Math.max(1, progress.total);
  const pct = Math.min(100, Math.round((progress.done / total) * 100));
  const stopped = !progress.running && (progress.failed.length > 0 || !!progress.error);
  const authTimeoutIssue = !!progress.error && /authentication.*timed out|auth.*timeout/i.test(progress.error);
  const paymentIssue = !authTimeoutIssue && !!progress.error && /payment|login|session/i.test(progress.error);
  const timeoutIssue = !authTimeoutIssue && !!progress.error && /timeout|504|timed out/i.test(progress.error);
  const next = progress.titles[Math.min(progress.done, progress.titles.length - 1)];

  const [elapsedSec, setElapsedSec] = useState(0);
  useEffect(() => {
    setElapsedSec(0);
    if (!progress.running) return;
    const id = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [progress.running, progress.done, progress.stage]);

  // safety net: if a single step has been silent for 2 minutes, let the user restart it
  const stalled = progress.running && elapsedSec >= 120;

  const title = stopped
    ? paymentIssue
      ? ko ? "결제 확인이 안 돼서 더 풀지 못했네. 로그인과 결제 상태를 확인해 보게." : "I couldn't confirm your payment, so I can't continue. Check your login and payment."
      : authTimeoutIssue
        ? ko ? "로그인 세션을 확인하는 데 시간이 오래 걸려 잠시 멈췄네. 다시 눌러 이어서 풀어보게." : "Checking your login session took too long and paused. Tap below to continue."
        : timeoutIssue
          ? ko ? "글을 쓰는 데 시간이 너무 오래 걸려 잠시 멈췄네. 다시 눌러 이어서 풀어보게." : "Writing took too long and paused. Tap below to continue."
          : ko ? "심층 풀이를 불러오는 중에 멈췄네. 다시 풀어보게." : "A few pages didn't come through. Try again."
    : ko ? "할멈이 심층 풀이를 한 장씩 써 내려가는 중이라네…" : "Grandma is writing your deep reading, page by page…";

  const subStatus = !stopped
    ? progress.done === 0 && progress.stage !== "sections"
      ? (ko ? "사주 전체 맥락을 먼저 정리하고 있네…" : "Preparing your overall reading outline…")
      : next
        ? `${ko ? "다음 장" : "Next"}: ${next}`
        : ""
    : "";

  return (
    <div
      className="col-span-12 border-t border-ink-black/10 dark:border-white/10 bg-white/60 dark:bg-white/5 p-8 hide-in-pdf"
      role="status"
      aria-live="polite"
    >
      <div className="font-sans font-black text-lg text-ink-black dark:text-white mb-3">{title}</div>
      <div
        className="h-2 w-full bg-ink-black/10 dark:bg-white/10 overflow-hidden"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={progress.done}
      >
        <div className="h-full bg-mythic-red transition-all duration-700" style={{ width: `${pct}%` }} />
      </div>
      <div className="mt-3 text-sm font-sans text-ink-black/60 dark:text-white/60">
        {progress.done} / {progress.total}
        {ko ? "장" : " pages"}
        {subStatus ? ` · ${subStatus}` : ""}
        {!stopped && elapsedSec > 0 ? ` (${elapsedSec}${ko ? "초" : "s"})` : ""}
      </div>
      {stalled && (
        <div className="mt-2 text-xs font-sans text-ink-black/45 dark:text-white/45">
          {ko ? "응답이 너무 오래 걸리고 있네. 아래 버튼으로 다시 시도해 보게." : "This is taking too long. Use the button below to try again."}
        </div>
      )}
      {stopped && progress.error && !paymentIssue && (
        <div className="mt-2 text-xs font-sans text-ink-black/45 dark:text-white/45 break-words">
          {progress.error}
        </div>
      )}
      {(stopped || stalled) && onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 px-6 py-3 bg-ink-black text-white dark:bg-white dark:text-ink-black font-sans font-bold text-sm cursor-pointer"
        >
          {paymentIssue
            ? (ko ? "결제·로그인 다시 확인하기" : "Verify & try again")
            : (ko ? "다시 풀어보기" : "Try again")}
        </button>
      )}
    </div>
  );
}
