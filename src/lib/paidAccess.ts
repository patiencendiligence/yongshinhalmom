/**
 * Server-side check that the caller is a paying user, mirroring the client rule
 * "any premium payment row for the user" (admin / test accounts are allowed).
 */
export interface PaidAccessDeps {
  enabled: boolean;
  getAdmin: () => any;
  getUserClient?: (token: string) => any;
  adminEmails: string[];
}
export type PaidAccessResult = { ok: true; userId?: string } | { ok: false; status: 401 | 402 | 503; error: string };

export async function verifyPaidAccess(authHeader: string | undefined, deps: PaidAccessDeps): Promise<PaidAccessResult> {
  if (!deps.enabled) return { ok: true };
  const token = /^Bearer\s+(.+)$/i.exec(authHeader || "")?.[1]?.trim();
  if (!token) return { ok: false, status: 401, error: "login required" };
  let client: any;
  try {
    client = deps.getAdmin();
  } catch {
    if (deps.getUserClient) {
      try {
        client = deps.getUserClient(token);
      } catch {
        client = null;
      }
    }
  }
  if (!client) {
    return { ok: false, status: 503, error: "payment check unavailable" };
  }
  try {
    const { data, error } = await client.auth.getUser(token);
    const user = data?.user;
    if (error || !user?.id) return { ok: false, status: 401, error: "invalid session" };
    const email = String(user.email || "").toLowerCase();
    if (email && deps.adminEmails.map((e) => e.toLowerCase()).includes(email)) return { ok: true, userId: user.id };
    const res = await client.from("payments").select("is_premium").eq("user_id", user.id).eq("is_premium", true).limit(1);
    if (res.error) return { ok: false, status: 503, error: "payment check failed" };
    return Array.isArray(res.data) && res.data.length > 0
      ? { ok: true, userId: user.id }
      : { ok: false, status: 402, error: "payment required" };
  } catch {
    return { ok: false, status: 503, error: "payment check failed" };
  }
}
