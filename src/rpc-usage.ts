// RPC providers' usage and the bulk jobs' budget: how much of each plan is used and left, so jobs stay within the limits.
//   npm run rpc-usage                     # print each endpoint's usage; save a snapshot to data/usage/history.json (push-data shares it)
// Library: `applyBudgets()` (ledger, early-buyers, bots call it at start) gives each endpoint a budget for this job; the pool (rpc.ts) stops sending
// to an endpoint that reaches it, and `poolExhausted()` tells the job to save and stop.
//
// Providers (only hosts and numbers are ever printed or saved, never keys):
// - Helius: Admin API `GET https://admin-api.helius.xyz/v0/admin/projects/{id}/usage`, header X-Api-Key = the key in the Helius RPC URL, project id from
//   env HELIUS_PROJECT_ID, HELIUS_PROJECT_ID_2, … (Helius dashboard → project; one per account, each key finds its own). Unit: credits (standard RPC calls: 1 each). Fields used: creditsUsed, creditsRemaining,
//   subscriptionDetails.creditsLimit, subscriptionDetails.plan, creditCycle.end.
// - Alchemy: Usage API `GET https://admin-api.alchemy.com/v1/usage/summary`, header `Authorization: Bearer <ALCHEMY_ADMIN_KEY>` (an Access Key with
//   usage read, not the app key). Unit: compute units (CU). Fields: data.totals.monthToDate.amount, data.usageLimit.{limit,remaining} when a cap is
//   set, data.billingPeriod.endTime. Without a cap, the monthly allowance comes from env ALCHEMY_MONTHLY_CU (if set).
// - Others (e.g. Chainstack, the public RPC): no usage API used: "unknown", no budget.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { hostOf, poolSummary, rpcUrls, setBudget } from "./rpc";

const ENV = process.env;
export interface Usage { host: string; provider: string; unit: string; used: number; limit: number | null; remaining: number | null; plan?: string; cycleEnd?: string; error?: string }

/** Cost of one successful request in the provider's unit (Helius credits; Alchemy CU from its price table, 2026-12). */
export function costOf(provider: string, method: string): number {
  if (provider === "alchemy") return ({ getTransaction: 40, getSignaturesForAddress: 40, getMultipleAccounts: 20, getSlot: 20, getAccountInfo: 10 } as Record<string, number>)[method] ?? 40;
  if (provider === "helius") return method === "getTransactionsForAddress" ? 10 : 1; // gTFA: 10 per 100 full txs (rpc() multiplies by the hundreds returned)
  return 1;
}
export const providerOf = (url: string) => /helius/i.test(hostOf(url)) ? "helius" : /alchemy/i.test(hostOf(url)) ? "alchemy" : "other";
const clean = (t: string) => t.replace(/(https?|wss?):\/\/\S+/g, "<url>").replace(/[A-Za-z0-9_-]{24,}/g, "<…>").slice(0, 120);

/** Helius project ids, one per account: HELIUS_PROJECT_ID, then HELIUS_PROJECT_ID_2 … _9 (each may also hold several, comma- or space-separated). */
export function heliusProjects(vars: Record<string, string | undefined> = ENV): string[] {
  const names = ["HELIUS_PROJECT_ID", ...Array.from({ length: 8 }, (_, i) => `HELIUS_PROJECT_ID_${i + 2}`)];
  return [...new Set(names.flatMap((n) => (vars[n] ?? "").split(/[\s,]+/).filter(Boolean)))];
}

/** Parses a Helius project-usage response (pure; tested). */
export function parseHelius(host: string, j: any): Usage {
  const limit = j?.subscriptionDetails?.creditsLimit;
  return { host, provider: "helius", unit: "credits", used: Number(j.creditsUsed ?? 0), remaining: j.creditsRemaining ?? null,
    limit: typeof limit === "number" ? limit : null, plan: j?.subscriptionDetails?.plan, cycleEnd: j?.creditCycle?.end };
}
/** Parses an Alchemy usage-summary response (pure; tested). A hard cap (usageLimit) wins over the configured monthly allowance. */
export function parseAlchemy(host: string, j: any, monthlyCu?: number): Usage {
  const d = j?.data ?? {}, used = Number(d?.totals?.monthToDate?.amount ?? 0), cap = d?.usageLimit;
  const limit = cap && cap.unit === "CU" ? Number(cap.limit) : monthlyCu ?? null;
  const remaining = cap && cap.unit === "CU" && cap.remaining !== undefined ? Number(cap.remaining) : limit !== null ? Math.max(0, limit - used) : null;
  return { host, provider: "alchemy", unit: "CU", used, limit, remaining, cycleEnd: d?.billingPeriod?.endTime?.slice(0, 10) };
}

async function getJson(url: string, headers: Record<string, string>): Promise<any> {
  const r = await fetch(url, { headers, signal: AbortSignal.timeout(20_000) });
  const text = await r.text();
  if (!r.ok) throw new Error(`HTTP ${r.status} ${clean(text)}`);
  return JSON.parse(text);
}

