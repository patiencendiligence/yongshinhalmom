import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { storageService } from '../services/storageService';

let supabaseInstance: SupabaseClient | null = null;

function cleanEnv(val: unknown): string {
  if (!val) return "";
  return String(val).replace(/^['"]+|['"]+$/g, "").replace(/[\r\n\t]+/g, "").trim();
}

export function getSupabase(): SupabaseClient | null {
  if (typeof window === "undefined") return null;
  if (supabaseInstance) return supabaseInstance;

  const supabaseUrl = cleanEnv(import.meta.env.VITE_SUPABASE_URL);
  const supabaseAnonKey = cleanEnv(import.meta.env.VITE_SUPABASE_ANON_KEY);

  if (!supabaseUrl || !supabaseAnonKey || !/^https?:\/\//i.test(supabaseUrl)) {
    return null;
  }

  try {
    supabaseInstance = createClient(supabaseUrl, supabaseAnonKey);
    return supabaseInstance;
  } catch (error) {
    console.error("Failed to initialize Supabase:", error);
    return null;
  }
}

function readStoredSessionToken(): { token: string; expiresAtMs: number } | null {
  if (typeof window === "undefined") return null;
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (!key || !/^sb-.*-auth-token$/i.test(key)) continue;
      const raw = window.localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      const sessionObj = parsed?.access_token ? parsed : parsed?.currentSession?.access_token ? parsed.currentSession : null;
      const token = typeof sessionObj?.access_token === "string" ? sessionObj.access_token : "";
      if (!token) continue;
      const expiresAtMs = typeof sessionObj?.expires_at === "number" ? sessionObj.expires_at * 1000 : 0;
      if (!expiresAtMs || expiresAtMs > Date.now() + 5_000) {
        return { token, expiresAtMs };
      }
    }
  } catch {
    // ignore storage read errors
  }
  return null;
}

function withAuthTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([
    promise,
    new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error("AUTH_TIMEOUT")), ms);
    }),
  ]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

let inFlightTokenPromise: Promise<string | null> | null = null;

export async function getFreshAccessToken(): Promise<string | null> {
  if (inFlightTokenPromise) return inFlightTokenPromise;

  inFlightTokenPromise = (async () => {
    const client = getSupabase();
    if (!client) return null;

    const stored = readStoredSessionToken();
    try {
      const { data } = await withAuthTimeout(client.auth.getSession(), 4500);
      const session = data?.session;
      if (!session) return stored?.token || null;

      const expiresAt = typeof session.expires_at === "number" ? session.expires_at * 1000 : 0;
      if (expiresAt && expiresAt - Date.now() < 60_000) {
        try {
          const { data: refreshed } = await withAuthTimeout(client.auth.refreshSession(), 6000);
          if (refreshed?.session?.access_token) {
            return refreshed.session.access_token;
          }
        } catch {
          // If refresh fails/times out but existing token is not expired yet, still use it
          if (expiresAt > Date.now() + 5_000 && session.access_token) {
            return session.access_token;
          }
        }
      }
      return session.access_token || stored?.token || null;
    } catch {
      return stored?.token || null;
    }
  })().finally(() => {
    inFlightTokenPromise = null;
  });

  return inFlightTokenPromise;
}

export const supabase = new Proxy({} as SupabaseClient, {
  get: (target, prop) => {
    const client = getSupabase();
    if (!client) {
      if (typeof prop === 'string' && ['auth', 'from', 'storage'].includes(prop)) {
         console.warn(`Supabase ${prop} accessed but client is not configured.`);
      }
      return (target as any)[prop];
    }
    return (client as any)[prop];
  }
});

export async function signInWithGoogle() {
  const client = getSupabase();
  if (!client) {
    throw new Error("Supabase is not configured. 배포 환경(예: Vercel 환경 변수)에 VITE_SUPABASE_URL과 VITE_SUPABASE_ANON_KEY가 설정되어 있는지 확인해 주세요.");
  }
  
  const redirectTo = `${window.location.origin}/`;
  const inIframe = (() => {
    try {
      return window.self !== window.top;
    } catch {
      return true;
    }
  })();

  const { data, error } = await client.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      skipBrowserRedirect: inIframe,
      queryParams: {
        prompt: 'select_account',
      },
    }
  });

  if (error) throw error;
  return { ...data, inIframe };
}

export async function signOut() {
  const client = getSupabase();
  if (!client) return;
  
  const { error } = await client.auth.signOut();
  if (error) throw error;
}

export interface PaymentCheckResult {
  isPaid: boolean;
  error?: string;
}

