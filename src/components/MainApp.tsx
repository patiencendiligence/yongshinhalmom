import { useState, useEffect } from "react";
import { Routes, Route, Link, Navigate, useParams, useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import { ArrowLeft } from "lucide-react";
import Landing from "./Landing";
import InputForm from "./InputForm";
import ReportResultView from "./ReportResultView";
import ProfileModal from "./ProfileModal";
import InfoModal from "./InfoModal";
import ProfilePromptModal from "./ProfilePromptModal";
import PolicyView from "./PolicyView";
import PricingView from "./PricingView";
import SuccessView from "./SuccessView";
import SeoPage from "../pages/SeoPage";
import ExampleReportView from "./ExampleReportView";
import MobileGameUI from "./MobileGameUI";
import { HeaderActions } from "./HeaderActions";
import { LoadingView } from "./LoadingView";
import { translations } from "../lib/translations";
import { useAuth } from "../lib/AuthContext";
import { useLanguage } from "../hooks/useLanguage";
import { useProfiles } from "../hooks/useProfiles";
import { useReportFlow } from "../hooks/useReportFlow";
import { useIsMobileGameMode } from "../hooks/useIsMobileGameMode";

export type AppState = "LANDING" | "INPUT" | "LOADING" | "CHOICE" | "RESULT" | "POLICY";

function LegacyCategoryRedirect() {
  const { category, slug } = useParams();
  if (category && slug) {
    return <Navigate to={`/${category}/${slug}`} replace />;
  }
  return <Navigate to="/" replace />;
}

export default function MainApp() {
  const location = useLocation();
  const navigate = useNavigate();
  const isMobileGameMode = useIsMobileGameMode();
  const { lang, toggleLang } = useLanguage();
  const { profiles, saveProfile, deleteProfile } = useProfiles();
  const { user, profile, login, logout, markAsPaid, checkPaymentStatus } = useAuth();
  
  const {
    state,
    setState,
    userData,
    setUserData,
    report,
    isUpgradingDetail,
    preFilledData,
    flowError,
    clearFlowError,
    loginAndPersist,
    handleChoice,
    handleReset,
    handleStart,
    loadSavedReport,
    handleSelectProfile,
    handleBack,
    handlePurchase,
    triggerPayment,
    retryDeep
  } = useReportFlow(lang, user, profile, login, markAsPaid, checkPaymentStatus);

  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isInfoModalOpen, setIsInfoModalOpen] = useState(false);
  const [isLoadPromptOpen, setIsLoadPromptOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"today" | "full">("full");
  const [showScrollReport, setShowScrollReport] = useState(false);

  const t = translations[lang];

  // Reset scroll report overlay whenever state leaves RESULT
  useEffect(() => {
    if (state !== "RESULT") {
      setShowScrollReport(false);
    }
  }, [state]);

  const onStartClick = () => {
    if (profiles.length > 0) {
      setIsLoadPromptOpen(true);
    } else {
      handleStart();
    }
  };

  const handleSubmit = (data: any) => {
    setViewMode("full");
    setShowScrollReport(false);
    setUserData(data);
    saveProfile(data);
    handleChoice('simple', data);
  };

  const onSelectProfileUpdate = (profile: any, selectedViewMode: "today" | "full" | "qna") => {
    if (selectedViewMode === "qna") {
      const saved = localStorage.getItem("yongshin_today_custom_question");
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          setViewMode("full");
          loadSavedReport(parsed.result, parsed.userData);
          setShowScrollReport(true);
        } catch (e) {
          console.error("Failed to load saved today's qna in profile selection", e);
        }
      }
    } else {
      setViewMode(selectedViewMode);
      setShowScrollReport(false);
      handleSelectProfile(profile);
    }
    setIsProfileModalOpen(false);
  };

  const handleResetWithViewMode = () => {
    setViewMode("full");
    setShowScrollReport(false);
    handleReset();
  };

  // Detect whether current route is a dedicated subpage vs main home flow
  const isDedicatedSubRoute =
    location.pathname.startsWith("/policies") ||
    location.pathname.startsWith("/pricing") ||
    location.pathname.startsWith("/example/") ||
    location.pathname.startsWith("/success") ||
    /^\/[^/]+\/[^/]+/.test(location.pathname);

  const isGameShellActive =
    isMobileGameMode &&
    !isDedicatedSubRoute &&
    !(state === "RESULT" && report && showScrollReport);

  return (
    <div className="min-h-screen w-full relative overflow-hidden flex items-center justify-center bg-[#f3efe0] dark:bg-[#030407] transition-colors duration-300 p-0 sm:p-4">
     
      {/* Decorative Blur Background on the sides */}
      <div className="absolute inset-0 bg-gradient-to-tr from-purple-500/5 via-transparent to-cyan-500/5 dark:from-purple-950/10 dark:to-cyan-950/10 pointer-events-none" />

      {/* Main Content Area */}
      <div className="flex-1 w-full h-full relative overflow-y-auto overflow-x-hidden flex flex-col">
        {!isGameShellActive && (
          <HeaderActions 
            lang={lang} 
            toggleLang={toggleLang} 
            setIsInfoModalOpen={setIsInfoModalOpen} 
            onOpenProfiles={() => setIsProfileModalOpen(true)}
          />
        )}

        <Routes>
          <Route path="/policies" element={
            <motion.div key="policy" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="w-full h-full flex flex-col items-center overflow-y-auto">
              <PolicyView onBack={handleBack} lang={lang} />
            </motion.div>
          } />
          
          <Route path="/pricing" element={
            <motion.div key="pricing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="w-full h-full flex flex-col items-center overflow-y-auto">
              <PricingView onBack={handleBack} onPurchase={handlePurchase} lang={lang} />
            </motion.div>
          } />
          <Route path="/example/:slug" element={<ExampleReportView lang={lang} />} />
          <Route path="/yongshinhalmom/:category/:slug" element={<LegacyCategoryRedirect />} />
          <Route path="/yongshinhalmom/*" element={<Navigate to="/" replace />} />
          <Route path="/:category/:slug" element={<SeoPage onBack={handleBack} lang={lang} />}/>
          <Route path="/success" element={<SuccessView lang={lang} />} />
          <Route path="*" element={
            isMobileGameMode && !(state === "RESULT" && report && showScrollReport) ? (
              <MobileGameUI
                appState={state}
                lang={lang}
                toggleLang={toggleLang}
                profiles={profiles}
                onDeleteProfile={deleteProfile}
                onStartNew={handleStart}
                onSubmitForm={handleSubmit}
                onSelectProfile={(prof) => {
                  setViewMode("full");
                  setShowScrollReport(false);
                  handleSelectProfile(prof);
                }}
                onLoadSavedQna={(res, ud) => {
                  setViewMode("full");
                  loadSavedReport(res, ud);
                  setShowScrollReport(true);
                }}
                onReset={handleResetWithViewMode}
                onOpenScroll={(mode) => {
                  setViewMode(mode);
                  setShowScrollReport(true);
                }}
                onOpenInfo={() => setIsInfoModalOpen(true)}
                userData={userData}
                preFilledData={preFilledData}
                report={report}
                flowError={flowError}
                clearFlowError={clearFlowError}
                user={user}
                onLogin={login}
                onLogout={logout}
              />
            ) : (
              <AnimatePresence mode="wait">
                {state === "LANDING" && (
                  <div key="landing" className="w-full h-full flex flex-col items-center">
                    <Landing 
                      onStart={onStartClick} 
                      onOpenProfiles={() => setIsProfileModalOpen(true)} 
                      hasProfiles={profiles.length > 0} 
                      lang={lang} 
                    />
                    <Link 
                      to="/policies"
                      className="mt-8 mb-12 text-[10px] uppercase tracking-[0.5em] font-black pointer-events-auto hover:text-white transition-colors text-white/10 italic font-sans"
                    >
                      {t.policy}
                    </Link>
                  </div>
                )}
                
                {state === "INPUT" && (
                  <motion.div key="input" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="w-full max-w-7xl px-4 py-20 mx-auto">
                    {flowError && (
                      <div className="max-w-4xl mx-auto mb-4 p-4 bg-red-500/10 border border-red-500/30 text-red-700 dark:text-red-300 text-xs font-sans font-bold flex items-center justify-between">
                        <span>{flowError}</span>
                        <button type="button" onClick={clearFlowError} className="ml-4 font-black cursor-pointer">✕</button>
                      </div>
                    )}
                    <InputForm onSubmit={handleSubmit} initialData={userData || preFilledData} lang={lang} onLoadSavedQna={loadSavedReport} />
                  </motion.div>
                )}

                {state === "LOADING" && <LoadingView lang={lang} />}

                {state === "RESULT" && report && (
                  <motion.div key="result" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="w-full h-full py-12">
                    {isMobileGameMode && (
                      <div className="max-w-7xl mx-auto px-4 pt-2 pb-4">
                        <button
                          type="button"
                          onClick={() => setShowScrollReport(false)}
                          className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] border border-ink-black/15 dark:border-white/15 bg-white/60 dark:bg-black/40 text-xs font-sans font-bold text-ink-black dark:text-white cursor-pointer"
                        >
                          <ArrowLeft className="w-4 h-4" />
                          <span>{lang === "ko" ? "할멈에게 돌아가기" : "Back to Grandma"}</span>
                        </button>
                      </div>
                    )}
                    <ReportResultView 
                        report={report} 
                        viewMode={viewMode}
                        setViewMode={setViewMode}
                        onReset={handleResetWithViewMode} 
                        onUpgrade={() => handleChoice('detailed')}
                        onRetryDeep={retryDeep}
                        onOpenPolicy={() => navigate("/policies")} 
                        onLogin={loginAndPersist}
                        triggerPayment={triggerPayment}
                        userData={userData} 
                        lang={lang} 
                        isUpgradingDetail={isUpgradingDetail}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            )
          } />
          
        </Routes>
      </div>
      

      <ProfileModal 
        isOpen={isProfileModalOpen} 
        onClose={() => setIsProfileModalOpen(false)} 
        onSelect={onSelectProfileUpdate} 
        profiles={profiles} 
        onDelete={deleteProfile} 
        lang={lang} 
      />
      
      <InfoModal 
        isOpen={isInfoModalOpen} 
        onClose={() => setIsInfoModalOpen(false)} 
        lang={lang} 
      />

      <ProfilePromptModal
        isOpen={isLoadPromptOpen}
        onClose={() => setIsLoadPromptOpen(false)}
        onLoadSaved={() => {
          setIsLoadPromptOpen(false);
          setIsProfileModalOpen(true);
        }}
        onInputNew={() => {
          setIsLoadPromptOpen(false);
          handleStart();
        }}
        lang={lang}
        t={t}
      />
      
      {/* Decorative Ornaments */}
      <div className="fixed top-0 left-0 p-8 pointer-events-none opacity-20 hidden md:block">
        <div className="writing-mode-vertical-rl text-xs tracking-widest text-ink-black/40 dark:text-white/40 uppercase font-serif">
          {t.title} · {t.subtitle}
        </div>
      </div>
    </div>
  );
}
