/**
 * Prompt evaluation: runs fixed sample birth data through the report and daily endpoints of a RUNNING
 * server (needs your API keys), saves the raw outputs, and scores them with simple automatic checks.
 *
 *   npm run dev                                              # in another terminal
 *   npx tsx scripts/eval-prompts.ts --label before           # run the current prompts
 *   (change the prompt env vars, restart the server)
 *   npx tsx scripts/eval-prompts.ts --label after
 *   npx tsx scripts/eval-prompts.ts --compare before after
 *
 * Options: --base http://localhost:3000   --only report|daily   --samples samples.json   --out eval-out
 * samples.json: [{ "id": "a", "date": "1990-05-15", "time": "12:00", "lunar": false }, ...]
 */
import fs from "node:fs";
import path from "node:path";
import { getManseRyeok, getTodayPillar } from "../src/lib/manseRyeok";
import { checkReport, checkDaily } from "./evalChecks";

const DEFAULT_SAMPLES = [
  { id: "s1", date: "1990-05-15", time: "12:00", lunar: false },
  { id: "s2", date: "1985-11-23", time: "07:30", lunar: false },
  { id: "s3", date: "1962-08-03", time: "03:30", lunar: true },
  { id: "s4", date: "2000-01-01", time: "23:40", lunar: false },
  { id: "s5", date: "1978-03-09", time: "18:10", lunar: false },
  { id: "s6", date: "1995-09-30", time: "09:00", lunar: false },
];

const argv = process.argv.slice(2);
const opt = (name: string, fallback = "") => { const i = argv.indexOf(`--${name}`); return i >= 0 && argv[i + 1] ? argv[i + 1] : fallback; };
const outDir = opt("out", "eval-out");

function mean(rows: any[], key: string) {
  const vals = rows.map((r) => r[key]).filter((v) => typeof v === "number" || typeof v === "boolean").map(Number);
  return vals.length ? +(vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2) : null;
}

async function post(base: string, route: string, body: unknown) {
  const t0 = Date.now();
  try {
    const res = await fetch(`${base}${route}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const json = await res.json().catch(() => null);
    return { ok: res.ok, status: res.status, json, ms: Date.now() - t0 };
  } catch (e: any) {
    return { ok: false, status: 0, json: null, ms: Date.now() - t0, error: String(e?.message || e) };
  }
}

async function run() {
  const label = opt("label");
  if (!label) throw new Error("--label is required");
  const base = opt("base", "http://localhost:3000");
  const only = opt("only");
  const samples = opt("samples") ? JSON.parse(fs.readFileSync(opt("samples"), "utf8")) : DEFAULT_SAMPLES;
  const dir = path.join(outDir, label);
  fs.mkdirSync(dir, { recursive: true });
  const todayPillar = getTodayPillar();
  const report: any[] = [], daily: any[] = [];

  for (const s of samples) {
    const m = getManseRyeok(s.date, s.time, !!s.lunar);
    if (!m) { console.warn(`[skip] ${s.id}: pillar calculation failed`); continue; }
    const pillars = { yearPillar: m.pillars.year, monthPillar: m.pillars.month, dayPillar: m.pillars.day, timePillar: m.pillars.time };
    if (only !== "daily") {
      const r = await post(base, "/api/generate-report", { pillars, zodiac: m.zodiac, lang: "ko", level: "simple" });
      fs.writeFileSync(path.join(dir, `${s.id}.report.json`), JSON.stringify(r.json, null, 2));
      report.push({ id: s.id, httpOk: r.ok, ms: r.ms, ...(r.json ? checkReport(r.json, pillars) : {}) });
      console.log(`report ${s.id}: http ${r.status} ${r.ms}ms`);
    }
    if (only !== "report") {
      const r = await post(base, "/api/generate-daily", { pillars, zodiac: m.zodiac, lang: "ko" });
      fs.writeFileSync(path.join(dir, `${s.id}.daily.json`), JSON.stringify(r.json, null, 2));
      daily.push({ id: s.id, httpOk: r.ok, ms: r.ms, ...(r.json ? checkDaily(r.json, pillars, todayPillar) : {}) });
      console.log(`daily  ${s.id}: http ${r.status} ${r.ms}ms`);
    }
  }
  const keys = (rows: any[]) => [...new Set(rows.flatMap((r) => Object.keys(r)))].filter((k) => k !== "id");
  const summary = {
    label, when: new Date().toISOString(),
    report: Object.fromEntries(keys(report).map((k) => [k, mean(report, k)])),
    daily: Object.fromEntries(keys(daily).map((k) => [k, mean(daily, k)])),
    rows: { report, daily },
  };
  fs.writeFileSync(path.join(dir, "summary.json"), JSON.stringify(summary, null, 2));
  console.log("\n== averages (booleans: 1 = pass) =="); console.table({ report: summary.report, daily: summary.daily });
  console.log(`saved to ${dir}/`);
}

function compare(a: string, b: string) {
  const load = (l: string) => JSON.parse(fs.readFileSync(path.join(outDir, l, "summary.json"), "utf8"));
  const A = load(a), B = load(b);
  for (const kind of ["report", "daily"] as const) {
    const ks = [...new Set([...Object.keys(A[kind] || {}), ...Object.keys(B[kind] || {})])];
    if (!ks.length) continue;
    console.log(`\n== ${kind}: ${a} -> ${b} ==`);
    console.table(Object.fromEntries(ks.map((k) => [k, { [a]: A[kind][k], [b]: B[kind][k], diff: typeof A[kind][k] === "number" && typeof B[kind][k] === "number" ? +(B[kind][k] - A[kind][k]).toFixed(2) : "" }])));
  }
  console.log("\nLower is better: foreignGanji, bannedAddress, bannedTerms, ms. Higher is better: the *Ok / *Parsable / headersInOrder flags, monthsFound (12), toneRatio.");
}

const cmp = argv.indexOf("--compare");
(cmp >= 0 ? Promise.resolve(compare(argv[cmp + 1], argv[cmp + 2])) : run()).catch((e) => { console.error(e.message || e); process.exit(1); });
