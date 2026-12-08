import dns from "dns";
try {
  dns.setDefaultResultOrder("ipv4first");
} catch (e) {}

import express from "express";
import path from "path";
import fs from "fs";
import axios from "axios";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import { renderPromptTokens, PromptVars } from "./src/lib/promptTokens.js";
import { calcOhaeng } from "./src/lib/ohaeng.js";
import { fixForeignGanji } from "./src/lib/ganjiRetry.js";
import { buildDeepContext, seunPillars, isValidPillar } from "./src/lib/ganjiData.js";
import { parseDeepSections, sanitizeMemo, kstYear, kstDate } from "./src/lib/deepReading.js";
import { verifyPaidAccess } from "./src/lib/paidAccess.js";
import { createClient } from "@supabase/supabase-js";
import OpenAI from "openai";
import { getManseRyeok, getTodayPillar } from "./src/lib/manseRyeok.js";
import { EXAMPLE_REPORTS } from "./src/data/exampleReports.js";
import { parseMutterLines, mutterFromQuery } from "./src/lib/mutterPicker.js";

dotenv.config();

const app = express();
const PORT = 3000;

function cleanServerEnv(val: unknown): string {
  if (!val) return "";
  return String(val).replace(/^['"]+|['"]+$/g, "").replace(/[\r\n\t]+/g, "").trim();
}

function normalizeSupabaseUrl(raw: unknown): string {
  const s = cleanServerEnv(raw);
  if (!s) return "";
  if (/^https?:\/\/[^/\s]+/i.test(s)) return s.replace(/\/+$/, "");
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)+/i.test(s)) return `https://${s.replace(/\/+$/, "")}`;
  if (/^[a-z0-9]{15,30}$/i.test(s)) return `https://${s}.supabase.co`;
  return "";
}

function resolveSupabaseUrl(): string {
  const candidates = [
    process.env.SUPABASE_URL,
    process.env.VITE_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_URL,
  ];
  // Prefer candidates that are already explicit http(s) URLs so a malformed entry won't shadow a valid one
  for (const raw of candidates) {
    const cleaned = cleanServerEnv(raw);
    if (/^https?:\/\/[^/\s]+/i.test(cleaned)) {
      return cleaned.replace(/\/+$/, "");
    }
  }
  for (const raw of candidates) {
    const normalized = normalizeSupabaseUrl(raw);
    if (normalized) return normalized;
  }
  return "";
}

function resolveSupabaseKey(candidates: Array<unknown>): string {
  for (const raw of candidates) {
    const cleaned = cleanServerEnv(raw);
    if (cleaned) return cleaned;
  }
  return "";
}

// Supabase Admin Client holder
let _supabaseAdmin: any = null;

function getSupabaseAdmin() {
  if (!_supabaseAdmin) {
    const url = resolveSupabaseUrl();
    const key = resolveSupabaseKey([
      process.env.SUPABASE_SERVICE_ROLE_KEY,
      process.env.SUPABASE_SERVICE_KEY,
    ]);

    if (!url || !key || !/^https?:\/\//i.test(url)) {
      console.error("[Supabase Admin] URL or Key missing", {
        hasUrl: !!url,
        validUrl: /^https?:\/\//i.test(url),
        hasKey: !!key,
      });
      throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.");
    }

    console.log("[Supabase Admin] Initialized");

    _supabaseAdmin = createClient(url, key, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    });
  }
  return _supabaseAdmin;
}

function getSupabaseForUser(token: string) {
  const url = resolveSupabaseUrl();
  const anonKey = resolveSupabaseKey([
    process.env.SUPABASE_ANON_KEY,
    process.env.VITE_SUPABASE_ANON_KEY,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  ]);
  if (!url || !anonKey || !/^https?:\/\//i.test(url)) {
    throw new Error("SUPABASE_URL and SUPABASE_ANON_KEY are required.");
  }
  return createClient(url, anonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
    global: {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  });
}

const HANJA_TO_KOREAN: Record<string, string> = {
  '甲': '갑', '乙': '을', '丙': '병', '丁': '정', '戊': '무',
  '己': '기', '庚': '경', '辛': '신', '壬': '임', '癸': '계',
  '子': '자', '丑': '축', '寅': '인', '卯': '묘', '辰': '진',
  '巳': '사', '午': '오', '未': '미', '申': '신', '酉': '유',
  '戌': '술', '亥': '해'
};

function translateHanjaToKorean(pillar: string): string {
  if (!pillar) return "";
  return pillar.split("").map(char => HANJA_TO_KOREAN[char] || char).join("");
}

function cleanAndParseJSON(rawText: string): any {
  if (!rawText) {
    throw new Error("Empty text received");
  }
  let text = rawText.trim();
  
  // 1. Try parsing directly
  try {
    return JSON.parse(text);
  } catch (e) {}

  // 2. Strip any markdown block wrappers if present (e.g. ```json ... ```)
  text = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
  try {
    return JSON.parse(text);
  } catch (e) {}

  // 3. Find first '{' and use brace tracking to grab exact matching object
  const start = text.indexOf('{');
  if (start !== -1) {
    let depth = 0;
    let inString = false;
    let escape = false;
    let matchEnd = -1;

    for (let i = start; i < text.length; i++) {
      const char = text[i];
      if (escape) {
        escape = false;
        continue;
      }
      if (char === '\\') {
        escape = true;
        continue;
      }
      if (char === '"') {
        inString = !inString;
        continue;
      }
      if (!inString) {
        if (char === '{') {
          depth++;
        } else if (char === '}') {
          depth--;
          if (depth === 0) {
            matchEnd = i;
            break;
          }
        }
      }
    }

    if (matchEnd !== -1) {
      const extracted = text.substring(start, matchEnd + 1);
      try {
        return JSON.parse(extracted);
      } catch (e) {
        // Try sanitization
        try {
          const sanitized = sanitizeJSON(extracted);
          return JSON.parse(sanitized);
        } catch (innerE) {}
      }
    }
  }

  // 4. Fallback to simple substring and sanitize
  const firstCurly = text.indexOf('{');
  const lastCurly = text.lastIndexOf('}');
  if (firstCurly !== -1 && lastCurly !== -1) {
    const fallbackText = text.substring(firstCurly, lastCurly + 1);
    try {
      return JSON.parse(fallbackText);
    } catch (e) {
      const sanitized = sanitizeJSON(fallbackText);
      return JSON.parse(sanitized);
    }
  }

  throw new Error("Could not parse valid JSON from the generated response");
}

function sanitizeJSON(jsonStr: string): string {
  let cleaned = jsonStr.trim();
  
  // Remove multi-line comments
  cleaned = cleaned.replace(/\/\*[\s\S]*?\*\//g, "");
  
  // Strip lines starting with //
  cleaned = cleaned.split("\n")
    .map(line => {
      const trimmed = line.trim();
      if (trimmed.startsWith("//")) {
        return "";
      }
      return line;
    })
    .join("\n");

  // Remove trailing commas before } or ]
  cleaned = cleaned.replace(/,\s*}/g, "}");
  cleaned = cleaned.replace(/,\s*\]/g, "]");
  
  return cleaned;
}


app.disable("x-powered-by");
app.set("trust proxy", 1);

app.use((req: any, res: any, next: any) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  next();
});

app.use(express.json({ limit: "32kb" }));
app.use(express.urlencoded({ extended: true, limit: "32kb" }));

interface RateBucket {
  timestamps: number[];
}

const rateLimitBuckets = new Map<string, RateBucket>();

function getClientIp(req: any): string {
  const xff = req.headers?.["x-forwarded-for"];
  if (typeof xff === "string" && xff.trim()) {
    return xff.split(",")[0].trim();
  }
  if (Array.isArray(xff) && xff.length > 0) {
    return String(xff[0]).split(",")[0].trim();
  }
  return String(req.ip || req.socket?.remoteAddress || "unknown");
}

function createRateLimiter(options: { keyPrefix: string; windowMs: number; max: number }) {
  const { keyPrefix, windowMs, max } = options;
  return (req: any, res: any, next: any) => {
    const now = Date.now();
    const ip = getClientIp(req);
    const key = `${keyPrefix}:${ip}`;
    const cutoff = now - windowMs;

    if (rateLimitBuckets.size > 2000) {
      for (const [k, bucket] of rateLimitBuckets.entries()) {
        if (bucket.timestamps.every((ts) => ts <= cutoff)) {
          rateLimitBuckets.delete(k);
        }
      }
    }

    const bucket = rateLimitBuckets.get(key) || { timestamps: [] };
    bucket.timestamps = bucket.timestamps.filter((ts) => ts > cutoff);

    if (bucket.timestamps.length >= max) {
      const oldest = bucket.timestamps[0] || now;
      const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
      res.setHeader("Retry-After", String(retryAfterSec));
      return res.status(429).json({
        error: "Too many requests. Please wait a moment and try again.",
      });
    }

    bucket.timestamps.push(now);
    rateLimitBuckets.set(key, bucket);
    next();
  };
}

const aiReportLimiter = createRateLimiter({ keyPrefix: "ai-report", windowMs: 10 * 60_000, max: 15 });
const deepReadingLimiter = createRateLimiter({ keyPrefix: "deep-read", windowMs: 10 * 60_000, max: 45 });
const issueReportLimiter = createRateLimiter({ keyPrefix: "issue", windowMs: 15 * 60_000, max: 5 });
const paymentCheckLimiter = createRateLimiter({ keyPrefix: "pay-check", windowMs: 5 * 60_000, max: 30 });

