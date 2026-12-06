import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { AppState } from "../components/MainApp";
import { ReportResult, getReport } from "../services/geminiService";
import { useDeepReading } from "./useDeepReading";
import { prepareDeepReport } from "../services/deepReadingService";
import { getReportHash } from "../lib/hashUtils";
import { storageService } from "../services/storageService";
import { Language, translations } from "../lib/translations";

export function useReportFlow(
  lang: Language, 
  user: any, 
  profile: any,
  login: () => Promise<void>, 
  markAsPaid: (hash?: string, checkoutId?: string) => void,
  checkPaymentStatus: (hash: string) => Promise<boolean>
) {
  const [state, setState] = useState<AppState>("LANDING");
  const [userData, setUserData] = useState<any>(null);
  const [report, setReport] = useState<ReportResult | null>(null);
  const [isUpgradingDetail, setIsUpgradingDetail] = useState(false);
  const [preFilledData, setPreFilledData] = useState<any>(null);
  const [flowError, setFlowError] = useState<string | null>(null);
  const navigate = useNavigate();

  const clearFlowError = useCallback(() => setFlowError(null), []);
  const deep = useDeepReading({ report, setReport, userData, lang });

  // Restore state after redirect or reload
  useEffect(() => {
    const hash = window.location.hash || "";
    const isAuthHash = hash.includes("access_token") || hash.includes("refresh_token");
    // Only restore if we are at home path (or OAuth callback hash) and have zero data
    if ((hash.length <= 2 || isAuthHash) && !userData && !report) {
      const parsed = storageService.getPendingState();
      if (parsed) {
        try {
          const { state: s, userData: ud, report: r, pendingAction } = parsed;
          
          if (ud) setUserData(ud);
          if (r) setReport(r);
          
          // Clear session right after extraction to prevent loops
          storageService.clearPendingState();

          if (s === "RESULT" && r) {
            setState("RESULT");
          } else if (pendingAction === 'detailed' && ud && user) {
            handleChoice('detailed', ud);
          } else {
            // Default to landing if we don't have a clear high-level state to resume
            setState("LANDING");
          }
        } catch (e) {
          console.error("Failed to restore state", e);
          storageService.clearPendingState();
        }
      }
    }
  }, [user, userData, report]);

  // Handle success redirect context (survives async auth loading)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const rawLocation = window.location.hash + window.location.search;
    const isSuccessRedirect =
      window.location.pathname.startsWith("/success") ||
      window.location.hash.includes("success") ||
      window.location.search.includes("success");

    if (isSuccessRedirect) {
      const hashMatch = rawLocation.match(/report_hash=([^&#]+)/);
      const urlHash = hashMatch ? decodeURIComponent(hashMatch[1]) : null;
      const saleMatch = rawLocation.match(/(?:sale_id|order_id)=([^&#]+)/);
      const rawSaleId = saleMatch ? decodeURIComponent(saleMatch[1]) : "";
      const checkoutId = rawSaleId && !rawSaleId.includes("[[") ? rawSaleId : undefined;
      const savedHash = urlHash || storageService.getPendingPayHash() || (userData ? getReportHash(userData) : null);

      console.log("[Flow] Success redirect detected. Target hash:", savedHash, "User:", user?.id);

      if (savedHash) {
        storageService.setPaidHash(savedHash);
        try {
          localStorage.setItem(
            "yongshin_pending_confirmed_pay",
            JSON.stringify({ hash: savedHash, checkoutId })
          );
        } catch { /* ignore */ }
      }

      if (window.location.hash.includes("success")) {
        const cleanUrl = window.location.href.split("#")[0];
        window.history.replaceState({}, document.title, cleanUrl);
      }
    }

    if (user) {
      try {
        const confirmedRaw = localStorage.getItem("yongshin_pending_confirmed_pay");
        if (confirmedRaw) {
          const confirmed = JSON.parse(confirmedRaw);
          if (confirmed?.hash) {
            storageService.setPaidHash(confirmed.hash);
            markAsPaid(confirmed.hash, confirmed.checkoutId);
          }
          localStorage.removeItem("yongshin_pending_confirmed_pay");
          storageService.clearPendingPayHash();
        }
      } catch {
        localStorage.removeItem("yongshin_pending_confirmed_pay");
      }
    }
  }, [user, userData, markAsPaid]);

  const loginAndPersist = useCallback(async (action?: string) => {
    storageService.setPendingState({
      state,
      userData,
      report,
      pendingAction: action
    });
    await login();
  }, [state, userData, report, login]);

  const handleChoice = async (level: 'simple' | 'detailed', overridenData?: any) => {
    setFlowError(null);
    let activeData = overridenData || userData;
    
    // Attempt session recovery if direct data is missing
    if (!activeData) {
      const saved = sessionStorage.getItem("yongshin_pending_state");
      if (saved) {
        try { activeData = JSON.parse(saved).userData; } catch(e){}
      }
    }

    if (level === 'detailed' && !user) {
      await loginAndPersist('detailed');
      return;
    }

    if (!activeData) {
      console.warn("handleChoice aborted: No userData available.");
      return;
    }

    // IMMEDIATELY set loading to provide visual feedback
    if (level === 'detailed' && report && report.level === 'simple') {
      setIsUpgradingDetail(true);
    } else {
      setState("LOADING");
    }
    console.log(`[Flow] Starting analysis (${level})...`);

    // Check payment status for detailed analysis
    let actualLevel = level;
    let pendingPayment = false;
    
    try {
      const isAdmin = user?.email === 'patiencendiligence@gmail.com' || user?.email === 'test@example.com';
      const reportHash = getReportHash(activeData);
      
      if (level === 'detailed') {
        console.log("[Flow] [Detailed] Checking payment status...");
        try {
          console.log("[Flow] [Detailed] Report Hash:", reportHash);
          const isPaidForHash = await Promise.race([
            checkPaymentStatus(reportHash).then(res => { console.log("[Flow] [Detailed] DB Check Success:", res); return res; }),
            new Promise<boolean>((_, reject) => setTimeout(() => {
              console.log("[Flow] [Detailed] DB Check Timeout triggered");
              reject(new Error("PAYMENT_CHECK_TIMEOUT"));
            }, 5000))
          ]);
          const isPaid = isAdmin || isPaidForHash;
          console.log("[Flow] [Detailed] IsPaid result:", isPaid);
          
          if (!isPaid) {
            console.log("[Flow] [Detailed] Not paid. Downgrading.");
            actualLevel = 'simple';
            pendingPayment = true;
          }
        } catch (payError) {
          console.error("[Flow] [Detailed] Error checking payment:", payError);
          actualLevel = 'simple';
          pendingPayment = true;
        }
      } else {
        console.log("[Flow] [Simple] Checking if already paid (non-blocking)...");
        // For simple mode, we don't await the payment check if we don't want to block the AI result.
        // But we want to know if we can upgrade. We'll use a very short timeout.
        checkPaymentStatus(reportHash)
          .then(isPaid => {
            if (isPaid || isAdmin) {
              console.log("[Flow] [Simple] Already paid detected background. Will show as detailed.");
              // Note: If the user is already in the result screen, we might not want to swap levels mid-view
              // but handleChoice handles this by setting actualLevel.
            }
          })
          .catch(e => console.warn("[Flow] [Simple] Background check fail:", e));
          
        // For simple mode, we just proceed.
        actualLevel = 'simple';
      }

      const year = activeData.targetYear || new Date().getFullYear();
      console.log(`[Flow] Final level: ${actualLevel}. Looking for cache...`);
      const cached = storageService.findCachedReport(activeData, year, actualLevel);
      
      let result;
      if (cached) {
        console.log("[Flow] Cache found.");
        result = cached;
      } else {
        console.log("[Flow] No cache. Fetching from server...");
        // Paid reading: show the standard report now and write the deep sections afterwards (see useDeepReading).
        let deepBase: ReportResult | null = null;
        if (actualLevel === 'detailed' && !(activeData.customQuestion && activeData.customQuestion.trim())) {
          try {
            deepBase = await prepareDeepReport(
              activeData,
              lang,
              state === "RESULT" ? report : null,
              storageService.findCachedReport(activeData, year, 'simple')
            );
          } catch (e) {
            console.warn("[Flow] Deep reading unavailable, using the standard flow:", e);
          }
        }
        result = deepBase || await getReport(activeData, lang, actualLevel);
        
        // Safety wrap for caching
        try {
          if (deepBase) {
            // cached once every deep section has been written (see useDeepReading)
          } else if (!activeData.customQuestion || !activeData.customQuestion.trim()) {
            storageService.setReportCache({
              inputHash: JSON.stringify({
                birthDate: activeData.birthDate,
                birthTime: activeData.birthTime,
                isLunar: activeData.isLunar,
                gender: activeData.gender
              }),
              year: year,
              level: actualLevel,
              date: new Date().toISOString().split('T')[0],
              result: result
            });
          } else {
            // Save today's custom question and result under daily calendar limit
            const d = new Date();
            const yearStr = d.getFullYear();
            const monthStr = String(d.getMonth() + 1).padStart(2, "0");
            const dayStr = String(d.getDate()).padStart(2, "0");
            const todayStr = `${yearStr}-${monthStr}-${dayStr}`;

            localStorage.setItem("yongshin_last_question_asked_date", todayStr);
            localStorage.setItem("yongshin_today_custom_question", JSON.stringify({
              date: todayStr,
              question: activeData.customQuestion,
              userData: activeData,
              result: result
            }));
          }
        } catch (e) {
          console.warn("[Flow] Failed to set cache:", e);
        }
      }

      console.log("[Flow] Success. Transitioning to RESULT.");
      if (level === 'detailed' && report && report.level === 'simple') {
        // Respect User requirement: Show the complete detailed results generated under the premium prompt
        setReport({
          ...result,
          level: 'detailed',
          pendingPayment: false
        });
      } else {
        setReport({ ...result, level: actualLevel, pendingPayment });
      }
      setState("RESULT");
    } catch (error: any) {
      console.error("[Flow] Report generation error:", error);
      
      // CRITICAL: Ensure we get out of LOADING state even on error
      if (level === 'detailed' && report && report.level === 'simple') {
        // Stay on result, just reset detailed loader
      } else {
        setState("INPUT");
      }
      
      const isQuota = error?.status === 429 || error?.message?.includes("429");
      const isTimeout = error?.message?.includes("시간") || error?.message?.includes("timeout");
      
      let msg = translations[lang].errorMessage;
      if (isQuota) msg = (translations[lang] as any).quotaExceeded;
      if (isTimeout) msg = error.message;

      setFlowError(msg);
    } finally {
      setIsUpgradingDetail(false);
    }
  };

  const handleReset = () => {
    setFlowError(null);
    setReport(null);
    setUserData(null);
    setPreFilledData(null);
    setState("LANDING");
  };

  const handleStart = () => {
    setPreFilledData(null);
    setState("INPUT");
  };

  const handleSelectProfile = (profile: any) => {
    setUserData(profile);
    handleChoice('simple', profile);
  };

  const handleBack = () => {
    navigate("/");
  };

  const handlePurchase = () => {
    if (report) {
      setState("RESULT");
    } else {
      setState("LANDING");
    }
    navigate("/");
  };

  const triggerPayment = useCallback((reportHash: string) => {
    if (!user) return;
    
    // Save current state snapshot for total recovery
    const stateSnapshot = {
      state,
      userData,
      report,
      pendingAction: 'detailed',
      reportHash
    };
    storageService.setPendingState(stateSnapshot);
    storageService.setPendingPayHash(reportHash);
    
    // Gumroad Payment Link
    const gumroadUrl = "https://yshm.gumroad.com/l/jueghh";

    // Append user context
    const checkoutUrl = new URL(gumroadUrl);
    if (user?.email) checkoutUrl.searchParams.set("email", user.email);
    
    // Use report_hash and user_id in multiple ways to ensure Gumroad captures them
    checkoutUrl.searchParams.set("report_hash", reportHash);
    checkoutUrl.searchParams.set("user_id", user.id);
    
    // Standard Gumroad custom fields notation
    checkoutUrl.searchParams.set("custom_fields[report_hash]", reportHash);
    checkoutUrl.searchParams.set("custom_fields[user_id]", user.id);
    
    // Also use url_params notation
    checkoutUrl.searchParams.set("url_params[report_hash]", reportHash);
    checkoutUrl.searchParams.set("url_params[user_id]", user.id);
    
    // Use current URL path (e.g., pricing.html) instead of just origin
    const currentBase = window.location.href.split('#')[0];
    const successUrl = `${currentBase}#/success?report_hash=${encodeURIComponent(reportHash)}&sale_id=[[sale_id]]&order_id=[[order_id]]`;
    checkoutUrl.searchParams.set("redirect_url", successUrl);
    
    window.open(checkoutUrl.toString(), "_blank", "noreferrer");
  }, [user, state, userData, report]);

  const loadSavedReport = (savedReport: any, savedUserData: any) => {
    setReport(savedReport);
    setUserData(savedUserData);
    setState("RESULT");
  };

  return {
    state,
    setState,
    userData,
    setUserData,
    report,
    isUpgradingDetail,
    setIsUpgradingDetail,
    preFilledData,
    flowError,
    clearFlowError,
    loginAndPersist,
    retryDeep: deep.retry,
    handleChoice,
    handleReset,
    handleStart,
    loadSavedReport,
    handleSelectProfile,
    handleBack,
    handlePurchase,
    triggerPayment
  };
}
