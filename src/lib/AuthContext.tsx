import React, { createContext, useContext, useEffect, useState } from "react";
import { User } from "@supabase/supabase-js";
import { signInWithGoogle, signOut, getPaymentStatus, verifyPaymentStatus, updatePaymentStatus, getSupabase, PaymentCheckResult } from "./supabase";
import { storageService } from "../services/storageService";

interface UserProfile {
  uid: string;
  email: string;
  isPremium: boolean;
}

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  login: () => Promise<void>;
  logout: () => Promise<void>;
  markAsPaid: (reportHash?: string, checkoutId?: string) => Promise<void>;
  checkPaymentStatus: (reportHash: string) => Promise<boolean>;
  checkPaymentStatusDetailed: (reportHash: string) => Promise<PaymentCheckResult>;
  isConfigured: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [pendingOAuthUrl, setPendingOAuthUrl] = useState<string | null>(null);
  const isConfigured = !!getSupabase();

  const cleanupAuthParamsInUrl = () => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    let dirty = false;

    const searchAuthKeys = ["code", "error", "error_code", "error_description"];
    searchAuthKeys.forEach((k) => {
      if (url.searchParams.has(k)) {
        url.searchParams.delete(k);
        dirty = true;
      }
    });

    const hash = url.hash || "";
    const isAuthHash =
      hash.includes("access_token") ||
      hash.includes("refresh_token") ||
      hash.includes("type=recovery") ||
      hash.includes("error_description") ||
      hash.includes("error=");

    if (isAuthHash) {
      url.hash = "";
      dirty = true;
    }

    if (dirty) {
      window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    }
  };

  useEffect(() => {
    if (typeof window === "undefined") {
      setLoading(false);
      return;
    }

    // Surface OAuth errors returned in URL query or hash
    const searchParams = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(
      window.location.hash.startsWith("#") ? window.location.hash.slice(1) : window.location.hash
    );
    const oauthErr =
      searchParams.get("error_description") ||
      hashParams.get("error_description") ||
      searchParams.get("error") ||
      hashParams.get("error");
    if (oauthErr) {
      setAuthError(`구글 로그인 중 오류가 발생했습니다: ${oauthErr}`);
      cleanupAuthParamsInUrl();
    }

    const client = getSupabase();
    if (!client) {
      setLoading(false);
      return;
    }

    // Get initial session
    client.auth
      .getSession()
      .then(({ data: { session }, error }) => {
        if (error) {
          console.error("[AuthContext] getSession error:", error);
          setAuthError(`세션 확인 실패: ${error.message}`);
        }
        if (session) {
          setUser(session.user);
          fetchProfile(session.user);
          cleanupAuthParamsInUrl();

          // Check for Payment Verification (Query Param)
          const urlParams = new URLSearchParams(window.location.search);
          const orderId = urlParams.get("order_id") || urlParams.get("sale_id");
          if (orderId && session.user) {
            fetchProfile(session.user).then(() => {
              urlParams.delete("order_id");
              urlParams.delete("sale_id");
              const newSearch = urlParams.toString();
              window.history.replaceState(null, "", window.location.pathname + (newSearch ? `?${newSearch}` : ""));
              sessionStorage.removeItem("yongshin_pending_pay_hash");
            });
          }
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error("[AuthContext] Unexpected getSession failure:", err);
        setLoading(false);
      });

    // Listen for auth changes
    const {
      data: { subscription },
    } = client.auth.onAuthStateChange(async (event, session) => {
      const u = session?.user || null;
      if (u) {
        cleanupAuthParamsInUrl();
        setPendingOAuthUrl(null);
        setAuthError(null);
      }
      setUser(u);
      if (u) {
        await fetchProfile(u);
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchProfile = async (u: User) => {
    try {
      // Global premium status check (optional fallback)
      const isPaidOnServer = await getPaymentStatus(u.id);
      const isPremium = isPaidOnServer || u.email === 'patiencendiligence@gmail.com';
      setProfile({
        uid: u.id,
        email: u.email || "",
        isPremium
      });
    } catch (error) {
      console.error("Error fetching profile:", error);
    }
  };

  const checkPaymentStatusDetailed = async (reportHash: string): Promise<PaymentCheckResult> => {
    console.log("[AuthContext] checkPaymentStatus starting...", reportHash);
    if (reportHash && storageService.isLocalPaid(reportHash)) {
      console.log("[AuthContext] Local paid hash confirmed:", reportHash);
      return { isPaid: true };
    }
    if (!user) {
      console.log("[AuthContext] No user, checking local paid hash fallback");
      return {
        isPaid: reportHash ? storageService.isLocalPaid(reportHash) : false,
        error: "LOGIN_REQUIRED",
      };
    }
    if (user.email === 'patiencendiligence@gmail.com' || user.email === 'test@example.com') {
      console.log("[AuthContext] Admin user detected, returning true");
      return { isPaid: true };
    }

    try {
      console.log("[AuthContext] Querying verifyPaymentStatus...");
      const res = await verifyPaymentStatus(user.id, reportHash);
      console.log("[AuthContext] verifyPaymentStatus result:", res);
      if (res.isPaid && reportHash) {
        storageService.setPaidHash(reportHash);
      }
      if (res.isPaid || (reportHash ? storageService.isLocalPaid(reportHash) : false)) {
        return { isPaid: true };
      }
      return { isPaid: false, error: res.error };
    } catch (error: any) {
      console.error("[AuthContext] Error in checkPaymentStatus:", error);
      const localPaid = reportHash ? storageService.isLocalPaid(reportHash) : false;
      return { isPaid: localPaid, error: localPaid ? undefined : (error?.message || "CHECK_ERROR") };
    }
  };

  const checkPaymentStatus = async (reportHash: string) => {
    const res = await checkPaymentStatusDetailed(reportHash);
    return res.isPaid;
  };

  const login = async () => {
    setAuthError(null);
    setPendingOAuthUrl(null);
    try {
      const client = getSupabase();
      if (!client) {
        setAuthError(
          "로그인 설정(Supabase 환경 변수 VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY)이 현재 실행 환경에 등록되어 있지 않습니다."
        );
        return;
      }
      const res = await signInWithGoogle();
      if (res?.inIframe && res?.url) {
        setPendingOAuthUrl(res.url);
      }
    } catch (error: any) {
      console.error("Login Error:", error);
      const is403 = error.status === 403 || error.message?.includes("403") || JSON.stringify(error).includes("403");
      if (is403) {
        setAuthError(
          "구글 로그인 403 오류가 발생했습니다. Google Cloud Console OAuth 동의 화면 상태 및 Supabase Google 프로바이더 설정을 확인해 주세요."
        );
      } else {
        setAuthError(
          `로그인 실패: ${error.message || "알 수 없는 오류"}. Supabase Auth 설정 및 Redirect URL을 확인해 주세요.`
        );
      }
    }
  };

  const logout = async () => {
    try {
      // Clear local state first to provide immediate feedback
      setUser(null);
      setProfile(null);
      
      // Clear app-specific storage before redirect
      localStorage.removeItem("yongshin_profiles");
      localStorage.removeItem("yongshin_lang");
      localStorage.removeItem("yongshin_report_cache");
      sessionStorage.clear();
      
      const client = getSupabase();
      if (client) {
        await client.auth.signOut();
      }
      
      // Full refresh to ensure clean state and clear all session data
      window.location.href = window.location.origin + window.location.pathname;
    } catch (error) {
      console.error("Logout Error:", error);
      // Fallback: direct reload
      window.location.reload();
    }
  };

  const markAsPaid = async (reportHash?: string, checkoutId?: string) => {
    if (reportHash) {
      storageService.setPaidHash(reportHash);
    }
    if (!user) return;
    try {
      await updatePaymentStatus(user.id, true, reportHash, checkoutId);
      // Update local profile if it was a general premium update or we want to reflect it
      setProfile(prev => prev ? { ...prev, isPremium: true } : null);
    } catch (error: any) {
      console.error("Payment update error:", error);
      if (error.code === "42501" || error.status === 403) {
        setAuthError("결제 정보 저장 권한이 없습니다 (403 Forbidden). Supabase RLS 정책을 확인해 주세요.");
      }
    }
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, login, logout, markAsPaid, checkPaymentStatus, checkPaymentStatusDetailed, isConfigured }}>
      {children}

      {(authError || pendingOAuthUrl) && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => {
            setAuthError(null);
            setPendingOAuthUrl(null);
          }}
        >
          <div
            className="w-full max-w-md bg-[#fffaf0] dark:bg-[#0d0e14] text-[#2b2118] dark:text-white border border-black/20 dark:border-white/20 p-6 shadow-2xl space-y-4 font-sans"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-bold">
              {pendingOAuthUrl ? "Google 로그인 계속하기" : "로그인 안내"}
            </h3>
            {authError && (
              <p className="text-sm leading-relaxed opacity-85 whitespace-pre-line">{authError}</p>
            )}
            {pendingOAuthUrl && (
              <div className="space-y-3">
                <p className="text-sm leading-relaxed opacity-85">
                  미리보기 창(iframe)에서는 보안 정책상 Google 로그인이 차단될 수 있습니다. 아래 버튼을 눌러 새 창에서 로그인을 진행해 주세요.
                </p>
                <a
                  href={pendingOAuthUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setPendingOAuthUrl(null)}
                  className="block w-full py-3 px-4 text-center font-bold text-sm bg-[#a8322d] dark:bg-white text-white dark:text-black transition-opacity hover:opacity-90"
                >
                  새 창에서 Google 로그인
                </a>
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                setAuthError(null);
                setPendingOAuthUrl(null);
              }}
              className="w-full py-2.5 px-4 text-xs font-bold border border-black/20 dark:border-white/20 hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              닫기
            </button>
          </div>
        </div>
      )}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
