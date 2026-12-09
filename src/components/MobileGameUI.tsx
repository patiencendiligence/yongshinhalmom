import React, { useState, useEffect, useRef, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { Sun, Moon, Trash2, UserCheck, LogIn, HelpCircle, Sparkles } from "lucide-react";
import { Language, translations } from "../lib/translations";
import { useTheme } from "../lib/ThemeContext";
import { UserProfile } from "../services/storageService";
import { ReportResult } from "../services/geminiService";
import { getManseRyeok } from "../lib/manseRyeok";
import { getStrongestElementFromReport } from "../utils/sajuUtils";
import { AppState } from "./MainApp";
import { useIdleMutter } from "../hooks/useIdleMutter";
import { hasUnsafeInput, stripUnsafeInput } from "../lib/inputSanitizer";

type FaceKey = "idle" | "smile" | "worry" | "wow" | "angry" | "spark";
type GameSubView = "HOME" | "CHOOSE" | "FORM" | "DREAM";

interface DreamResult {
  summary: string;
  dreamAnalysis: string;
  realityConnection: string;
  luckyAdvice: string;
}

interface MobileGameUIProps {
  appState: AppState;
  lang: Language;
  toggleLang: () => void;
  profiles: UserProfile[];
  onDeleteProfile: (id: string) => void;
  onStartNew: () => void;
  onSubmitForm: (data: any) => void;
  onSelectProfile: (profile: UserProfile) => void;
  onLoadSavedQna: (result: any, userData: any) => void;
  onReset: () => void;
  onOpenScroll: (mode: "full" | "today") => void;
  onOpenInfo: () => void;
  userData: any;
  preFilledData: any;
  report: ReportResult | null;
  flowError: string | null;
  clearFlowError: () => void;
  user: any;
  onLogin: () => Promise<void>;
  onLogout: () => Promise<void>;
}

const EN_STRINGS: Record<string, string> = {
  "어서 오게, 자네. 오늘은 무엇이 궁금해서 왔는가?":
    "Welcome, dear. What are you curious about today?",
  "전에 봐둔 얼굴이 있구먼. 누구의 운을 볼 텐가?":
    "I see faces you saved before. Whose fortune shall I read?",
  "태어난 날과 시를 일러보게. 시를 모르면 모른다 해도 좋네.":
    "Tell me the day and hour you were born. If you don't know the hour, that's fine.",
  "여덟 글자를 풀어보는 중이니 잠자코 있게.":
    "I'm unraveling your eight characters. Sit still.",
  "오행의 기운을 헤아리는 중이라네.":
    "I'm weighing the flow of the five elements.",
  "대운과 세운의 흐름을 살피는 중이니 조금만 기다리게.":
    "I'm reading your life cycles and this year's flow. Wait a moment.",
  "간밤에 무슨 꿈을 꾸었는가? 있는 그대로 말해보게.":
    "What did you dream last night? Tell me exactly as it was.",
  "꿈속 기운과 현실의 실타래를 풀어보는 중이니 잠시 기다리게.":
    "Unraveling the symbols and energies of your dream. Wait a moment.",
  "아직 남겨둔 기록이 없구먼. 먼저 보러 가기부터 해보게.":
    "You have no saved records yet. Start with a reading first.",
  "예끼! 자꾸 건드리면 복채를 받겠네.":
    "Hey! Keep poking me and I'll charge a fee.",
  "생년월일을 입력해야 풀어볼 수 있네.":
    "I can't read your fortune without your birth date.",
  "꿈을 너무 짧게 적으면 풀 수가 없다네. 조금 더 자세히(10자 이상) 적어주게.":
    "A dream told too briefly cannot be read. Tell me a bit more (at least 10 characters).",
  "이미 오늘 하루 해몽을 마쳤구만. 오늘 풀었던 꿈 결과를 다시 보여주겠네.":
    "You've already read a dream today. Let me show today's reading again.",
  "자네의 질문에 대한 답을 내려두었네. 두루마리를 펼쳐 찬찬히 읽어보게.":
    "I've written down the answer to your question. Unroll the scroll and read carefully.",
  "보러 가기": "Start Reading",
  "신묘한 꿈해몽": "Mystic Dream Reading",
  "저장된 기록 불러오기": "Load Saved Records",
  "더 알아보기": "Learn More",
  "새로 입력하기": "Enter New Details",
  "처음으로": "Back to Start",
  "이름 또는 별칭": "Name or nickname",
  "예: 나": "e.g., Me",
  "성별": "Gender",
  "여성": "Female",
  "남성": "Male",
  "달력": "Calendar",
  "양력": "Solar",
  "음력": "Lunar",
  "생년월일": "Birth date",
  "태어난 시": "Birth hour",
  "시간 모름": "Hour unknown",
  "출생 지역": "Birth place",
  "예: 서울": "e.g., Seoul",
  "분석 연도": "Target year",
  "이대로 보기": "Read My Fortune",
  "두루마리 펼치기": "Unroll the Scroll",
  "오늘 운세만 보기": "View Today's Fortune",
  "꿈 내용": "Your dream",
  "풀어보기": "Interpret",
  "오늘 해몽 결과 보기": "View Today's Dream Result",
  "시 모름": "Hour unknown",
  "자네": "dear",
  "질문 직접 묻기 (1일 1회)": "Ask a direct question (1/day)",
};

const ELEMENT_EN: Record<string, string> = {
  목: "Wood (木)",
  화: "Fire (火)",
  토: "Earth (土)",
  금: "Metal (金)",
  수: "Water (水)",
};

const FACE_ASSETS: Record<FaceKey, string> = {
  idle: "/assets/game/npc-idle.webp",
  smile: "/assets/game/npc-smile.webp",
  worry: "/assets/game/npc-worry.webp",
  wow: "/assets/game/npc-wow.webp",
  angry: "/assets/game/npc-angry.webp",
  spark: "/assets/game/npc-spark.webp",
};

function getKSTDateString(): string {
  const now = new Date();
  const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  return kst.toISOString().split("T")[0];
}

function getLocalDateStr(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function MobileGameUI({
  appState,
  lang,
  toggleLang,
  profiles,
  onDeleteProfile,
  onStartNew,
  onSubmitForm,
  onSelectProfile,
  onLoadSavedQna,
  onReset,
  onOpenScroll,
  onOpenInfo,
  userData,
  preFilledData,
  report,
  flowError,
  clearFlowError,
  user,
  onLogin,
  onLogout,
}: MobileGameUIProps) {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const t = translations[lang];

  const tx = (koStr: string): string => {
    if (lang === "en" && EN_STRINGS[koStr] !== undefined) {
      return EN_STRINGS[koStr];
    }
    return koStr;
  };

  const [subView, setSubView] = useState<GameSubView>("HOME");
  const [speechText, setSpeechText] = useState<string>(() =>
    tx("어서 오게, 자네. 오늘은 무엇이 궁금해서 왔는가?")
  );
  const [speechNonce, setSpeechNonce] = useState<number>(0);
  const [displayedText, setDisplayedText] = useState<string>("");
  const [isBubbleVisible, setIsBubbleVisible] = useState<boolean>(true);
  const [reduceMotion, setReduceMotion] = useState(false);

  const [baseFace, setBaseFace] = useState<FaceKey>("idle");
  const [tempFace, setTempFace] = useState<FaceKey | null>(null);
  const [isJig, setIsJig] = useState(false);

  const tempFaceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const jigTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const typeTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const hideBubbleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dreamErrorRef = useRef<boolean>(false);
  const tapsRef = useRef<number[]>([]);
  const bdInputRef = useRef<HTMLInputElement | null>(null);
  const idleBumpRef = useRef<() => void>(() => {});

  const speak = (text: string) => {
    setSpeechText(text);
    setSpeechNonce((n) => n + 1);
    setIsBubbleVisible(true);
  };

  const scheduleHideBubble = () => {
    if (hideBubbleTimerRef.current) {
      clearTimeout(hideBubbleTimerRef.current);
    }
    hideBubbleTimerRef.current = setTimeout(() => {
      setIsBubbleVisible(false);
    }, 3000);
  };

  // Birth form state
  const currentYear = new Date().getFullYear();
  const nextYear = currentYear + 1;
  const initialSource = userData || preFilledData;

  const [nameInput, setNameInput] = useState<string>(initialSource?.name || "");
  const [gender, setGender] = useState<string>(initialSource?.gender || "female");
  const [isLunar, setIsLunar] = useState<boolean>(initialSource?.isLunar ?? false);
  const [birthDate, setBirthDate] = useState<string>(initialSource?.birthDate || "");
  const [birthTime, setBirthTime] = useState<string>(initialSource?.birthTime || "");
  const [unknownTime, setUnknownTime] = useState<boolean>(
    initialSource ? !initialSource.birthTime : false
  );
  const [birthPlace, setBirthPlace] = useState<string>(initialSource?.birthPlace || "");
  const [targetYear, setTargetYear] = useState<number>(initialSource?.targetYear || currentYear);
  const [isAskingQuestion, setIsAskingQuestion] = useState<boolean>(
    !!initialSource?.customQuestion
  );
  const [customQuestion, setCustomQuestion] = useState<string>(
    initialSource?.customQuestion || ""
  );

  // Dream reading state
  const [dreamText, setDreamText] = useState("");
  const [dreamLoading, setDreamLoading] = useState(false);
  const [dreamResult, setDreamResult] = useState<DreamResult | null>(null);
  const [showDreamTips, setShowDreamTips] = useState(false);

  // Sync reduced motion preference
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduceMotion(mq.matches);
    const onChange = () => setReduceMotion(mq.matches);
    if (typeof mq.addEventListener === "function") {
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    }
  }, []);

  // Typewriter speech effect + 3s auto-hide after finishing speech
  useEffect(() => {
    if (typeTimerRef.current) {
      clearInterval(typeTimerRef.current);
      typeTimerRef.current = null;
    }
    if (hideBubbleTimerRef.current) {
      clearTimeout(hideBubbleTimerRef.current);
      hideBubbleTimerRef.current = null;
    }

    setIsBubbleVisible(true);

    if (reduceMotion) {
      setDisplayedText(speechText);
      scheduleHideBubble();
      return () => {
        if (hideBubbleTimerRef.current) clearTimeout(hideBubbleTimerRef.current);
      };
    }

    let idx = 0;
    setDisplayedText("");
    typeTimerRef.current = setInterval(() => {
      idx += 1;
      setDisplayedText(speechText.slice(0, idx));
      if (idx >= speechText.length && typeTimerRef.current) {
        clearInterval(typeTimerRef.current);
        typeTimerRef.current = null;
        scheduleHideBubble();
      }
    }, 32);

    return () => {
      if (typeTimerRef.current) {
        clearInterval(typeTimerRef.current);
        typeTimerRef.current = null;
      }
      if (hideBubbleTimerRef.current) {
        clearTimeout(hideBubbleTimerRef.current);
        hideBubbleTimerRef.current = null;
      }
    };
  }, [speechText, speechNonce, reduceMotion]);

  const skipTypewriter = () => {
    if (typeTimerRef.current) {
      clearInterval(typeTimerRef.current);
      typeTimerRef.current = null;
    }
    setDisplayedText(speechText);
    scheduleHideBubble();
  };

  const handleShellUserActivity = () => {
    idleBumpRef.current();
    if (isBubbleVisible && !typeTimerRef.current) {
      scheduleHideBubble();
    }
  };

  const triggerTempFace = (faceKey: FaceKey = "wow", durationMs = 1200) => {
    if (tempFaceTimerRef.current) clearTimeout(tempFaceTimerRef.current);
    setTempFace(faceKey);
    tempFaceTimerRef.current = setTimeout(() => {
      setTempFace(null);
    }, durationMs);
  };

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (tempFaceTimerRef.current) clearTimeout(tempFaceTimerRef.current);
      if (jigTimerRef.current) clearTimeout(jigTimerRef.current);
      if (typeTimerRef.current) clearInterval(typeTimerRef.current);
      if (hideBubbleTimerRef.current) clearTimeout(hideBubbleTimerRef.current);
    };
  }, []);

  // Sync view & speech with AppState changes
  useEffect(() => {
    if (appState === "LOADING") {
      setBaseFace("spark");
      const lines = [
        tx("여덟 글자를 풀어보는 중이니 잠자코 있게."),
        tx("오행의 기운을 헤아리는 중이라네."),
        tx("대운과 세운의 흐름을 살피는 중이니 조금만 기다리게."),
      ];
      let i = 0;
      speak(lines[0]);
      const iv = setInterval(() => {
        i = (i + 1) % lines.length;
        speak(lines[i]);
      }, 1700);
      return () => clearInterval(iv);
    }

    if (appState === "RESULT" && report) {
      if (report.isAbuse) {
        triggerTempFace("angry", 2200);
        setBaseFace("angry");
        speak(report.abuseMessage || report.summary || "어느 안전이라고 장난질인게냐!");
        return;
      }

      triggerTempFace("wow", 1200);
      setBaseFace("smile");

      const hasCustomQ = !!(userData?.customQuestion && userData.customQuestion.trim());
      if (hasCustomQ) {
        speak(
          tx("자네의 질문에 대한 답을 내려두었네. 두루마리를 펼쳐 찬찬히 읽어보게.")
        );
        return;
      }

      const manse = userData?.birthDate
        ? getManseRyeok(userData.birthDate, userData.birthTime || "12:00", userData.isLunar)
        : null;
      const strongest = getStrongestElementFromReport(report, manse);
      const displayName = userData?.name?.trim() || (lang === "en" ? "dear" : "자네");

      if (lang === "en") {
        const elemLabel = ELEMENT_EN[strongest.element] || strongest.element;
        const shortSum = report.summary ? ` ${report.summary}` : "";
        speak(
          `All done, ${displayName}. The ${elemLabel} energy stands out.${shortSum} I wrote the details on the scroll.`
        );
      } else {
        const hanjaMap: Record<string, string> = {
          목: "木",
          화: "火",
          토: "土",
          금: "金",
          수: "水",
        };
        const hanja = hanjaMap[strongest.element] || "";
        const shortSum = report.summary ? ` ${report.summary}` : "";
        speak(
          `다 봤네, ${displayName}. ${strongest.element}(${hanja})의 기운이 도드라지는구먼.${shortSum} 자세한 건 두루마리에 적어두었네.`
        );
      }
      return;
    }

    if (appState === "INPUT") {
      setSubView("FORM");
      setBaseFace("idle");
      if (flowError) {
        triggerTempFace("worry", 2200);
        speak(flowError);
      } else {
        speak(tx("태어난 날과 시를 일러보게. 시를 모르면 모른다 해도 좋네."));
      }
      return;
    }

    if (appState === "LANDING") {
      if (subView === "FORM") {
        setSubView("HOME");
      }
    }
  }, [appState, report, lang, flowError]);

  // Update speech when subView or language changes while in LANDING
  useEffect(() => {
    if (appState !== "LANDING" || dreamLoading) return;
    if (subView === "HOME") {
      setBaseFace("idle");
      speak(tx("어서 오게, 자네. 오늘은 무엇이 궁금해서 왔는가?"));
    } else if (subView === "CHOOSE") {
      setBaseFace("idle");
      speak(tx("전에 봐둔 얼굴이 있구먼. 누구의 운을 볼 텐가?"));
    } else if (subView === "DREAM") {
      if (dreamResult) {
        setBaseFace("smile");
        speak(dreamResult.summary);
      } else if (!dreamErrorRef.current) {
        setBaseFace("idle");
        speak(tx("간밤에 무슨 꿈을 꾸었는가? 있는 그대로 말해보게."));
      }
    }
  }, [subView, lang, appState]);

  // Sync form defaults if preFilledData changes
  useEffect(() => {
    if (initialSource) {
      if (initialSource.name !== undefined) setNameInput(initialSource.name || "");
      if (initialSource.gender) setGender(initialSource.gender);
      if (initialSource.isLunar !== undefined) setIsLunar(initialSource.isLunar);
      if (initialSource.birthDate) setBirthDate(initialSource.birthDate);
      if (initialSource.birthTime !== undefined) {
        setBirthTime(initialSource.birthTime || "");
        setUnknownTime(!initialSource.birthTime);
      }
      if (initialSource.birthPlace !== undefined) setBirthPlace(initialSource.birthPlace || "");
      if (initialSource.targetYear) setTargetYear(initialSource.targetYear);
      if (initialSource.customQuestion !== undefined) {
        setCustomQuestion(initialSource.customQuestion || "");
        setIsAskingQuestion(!!initialSource.customQuestion);
      }
    }
  }, [initialSource]);

  const isBusy = appState === "LOADING" || dreamLoading;
  const activeFace: FaceKey = tempFace || (isBusy ? "spark" : baseFace);

  // Idle NPC mutters (lines come from the server): only on the quiet home screen, once the bubble has hidden.
  const { bump: bumpIdleMutter } = useIdleMutter({
    enabled: appState === "LANDING" && subView === "HOME" && !isBusy && !isBubbleVisible,
    lang,
    onMutter: (mutter, text) => {
      speak(text);
      if (mutter.face) triggerTempFace(mutter.face, 1600);
    },
  });
  idleBumpRef.current = bumpIdleMutter;

  const handleNpcTap = () => {
    const now = Date.now();
    tapsRef.current = tapsRef.current.filter((x) => now - x < 1600);
    tapsRef.current.push(now);

    if (tapsRef.current.length >= 3) {
      tapsRef.current = [];
      triggerTempFace("angry", 1700);
      speak(tx("예끼! 자꾸 건드리면 복채를 받겠네."));
    } else {
      triggerTempFace("wow", 900);
    }

    setIsJig(false);
    requestAnimationFrame(() => {
      setIsJig(true);
    });
    if (jigTimerRef.current) clearTimeout(jigTimerRef.current);
    jigTimerRef.current = setTimeout(() => setIsJig(false), 650);
  };

  const goHome = () => {
    clearFlowError();
    dreamErrorRef.current = false;
    setDreamResult(null);
    setSubView("HOME");
    onReset();
  };

  const handleStartReading = () => {
    clearFlowError();
    if (profiles.length > 0) {
      setSubView("CHOOSE");
    } else {
      setSubView("FORM");
      onStartNew();
    }
  };

  const handleLoadRecordsClick = () => {
    clearFlowError();
    if (profiles.length > 0) {
      setSubView("CHOOSE");
    } else {
      triggerTempFace("worry", 1800);
      speak(tx("아직 남겨둔 기록이 없구먼. 먼저 보러 가기부터 해보게."));
    }
  };

  const handleOpenDream = () => {
    clearFlowError();
    dreamErrorRef.current = false;
    const todayKST = getKSTDateString();
    const storedDate = typeof window !== "undefined" ? localStorage.getItem("last_dream_date") : null;
    const storedResult = typeof window !== "undefined" ? localStorage.getItem("last_dream_result") : null;

    if (storedDate === todayKST && storedResult) {
      try {
        const parsed = JSON.parse(storedResult);
        setDreamResult(parsed);
        setSubView("DREAM");
        return;
      } catch (e) {
        console.error("Failed to parse cached dream result:", e);
      }
    }

    setDreamResult(null);
    setDreamText("");
    setSubView("DREAM");
  };

  const unsafeInputNotice =
    lang === "ko"
      ? "태그나 스크립트는 입력할 수 없다네."
      : "HTML tags and scripts are not allowed.";

  const handleSubmitDream = async () => {
    dreamErrorRef.current = false;
    if (hasUnsafeInput(dreamText)) {
      triggerTempFace("angry", 1800);
      speak(unsafeInputNotice);
      return;
    }
    const trimmed = stripUnsafeInput(dreamText).trim();
    if (trimmed.length < 10) {
      triggerTempFace("angry", 1800);
      speak(
        tx("꿈을 너무 짧게 적으면 풀 수가 없다네. 조금 더 자세히(10자 이상) 적어주게.")
      );
      return;
    }

    const todayKST = getKSTDateString();
    const storedDate = localStorage.getItem("last_dream_date");
    const storedResult = localStorage.getItem("last_dream_result");
    if (storedDate === todayKST && storedResult) {
      try {
        const parsed = JSON.parse(storedResult);
        setDreamResult(parsed);
        triggerTempFace("worry", 1600);
        speak(
          tx("이미 오늘 하루 해몽을 마쳤구만. 오늘 풀었던 꿈 결과를 다시 보여주겠네.")
        );
        return;
      } catch {
        // proceed if cache corrupt
      }
    }

    setDreamLoading(true);
    setBaseFace("spark");
    speak(tx("꿈속 기운과 현실의 실타래를 풀어보는 중이니 잠시 기다리게."));

    try {
      const response = await fetch("/api/generate-dream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dreamText: trimmed, lang }),
      });

      if (!response.ok) {
        const errJson = await response.json().catch(() => ({}));
        throw new Error(errJson.error || "Failed to generate interpretation");
      }

      const data: DreamResult = await response.json();
      localStorage.setItem("last_dream_date", todayKST);
      localStorage.setItem("last_dream_result", JSON.stringify(data));
      setDreamResult(data);
      setBaseFace("smile");
      triggerTempFace("wow", 1100);
      speak(data.summary);
    } catch (err) {
      console.error("[MobileGameUI Dream Error]", err);
      dreamErrorRef.current = true;
      setBaseFace("idle");
      triggerTempFace("worry", 2000);
      speak(
        lang === "ko"
          ? "신비한 기운이 흩어져 꿈을 풀지 못했네. 잠시 후 다시 시도해 주게나."
          : "The mystical energy dispersed and could not interpret the dream. Please try again in a moment."
      );
    } finally {
      setDreamLoading(false);
    }
  };

  const todayStr = getLocalDateStr();
  const lastAsked =
    typeof window !== "undefined"
      ? localStorage.getItem("yongshin_last_question_asked_date")
      : null;
  const hasAskedToday = lastAsked === todayStr;

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    clearFlowError();

    if (hasUnsafeInput(nameInput) || hasUnsafeInput(birthPlace) || hasUnsafeInput(customQuestion)) {
      triggerTempFace("angry", 1800);
      speak(unsafeInputNotice);
      return;
    }

    if (!birthDate) {
      triggerTempFace("angry", 1600);
      speak(tx("생년월일을 입력해야 풀어볼 수 있네."));
      bdInputRef.current?.focus();
      return;
    }

    if (isAskingQuestion && hasAskedToday) {
      triggerTempFace("worry", 1800);
      speak(t.askQuestionLimitExceeded);
      return;
    }

    if (isAskingQuestion && !customQuestion.trim()) {
      triggerTempFace("angry", 1600);
      speak(
        lang === "ko"
          ? "궁금한 질문을 작성해주시게!"
          : "Please write down your question!"
      );
      return;
    }

    onSubmitForm({
      name: stripUnsafeInput(nameInput).trim(),
      birthDate,
      birthTime: unknownTime ? "" : birthTime,
      isLunar,
      gender,
      birthPlace: stripUnsafeInput(birthPlace).trim() || (lang === "en" ? "Seoul" : "서울"),
      targetYear,
      customQuestion: isAskingQuestion ? stripUnsafeInput(customQuestion).trim() : "",
    });
  };

  const getSavedTodayQnaForProfile = (prof: UserProfile) => {
    if (typeof window === "undefined") return null;
    const saved = localStorage.getItem("yongshin_today_custom_question");
    if (!saved) return null;
    try {
      const parsed = JSON.parse(saved);
      if (parsed.date !== todayStr) return null;
      const u = parsed.userData;
      if (
        u &&
        u.birthDate === prof.birthDate &&
        u.birthTime === prof.birthTime &&
        u.gender === prof.gender &&
        u.birthPlace === prof.birthPlace
      ) {
        return parsed;
      }
    } catch {
      return null;
    }
    return null;
  };

  const hasCustomQuestionResult = !!(userData?.customQuestion && userData.customQuestion.trim());

  return (
    <main
      className="game-shell"
      data-theme={theme}
      onPointerDown={handleShellUserActivity}
      onKeyDown={handleShellUserActivity}
    >
      <Helmet>
        <title>{lang === "en" ? "Yongshin Halmeom - Korean Saju Report & Today's Fortune" : "용신할멈 - 사주명리 & 오늘의 운세"}</title>
        <link rel="canonical" href="https://yongshinhalmom.vercel.app/" />
      </Helmet>
      {/* Upper Stage (~48% height) */}
      <section className="game-stage">
        <div
          className="game-bg"
          style={{ backgroundImage: "url('/assets/game/bg.jpg')" }}
        />
        <div className={`game-glow ${isBusy ? "busy" : ""}`} />
        <div className="game-floor" />

        <button
          type="button"
          className={`game-npc ${isBusy ? "cast" : ""} ${isJig ? "jig" : ""}`}
          onClick={handleNpcTap}
          aria-label={lang === "en" ? "Tap Grandma Yongshin" : "할멈을 톡 건드려보기"}
        >
          {(Object.keys(FACE_ASSETS) as FaceKey[]).map((faceKey) => (
            <img
              key={faceKey}
              src={FACE_ASSETS[faceKey]}
              alt=""
              className={activeFace === faceKey ? "on" : ""}
            />
          ))}
        </button>

        <img className="game-table" src="/assets/game/table.webp" alt="" />

        <div
          className={`game-bubble ${isBubbleVisible ? "" : "is-hidden"}`}
          onClick={skipTypewriter}
          role="button"
          tabIndex={isBubbleVisible ? 0 : -1}
          aria-hidden={!isBubbleVisible}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              skipTypewriter();
            }
          }}
          aria-label={speechText}
        >
          <b>{lang === "en" ? "Grandma Yongshin:" : "용신할멈:"}</b>
          <span>{displayedText}</span>
        </div>

        {/* Unobtrusive Stage Corner Pills (Login / Theme) */}
        <button
          type="button"
          className="game-stage-pill"
          style={{ left: "10px" }}
          onClick={user ? onLogout : onLogin}
          aria-label={user ? t.logout : t.login}
        >
          {user ? <UserCheck className="w-3.5 h-3.5" /> : <LogIn className="w-3.5 h-3.5" />}
          <span>{user ? (lang === "ko" ? "로그아웃" : "Logout") : (lang === "ko" ? "로그인" : "Login")}</span>
        </button>

        <button
          type="button"
          className="game-stage-pill"
          style={{ right: "10px" }}
          onClick={toggleTheme}
          aria-label={theme === "dark" ? "Light theme" : "Dark theme"}
        >
          {theme === "dark" ? <Sun className="w-3.5 h-3.5 text-amber-300" /> : <Moon className="w-3.5 h-3.5" />}
          <span>{theme === "dark" ? (lang === "ko" ? "낮" : "Light") : (lang === "ko" ? "밤" : "Dark")}</span>
        </button>
      </section>

      {/* Lower Parchment Panel */}
      <section className="game-panel">
        <div className="game-inner">
          {/* 1. LOADING VIEW */}
          {isBusy && (
            <div className="py-4 text-center" aria-live="polite">
              <div className="game-note" style={{ borderLeftColor: "var(--g-gold)", textAlign: "center" }}>
                {lang === "ko"
                  ? "잠시만 기다리면 두루마리에 기운을 담아주겠네..."
                  : "Hold on just a moment while the scroll gathers your energies..."}
              </div>
            </div>
          )}

          {/* 2. RESULT PREVIEW VIEW */}
          {!isBusy && appState === "RESULT" && report && (
            <div>
              {report.deepProgress && (
                <div className="game-note mb-3 text-xs">
                  {report.deepProgress.running
                    ? lang === "ko"
                      ? `심층 풀이를 한 장씩 적고 있네 (${report.deepProgress.done} / ${report.deepProgress.total}장)…`
                      : `Writing deep reading (${report.deepProgress.done} / ${report.deepProgress.total})…`
                    : report.deepProgress.error || report.deepProgress.failed.length > 0
                      ? lang === "ko"
                        ? `심층 풀이가 잠시 멈췄네 (${report.deepProgress.done} / ${report.deepProgress.total}장). 두루마리를 열어 이어서 보게.`
                        : `Deep reading paused (${report.deepProgress.done} / ${report.deepProgress.total}). Open the scroll to retry.`
                      : null}
                </div>
              )}

              <button
                type="button"
                className="game-btn"
                onClick={() => onOpenScroll("full")}
              >
                <Sparkles className="w-4 h-4" />
                <span>{tx("두루마리 펼치기")}</span>
              </button>

              {!hasCustomQuestionResult && (
                <button
                  type="button"
                  className="game-btn ghost"
                  onClick={() => onOpenScroll("today")}
                >
                  {tx("오늘 운세만 보기")}
                </button>
              )}

              <div className="game-row">
                <button type="button" className="game-link" onClick={goHome}>
                  {tx("처음으로")}
                </button>
              </div>
            </div>
          )}

          {/* 3. HOME VIEW */}
          {!isBusy && appState === "LANDING" && subView === "HOME" && (
            <div>
              <button type="button" className="game-btn" onClick={handleStartReading}>
                {tx("보러 가기")}
              </button>

              <button type="button" className="game-btn ghost" onClick={handleOpenDream}>
                {tx("신묘한 꿈해몽")}
              </button>

              <div className="game-row">
                <button type="button" className="game-link" onClick={handleLoadRecordsClick}>
                  {tx("저장된 기록 불러오기")}
                </button>

                <button
                  type="button"
                  className="game-link"
                  onClick={() => navigate("/basic/what-is-saju")}
                >
                  {tx("더 알아보기")}
                </button>

                <button
                  type="button"
                  className="game-lang"
                  onClick={toggleLang}
                  aria-label="Language"
                >
                  <span className={lang === "ko" ? "on" : ""}>한</span>
                  <span className={lang === "en" ? "on" : ""}>EN</span>
                </button>
              </div>

              <div className="game-row" style={{ marginTop: "8px", opacity: 0.8 }}>
                <button
                  type="button"
                  className="game-link"
                  onClick={onOpenInfo}
                  style={{ fontSize: "0.82rem", display: "inline-flex", alignItems: "center", gap: "4px" }}
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>{lang === "ko" ? "분석 기준" : "Standards"}</span>
                </button>
                <button
                  type="button"
                  className="game-link"
                  onClick={() => navigate("/policies")}
                  style={{ fontSize: "0.82rem" }}
                >
                  {t.policy}
                </button>
              </div>
            </div>
          )}

          {/* 4. SAVED RECORDS PICKER */}
          {!isBusy && appState === "LANDING" && subView === "CHOOSE" && (
            <div>
              <div className="space-y-2.5 mb-3">
                {profiles.map((p) => {
                  const savedQna = getSavedTodayQnaForProfile(p);
                  const titleLabel =
                    p.name?.trim() ||
                    (p.gender === "male"
                      ? lang === "ko"
                        ? "남성 사주"
                        : "Male Chart"
                      : lang === "ko"
                        ? "여성 사주"
                        : "Female Chart");
                  const calLabel = p.isLunar ? tx("음력") : tx("양력");
                  const timeLabel = p.birthTime ? p.birthTime : tx("시 모름");
                  return (
                    <div key={p.id} className="flex items-stretch gap-2">
                      <button
                        type="button"
                        className="game-card flex-1"
                        onClick={() => {
                          clearFlowError();
                          onSelectProfile(p);
                        }}
                      >
                        <div>
                          <b className="block">{titleLabel}</b>
                          <span className="block mt-0.5">
                            {calLabel} {p.birthDate} · {timeLabel}
                          </span>
                        </div>
                        <span className="shrink-0 font-bold">{p.targetYear}</span>
                      </button>

                      {savedQna && (
                        <button
                          type="button"
                          onClick={() => onLoadSavedQna(savedQna.result, savedQna.userData)}
                          className="game-card shrink-0"
                          style={{ width: "auto", padding: "0 12px", fontSize: "0.82rem", fontWeight: 700 }}
                          title={lang === "ko" ? "오늘 문답 다시보기" : "View Q&A"}
                        >
                          {lang === "ko" ? "문답" : "Q&A"}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onDeleteProfile(p.id)}
                        className="game-card shrink-0"
                        style={{
                          width: "46px",
                          padding: 0,
                          justifyContent: "center",
                          color: "var(--g-red)",
                        }}
                        aria-label={lang === "ko" ? "기록 삭제" : "Delete record"}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                className="game-btn ghost"
                onClick={() => {
                  setSubView("FORM");
                  onStartNew();
                }}
              >
                {tx("새로 입력하기")}
              </button>

              <div className="game-row">
                <button type="button" className="game-link" onClick={goHome}>
                  {tx("처음으로")}
                </button>
              </div>
            </div>
          )}

          {/* 5. BIRTH INPUT FORM */}
          {!isBusy && (appState === "INPUT" || subView === "FORM") && appState !== "RESULT" && (
            <form onSubmit={handleFormSubmit} noValidate>
              <div className="game-field">
                <label htmlFor="game-nm">{tx("이름 또는 별칭")}</label>
                <input
                  id="game-nm"
                  type="text"
                  autoComplete="off"
                  placeholder={tx("예: 나")}
                  value={nameInput}
                  onChange={(e) => {
                    const raw = e.target.value;
                    if (hasUnsafeInput(raw)) {
                      triggerTempFace("angry", 1500);
                      speak(unsafeInputNotice);
                    }
                    setNameInput(stripUnsafeInput(raw));
                  }}
                />
              </div>

              <div className="game-two">
                <fieldset className="game-field">
                  <legend>{tx("성별")}</legend>
                  <div className="game-seg">
                    <label>
                      <input
                        type="radio"
                        name="game-gender"
                        checked={gender === "female"}
                        onChange={() => setGender("female")}
                      />
                      <span>{tx("여성")}</span>
                    </label>
                    <label>
                      <input
                        type="radio"
                        name="game-gender"
                        checked={gender === "male"}
                        onChange={() => setGender("male")}
                      />
                      <span>{tx("남성")}</span>
                    </label>
                  </div>
                </fieldset>

                <fieldset className="game-field">
                  <legend>{tx("달력")}</legend>
                  <div className="game-seg">
                    <label>
                      <input
                        type="radio"
                        name="game-calendar"
                        checked={!isLunar}
                        onChange={() => setIsLunar(false)}
                      />
                      <span>{tx("양력")}</span>
                    </label>
                    <label>
                      <input
                        type="radio"
                        name="game-calendar"
                        checked={isLunar}
                        onChange={() => setIsLunar(true)}
                      />
                      <span>{tx("음력")}</span>
                    </label>
                  </div>
                </fieldset>
              </div>

              <div className="game-two">
                <div className="game-field">
                  <label htmlFor="game-bd">{tx("생년월일")}</label>
                  <input
                    ref={bdInputRef}
                    id="game-bd"
                    type="date"
                    value={birthDate}
                    onChange={(e) => setBirthDate(e.target.value)}
                  />
                </div>

                <div className="game-field">
                  <label htmlFor="game-bt">{tx("태어난 시")}</label>
                  <input
                    id="game-bt"
                    type="time"
                    value={birthTime}
                    disabled={unknownTime}
                    onChange={(e) => setBirthTime(e.target.value)}
                  />
                  <label className="game-chk">
                    <input
                      type="checkbox"
                      checked={unknownTime}
                      onChange={(e) => setUnknownTime(e.target.checked)}
                    />
                    <span>{tx("시간 모름")}</span>
                  </label>
                </div>
              </div>

              <div className="game-two">
                <div className="game-field">
                  <label htmlFor="game-bp">{tx("출생 지역")}</label>
                  <input
                    id="game-bp"
                    type="text"
                    placeholder={tx("예: 서울")}
                    value={birthPlace}
                    onChange={(e) => {
                      const raw = e.target.value;
                      if (hasUnsafeInput(raw)) {
                        triggerTempFace("angry", 1500);
                        speak(unsafeInputNotice);
                      }
                      setBirthPlace(stripUnsafeInput(raw));
                    }}
                  />
                </div>

                <fieldset className="game-field">
                  <legend>{tx("분석 연도")}</legend>
                  <div className="game-seg">
                    <label>
                      <input
                        type="radio"
                        name="game-year"
                        checked={targetYear === currentYear && !isAskingQuestion}
                        onChange={() => {
                          setTargetYear(currentYear);
                          setIsAskingQuestion(false);
                        }}
                      />
                      <span>{currentYear}</span>
                    </label>
                    <label>
                      <input
                        type="radio"
                        name="game-year"
                        checked={targetYear === nextYear && !isAskingQuestion}
                        onChange={() => {
                          setTargetYear(nextYear);
                          setIsAskingQuestion(false);
                        }}
                      />
                      <span>{nextYear}</span>
                    </label>
                  </div>
                </fieldset>
              </div>

              <div className="game-field">
                <label className="game-chk">
                  <input
                    type="checkbox"
                    checked={isAskingQuestion}
                    onChange={(e) => {
                      if (e.target.checked && hasAskedToday) {
                        triggerTempFace("worry", 1800);
                        speak(t.askQuestionLimitExceeded);
                        return;
                      }
                      setIsAskingQuestion(e.target.checked);
                    }}
                  />
                  <span>{tx("질문 직접 묻기 (1일 1회)")}</span>
                </label>

                {isAskingQuestion && (
                  <div className="mt-2">
                    <textarea
                      maxLength={200}
                      placeholder={
                        lang === "ko"
                          ? "예: 올해 새로운 일이나 이직을 시도해보면 좋을지요."
                          : "e.g., Is this a good year to change careers?"
                      }
                      value={customQuestion}
                      onChange={(e) => {
                        const raw = e.target.value;
                        if (hasUnsafeInput(raw)) {
                          triggerTempFace("angry", 1500);
                          speak(unsafeInputNotice);
                        }
                        setCustomQuestion(stripUnsafeInput(raw));
                      }}
                    />
                    <div className="text-right text-xs opacity-60 mt-1">
                      {customQuestion.length}/200
                    </div>
                  </div>
                )}
              </div>

              <button type="submit" className="game-btn">
                {tx("이대로 보기")}
              </button>

              <div className="game-row">
                <button type="button" className="game-link" onClick={goHome}>
                  {tx("처음으로")}
                </button>
              </div>
            </form>
          )}

          {/* 6. DREAM READING VIEW */}
          {!isBusy && appState === "LANDING" && subView === "DREAM" && (
            <div>
              {!dreamResult ? (
                <>
                  <div className="game-field">
                    <div className="flex items-center justify-between mb-1">
                      <label htmlFor="game-dr" style={{ margin: 0, fontSize: "0.85rem", color: "var(--g-sub)" }}>
                        {tx("꿈 내용")}
                      </label>
                      <button
                        type="button"
                        className="game-link"
                        style={{ padding: "2px 4px", minHeight: "auto", fontSize: "0.8rem" }}
                        onClick={() => setShowDreamTips((v) => !v)}
                      >
                        {showDreamTips
                          ? lang === "ko"
                            ? "안내 접기"
                            : "Hide tips"
                          : lang === "ko"
                            ? "꿈 적는 요령"
                            : "Writing tips"}
                      </button>
                    </div>

                    {showDreamTips && (
                      <div className="game-note mb-3" style={{ fontSize: "0.84rem" }}>
                        {lang === "ko"
                          ? "꿈의 흐름, 전체 분위기(불안/평온 등), 가장 기억에 남는 인물·동물·사물, 자네의 행동, 요즘 현실 고민을 함께 적어주면 더 깊이 풀어준다네."
                          : "Include the dream flow, overall mood, standout people/objects, what you did, and any real-life worries for a deeper reading."}
                      </div>
                    )}

                    <textarea
                      id="game-dr"
                      value={dreamText}
                      onChange={(e) => {
                        const raw = e.target.value;
                        if (hasUnsafeInput(raw)) {
                          triggerTempFace("angry", 1500);
                          speak(unsafeInputNotice);
                        }
                        setDreamText(stripUnsafeInput(raw));
                      }}
                      placeholder={
                        lang === "ko"
                          ? "꿈속 분위기, 기억에 남는 장면이나 사물, 최근 고민을 편히 적어보게..."
                          : "Describe your dream, vivid scenes, and recent concerns..."
                      }
                    />
                  </div>

                  <button type="button" className="game-btn" onClick={handleSubmitDream}>
                    {tx("풀어보기")}
                  </button>

                  <div className="game-row">
                    <button type="button" className="game-link" onClick={goHome}>
                      {tx("처음으로")}
                    </button>
                  </div>
                </>
              ) : (
                <div className="space-y-3">
                  <div className="game-note">
                    <strong className="block mb-1">
                      {lang === "ko" ? "꿈속 상징과 기운 풀이" : "Dream Symbols & Energy"}
                    </strong>
                    <p className="whitespace-pre-line m-0">{dreamResult.dreamAnalysis}</p>
                  </div>

                  <div className="game-note">
                    <strong className="block mb-1">
                      {lang === "ko" ? "현실과 이어지는 의미" : "Connection to Reality"}
                    </strong>
                    <p className="whitespace-pre-line m-0">{dreamResult.realityConnection}</p>
                  </div>

                  <div className="game-note" style={{ borderLeftColor: "var(--g-red)" }}>
                    <strong className="block mb-1">
                      {lang === "ko" ? "오늘 하루 행운의 비책" : "Lucky Advice for Today"}
                    </strong>
                    <p className="whitespace-pre-line m-0">{dreamResult.luckyAdvice}</p>
                  </div>

                  <div className="game-row">
                    <button type="button" className="game-link" onClick={goHome}>
                      {tx("처음으로")}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