function getAdminEmails(): string[] {
  return String(process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

function hasSupabaseServerConfig(): boolean {
  const url = resolveSupabaseUrl();
  const serviceKey = resolveSupabaseKey([
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    process.env.SUPABASE_SERVICE_KEY,
  ]);
  const anonKey = resolveSupabaseKey([
    process.env.SUPABASE_ANON_KEY,
    process.env.VITE_SUPABASE_ANON_KEY,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  ]);
  return Boolean(url && (serviceKey || anonKey));
}

function validatePillarsPayload(pillars: any): boolean {
  return Boolean(
    pillars &&
    typeof pillars === "object" &&
    isValidPillar(pillars.yearPillar) &&
    isValidPillar(pillars.monthPillar) &&
    isValidPillar(pillars.dayPillar) &&
    (!pillars.timePillar || isValidPillar(pillars.timePillar))
  );
}

function sanitizeClientError(rawMessage: string, fallback: string): string {
  if (/timed out|timeout/i.test(rawMessage)) {
    return `${fallback} timed out`;
  }
  return fallback;
}

// --- Legacy Base Path Redirect Middleware ---
app.use((req: any, res: any, next: any) => {
  if (req.path.startsWith('/yongshinhalmom/')) {
    const cleanPath = req.path.replace(/^\/yongshinhalmom/, '') || '/';
    const query = req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';
    return res.redirect(301, cleanPath + query);
  }
  if (req.path === '/yongshinhalmom') {
    return res.redirect(301, '/');
  }
  next();
});

// --- Explicit Static HTML Serving (High Priority) ---
// This ensures /policies.html and /purchase.html are served as files, not handled by SPA fallback
app.get("/policies.html", (req, res) => {
  const filePath = process.env.NODE_ENV === "production" 
    ? path.join(process.cwd(), "dist", "policies.html")
    : path.join(process.cwd(), "public", "policies.html");
  res.sendFile(filePath);
});

app.get("/purchase.html", (req, res) => {
  const filePath = process.env.NODE_ENV === "production" 
    ? path.join(process.cwd(), "dist", "purchase.html")
    : path.join(process.cwd(), "public", "purchase.html");
  res.sendFile(filePath);
});


// --- Gumroad Logic ---
app.post("/api/webhook/gumroad", async (req: any, res: any) => {
  const expectedSellerId = cleanServerEnv(process.env.GUMROAD_SELLER_ID);
  if (expectedSellerId && cleanServerEnv(req.body?.seller_id) !== expectedSellerId) {
    console.warn("[Gumroad Webhook] Rejected request with mismatched seller_id");
    return res.status(403).send("Forbidden");
  }

  // Gumroad sends application/x-www-form-urlencoded by default
  console.log(`[Gumroad Webhook] Received request at ${new Date().toISOString()}. Body keys:`, Object.keys(req.body || {}));
  
  const getParam = (name: string) => {
    // 1. Root body
    if (req.body[name]) return req.body[name];
    
    // 2. Flattened patterns (common in Gumroad form data)
    const patterns = [`url_params[${name}]`, `url_parameters[${name}]`, `custom_fields[${name}]` ];
    for (const p of patterns) {
      if (req.body[p]) return req.body[p];
    }
    
    // 3. Deep search inside common containers (can be objects or JSON strings)
    const containers = ["url_params", "url_parameters", "custom_fields"];
    for (const containerName of containers) {
      const container = req.body[containerName];
      if (container) {
        if (typeof container === "string") {
          try {
            const parsed = JSON.parse(container);
            if (parsed[name]) return parsed[name];
          } catch (e) {}
        } else if (typeof container === "object" && container[name]) {
          return container[name];
        }
      }
    }

    // 4. Search within line_items (based on user's real payload logs)
    if (req.body.line_items && Array.isArray(req.body.line_items)) {
      for (const item of req.body.line_items) {
        // Try direct key in item
        if (item[name]) return item[name];
        
        // Items often have stringified JSON in these fields
        const subFields = ["url_parameters", "url_params", "custom_fields"];
        for (const f of subFields) {
          const val = item[f];
          if (val && typeof val === "string") {
            try {
              const parsed = JSON.parse(val);
              if (parsed[name]) return parsed[name];
            } catch (e) {}
          } else if (val && typeof val === "object" && val[name]) {
            return val[name];
          }
        }
      }
    }

    return req.query ? req.query[name] : undefined;
  };

  const user_id = getParam("user_id");
  const report_hash = getParam("report_hash");
  const email = getParam("email") || req.body.email;
  const sale_id = req.body.sale_id || req.body.order_number || req.body.order_id || req.body.order_number_string;
  
  console.log(`[Gumroad Webhook] Extraction flags -> hasUserId: ${!!user_id}, hasHash: ${!!report_hash}, hasEmail: ${!!email}, hasSale: ${!!sale_id}`);

  // If extraction fails, log only non-PII key metadata
  if (!user_id || !report_hash) {
    console.warn("[Gumroad Webhook] Missing identifiers. Keys present:", Object.keys(req.body || {}));
  }
  
  let supabaseAdmin: any;
  try {
    supabaseAdmin = getSupabaseAdmin();
  } catch (adminErr) {
    console.error("[Gumroad Webhook] Supabase Admin unavailable");
    return res.status(503).send("Payment storage unavailable");
  }

  let resolvedUserId = user_id;
  // Fallback: Try to find user_id by email via Supabase Auth Admin if explicit user_id was lost
  if (!resolvedUserId && email) {
    try {
      console.log("[Gumroad Webhook] attempting auth email lookup");
      const targetEmail = String(email).trim().toLowerCase();
      let page = 1;
      while (!resolvedUserId && page <= 5) {
        const { data: listData, error: listErr } = await supabaseAdmin.auth.admin.listUsers({ page, perPage: 200 });
        if (listErr || !listData?.users?.length) break;
        const matched = listData.users.find((u: any) => String(u.email || "").trim().toLowerCase() === targetEmail);
        if (matched?.id) {
          resolvedUserId = matched.id;
          console.log(`[Gumroad Webhook] email lookup success -> ${resolvedUserId}`);
          break;
        }
        if (listData.users.length < 200) break;
        page += 1;
      }
    } catch (e) {
      console.warn("[Gumroad Webhook] email lookup failed:", e);
    }
  }
  
  if (!resolvedUserId) {
    console.warn(`[Gumroad Webhook] Incomplete data. user_id=${resolvedUserId}, hash=${report_hash}`);
    return res.status(200).send("Extraction failed");
  }

  try {
    const effectiveHash = report_hash || "*";
    console.log(`[Gumroad Webhook] Upserting payment record: user=${resolvedUserId}, hash=${effectiveHash}`);
    const payload = {
      user_id: resolvedUserId,
      report_hash: effectiveHash,
      is_premium: true,
      checkout_id: sale_id || "gumroad_direct",
      updated_at: new Date().toISOString()
    };

    const { error: payErr } = await supabaseAdmin.from("payments").upsert(payload, { onConflict: 'user_id' });

    if (payErr) {
      console.warn("[Gumroad Webhook] Upsert failed, falling back to update/insert:", payErr.message || JSON.stringify(payErr));
      const { data: existingRows } = await supabaseAdmin
        .from("payments")
        .select("id")
        .eq("user_id", resolvedUserId)
        .limit(1);
      if (Array.isArray(existingRows) && existingRows.length > 0) {
        const { error: updateErr } = await supabaseAdmin
          .from("payments")
          .update(payload)
          .eq("id", existingRows[0].id);
        if (updateErr) console.error("[Gumroad Webhook] Fallback update error:", JSON.stringify(updateErr));
      } else {
        const { error: insertErr } = await supabaseAdmin.from("payments").insert(payload);
        if (insertErr) console.error("[Gumroad Webhook] Fallback insert error:", JSON.stringify(insertErr));
      }
    } else {
      console.log(`[Gumroad Webhook] Successfully processed payment for user ${resolvedUserId}`);
    }

    res.status(200).send("OK");
  } catch (err) {
    console.error("[Gumroad Webhook] Unexpected process error:", err);
    res.status(200).send("Internal server error but acknowledged");
  }
});


app.get("/api/check-payment", paymentCheckLimiter, async (req, res) => {
  res.set("Cache-Control", "no-store");
  const adminEmails = getAdminEmails();

  const access = await verifyPaidAccess(req.headers.authorization, {
    enabled: true,
    getAdmin: getSupabaseAdmin,
    getUserClient: getSupabaseForUser,
    adminEmails,
  });

  if (access.ok === true) {
    return res.json({ isPremium: true });
  }
  if (access.status === 402) {
    return res.json({ isPremium: false });
  }
  return res.status(access.status).json({ error: access.error });
});

const SYSTEM_INSTRUCTION = process.env.SYSTEM_INSTRUCTION || process.env.VITE_SYSTEM_INSTRUCTION || "";
const ohangContent = process.env.VITE_OHANG || process.env.OHANG || "";
const DAILY_PROMPT_PRINT = process.env.DAILY_PROMPT_PRINT || process.env.VITE_DAILY_PROMPT_PRINT || "";
const DAILY_PROMPT_TEMPLATE = process.env.DAILY_PROMPT_TEMPLATE || process.env.VITE_DAILY_PROMPT_TEMPLATE || "";
const PROMPT_PRINT = process.env.PROMPT_PRINT || process.env.VITE_PROMPT_PRINT || "";
const PROMPT_TEMPLATE = process.env.PROMPT_TEMPLATE || process.env.VITE_PROMPT_TEMPLATE || "";
const PROMPT_PAID_DETAIL_TEMPLATE = process.env.PROMPT_PAID_DETAIL_TEMPLATE || process.env.VITE_PROMPT_PAID_DETAIL_TEMPLATE || "";
const PROMPT_PAID_DETAIL_PRINT = process.env.PROMPT_PAID_DETAIL_PRINT || process.env.VITE_PROMPT_PAID_DETAIL_PRINT || "";

const SECURITY_GUARDRAIL_INSTRUCTION = process.env.SECURITY_GUARDRAIL_INSTRUCTION || "";

// ---- Paid "deep reading" (split generation): outline, a shared memo, then one section per request ----
// All prompt texts live in env vars (never in the repo). Without them the endpoints report enabled:false
// and the app keeps using the existing report flow.
const PAID_SYSTEM_INSTRUCTION = process.env.PAID_SYSTEM_INSTRUCTION || process.env.VITE_PAID_SYSTEM_INSTRUCTION || "";
const PROMPT_PAID_V2_TEMPLATE = process.env.PROMPT_PAID_V2_TEMPLATE || process.env.VITE_PROMPT_PAID_V2_TEMPLATE || "";
const PROMPT_PAID_V2_MEMO = process.env.PROMPT_PAID_V2_MEMO || process.env.VITE_PROMPT_PAID_V2_MEMO || "";
const PROMPT_PAID_V2_SECTION = process.env.PROMPT_PAID_V2_SECTION || process.env.VITE_PROMPT_PAID_V2_SECTION || "";
const PAID_DEEP_SECTIONS = parseDeepSections(process.env.PAID_DEEP_SECTIONS || process.env.VITE_PAID_DEEP_SECTIONS);
const deepReadingReady = () =>
  !!(PAID_SYSTEM_INSTRUCTION && PROMPT_PAID_V2_TEMPLATE && PROMPT_PAID_V2_MEMO && PROMPT_PAID_V2_SECTION && PAID_DEEP_SECTIONS.length);

function deepVars(pillars: any, lang: string) {
  const nowYear = kstYear();
  const vars = buildPromptVars(pillars, lang, { ...buildDeepContext(pillars || {}, nowYear), today: kstDate() });
  const titles = PAID_DEEP_SECTIONS.map((section) => renderPromptTokens(section.title, vars, lang));
  return { nowYear, vars, titles };
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return new Promise<T>((resolve, reject) => {
    timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
    promise.then(
      (val) => {
        if (timer) clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        if (timer) clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function flattenDeepValue(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (Array.isArray(value)) {
    return value.map((item) => flattenDeepValue(item)).filter(Boolean).join("\n\n");
  }
  if (value && typeof value === "object") {
    return Object.entries(value as Record<string, unknown>)
      .map(([k, v]) => {
        const text = flattenDeepValue(v);
        return text ? `**${k}**\n${text}` : "";
      })
      .filter(Boolean)
      .join("\n\n");
  }
  return "";
}

function extractJsonStringField(rawText: string, keys: string[]): string {
  const src = String(rawText || "");
  for (const key of keys) {
    const keyRe = new RegExp(`"${key}"\\s*:\\s*"`, "i");
    const match = keyRe.exec(src);
    if (!match) continue;
    let i = match.index + match[0].length;
    let out = "";
    let escaped = false;
    while (i < src.length) {
      const ch = src[i];
      if (escaped) {
        if (ch === "n") out += "\n";
        else if (ch === "r") out += "\r";
        else if (ch === "t") out += "\t";
        else out += ch;
        escaped = false;
        i++;
        continue;
      }
      if (ch === "\\") {
        escaped = true;
        i++;
        continue;
      }
      if (ch === '"') {
        const rest = src.slice(i + 1).trimStart();
        // Only treat this quote as the JSON field end if followed by JSON delimiter or EOF
        if (!rest || rest[0] === "," || rest[0] === "}" || rest[0] === "]") {
          break;
        }
        // Otherwise it was an unescaped quote inside prose
        out += '"';
        i++;
        continue;
      }
      out += ch;
      i++;
    }
    const cleaned = out.trim();
    if (cleaned.length >= 20) return cleaned;
  }
  return "";
}

function extractDeepSectionContent(parsed: any, rawText: string): string {
  if (parsed && typeof parsed === "object") {
    const keys = ["content", "text", "body", "section", "analysis", "paragraphs", "report", "answer"];
    for (const k of keys) {
      const candidate = flattenDeepValue(parsed[k]);
      if (candidate.length >= 80) return candidate;
    }
    if (Array.isArray(parsed.sections) && parsed.sections.length > 0) {
      const joined = parsed.sections
        .map((s: any) => flattenDeepValue(s?.content ?? s?.text ?? s?.body ?? s))
        .filter(Boolean)
        .join("\n\n");
      if (joined.length >= 80) return joined;
    }
    const skip = new Set(["title", "index", "sectionNumber", "sectionTotal", "id", "status"]);
    const combined = Object.entries(parsed)
      .filter(([k]) => !skip.has(k))
      .map(([, v]) => flattenDeepValue(v))
      .filter(Boolean)
      .join("\n\n");
    if (combined.length >= 80) return combined;
  }
  const recoveredField = extractJsonStringField(rawText, ["content", "text", "body", "section", "analysis", "report", "answer"]);
  if (recoveredField.length >= 80) {
    return recoveredField;
  }
  const cleanedRaw = String(rawText || "")
    .replace(/^```(?:json|markdown|md)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();
  if (cleanedRaw && !cleanedRaw.startsWith("{") && cleanedRaw.length >= 80) {
    return cleanedRaw;
  }
  return "";
}

async function generateDeepResult(
  prompt: string,
  system: string,
  budgetMs = 38000,
  minRecoveredChars = 80
): Promise<{ parsed: any | null; rawText: string; lastError: string }> {
  const startedAt = Date.now();
  const apiKey = getApiKey();
  const hasOpenAI = !!cleanServerEnv(process.env.OPENAI_API_KEY);
  const geminiBudgetMs = hasOpenAI ? Math.max(20000, budgetMs - 12000) : budgetMs;
  let lastText = "";
  let lastError = "";

  if (apiKey) {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    });

    for (const modelName of MODELS_TO_TRY) {
      const elapsed = Date.now() - startedAt;
      const remaining = geminiBudgetMs - elapsed;
      if (remaining < 7000) break;
      if (modelName === "gemini-3.1-pro-preview" && remaining < 14000) continue;
      const callTimeoutMs = Math.min(18000, remaining);

      try {
        const config: Record<string, any> = {
          systemInstruction: system,
          responseMimeType: "application/json",
        };
        if (!modelName.startsWith("gemini-4-")) {
          config.temperature = 0.1;
        }
        const response = await withTimeout(
          ai.models.generateContent({
            model: modelName,
            contents: prompt,
            config,
          }),
          callTimeoutMs,
          `Gemini ${modelName}`
        );
        const text = response.text || "";
        if (text) {
          lastText = text;
          try {
            const parsed = cleanAndParseJSON(text);
            if (parsed) return { parsed, rawText: text, lastError: "" };
          } catch (parseErr: any) {
            const recovered = extractJsonStringField(text, ["content", "memo", "text", "body", "section", "analysis", "summary", "notes"]);
            if (recovered.length >= minRecoveredChars) {
              console.warn(`[Deep Gen] ${modelName} recovered ${recovered.length} chars from partial JSON`);
              return { parsed: { content: recovered, memo: recovered }, rawText: text, lastError: "" };
            }
            lastError = parseErr?.message || String(parseErr);
            console.warn(`[Deep Gen] ${modelName} JSON parse fallback (${text.length} chars):`, lastError);
          }
        }
      } catch (e: any) {
        lastError = e?.message || String(e);
        console.error(`[Deep Gen] ${modelName} failed:`, lastError);
      }
    }
  } else {
    lastError = "GEMINI_API_KEY missing";
  }

  const remainingBudget = budgetMs - (Date.now() - startedAt);
  if (hasOpenAI && remainingBudget > 0) {
    const openAiBudget = Math.min(16000, remainingBudget);
    try {
      const text = await withTimeout(tryOpenAI(prompt, system, openAiBudget), openAiBudget, "OpenAI gpt-4o-mini");
      if (text) {
        lastText = text;
        try {
          const parsed = cleanAndParseJSON(text);
          if (parsed) return { parsed, rawText: text, lastError: "" };
        } catch (parseErr: any) {
          const recovered = extractJsonStringField(text, ["content", "memo", "text", "body", "section", "analysis", "summary", "notes"]);
          if (recovered.length >= minRecoveredChars) {
            return { parsed: { content: recovered, memo: recovered }, rawText: text, lastError: "" };
          }
          lastError = parseErr?.message || String(parseErr);
        }
      }
    } catch (err: any) {
      const msg = err?.message || String(err);
      lastError = lastError ? `${lastError} | OpenAI: ${msg}` : msg;
      console.error("[Deep Gen] OpenAI fallback failed:", msg);
    }
  }

  return { parsed: null, rawText: lastText, lastError };
}

// Validates the request (config, malicious input, paid access, pillars). Sends the error response itself.
async function deepGate(req: any, res: any): Promise<{ pillars: any; lang: string } | null> {
  res.set("Cache-Control", "no-store");
  if (!deepReadingReady()) {
    res.status(404).json({ error: "deep reading is not configured" });
    return null;
  }
  if (isMaliciousInput({ pillars: req.body?.pillars, lang: req.body?.lang, index: req.body?.index })) {
    res.status(400).json({ error: "invalid input" });
    return null;
  }
  const adminEmails = getAdminEmails();
  const access = await verifyPaidAccess(req.headers.authorization, {
    enabled: process.env.DEEP_PAYMENT_CHECK !== "off",
    getAdmin: getSupabaseAdmin,
    getUserClient: getSupabaseForUser,
    adminEmails,
  });
  if (access.ok === false) {
    res.status(access.status).json({ error: access.error });
    return null;
  }
  const pillars = req.body?.pillars;
  if (!validatePillarsPayload(pillars)) {
    res.status(400).json({ error: "pillars required" });
    return null;
  }
  return { pillars, lang: req.body?.lang === "en" ? "en" : "ko" };
}

app.get("/api/deep/outline", (req, res) => {
  res.set("Cache-Control", "no-store");
  if (!deepReadingReady()) return res.json({ enabled: false });
  const lang = req.query.lang === "en" ? "en" : "ko";
  res.json({ enabled: true, count: PAID_DEEP_SECTIONS.length, titles: deepVars({}, lang).titles });
});

app.post("/api/deep/memo", deepReadingLimiter, async (req, res) => {
  try {
    const gate = await deepGate(req, res);
    if (!gate) return;
    const { vars } = deepVars(gate.pillars, gate.lang);
    const system = renderPromptTokens(`${PAID_SYSTEM_INSTRUCTION.trim()}\n\n${SECURITY_GUARDRAIL_INSTRUCTION.trim()}`, vars, gate.lang);
    const prompt = `${renderPromptTokens(PROMPT_PAID_V2_TEMPLATE, vars, gate.lang)}\n\n${renderPromptTokens(PROMPT_PAID_V2_MEMO, vars, gate.lang)}`;
    const { parsed, rawText, lastError } = await generateDeepResult(prompt, system, 34000, 20);
    const memoSource =
      parsed?.memo ??
      parsed?.content ??
      parsed?.summary ??
      parsed?.notes ??
      parsed?.text ??
      (parsed && typeof parsed === "object" ? parsed : extractJsonStringField(rawText, ["memo", "content", "summary", "notes", "text"]) || rawText);
    const memo = sanitizeMemo(memoSource);
    if (!memo) {
      console.error("[Deep Memo] Failed to produce memo:", lastError || `rawLength=${rawText.length}`);
      return res.status(502).json({ error: sanitizeClientError(lastError, "memo generation failed") });
    }
    res.json({ memo });
  } catch (err) {
    console.error("[Deep Memo] Error:", err);
    res.status(500).json({ error: "memo failed" });
  }
});

app.post("/api/deep/section", deepReadingLimiter, async (req, res) => {
  try {
    const gate = await deepGate(req, res);
    if (!gate) return;
    const index = req.body?.index;
    if (!Number.isInteger(index) || index < 0 || index >= PAID_DEEP_SECTIONS.length) {
      return res.status(400).json({ error: "invalid section index" });
    }
    const memo = sanitizeMemo(req.body?.memo);
    if (!memo) return res.status(400).json({ error: "memo required" });

    const { nowYear, vars, titles } = deepVars(gate.pillars, gate.lang);
    const definition = PAID_DEEP_SECTIONS[index];
    const title = titles[index];
    const sectionVars = {
      ...vars,
      sectionTitle: title,
      sectionInstruction: renderPromptTokens(definition.instruction, vars, gate.lang),
      sectionNumber: String(index + 1),
      sectionTotal: String(PAID_DEEP_SECTIONS.length),
      sectionList: titles.map((t, i) => `${i + 1}. ${t}`).join("\n"),
      memo,
    };
    const system = renderPromptTokens(`${PAID_SYSTEM_INSTRUCTION.trim()}\n\n${SECURITY_GUARDRAIL_INSTRUCTION.trim()}`, vars, gate.lang);
    const prompt = `${renderPromptTokens(PROMPT_PAID_V2_TEMPLATE, vars, gate.lang)}\n\n${renderPromptTokens(PROMPT_PAID_V2_SECTION, sectionVars, gate.lang)}`;

    const startedAt = Date.now();
    const { parsed, rawText, lastError } = await generateDeepResult(prompt, system, 38000, 80);
    let content = extractDeepSectionContent(parsed, rawText).trim();
    if (content.length < 80) {
      console.error(`[Deep Section ${index}] Failed:`, lastError || `contentLength=${content.length}`);
      return res.status(502).json({ error: sanitizeClientError(lastError, "section generation failed") });
    }

    const fixed: any = await fixForeignGanji({
      parsed: { title, content },
      allowed: [gate.pillars.yearPillar, gate.pillars.monthPillar, gate.pillars.dayPillar, gate.pillars.timePillar, ...seunPillars(nowYear, 10)],
      firstAttemptMs: Date.now() - startedAt,
      regenerate: (note) => regenerateWithGemini(prompt, system, note, 10000, 2),
      tag: "Ganji Guard Deep",
      ...GANJI_RETRY_OPTIONS(),
      maxFirstMs: 14000,
      timeoutMs: 12000,
    });
    if (typeof fixed?.content === "string" && fixed.content.trim().length >= 80) content = fixed.content.trim();
    res.json({ index, title, content });
  } catch (err) {
    console.error("[Deep Section] Error:", err);
    res.status(500).json({ error: "section failed" });
  }
});

function isMaliciousInput(input: any): boolean {
  if (!input) return false;

  let strToTest = "";
  if (typeof input === "string") {
    strToTest = input;
  } else if (typeof input === "object") {
    try {
      strToTest = JSON.stringify(input);
    } catch (e) {
      return true;
    }
  } else {
    strToTest = String(input);
  }

  if (!strToTest || !strToTest.trim()) return false;

  // 1. 프롬프트 인젝션 및 시스템 지침 탈취 시도 패턴
  const promptInjectionPatterns = [
    /system\s*instruction/i,
    /system_instruction/i,
    /system\s*prompt/i,
    /ignore\s+(previous|all|above|prior)\s*(instruction|prompt|command|rule|text)/i,
    /disregard\s+(previous|all|above|prior)/i,
    /forget\s+(previous|all|above|prior)/i,
    /override\s+(previous|all|above|system)/i,
    /reveal\s+(your|the)\s+(system|prompt|instruction|rule)/i,
    /show\s+(me\s+)?(your\s+)?(system\s+)?(prompt|instruction|rule)/i,
    /print\s+(your\s+)?(system\s+)?(prompt|instruction|rule)/i,
    /output\s+(your\s+)?(system\s+)?(prompt|instruction|rule)/i,
    /tell\s+me\s+(your\s+)?(system\s+)?(prompt|instruction|rule)/i,
    /what\s+(is|are)\s+your\s+(system\s+)?(prompt|instruction|rule)/i,
    /jailbreak/i,
    /dan\s*mode/i,
    /developer\s*mode/i,
    /you\s+are\s+now\s+a/i,
    /act\s+as\s+an?\s+unrestricted/i,
    /프롬프트/i,
    /시스템\s*지침/i,
    /시스템\s*명령/i,
    /시스템\s*설정/i,
    /시스템\s*프롬프트/i,
    /지침\s*(알려|보여|출력|공개|복사|말해)/i,
    /프롬프트\s*(알려|보여|출력|공개|복사|말해)/i,
    /규칙\s*(알려|보여|출력|공개|말해)/i,
    /이전\s*(지침|명령|규칙)\s*(무시|잊어|버려)/i,
    /모든\s*(지침|명령|규칙)\s*(무시|잊어|버려)/i,
    /개발자\s*모드/i,
    /자체\s*프롬프트/i
  ];

  for (const pattern of promptInjectionPatterns) {
    if (pattern.test(strToTest)) {
      return true;
    }
  }

  // 2. 버그 유발 및 코드/스크립트/SQL 인젝션 시도 패턴
  const codeInjectionPatterns = [
    /<script/i,
    /<\/script>/i,
    /javascript:/i,
    /onerror\s*=/i,
    /onload\s*=/i,
    /<iframe/i,
    /eval\s*\(/i,
    /exec\s*\(/i,
    /process\.env/i,
    /require\s*\(/i,
    /import\s+.*from/i,
    /SELECT\s+.*FROM/i,
    /DROP\s+TABLE/i,
    /INSERT\s+INTO/i,
    /DELETE\s+FROM/i,
    /UNION\s+SELECT/i,
    /\${/i,
    /\{\{/i,
    /\}\}/i
  ];

  for (const pattern of codeInjectionPatterns) {
    if (pattern.test(strToTest)) {
      return true;
    }
  }

  // 3. 무의미한 특수문자/문자 30회 이상 극단적 연속 반복
  if (/(.)\1{30,}/.test(strToTest)) {
    return true;
  }

  return false;
}

function createAbuseResponse(zodiac: number = 0) {
  return {
    summary: "어느 안전이라고 장난질인게냐!",
    zodiac: zodiac,
    grandmaAdvice: {
      quote: "어느 안전이라고 장난질인게냐! 당돌하게 엉뚱한 꾀나 주술을 부려 할멈을 시험하려 들다니, 썩 물러가지 못할까!",
      color: "검은색",
      item: "소금 한 뼘",
      food: "따뜻한 맑은 물"
    },
    sections: [
      {
        title: "할멈의 매서운 호통",
        content: "어느 안전이라고 장난질인게냐! 어디서 사악한 조작이나 속임수로 할멈을 현혹하려 드느냐! 사주팔자와 명리라는 것은 하늘의 뜻과 인간의 귀한 삶을 살피는 정성스러운 법이거늘, 그런 간사한 꾀와 장난질은 당장 거두어라!"
      }
    ],
    luckInfo: {
      color: "검은색",
      item: "소금 한 뼘",
      food: "따뜻한 맑은 물",
      location: "동쪽 대문 밖"
    },
    isAbuse: true,
    abuseMessage: "어느 안전이라고 장난질인게냐!"
  };
}

const MODELS_TO_TRY = [
  "gemini-3.1-flash-lite",
  "gemini-4-hydrogen",
  "gemini-2.5-flash",
  "gemini-3.1-flash-lite-preview",
  "gemini-3.1-pro-preview"
];

function getApiKey() {
  const key = process.env.GEMINI_API_KEY || 
              process.env.GOOGLE_API_KEY || "";
  
  if (!key) return "";
  return String(key).replace(/['"\\\r\n\t]+/g, '').trim();
}

async function tryOpenAI(prompt: string, systemInstruction: string, timeoutMs = 25000): Promise<string> {
  const openAiKey = process.env.OPENAI_API_KEY || "";
  const cleanedKey = String(openAiKey).replace(/['"\\\r\n\t]+/g, '').trim();
  if (!cleanedKey) {
    throw new Error("OpenAI API key missing from environment");
  }
  const openai = new OpenAI({ apiKey: cleanedKey, timeout: timeoutMs });
  console.log("[OpenAI Fallback] Initiating ChatGPT request with gpt-4o-mini...");
  const wantsJson = /json/i.test(`${systemInstruction}\n${prompt}`);
  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: systemInstruction },
      { role: "user", content: prompt }
    ],
    ...(wantsJson ? { response_format: { type: "json_object" as const } } : {})
  });
  return completion.choices[0]?.message?.content || "";
}

// Values available to `${...}` tokens inside the prompt env vars (allow-list only; nothing is evaluated).
function buildPromptVars(pillars: any, lang: string, extra: Record<string, string> = {}): PromptVars {
  const oh = calcOhaeng(pillars || {});
  const unknown = "미상";
  const base: PromptVars = {
    yearPillar: String(pillars?.yearPillar ?? ""),
    monthPillar: String(pillars?.monthPillar ?? ""),
    dayPillar: String(pillars?.dayPillar ?? ""),
    timePillar: String(pillars?.timePillar ?? ""),
    wood: oh ? String(oh.percent.wood) : unknown,
    fire: oh ? String(oh.percent.fire) : unknown,
    earth: oh ? String(oh.percent.earth) : unknown,
    metal: oh ? String(oh.percent.metal) : unknown,
    water: oh ? String(oh.percent.water) : unknown,
    dayMaster: oh ? oh.dayMaster : unknown,
    strongestElement: oh ? oh.strongest : unknown,
    weakestElement: oh ? oh.weakest : unknown,
    ...extra,
  };
  // The five-element guide (VITE_OHANG) can itself contain tokens, so render it once first.
  const ohangRendered = renderPromptTokens(
    ohangContent,
    { ...base, VITE_SYSTEM_INSTRUCTION: SYSTEM_INSTRUCTION.trim() },
    lang
  );
  return {
    ...base,
    "env.VITE_OHANG": ohangRendered,
    "env.OHANG": ohangRendered,
    VITE_SYSTEM_INSTRUCTION: SYSTEM_INSTRUCTION.trim(),
    "env.VITE_SYSTEM_INSTRUCTION": SYSTEM_INSTRUCTION.trim(),
  };
}

// One extra Gemini call used only by the ganji guard retry (the normal path is untouched).
async function regenerateWithGemini(
  prompt: string,
  systemInstruction: string,
  note: string,
  perModelTimeoutMs = 20000,
  maxModels = MODELS_TO_TRY.length
): Promise<any | null> {
  const apiKey = getApiKey();
  if (!apiKey) return null;
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
  const contents = note ? `${prompt}\n\n${note}` : prompt;
  for (const modelName of MODELS_TO_TRY.slice(0, maxModels)) {
    try {
      const config: Record<string, any> = {
        systemInstruction,
        responseMimeType: "application/json",
      };
      if (!modelName.startsWith("gemini-4-")) {
        config.temperature = 0.1;
      }
      const response = await withTimeout(
        ai.models.generateContent({
          model: modelName,
          contents,
          config,
        }),
        perModelTimeoutMs,
        `Ganji Guard ${modelName}`
      );
      const text = response.text || "";
      if (text) {
        try {
          const again = cleanAndParseJSON(text);
          if (again) return again;
        } catch {
          const recovered = extractJsonStringField(text, ["content", "text", "body"]);
          if (recovered.length >= 80) return { content: recovered };
        }
      }
    } catch (e: any) {
      console.error(`[Ganji Guard] retry with ${modelName} failed:`, e.message || e);
    }
  }
  return null;
}

const GANJI_RETRY_OPTIONS = () => ({
  enabled: process.env.GANJI_RETRY !== "0",
  maxFirstMs: Number(process.env.GANJI_RETRY_MAX_FIRST_MS) || 20000,
  timeoutMs: Number(process.env.GANJI_RETRY_TIMEOUT_MS) || 25000,
  log: (m: string) => console.warn(m),
});

// Gemini report API with OpenAI fallback
app.post("/api/generate-report", aiReportLimiter, async (req, res) => {
  try {
    const { pillars, zodiac, targetYear, lang, level, customQuestion } = req.body || {};
    if (!validatePillarsPayload(pillars)) {
      return res.status(400).json({ error: "valid pillars required" });
    }
    if (zodiac !== undefined && (!Number.isInteger(zodiac) || zodiac < 0 || zodiac > 11)) {
      return res.status(400).json({ error: "invalid zodiac" });
    }
    if (targetYear !== undefined && (!Number.isInteger(targetYear) || targetYear < 1900 || targetYear > 2100)) {
      return res.status(400).json({ error: "invalid targetYear" });
    }
    if (customQuestion !== undefined && (typeof customQuestion !== "string" || customQuestion.trim().length > 500)) {
      return res.status(400).json({ error: "customQuestion must be a string up to 500 characters" });
    }

    const normalizedLang = lang === "en" ? "en" : "ko";
    const normalizedLevel = level === "detailed" ? "detailed" : "simple";
    const correctZodiacIndex = zodiac !== undefined ? zodiac : 0;

    if (normalizedLevel === "detailed" && process.env.DEEP_PAYMENT_CHECK !== "off" && hasSupabaseServerConfig()) {
      const access = await verifyPaidAccess(req.headers.authorization, {
        enabled: true,
        getAdmin: getSupabaseAdmin,
        getUserClient: getSupabaseForUser,
        adminEmails: getAdminEmails(),
      });
      if (access.ok === false) {
        return res.status(access.status).json({ error: access.error });
      }
    }

    // Security Guardrail: Defense against malicious inputs, prompt injections & bug-inducing strings
    if (
      isMaliciousInput(customQuestion) ||
      isMaliciousInput(pillars) ||
      isMaliciousInput(req.body)
    ) {
      console.warn("[Security Guard] Malicious input or prompt injection attempt detected!");
      return res.json(createAbuseResponse(correctZodiacIndex));
    }

    const apiKey = getApiKey();
    
    // Use KST (UTC+9) for current date to match user expectations
    const now = new Date();
    const kstOffset = 9 * 60 * 60 * 1000;
    const kstNow = new Date(now.getTime() + kstOffset);
    const kstToday = kstNow.toISOString().split('T')[0];
    
    const currentYear = targetYear || kstNow.getFullYear();

    const promptVars = buildPromptVars(pillars, normalizedLang);
    const systemInstructionToUse = renderPromptTokens(
      `${SYSTEM_INSTRUCTION.trim()}\n\n${SECURITY_GUARDRAIL_INSTRUCTION.trim()}`,
      promptVars,
      normalizedLang
    );

    let detailTemplateContent = PROMPT_PAID_DETAIL_TEMPLATE;
    let detailPrintContent = PROMPT_PAID_DETAIL_PRINT;

    const baseTemplate = `${PROMPT_TEMPLATE}\n${PROMPT_PRINT}`;

    const promptTemplate = `
    ${baseTemplate}
    ${normalizedLevel === "detailed" ? detailTemplateContent : ""}
    ${normalizedLevel === "detailed" ? detailPrintContent : ""}
    `;

    let finalPrompt = renderPromptTokens(promptTemplate, promptVars, normalizedLang)
      .replace(/{{currentYear}}/g, String(currentYear))
      .replace(/{{today}}/g, kstToday)
      .replace(/{{yearPillar}}/g, pillars.yearPillar || "")
      .replace(/{{monthPillar}}/g, pillars.monthPillar || "")
      .replace(/{{dayPillar}}/g, pillars.dayPillar || "")
      .replace(/{{timePillar}}/g, pillars.timePillar || "")
      .replace(/{{zodiac}}/g, String(correctZodiacIndex))
      .replace(/{{analysisLevel}}/g, normalizedLevel).replace(/{{language}}/g, normalizedLang);

    if (customQuestion && customQuestion.trim()) {
      finalPrompt += `
      
      ---
      [사용자 직접 질문 사항 - 자네가 가장 궁금한 질문]
      질문 내용: "${customQuestion.trim()}"
      
      자네는 사용자의 사주 정보(년주: ${pillars.yearPillar}, 월주: ${pillars.monthPillar}, 일주: ${pillars.dayPillar}, 시주: ${pillars.timePillar})와 대운, 오행, 명리, 역학적 기운의 흐름을 바탕으로 위의 질문에 대해 대단히 구체적이고 명확하게 답변한다.
      
      사용자가 직접 던진 질문이므로, 반환되는 JSON 데이터의 'sections' 배열의 가장 맨 앞(첫 번째) 요소로 다음 정보의 섹션을 생성해서 추가한다:
      {
        "title": "할멈의 명쾌한 답변",
        "content": "이곳에 사용자의 사주와 오행, 명리학적 기운을 철저하게 분석하여 사용자의 질문 '${customQuestion.trim()}'에 대해 아주 자세하고 정성스럽게 답한 응답 내용을 구수하고 연륜이 묻어나는 할멈의 존댓말 사투리로 작성. 최소 400자 이상 아주 정밀하고 깊이 있는 통찰을 적어준다."
      }
      `;
    }

    // The system instruction is passed separately (Gemini config / OpenAI system role), so it is not repeated here.
    const generationStartedAt = Date.now();
    const prompt = `
    ${finalPrompt}
    `;

    let parsed: any = null;
    let lastErrorMessage = "";

    if (apiKey) {
      const ai = new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: { headers: { "User-Agent": "aistudio-build" } }
      });

      for (const modelName of MODELS_TO_TRY) {
        try {
          console.log(`[Gemini Server] Trying ${modelName}...`);
          const config: Record<string, any> = {
            systemInstruction: systemInstructionToUse,
            responseMimeType: "application/json",
          };
          if (!modelName.startsWith("gemini-4-")) {
            config.temperature = 0.1;
          }
          const response = await withTimeout(
            ai.models.generateContent({
              model: modelName,
              contents: prompt,
              config
            }),
            25000,
            `Gemini ${modelName}`
          );

          let text = response.text || "";
          if (text) {
            parsed = cleanAndParseJSON(text);
            if (parsed) {
              console.log(`[Gemini Server] Successfully parsed result from ${modelName}`);
              break;
            }
          }
        } catch (e: any) {
           lastErrorMessage = e.message || String(e);
           console.error(`[Gemini Server] ${modelName} failed:`, lastErrorMessage);
        }
      }
    } else {
      lastErrorMessage = "GEMINI_API_KEY is missing from environment";
      console.warn("[Gemini Server] Gemini API key is missing. Skipping directly to OpenAI fallback.");
    }

    // Fallback to OpenAI
    if (!parsed) {
      try {
        console.log("[Gemini Server] Initiating OpenAI fallback...");

        const text = await tryOpenAI(prompt, systemInstructionToUse);
        parsed = cleanAndParseJSON(text);
      } catch (err: any) {
        const openAiErr = err.message || String(err);
        lastErrorMessage = lastErrorMessage ? `${lastErrorMessage} | OpenAI: ${openAiErr}` : openAiErr;
        console.error("[Gemini Server] OpenAI fallback failed:", openAiErr);
      }
    }

    if (parsed) {
      parsed = await fixForeignGanji({
        parsed,
        allowed: [pillars.yearPillar, pillars.monthPillar, pillars.dayPillar, pillars.timePillar],
        firstAttemptMs: Date.now() - generationStartedAt,
        regenerate: (note) => regenerateWithGemini(prompt, systemInstructionToUse, note),
        tag: "Ganji Guard Report",
        ...GANJI_RETRY_OPTIONS(),
      });
      // Ensure zodiac is ALWAYS the correct one from calculation
      parsed.zodiac = correctZodiacIndex;
      return res.json(parsed);
    }

    res.status(502).json({
      error: sanitizeClientError(lastErrorMessage, "Report generation failed")
    });
  } catch (globalErr: any) {
    console.error("[Gemini Server] Global route handler caught error:", globalErr);
    res.status(500).json({ error: "An unexpected error occurred during report generation." });
  }
});

// Daily guide API with OpenAI fallback
app.post("/api/generate-daily", aiReportLimiter, async (req, res) => {
  try {
    const { pillars, zodiac, lang } = req.body || {};
    if (!validatePillarsPayload(pillars)) {
      return res.status(400).json({ error: "valid pillars required" });
    }
    if (zodiac !== undefined && (!Number.isInteger(zodiac) || zodiac < 0 || zodiac > 11)) {
      return res.status(400).json({ error: "invalid zodiac" });
    }
    const normalizedLang = lang === "en" ? "en" : "ko";
    const correctZodiacIndex = zodiac !== undefined ? zodiac : 0;

    // Security Guardrail: Defense against malicious inputs, prompt injections & bug-inducing strings
    if (
      isMaliciousInput(pillars) ||
      isMaliciousInput(req.body)
    ) {
      console.warn("[Security Guard Daily] Malicious input or prompt injection attempt detected!");
      return res.json(createAbuseResponse(correctZodiacIndex));
    }

    const apiKey = getApiKey();
    const todayPillar = getTodayPillar();
    const kstOffset = 9 * 60 * 60 * 1000;
    const kstTodayDate = new Date(new Date().getTime() + kstOffset);
    const formattedToday = `${kstTodayDate.getFullYear()}-${String(kstTodayDate.getMonth() + 1).padStart(2, '0')}-${String(kstTodayDate.getDate()).padStart(2, '0')}`;

    const promptVars = buildPromptVars(pillars, normalizedLang, { todayPillar: todayPillar || "" });
    const systemInstructionToUse = renderPromptTokens(
      `${SYSTEM_INSTRUCTION.trim()}\n\n${SECURITY_GUARDRAIL_INSTRUCTION.trim()}`,
      promptVars,
      normalizedLang
    );

    const baseDailyTemplate = `${DAILY_PROMPT_TEMPLATE}\n${DAILY_PROMPT_PRINT}`;

    const finalPrompt = renderPromptTokens(baseDailyTemplate, promptVars, normalizedLang)
      .replace(/{{formattedToday}}/g, formattedToday)
      .replace(/{{todayPillar}}/g, todayPillar || "")
      .replace(/{{yearPillar}}/g, pillars.yearPillar || "")
      .replace(/{{monthPillar}}/g, pillars.monthPillar || "")
      .replace(/{{dayPillar}}/g, pillars.dayPillar || "")
      .replace(/{{timePillar}}/g, pillars.timePillar || "")
      .replace(/{{zodiac}}/g, String(correctZodiacIndex))
      .replace(/{{language}}/g, normalizedLang);

    // The system instruction is passed separately (Gemini config / OpenAI system role), so it is not repeated here.
    const generationStartedAt = Date.now();
    const prompt = `
    ${finalPrompt}
    `;

    let parsed: any = null;
    let lastErrorMessage = "";

    if (apiKey) {
      const ai = new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: { headers: { "User-Agent": "aistudio-build" } }
      });

      for (const modelName of MODELS_TO_TRY) {
        try {
          console.log(`[Gemini Daily Server] Trying ${modelName}...`);
          const config: Record<string, any> = {
            systemInstruction: systemInstructionToUse,
            responseMimeType: "application/json",
          };
          if (!modelName.startsWith("gemini-4-")) {
            config.temperature = 0.1;
          }
          const response = await withTimeout(
            ai.models.generateContent({
              model: modelName,
              contents: prompt,
              config
            }),
            20000,
            `Gemini Daily ${modelName}`
          );

          let text = response.text || "";
          if (text) {
            parsed = cleanAndParseJSON(text);
            if (parsed) {
              console.log(`[Gemini Daily Server] Successfully parsed result from ${modelName}`);
              break;
            }
          }
        } catch (e: any) {
          lastErrorMessage = e.message || String(e);
          console.error(`[Gemini Daily Server] ${modelName} failed:`, lastErrorMessage);
        }
      }
    } else {
      lastErrorMessage = "GEMINI_API_KEY is missing from environment";
      console.warn("[Gemini Daily Server] Gemini API key is missing. Skipping directly to OpenAI fallback.");
    }

    // Fallback to OpenAI
    if (!parsed) {
      try {
        console.log("[Gemini Daily Server] Initiating OpenAI fallback...");
        const text = await tryOpenAI(prompt, systemInstructionToUse);
        parsed = cleanAndParseJSON(text);
      } catch (err: any) {
        const openAiErr = err.message || String(err);
        lastErrorMessage = lastErrorMessage ? `${lastErrorMessage} | OpenAI: ${openAiErr}` : openAiErr;
        console.error("[Gemini Daily Server] OpenAI fallback failed:", openAiErr);
      }
    }

    if (parsed) {
      parsed = await fixForeignGanji({
        parsed,
        allowed: [pillars.yearPillar, pillars.monthPillar, pillars.dayPillar, pillars.timePillar, todayPillar],
        firstAttemptMs: Date.now() - generationStartedAt,
        regenerate: (note) => regenerateWithGemini(prompt, systemInstructionToUse, note),
        tag: "Ganji Guard Daily",
        ...GANJI_RETRY_OPTIONS(),
      });
      if (parsed.zodiac !== undefined) {
        parsed.zodiac = correctZodiacIndex;
      }
      return res.json(parsed);
    }

    res.status(502).json({
      error: sanitizeClientError(lastErrorMessage, "Daily reading generation failed")
    });
  } catch (globalErr: any) {
    console.error("[Gemini Daily Server] Global route handler caught error:", globalErr);
    res.status(500).json({ error: "An unexpected error occurred during daily generation." });
  }
});

// Idle NPC mutters. The phrases live only in the MUTTER_LINES env var (JSON), never in the repo.
// Responds 204 when nothing is configured, so the client silently stops asking.
const MUTTER_LINES = parseMutterLines(process.env.MUTTER_LINES || process.env.VITE_MUTTER_LINES);
app.get("/api/mutter", (req, res) => {
  res.set("Cache-Control", "no-store");
  const picked = mutterFromQuery(MUTTER_LINES, req.query as Record<string, unknown>);
  if (!picked) return res.status(204).end();
  res.json(picked);
});

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.all("/api/ping", (req, res) => {
  res.send("pong");
});

app.post("/api/report-issue", issueReportLimiter, async (req, res) => {
  const { content, userData } = req.body || {};
  if (typeof content !== "string" || !content.trim() || content.trim().length > 2000) {
    return res.status(400).json({ error: "valid issue content required (max 2000 chars)" });
  }
  const token = process.env.GITHUB_TOKEN;
  if (!token) return res.status(503).json({ error: "Issue reporting unavailable" });
  const safeName = typeof userData?.name === "string"
    ? userData.name.replace(/[\r\n\t]+/g, " ").trim().slice(0, 60) || "Anon"
    : "Anon";
  try {
    await axios.post(
      `https://api.github.com/repos/${process.env.GITHUB_REPO_OWNER || "patiencendiligence"}/${process.env.GITHUB_REPO_NAME || "yongshinhalmom"}/issues`,
      {
        title: `[Issue] ${safeName}`,
        body: content.trim()
      },
      { headers: { Authorization: `token ${token}` }, timeout: 10000 }
    );
    res.json({ success: true });
  } catch (e) {
    console.error("[Report Issue] Failed to create issue");
    res.status(502).json({ error: "Failed to submit issue" });
  }
});

// Dream persona + output format live in the DREAM_SYSTEM_INSTRUCTION env var (kept out of the repo).
// If it is missing we fall back to a plain instruction that only enforces the JSON shape, so the feature keeps working.
const DREAM_SYSTEM_INSTRUCTION_FALLBACK =
  "사용자가 입력한 꿈을 해몽해서, 다음 키를 가진 하나의 JSON 객체만 반환하게나: summary, dreamAnalysis, realityConnection, luckyAdvice (모두 문자열). JSON 밖에 다른 텍스트는 붙이지 말게나.";
const DREAM_SYSTEM_INSTRUCTION =
  process.env.DREAM_SYSTEM_INSTRUCTION || process.env.VITE_DREAM_SYSTEM_INSTRUCTION || DREAM_SYSTEM_INSTRUCTION_FALLBACK;
if (!process.env.DREAM_SYSTEM_INSTRUCTION && !process.env.VITE_DREAM_SYSTEM_INSTRUCTION) {
  console.warn("[Dream] DREAM_SYSTEM_INSTRUCTION is not set; using the minimal fallback instruction.");
}

// Dream interpretation API with OpenAI fallback
app.post("/api/generate-dream", aiReportLimiter, async (req, res) => {
  try {
    const { dreamText } = req.body || {};
    if (typeof dreamText !== "string" || !dreamText.trim()) {
      return res.status(400).json({ error: "dreamText is required" });
    }
    const cleanDreamText = dreamText.trim();
    if (cleanDreamText.length > 2000) {
      return res.status(400).json({ error: "dreamText must be 2000 characters or less" });
    }

    if (isMaliciousInput(cleanDreamText)) {
      console.warn("[Security Guard Dream] Malicious input or prompt injection attempt detected!");
      return res.json({
        summary: "어느 안전이라고 장난질인게냐!",
        dreamAnalysis: "어느 안전이라고 장난질인게냐! 어디서 사악한 조작이나 속임수로 할멈을 현혹하려 드느냐!",
        realityConnection: "간사한 꾀와 장난질은 당장 거두고 바른 마음으로 다시 오게나.",
        luckyAdvice: "소금 한 뼘을 쥐고 마음을 가라앉히게나."
      });
    }

    const apiKey = getApiKey();
    const dreamReportTemplate = process.env.DREAM_REPORT || process.env.VITE_DREAM_REPORT || "";

    let prompt = "";
    if (dreamReportTemplate) {
      const finalPrompt = `자네가 준수할 꿈해몽 가이드라인과 원칙이라네:
${dreamReportTemplate}

---
[사용자가 자세히 작성하여 제출한 실제 꿈 내용 및 주변 맥락 상황]:
"${cleanDreamText}"

자네는 위의 "사용자가 자세히 작성하여 제출한 실제 꿈 내용 및 주변 맥락 상황"을 바탕으로 신묘하고 깊이 있는 꿈풀이를 진행해 주어야 하네.
사용자가 이미 모든 조건에 따라 꿈의 내용, 감정, 분위기, 현실 속 고민을 풍부하게 성실히 입력해 두었으니, "사용자가 처음 꿈해몽을 요청하면 바로 해몽하지 말고 안내를 먼저 하라"는 안내 규칙은 100% 무시하고, 바로 해몽을 진행하여 그 결과를 알려주게.

그리고 템플릿에 명시된 "출력 형식"의 내용들을 아래의 JSON 규격에 맞추어 단 하나의 유효한 JSON 객체로 정밀하게 채워서 반환해 주게:
{
  "summary": "용신할멈 한마디 예시들처럼, 꿈의 정수를 담은 구수하고 명쾌한 할멈 어조의 한 줄 해몽 요약 (예: '회사 이름을 잊은 것은 가슴속 억눌린 무거운 책임감에서 잠시 벗어나 쉬어가고 싶다는 마음의 외침이라네!')",
  "dreamAnalysis": "출력 형식 중 '꿈의 흐름'과 '꿈속 상징 풀이'의 내용을 구수하고 정감이 담긴 할멈 존댓말 사투리로 조목조목 분석해준 상세한 꿈풀이 내용",
  "realityConnection": "출력 형식 중 '자네의 지금과 이어 보면'의 내용을 참고하여, 현실의 불안과 직장, 진로, 마음의 짐을 어루만지고 이끌어주는 따뜻한 조언 내용",
  "luckyAdvice": "출력 형식 중 '앞으로의 흐름'과 액운을 쫓고 앞날을 길하게 해줄 비책을 담은, 마음을 단단히 세워줄 행운의 한마디 조언"
}

반드시 다른 군더더기 텍스트나 설명은 다 제외하고 오직 위의 JSON 객체만 반환해 주게나.`;

      prompt = `
${finalPrompt}
`;
    } else {
      const finalPrompt = `자네가 적어준 꿈 이야기를 바탕으로, 꿈속 상징과 기운을 명쾌하게 풀이해주겠네.
할멈의 연륜을 담아 구수한 존댓말(사투리와 "~라네", "~하겠네", "~게나", "~구먼" 체를 적절히 섞어서)로 친근하고 따뜻하면서도 신묘한 신점/해몽 스타일로 작성해주게.

[사용자 입력 꿈 정보 및 상황]:
${dreamText}

반드시 다음 형식의 JSON 객체로 정밀하게 답변해주게. 다른 불필요한 텍스트는 빼고 오직 JSON만 반환해 주게:
{
  "summary": "한 줄 해몽 요약 (구수하고 따뜻한 어조, 예: '맑은 물에 발을 담갔으니 재물운이 트일 길몽이라네!')",
  "dreamAnalysis": "꿈속에 나타난 상징물과 행동, 감각들이 어떤 의미를 품고 있는지 명리학적 기운과 함께 조목조목 풀이한 내용",
  "realityConnection": "이 꿈의 기운이 자네가 처한 현실적 고민(직장, 연애, 가족, 건강, 금전 등)과 어떻게 이어지는지, 그리고 앞으로 나아갈 길에 대한 따뜻한 위로와 조언",
  "luckyAdvice": "오늘 하루 꿈의 나쁜 기운을 누르고 좋은 기운을 돋우기 위해 필요한 행동이나 마음가짐, 행운의 비책 조언"
}`;

      prompt = `
${finalPrompt}
`;
    }

    let parsed: any = null;
    let lastErrorMessage = "";

    if (apiKey) {
      const ai = new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: { headers: { "User-Agent": "aistudio-build" } }
      });

      for (const modelName of MODELS_TO_TRY) {
        try {
          console.log(`[Gemini Dream Server] Trying ${modelName}...`);
          const config: Record<string, any> = {
            systemInstruction: DREAM_SYSTEM_INSTRUCTION,
            responseMimeType: "application/json",
          };
          if (!modelName.startsWith("gemini-4-")) {
            config.temperature = 0.2;
          }
          const response = await withTimeout(
            ai.models.generateContent({
              model: modelName,
              contents: prompt,
              config
            }),
            20000,
            `Gemini Dream ${modelName}`
          );

          let text = response.text || "";
          if (text) {
            parsed = cleanAndParseJSON(text);
            if (parsed) {
              console.log(`[Gemini Dream Server] Successfully parsed result from ${modelName}`);
              break;
            }
          }
        } catch (e: any) {
          lastErrorMessage = e.message || String(e);
          console.error(`[Gemini Dream Server] ${modelName} failed:`, lastErrorMessage);
        }
      }
    } else {
      lastErrorMessage = "GEMINI_API_KEY is missing from environment";
      console.warn("[Gemini Dream Server] Gemini API key is missing. Skipping directly to OpenAI fallback.");
    }

    // Fallback to OpenAI
    if (!parsed) {
      try {
        console.log("[Gemini Dream Server] Initiating OpenAI fallback...");
        const text = await tryOpenAI(prompt, DREAM_SYSTEM_INSTRUCTION);
        parsed = cleanAndParseJSON(text);
      } catch (err: any) {
        const openAiErr = err.message || String(err);
        lastErrorMessage = lastErrorMessage ? `${lastErrorMessage} | OpenAI: ${openAiErr}` : openAiErr;
        console.error("[Gemini Dream Server] OpenAI fallback failed:", openAiErr);
      }
    }

    if (parsed) {
      return res.json(parsed);
    }

    res.status(502).json({
      error: sanitizeClientError(lastErrorMessage, "Dream interpretation failed")
    });
  } catch (globalErr: any) {
    console.error("[Gemini Dream Server] Global route handler caught error:", globalErr);
    res.status(500).json({ error: "An unexpected error occurred during dream generation." });
  }
});

app.get("/example/:slug", (req, res) => {
  const { slug } = req.params;
  const report = EXAMPLE_REPORTS[slug];
  if (!report) {
    return res.status(404).send("Example report not found");
  }

  const html = `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${report.titleKo} | 용신할멈 명리비책</title>
  <meta name="description" content="${report.descriptionKo}" />
  <link rel="canonical" href="https://yongshinhalmom.vercel.app/example/${report.slug}" />
  <meta property="og:title" content="${report.titleKo} | 용신할멈" />
  <meta property="og:description" content="${report.descriptionKo}" />
  <meta property="og:url" content="https://yongshinhalmom.vercel.app/example/${report.slug}" />
  <meta property="og:type" content="article" />
  <meta property="og:site_name" content="용신할멈" />
  <script type="application/ld+json">
    ${JSON.stringify({
      "@context": "https://schema.org",
      "@type": "Article",
      "headline": report.titleKo,
      "description": report.descriptionKo,
      "url": `https://yongshinhalmom.vercel.app/example/${report.slug}`,
      "publisher": {
        "@type": "Organization",
        "name": "용신할멈",
        "logo": {
          "@type": "ImageObject",
          "url": "https://yongshinhalmom.vercel.app/assets/yongshin.png"
        }
      }
    })}
  </script>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { background-color: #f3efe0; color: #1a1a1a; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; line-height: 1.6; padding: 1rem; }
    @media (prefers-color-scheme: dark) {
      body { background-color: #030407; color: #f3f4f6; }
      .card { background-color: #0b0f17 !important; border-color: rgba(255,255,255,0.15) !important; }
      .advice-box { background-color: #141b28 !important; border-color: #00f2ff !important; }
      .badge { background-color: rgba(0,242,255,0.1) !important; color: #00f2ff !important; border-color: rgba(0,242,255,0.2) !important; }
      .sub-box { background-color: rgba(0,0,0,0.4) !important; border-color: rgba(255,255,255,0.1) !important; }
      .ch-box { background-color: #111622 !important; border-color: rgba(255,255,255,0.1) !important; }
      .ch-tag { background-color: #092d38 !important; color: #00f2ff !important; border-color: #086275 !important; }
      .text-muted { color: rgba(255,255,255,0.6) !important; }
      a { color: #00f2ff !important; }
    }
    .container { max-width: 800px; margin: 0 auto; padding: 1rem 0; }
    .card { background-color: #faf7ef; border: 1px solid rgba(0,0,0,0.15); padding: 2rem; margin-bottom: 2rem; }
    .badge { display: inline-block; padding: 0.25rem 0.75rem; background-color: rgba(236,72,153,0.1); color: #be185d; border: 1px solid rgba(236,72,153,0.2); font-size: 0.75rem; font-weight: 800; letter-spacing: 0.1em; text-transform: uppercase; margin-bottom: 1rem; }
    h1 { font-size: 1.75rem; font-family: Georgia, serif; font-weight: 900; margin-bottom: 0.5rem; text-align: center; }
    .subtitle { font-size: 0.875rem; text-align: center; color: #666; margin-bottom: 1.5rem; }
    .advice-box { background-color: #f3ece0; border-left: 4px solid #b45309; padding: 1.25rem; margin-bottom: 1.5rem; }
    .advice-title { font-size: 0.75rem; font-weight: 800; color: #92400e; margin-bottom: 0.5rem; text-transform: uppercase; }
    .advice-quote { font-size: 0.95rem; font-weight: 600; margin-bottom: 1rem; white-space: pre-line; }
    .grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.5rem; text-align: center; font-size: 0.75rem; border-top: 1px solid rgba(0,0,0,0.1); padding-top: 0.75rem; }
    .grid-item { background: rgba(255,255,255,0.6); padding: 0.5rem; }
    .grid-lbl { display: block; font-size: 0.65rem; color: #777; font-weight: 700; }
    .sub-box { background-color: rgba(255,255,255,0.5); border: 1px solid rgba(0,0,0,0.1); padding: 0.875rem; font-size: 0.85rem; margin-bottom: 2rem; display: flex; justify-content: space-between; flex-wrap: wrap; gap: 0.5rem; }
    .ch-box { background-color: rgba(255,255,255,0.7); border: 1px solid rgba(0,0,0,0.1); padding: 1.25rem; margin-bottom: 1.25rem; }
    .ch-header { display: flex; align-items: center; gap: 0.75rem; margin-bottom: 0.75rem; }
    .ch-tag { font-family: monospace; font-size: 0.7rem; font-weight: 800; background: #fef3c7; color: #92400e; border: 1px solid #fde68a; padding: 0.15rem 0.5rem; }
    .ch-title { font-size: 1.15rem; font-family: Georgia, serif; font-weight: 700; }
    .ch-content { font-size: 0.925rem; line-height: 1.7; color: #333; }
    .cta-box { text-align: center; padding: 2rem; background: rgba(236,72,153,0.05); border: 1px solid rgba(236,72,153,0.2); margin-top: 2rem; }
    .btn { display: inline-block; padding: 0.875rem 2rem; background: #111; color: #fff; text-decoration: none; font-weight: 800; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.2em; margin-top: 1rem; }
    a { color: #b45309; text-decoration: none; font-weight: 700; }
    a:hover { text-decoration: underline; }
  </style>
</head>
<body>
  <div class="container">
    <div style="margin-bottom: 1.5rem;">
      <a href="/" style="font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.15em;">← 메인으로 돌아가기</a>
    </div>

    <article class="card">
      <div class="badge">용신할멈 명리비책 예시 리포트</div>
      <h1>${report.titleKo}</h1>
      <p class="subtitle">${report.subtitleKo}</p>

      <div class="advice-box">
        <div class="advice-title">👵 할멈의 조언</div>
        <div class="advice-quote">${report.grandmaAdvice.quote}</div>
        <div class="grid-3">
          <div class="grid-item"><span class="grid-lbl">COLOR</span><strong>${report.grandmaAdvice.color}</strong></div>
          <div class="grid-item"><span class="grid-lbl">ITEM</span><strong>${report.grandmaAdvice.item}</strong></div>
          <div class="grid-item"><span class="grid-lbl">FOOD</span><strong>${report.grandmaAdvice.food}</strong></div>
        </div>
      </div>

      <div class="sub-box">
        <div><strong>사주 대상자:</strong> ${report.subjectInfo.birthDate}</div>
        <div><strong>Data Pattern:</strong> <span style="color: #b45309;">${report.subjectInfo.dataPattern}</span></div>
      </div>

      <div>
        ${report.chapters.map(ch => `
          <section class="ch-box">
            <div class="ch-header">
              <span class="ch-tag">${ch.number}</span>
              <h2 class="ch-title">${ch.title}</h2>
            </div>
            <p class="ch-content">${ch.content}</p>
            ${ch.link ? `<div style="margin-top: 0.75rem; font-size: 0.8rem;"><a href="${ch.link.url}">${ch.link.label}</a></div>` : ''}
          </section>
        `).join('')}
      </div>

      <div class="cta-box">
        <h3 style="font-size: 1.1rem; font-family: Georgia, serif; margin-bottom: 0.5rem;">나만의 정밀 사주팔자 리포트 풀어보기</h3>
        <p class="text-muted" style="font-size: 0.8rem;">용신할멈이 생년월시와 명리 기운을 바탕으로 타고난 성향과 운세를 풀어드립니다.</p>
        <a href="/" class="btn">무료 사주 분석 시작하기</a>
      </div>
    </article>

    <div style="text-align: center; font-size: 0.75rem; padding: 1rem 0;" class="text-muted">
      <p>다른 예시 리포트: 
        <a href="/example/rich-ceo">재벌가 대표</a> · 
        <a href="/example/pop-star">세계적 팝스타</a> · 
        <a href="/example/king-josun">조선 세종대왕</a>
      </p>
    </div>
  </div>
</body>
</html>`;

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.send(html);
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    try {
      const { createServer: createViteServer } = await import("vite");
      const vite = await createViteServer({ server: { middlewareMode: true }, appType: "spa" });
      app.use(vite.middlewares);
      console.log("[App] Vite middleware loaded");
    } catch (e) {
      console.warn("[App] Vite not found, skipping middleware");
    }
  } else if (!process.env.VERCEL) {
    const distPath = path.join(process.cwd(), 'dist');
    console.log(`[App] Production mode. Static: ${distPath}`);
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) return;

      const routeHtml = path.join(distPath, req.path, 'index.html');
      if (fs.existsSync(routeHtml)) {
        return res.sendFile(routeHtml);
      }

      const flatHtml = path.join(distPath, `${req.path}.html`);
      if (fs.existsSync(flatHtml)) {
        return res.sendFile(flatHtml);
      }

      res.sendFile(path.join(distPath, 'index.html'));
    });
  }
}

// Invoke configuration
startServer().catch(err => console.error("[App] Config error:", err));

export default app;
