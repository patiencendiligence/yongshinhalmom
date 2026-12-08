import React, { useState, useEffect, useMemo } from "react";
import { useAuth } from "../lib/AuthContext";
import { getReportHash } from "../lib/hashUtils";
import { storageService, STORAGE_KEYS } from "../services/storageService";
import { getTodaysFortune, ReportResult, ReportSection } from "../services/geminiService";
import { getManseRyeok } from "../lib/manseRyeok";
import { Language } from "../lib/translations";

function stringifyContentLikeText(value: unknown): string {
  if (typeof value === "string") return value;
  if (value == null) return "";

  if (Array.isArray(value)) {
    return value
      .map(item => stringifyContentLikeText(item))
      .filter(Boolean)
      .join("\n");
  }

  if (typeof value === "object") {
    const obj = value as Record<string, any>;

    const priorityKeys = ["content", "text", "summary", "description", "message", "analysis", "answer", "fortune"];
    for (const key of priorityKeys) {
      const nested = obj[key];
      const nestedText = stringifyContentLikeText(nested);
      if (nestedText.trim()) {
        return nestedText;
      }
    }

    if (Array.isArray(obj.sections)) {
      return obj.sections
        .map((section: any) => {
          const title = section?.title ? `### ${section.title}` : "";
          const body = stringifyContentLikeText(section?.content ?? section?.text ?? section?.summary ?? section);
          return [title, body].filter(Boolean).join("\n\n");
        })
        .filter(Boolean)
        .join("\n\n");
    }

    const flattened = Object.entries(obj)
      .filter(([key]) => !["id", "title", "type", "status", "createdAt", "updatedAt", "userId", "language", "level", "zodiac", "luckInfo", "todaysFortune"].includes(key))
      .map(([key, entry]) => {
        const text = stringifyContentLikeText(entry);
        return text ? `- ${key}: ${text}` : "";
      })
      .filter(Boolean)
      .join("\n");

    if (flattened.trim()) return flattened;
    return "";
  }

  return String(value);
}

function parseLuckInfo(luckInfo: any): { color: string; item: string; food: string; location?: string } | null {
  if (!luckInfo) return null;
  if (typeof luckInfo === "object") {
    return {
      color: luckInfo.color || luckInfo.색상 || "",
      item: luckInfo.item || luckInfo.아이템 || "",
      food: luckInfo.food || luckInfo.음식 || "",
      location: luckInfo.location || luckInfo.장소 || "",
    };
  }
  
  if (typeof luckInfo === "string") {
    const result: any = { color: "", item: "", food: "", location: "" };
    const parts = luckInfo.split(/[,，]/);
    parts.forEach(part => {
      const match = part.match(/(색상|color|색)\s*[:：]\s*(.*)/i);
      if (match) result.color = match[2].trim();
      
      const itemMatch = part.match(/(아이템|item|물건)\s*[:：]\s*(.*)/i);
      if (itemMatch) result.item = itemMatch[2].trim();
      
      const foodMatch = part.match(/(음식|food|식사)\s*[:：]\s*(.*)/i);
      if (foodMatch) result.food = foodMatch[2].trim();
      
      const locMatch = part.match(/(장소|location|위치)\s*[:：]\s*(.*)/i);
      if (locMatch) result.location = locMatch[2].trim();
    });

    if (!result.color && !result.item && !result.food) {
      const subParts = luckInfo.split(/[,，·\n]/);
      subParts.forEach(sp => {
        const cleaned = sp.trim();
        if (cleaned.includes("색상") || cleaned.includes("색") || cleaned.toLowerCase().includes("color")) {
          result.color = cleaned.replace(/^(색상|색|color|[:：\s])+/i, "").trim();
        } else if (cleaned.includes("아이템") || cleaned.toLowerCase().includes("item")) {
          result.item = cleaned.replace(/^(아이템|item|[:：\s])+/i, "").trim();
        } else if (cleaned.includes("음식") || cleaned.toLowerCase().includes("food")) {
          result.food = cleaned.replace(/^(음식|food|[:：\s])+/i, "").trim();
        } else if (cleaned.includes("장소") || cleaned.toLowerCase().includes("location")) {
          result.location = cleaned.replace(/^(장소|location|[:：\s])+/i, "").trim();
        }
      });
    }

    return result;
  }
  
  return null;
}