async function checkPaymentViaServer(reportHash?: string): Promise<PaymentCheckResult> {
  if (typeof window === "undefined") return { isPaid: false };
  const token = await getFreshAccessToken();
  if (!token) {
    return { isPaid: false, error: "SESSION_MISSING" };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const qs = reportHash ? `?reportHash=${encodeURIComponent(reportHash)}` : "";
    const res = await fetch(`/api/check-payment${qs}`, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
      signal: controller.signal,
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) {
      return { isPaid: false, error: json?.error || `HTTP_${res.status}` };
    }
    return { isPaid: !!json?.isPremium };
  } catch (e: any) {
    return { isPaid: false, error: e?.name === "AbortError" ? "API_TIMEOUT" : String(e?.message || e) };
  } finally {
    clearTimeout(timer);
  }
}

export async function verifyPaymentStatus(userId: string, reportHash?: string): Promise<PaymentCheckResult> {
  if (reportHash && storageService.isLocalPaid(reportHash)) {
    console.log("[Supabase] Local paid status confirmed for reportHash:", reportHash);
    return { isPaid: true };
  }

  if (!userId) return { isPaid: false, error: "LOGIN_REQUIRED" };
  console.log("[Supabase] getPaymentStatus for:", userId, reportHash);
  const client = getSupabase();
  let clientError: string | undefined;

  if (client) {
    try {
      const query = client
        .from('payments')
        .select('is_premium, report_hash')
        .eq('user_id', userId);

      console.log("[Supabase] Executing query...");

      const timeoutPromise = new Promise<{ data: any; error: any }>((_, reject) =>
        setTimeout(() => reject(new Error("SUPABASE_QUERY_TIMEOUT")), 8000)
      );

      const { data, error } = await Promise.race([query, timeoutPromise as any]);

      if (error) {
        console.error("[Supabase] Error fetching payment status:", error);
        clientError = error.message || "SUPABASE_QUERY_ERROR";
      } else {
        console.log("[Supabase] Query success, data:", data);
        if (Array.isArray(data) && data.length > 0) {
          const premiumRows = data.filter((row: any) => row.is_premium);
          const hasPaid = premiumRows.some((row: any) => {
            if (!reportHash) return true;
            const rowHash = String(row.report_hash || '').trim();
            return !rowHash || rowHash === reportHash || rowHash === '*' || rowHash === 'null';
          });
          const isPremiumForUser = premiumRows.length > 0;
          if (hasPaid || isPremiumForUser) {
            if (reportHash) storageService.setPaidHash(reportHash);
            return { isPaid: true };
          }
        }
      }
    } catch (e: any) {
      clientError = e?.message || "SUPABASE_FATAL_ERROR";
      console.error(`[Supabase] ${clientError === 'SUPABASE_QUERY_TIMEOUT' ? 'Query Timed Out' : 'Fatal error'} in getPaymentStatus:`, e);
    }
  } else {
    clientError = "SUPABASE_NOT_CONFIGURED";
  }

  // Fallback to server-side check (/api/check-payment uses service role or verified session, bypassing client RLS)
  const serverRes = await checkPaymentViaServer(reportHash);
  if (serverRes.isPaid) {
    if (reportHash) storageService.setPaidHash(reportHash);
    return { isPaid: true };
  }

  if (reportHash && storageService.isLocalPaid(reportHash)) {
    return { isPaid: true };
  }

  return {
    isPaid: false,
    error: serverRes.error || clientError,
  };
}

export async function getPaymentStatus(userId: string, reportHash?: string) {
  const res = await verifyPaymentStatus(userId, reportHash);
  return res.isPaid;
}

export async function updatePaymentStatus(userId: string, isPremium: boolean, reportHash?: string, checkoutId?: string) {
  const client = getSupabase();
  
  if (reportHash && isPremium) {
    storageService.setPaidHash(reportHash);
  }

  if (!client) {
    console.warn("Supabase is not configured, updated local storage only.");
    return;
  }

  const payload: any = { 
    user_id: userId, 
    is_premium: isPremium, 
    updated_at: new Date().toISOString() 
  };

  if (reportHash) payload.report_hash = reportHash;
  if (checkoutId) payload.checkout_id = checkoutId;

  try {
    const { error } = await client
      .from('payments')
      .upsert(payload, { onConflict: 'user_id' });
    
    if (error) {
      console.warn("[Supabase] Upsert with onConflict user_id failed, trying direct update/insert:", error.message);
      const { data: existingRows } = await client
        .from('payments')
        .select('id')
        .eq('user_id', userId)
        .limit(1);
      if (Array.isArray(existingRows) && existingRows.length > 0) {
        const { error: updateErr } = await client
          .from('payments')
          .update(payload)
          .eq('id', existingRows[0].id);
        if (updateErr) {
          console.error("[Supabase] Update fallback error:", updateErr);
        }
      } else {
        const { error: insertErr } = await client
          .from('payments')
          .insert(payload);
        if (insertErr) {
          console.error("[Supabase] Insert fallback error:", insertErr);
        }
      }
    }
  } catch (err) {
    console.error("[Supabase] Error in updatePaymentStatus:", err);
  }
}