/** Usage of every configured endpoint (unknown where the provider or its admin credentials aren't available). */
export async function fetchUsage(): Promise<Usage[]> {
  const out: Usage[] = [];
  for (const url of rpcUrls()) {
    const host = hostOf(url), provider = providerOf(url);
    const unknown = (why: string): Usage => ({ host, provider, unit: provider === "alchemy" ? "CU" : "credits", used: NaN, limit: null, remaining: null, error: why });
    try {
      if (provider === "helius") {
        const key = new URL(url).searchParams.get("api-key"), projects = heliusProjects();
        if (!key) { out.push(unknown("no api-key in the Helius URL")); continue; }
        if (!projects.length) { out.push(unknown("HELIUS_PROJECT_ID not set")); continue; }
        // Several Helius accounts (2026-12-05): each key reads its own project's usage. The admin API refuses a key that isn't the project's, so try
        // each project id until one answers. Hosts must differ per account (e.g. mainnet. and the Gatekeeper beta.): budgets are per host.
        let got: Usage | undefined, err = "";
        for (const project of projects) {
          try { got = parseHelius(host, await getJson(`https://admin-api.helius.xyz/v0/admin/projects/${encodeURIComponent(project)}/usage`, { "X-Api-Key": key })); break; }
          catch (e) { err = clean((e as Error).message); }
        }
        out.push(got ?? unknown(err || "usage unknown"));
      } else if (provider === "alchemy") {
        const admin = (ENV["ALCHEMY_ADMIN_KEY"] ?? "").trim(), monthly = Number(ENV["ALCHEMY_MONTHLY_CU"] ?? "") || undefined;
        if (!admin) { out.push(unknown("ALCHEMY_ADMIN_KEY not set")); continue; }
        out.push(parseAlchemy(host, await getJson("https://admin-api.alchemy.com/v1/usage/summary", { Authorization: `Bearer ${admin}` }), monthly));
      } else out.push(unknown("no usage API for this provider"));
    } catch (e) { out.push(unknown(clean((e as Error).message))); }
  }
  return out;
}

/**
 * This job's budget per endpoint, in the provider's unit: keep `reserve` of the plan for the collector, and pace the rest over the days left in
 * the cycle (at most `pace` days' worth now). Pure; tested. Null = no budget (usage unknown).
 */
export function jobBudget(u: Usage, today: Date, reserve = 0.2, pace = 2): number | null {
  if (u.remaining === null || !Number.isFinite(u.remaining)) return null;
  const spare = u.remaining - (u.limit ? reserve * u.limit : 0);
  const end = u.cycleEnd ? Date.parse(u.cycleEnd + (u.cycleEnd.length === 10 ? "T00:00:00Z" : "")) : NaN;
  const daysLeft = Number.isFinite(end) ? Math.max(1, (end - today.getTime()) / 86_400_000) : 30;
  return Math.max(0, Math.floor(Math.min(spare, (pace * u.remaining) / daysLeft)));
}

export const usageLine = (u: Usage) => u.error ? `${u.host}: usage unknown (${u.error})`
  : `${u.host}: ${u.plan ? `${u.plan} plan, ` : ""}${u.used.toLocaleString("en-US")} ${u.unit} used`
    + `${u.limit !== null ? ` of ${u.limit.toLocaleString("en-US")} (${((100 * u.used) / u.limit).toFixed(1)}%)` : ""}`
    + `${u.remaining !== null ? `, ${u.remaining.toLocaleString("en-US")} left` : ""}${u.cycleEnd ? `, cycle ends ${u.cycleEnd}` : ""}`;

/** For bulk jobs: read usage, give each endpoint this job's budget, print it. Never throws (a job without usage data runs unbudgeted). */
export async function applyBudgets(job: string, opts: { reserve?: number; pace?: number } = {}): Promise<void> {
  let usage: Usage[];
  try { usage = await fetchUsage(); } catch (e) { console.log(`${job}: usage check failed (${(e as Error).message}); running without budgets`); return; }
  for (const [i, u] of usage.entries()) { // fetchUsage() returns one entry per rpcUrls() endpoint, in order
    const b = jobBudget(u, new Date(), opts.reserve, opts.pace);
    if (b !== null) setBudget(u.host, b, (method: string) => costOf(u.provider, method), i);
    console.log(`${job} budget: ${usageLine(u)}${b !== null ? ` → this job may use ${b.toLocaleString("en-US")} ${u.unit}` : " → no budget"}`);
  }
  saveSnapshot(usage);
}

/** Appends a snapshot to data/usage/history.json (hosts and numbers only; push-data shares it on the data branch). */
export function saveSnapshot(usage: Usage[]) {
  const f = "data/usage/history.json";
  let hist: { at: string; usage: Usage[] }[] = [];
  try { if (existsSync(f)) hist = JSON.parse(readFileSync(f, "utf8")); } catch { hist = []; }
  hist.push({ at: new Date().toISOString(), usage: usage.map((u) => ({ ...u, used: Number.isFinite(u.used) ? u.used : (null as any) })) });
  mkdirSync("data/usage", { recursive: true }); writeFileSync(f, JSON.stringify(hist.slice(-1000), null, 1));
}

if (require.main === module) {
  (async () => {
    const usage = await fetchUsage();
    for (const u of usage) console.log(`${usageLine(u)}${jobBudget(u, new Date()) !== null ? `; a bulk job now may use ${jobBudget(u, new Date())!.toLocaleString("en-US")} ${u.unit}` : ""}`);
    saveSnapshot(usage);
    void poolSummary;
  })().catch((e) => { console.error(clean((e as Error).message)); process.exit(1); });
}