interface UseReportResultProps {
  report: ReportResult;
  userData: any;
  lang: Language;
  onUpgrade?: () => void;
  onLogin?: () => Promise<void>;
  triggerPayment: (hash: string) => void;
  viewMode?: "today" | "full";
}

export function useReportResult({
  report,
  userData,
  lang,
  onUpgrade,
  onLogin,
  triggerPayment: propTriggerPayment,
  viewMode,
}: UseReportResultProps) {
  const { user, login, checkPaymentStatus, checkPaymentStatusDetailed } = useAuth();
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const reportHash = useMemo(() => getReportHash(userData), [userData]);
  const [isCurrentlyPaid, setIsCurrentlyPaid] = useState(() => storageService.isLocalPaid(reportHash));
  const [isCheckingPayment, setIsCheckingPayment] = useState(false);
  const [paymentFeedback, setPaymentFeedback] = useState<string | null>(null);
  const [isRefreshingDaily, setIsRefreshingDaily] = useState(false);
  const onUpgradeRef = React.useRef(onUpgrade);
  onUpgradeRef.current = onUpgrade;
  const upgradeTriggeredHashRef = React.useRef<string | null>(null);
  const triggerUpgradeOnce = React.useCallback(() => {
    if (report.level !== "simple" || !onUpgradeRef.current) return;
    if (upgradeTriggeredHashRef.current === reportHash) return;
    upgradeTriggeredHashRef.current = reportHash;
    onUpgradeRef.current();
  }, [report.level, reportHash]);

  const [dailySection, setDailySection] = useState<ReportSection | null>(() => {
    try {
      const kstNow = new Date(new Date().getTime() + 9 * 60 * 60 * 1000);
      const today = kstNow.toISOString().split('T')[0];
      const rawCache = localStorage.getItem("saju_daily_fortune_cache");
      if (rawCache) {
        const cached = JSON.parse(rawCache);
        if (cached && cached.response) {
          const cachedResponse = cached.response;
          const dateRegex = /\d{4}-\d{2}-\d{2}/;
          const contentMatch = cachedResponse.content ? cachedResponse.content.match(dateRegex) : null;
          const titleMatch = cachedResponse.title ? cachedResponse.title.match(dateRegex) : null;
          const dateInResponse = (contentMatch ? contentMatch[0] : null) || (titleMatch ? titleMatch[0] : null);
          const dateMatch = dateInResponse === today || (cachedResponse.content && cachedResponse.content.includes(today));

          if (dateMatch) {
            let contentStr = "";
            if (typeof cachedResponse.content === "string") {
              contentStr = cachedResponse.content;
            } else if (cachedResponse.content != null) {
              contentStr = stringifyContentLikeText(cachedResponse.content);
            } else if (typeof cachedResponse === "string") {
              contentStr = cachedResponse;
            } else if (typeof cachedResponse.todaysFortune?.content === "string") {
              contentStr = cachedResponse.todaysFortune.content;
            } else if (cachedResponse.todaysFortune != null) {
              contentStr = stringifyContentLikeText(cachedResponse.todaysFortune);
            } else {
              const keys = Object.keys(cachedResponse);
              const contentKey = keys.find(k => k.toLowerCase().includes("content") || k.toLowerCase().includes("fortune") || k.toLowerCase().includes("text"));
              if (contentKey && cachedResponse[contentKey] != null) {
                contentStr = stringifyContentLikeText(cachedResponse[contentKey]);
              } else {
                contentStr = stringifyContentLikeText(cachedResponse);
              }
            }

            const todayFormatted = `### ${today}`;
            if (contentStr && !contentStr.includes(today)) {
              contentStr = `${todayFormatted}\n\n${contentStr}`;
            }

            const titleStr = typeof cachedResponse.title === "string" ? cachedResponse.title : (lang === "ko" ? "오늘의 컨디션 가이드" : "Today's Condition Guide");

            return {
              title: titleStr,
              content: contentStr
            };
          }
        }
      }
    } catch (e) {
      console.warn("Failed to pre-load daily section from cache:", e);
    }
    return null;
  });

  const [dailyLuckInfo, setDailyLuckInfo] = useState<{ color: string; item: string; food: string; location?: string } | null>(() => {
    try {
      const kstNow = new Date(new Date().getTime() + 9 * 60 * 60 * 1000);
      const today = kstNow.toISOString().split('T')[0];
      const rawCache = localStorage.getItem("saju_daily_fortune_cache");
      if (rawCache) {
        const cached = JSON.parse(rawCache);
        if (cached && cached.response && cached.response.luckInfo) {
          const cachedResponse = cached.response;
          const dateRegex = /\d{4}-\d{2}-\d{2}/;
          const contentMatch = cachedResponse.content ? cachedResponse.content.match(dateRegex) : null;
          const titleMatch = cachedResponse.title ? cachedResponse.title.match(dateRegex) : null;
          const dateInResponse = (contentMatch ? contentMatch[0] : null) || (titleMatch ? titleMatch[0] : null);
          const dateMatch = dateInResponse === today || (cachedResponse.content && cachedResponse.content.includes(today));

          if (dateMatch) {
            return parseLuckInfo(cachedResponse.luckInfo);
          }
        }
      }
    } catch (e) {
      console.warn("Failed to pre-load daily luckInfo from cache:", e);
    }
    return null;
  });

  // Daily Refresh Effect if date is different in KST or when explicitly requested in "today" mode
  useEffect(() => {
    const kstNow = new Date(new Date().getTime() + 9 * 60 * 60 * 1000);
    const today = kstNow.toISOString().split('T')[0];
    const originalDailySection = report.todaysFortune || (report.sections && report.sections[2]);

    let shouldFetch = false;

    // Trigger 1: In "today" mode, but dailySection is missing or doesn't have today's date
    if (viewMode === "today" && (!dailySection || !dailySection.content.includes(today))) {
      shouldFetch = true;
    }
    // Trigger 2: If we have an original daily section on report load, but it is stale
    else if (originalDailySection && typeof originalDailySection.content === "string") {
      const firstLine = originalDailySection.content.split('\n')[0];
      if (firstLine && !firstLine.includes(today) && !dailySection) {
        shouldFetch = true;
      }
    }

    if (shouldFetch && !isRefreshingDaily) {
      console.log("[useReportResult] Today's fortune is needed or stale. Fetching fresh daily fortune...");
      
      const refreshDaily = async () => {
        setIsRefreshingDaily(true);
        try {
          const fresh = await getTodaysFortune(userData, lang);
          console.log("[useReportResult] Fresh daily fortune received:", fresh);

          if (!fresh) {
            throw new Error("Received empty response from daily fortune API");
          }

          let contentStr = "";
          if (typeof fresh.content === "string") {
            contentStr = fresh.content;
          } else if ((fresh as any).content != null) {
            contentStr = stringifyContentLikeText((fresh as any).content);
          } else if (typeof fresh === "string") {
            contentStr = fresh;
          } else if (typeof (fresh as any).todaysFortune?.content === "string") {
            contentStr = (fresh as any).todaysFortune.content;
          } else if ((fresh as any).todaysFortune != null) {
            contentStr = stringifyContentLikeText((fresh as any).todaysFortune);
          } else {
            const keys = Object.keys(fresh);
            const contentKey = keys.find(k => k.toLowerCase().includes("content") || k.toLowerCase().includes("fortune") || k.toLowerCase().includes("text"));
            if (contentKey && (fresh as any)[contentKey] != null) {
              contentStr = stringifyContentLikeText((fresh as any)[contentKey]);
            } else {
              contentStr = stringifyContentLikeText(fresh);
            }
          }

          const todayFormatted = `### ${today}`;
          if (contentStr && !contentStr.includes(today)) {
            contentStr = `${todayFormatted}\n\n${contentStr}`;
          }

          const titleStr = typeof fresh.title === "string" ? fresh.title : (lang === "ko" ? "오늘의 컨디션 가이드" : "Today's Condition Guide");

          setDailySection({
            title: titleStr,
            content: contentStr
          });

          if (fresh.luckInfo) {
            setDailyLuckInfo(parseLuckInfo(fresh.luckInfo));
          }
        } catch (error) {
          console.error("[useReportResult] Failed to refresh daily fortune section:", error);
        } finally {
          setIsRefreshingDaily(false);
        }
      };
      
      refreshDaily();
    }
  }, [report.sections, report.todaysFortune, userData, lang, viewMode, dailySection, isRefreshingDaily]);

  // Keep local paid state synced when reportHash changes
  useEffect(() => {
    upgradeTriggeredHashRef.current = null;
    setIsCurrentlyPaid(storageService.isLocalPaid(reportHash));
    setIsCheckingPayment(false);
    setPaymentFeedback(null);
  }, [reportHash]);

  // Sync checking status with payment state
  useEffect(() => {
    if (isCurrentlyPaid) {
      setIsCheckingPayment(false);
      setPaymentFeedback(null);
    }
  }, [isCurrentlyPaid]);

  // Single non-blocking check on mount/user load + instant focus/storage sync when returning from payment tab
  useEffect(() => {
    if (viewMode === "today") return;
    if (isCurrentlyPaid && report.level === "detailed") return;

    let isMounted = true;

    const verifyOnce = async () => {
      if (!isMounted) return;
      if (reportHash && storageService.isLocalPaid(reportHash)) {
        setIsCurrentlyPaid(true);
        setIsCheckingPayment(false);
        setPaymentFeedback(null);
        triggerUpgradeOnce();
        return;
      }
      if (!user) return;
      try {
        const paid = await checkPaymentStatus(reportHash);
        if (paid && isMounted) {
          setIsCurrentlyPaid(true);
          setIsCheckingPayment(false);
          setPaymentFeedback(null);
          storageService.setPaidHash(reportHash);
          triggerUpgradeOnce();
        }
      } catch (error) {
        console.error("[useReportResult] Payment check failed:", error);
      }
    };

    verifyOnce();

    const onWindowFocus = () => {
      verifyOnce();
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        verifyOnce();
      }
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEYS.PAID_HASHES && reportHash && storageService.isLocalPaid(reportHash)) {
        verifyOnce();
      }
    };

    window.addEventListener("focus", onWindowFocus);
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("storage", onStorage);

    return () => {
      isMounted = false;
      window.removeEventListener("focus", onWindowFocus);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("storage", onStorage);
    };
  }, [user, reportHash, isCurrentlyPaid, report.level, checkPaymentStatus, triggerUpgradeOnce, viewMode]);

  // Active polling ONLY while waiting on a triggered payment check
  useEffect(() => {
    if (viewMode === "today") return;
    if (!isCheckingPayment || !user || isCurrentlyPaid) return;

    let isMounted = true;
    let timerId: ReturnType<typeof setTimeout>;
    let pollCount = 0;
    const maxPolls = 20; // ~60 seconds after clicking Pay

    const pollStatus = async () => {
      if (!isMounted) return;
      try {
        const paid = await checkPaymentStatus(reportHash);
        if (paid && isMounted) {
          setIsCurrentlyPaid(true);
          setIsCheckingPayment(false);
          setPaymentFeedback(null);
          storageService.setPaidHash(reportHash);
          triggerUpgradeOnce();
          return;
        }
      } catch (error) {
        console.error("[useReportResult] Payment poll failed:", error);
      }

      pollCount++;
      if (isMounted && pollCount < maxPolls) {
        timerId = setTimeout(pollStatus, 3000);
      } else if (isMounted) {
        setIsCheckingPayment(false);
        setPaymentFeedback(
          lang === "ko"
            ? "아직 결제가 확인되지 않았습니다. 결제를 마쳤다면 아래 '결제 확인 다시 시도'를 눌러주세요."
            : "Payment is not confirmed yet. If you completed checkout, click 'Check Payment Again' below."
        );
      }
    };

    timerId = setTimeout(pollStatus, 3000);
    return () => {
      isMounted = false;
      clearTimeout(timerId);
    };
  }, [isCheckingPayment, user, isCurrentlyPaid, reportHash, report.level, checkPaymentStatus, triggerUpgradeOnce, viewMode, lang]);

  const isAdmin = user?.email === 'patiencendiligence@gmail.com' || user?.email === 'test@example.com';
  const isPremiumUser = isCurrentlyPaid || isAdmin;
  const displayDetailed = isPremiumUser && report.level === 'detailed';
  const manseRyeok = useMemo(() => {
    if (!userData?.birthDate) return { full: "" };
    return getManseRyeok(userData.birthDate, userData.birthTime || "12:00", userData.isLunar);
  }, [userData?.birthDate, userData?.birthTime, userData?.isLunar]);
  const safeManseRyeok = manseRyeok || { full: "" };

  const swappedReport = useMemo(() => {
    return report || ({ sections: [], todaysFortune: undefined } as any);
  }, [report]);

  // Generate sections list with swapped / re-formatted chapters
  const displaySections = useMemo(() => {
    let sections = (swappedReport && Array.isArray(swappedReport.sections)) ? [...swappedReport.sections] : [];
    
    // Check if the report contains top-level title and content from premium prompt
    if (swappedReport && swappedReport.title && swappedReport.content) {
      const alreadyExists = sections.some(s => s.title === swappedReport.title);
      if (!alreadyExists) {
        sections.push({
          title: swappedReport.title,
          content: swappedReport.content
        });
      }
    }

    // Append and format Deep Saju Analysis premium sectors
    let deepData = swappedReport['analysis'] || swappedReport['심층 사주 분석'] || swappedReport['Deep Saju Analysis'];
    
    // If no explicit wrapper key is found, fall back to checking top-level keys
    if (!deepData && swappedReport && typeof swappedReport === 'object') {
      const knownKeys = ['summary', 'sections', 'luckInfo', 'todaysFortune', 'zodiac', 'title', 'content', 'id', 'level', 'language', 'createdAt', 'userId', 'paymentStatus', 'deepPending', 'deepKey', 'deepKeys', 'deepProgress', 'deepCtx'];
      const hasPremiumKeys = Object.keys(swappedReport).some(k => !knownKeys.includes(k) && typeof swappedReport[k] === 'object');
      if (hasPremiumKeys) {
        deepData = swappedReport;
      }
    }

    if (deepData && typeof deepData === 'object') {
      const knownKeys = ['summary', 'sections', 'luckInfo', 'todaysFortune', 'zodiac', 'title', 'content', 'id', 'level', 'language', 'createdAt', 'userId', 'paymentStatus', 'deepPending', 'deepKey', 'deepKeys', 'deepProgress', 'deepCtx'];
      Object.entries(deepData).forEach(([key, val]) => {
        if (deepData === swappedReport && knownKeys.includes(key)) {
          return; // Skip standard root keys
        }
        let formattedContent = "";
        if (typeof val === 'string') {
          formattedContent = val;
        } else if (Array.isArray(val)) {
          formattedContent = val.map(item => `- ${item}`).join('\n');
        } else if (val && typeof val === 'object') {
          formattedContent = Object.entries(val)
            .map(([subKey, subVal]) => `- **${subKey}**: ${subVal}`)
            .join('\n');
        } else {
          formattedContent = String(val);
        }
        
        const alreadyExists = sections.some(s => s.title === key);
        if (!alreadyExists) {
          sections.push({
            title: key,
            content: formattedContent,
            ...(Array.isArray(swappedReport.deepKeys) && swappedReport.deepKeys.includes(key) ? { deep: true } : {})
          });
        }
      });
    }
    
    // Create the Daily Section (Today's Fortune)
    const dailySec: ReportSection = dailySection || swappedReport.todaysFortune || {
      title: lang === "ko" ? "오늘의 컨디션 가이드" : "Today's Condition Guide",
      content: ""
    };

    const combined = [dailySec, ...sections];

    // Under simple mode, show lock box and only first 3 components (Today's Fortune + overall fate and yearly forecast)
    return displayDetailed ? combined : combined.slice(0, 7);
  }, [swappedReport, dailySection, lang, displayDetailed]);

  const handlePayment = () => {
    if (!user) {
      if (onLogin) {
        onLogin();
      } else {
        login();
      }
      return;
    }
    
    setPaymentFeedback(null);
    setIsCheckingPayment(true);
    propTriggerPayment(reportHash);
  };

  const handleManualCheck = async () => {
    if (!user) {
      setPaymentFeedback(
        lang === "ko"
          ? "결제 확인을 위해 먼저 로그인해 주세요."
          : "Please sign in first to verify your payment."
      );
      if (onLogin) {
        await onLogin();
      } else {
        await login();
      }
      return;
    }

    setPaymentFeedback(null);
    setIsCheckingPayment(true);
    try {
      const res = await checkPaymentStatusDetailed(reportHash);
      if (res.isPaid) {
        setIsCurrentlyPaid(true);
        setIsCheckingPayment(false);
        setPaymentFeedback(null);
        storageService.setPaidHash(reportHash);
        triggerUpgradeOnce();
      } else {
        console.log("Payment status still not verified...", res.error);
        setIsCheckingPayment(false);
        const isConfigOrNetworkErr =
          res.error &&
          !["payment required", "SESSION_MISSING"].includes(res.error);
        setPaymentFeedback(
          isConfigOrNetworkErr
            ? (lang === "ko"
                ? "결제 서버 확인 중 일시적인 오류가 발생했습니다. 잠시 후 다시 시도해 주세요."
                : "Temporary error while verifying payment status. Please try again shortly.")
            : (lang === "ko"
                ? "아직 결제 완료 내역이 반영되지 않았습니다. 결제 직후라면 몇 초 후 다시 눌러 주세요."
                : "Payment has not been reflected yet. If you just paid, wait a few seconds and try again.")
        );
      }
    } catch (e) {
      console.error("[useReportResult] Manual verification error:", e);
      setIsCheckingPayment(false);
      setPaymentFeedback(
        lang === "ko"
          ? "결제 확인 요청에 실패했습니다. 네트워크 상태를 확인 후 다시 시도해 주세요."
          : "Payment verification request failed. Please check your connection and try again."
      );
    }
  };

  return {
    user,
    isPaymentModalOpen,
    setIsPaymentModalOpen,
    isCurrentlyPaid,
    setIsCurrentlyPaid,
    isCheckingPayment,
    paymentFeedback,
    isRefreshingDaily,
    isPremiumUser,
    displayDetailed,
    safeManseRyeok,
    manseRyeok,
    displaySections,
    reportHash,
    handlePayment,
    handleManualCheck,
    swappedReport,
    dailySection,
    dailyLuckInfo
  };
}
