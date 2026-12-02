// Deployment features computed in code from the recorded data: no API, deterministic, free.
// They describe what the deployer chose (name, ticker, buy size, timing, how often they launch) so the backtest can compare
// how each kind of launch did. Keyword lists are deliberately small and editable; extend them as patterns show up in the data.
import type { CoinRecord } from "./types";
import { istHour } from "./time";

/** Tickers of well-known memecoins; a new coin reusing one is a copycat. Uppercase, letters/digits only. */
export const KNOWN_TICKERS = new Set(["PEPE", "DOGE", "SHIB", "BONK", "WIF", "POPCAT", "MEW", "BOME", "FLOKI", "BRETT", "TRUMP", "MELANIA",
  "FARTCOIN", "PNUT", "GOAT", "MOODENG", "CHILLGUY", "SPX", "GIGA", "MOG", "NEIRO", "TURBO", "WOJAK", "PENGU", "AI16Z", "ZEREBRO", "TROLL",
  "USELESS", "PUMP", "BTC", "ETH", "SOL", "BNB", "XRP"]);

/** Theme keywords, matched as whole words (or ticker) in the lowercased name. First matching theme wins. */
const THEMES: [string, string[]][] = [
  ["animal", ["dog", "doge", "inu", "cat", "kitty", "frog", "pepe", "monkey", "ape", "penguin", "bear", "bull", "fish", "shark", "bird", "duck",
    "hippo", "rat", "mouse", "wolf", "fox", "lion", "tiger", "panda", "goat", "horse", "pig", "cow", "snake", "puppy", "hamster", "capybara", "otter"]],
  ["ai/tech", ["ai", "agent", "gpt", "bot", "robot", "neural", "quantum", "cyber", "tech", "llm", "claude", "grok", "openai", "agi", "data", "app"]],
  ["politics", ["trump", "maga", "biden", "president", "election", "vote", "america", "usa", "kamala", "putin", "congress", "senate", "war"]],
  ["celebrity", ["elon", "musk", "kanye", "ye", "drake", "taylor", "swift", "mrbeast", "tate", "ronaldo", "messi", "cz", "saylor", "vitalik"]],
  ["crypto/money", ["sol", "solana", "btc", "bitcoin", "eth", "coin", "cash", "money", "dollar", "bank", "moon", "pump", "gem", "rich", "gold",
    "million", "billion", "x100", "100x", "1000x", "token"]],
  ["food", ["pizza", "burger", "taco", "banana", "apple", "cake", "cookie", "coffee", "rice", "sushi", "donut", "bread", "cheese", "noodle"]],
];
const SPAM_WORDS = new Set(["test", "testing", "asdf", "qwerty", "aaa", "abc", "xxx", "token", "coin", "name", "ticker", "tst"]);

const alnum = (s: string) => s.normalize("NFKC").toUpperCase().replace(/[^\p{L}\p{N}]/gu, "");
const words = (s: string) => s.normalize("NFKC").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);

export function script(name: string): string {
  if (/\p{Extended_Pictographic}/u.test(name) && !/[\p{L}]/u.test(name.replace(/\p{Extended_Pictographic}/gu, ""))) return "emoji only";
  if (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(name)) return "CJK";
  if (/\p{Script=Cyrillic}/u.test(name)) return "Cyrillic";
  if (/[\p{Script=Arabic}\p{Script=Hebrew}]/u.test(name)) return "Arabic/Hebrew";
  if (/\p{Script=Latin}/u.test(name)) return /\p{Extended_Pictographic}/u.test(name) ? "Latin + emoji" : "Latin";
  return "other";
}

export function theme(name: string, symbol: string): string {
  const w = new Set([...words(name), symbol.toLowerCase()]);
  for (const [t, kws] of THEMES) if (kws.some((k) => w.has(k))) return t;
  return "no keyword";
}

/** Test names, keyboard mashing, placeholders. */
export function looksSpam(name: string, symbol: string): boolean {
  const n = alnum(name), s = alnum(symbol);
  if (n.length <= 1) return true;
  if (SPAM_WORDS.has(n.toLowerCase()) || SPAM_WORDS.has(s.toLowerCase())) return true;
  if (/(.)\1{3,}/u.test(n)) return true;                                  // aaaa, 1111
  if (/^[A-Z]{6,}$/.test(n) && !/[AEIOUY]/.test(n)) return true;          // long Latin with no vowels: keyboard mash
  return false;
}

/** The ticker is clearly derived from the name: equal, a prefix, the initials, or an in-order subsequence starting with the same letter. */
export function tickerMatches(name: string, symbol: string): boolean {
  const n = alnum(name), s = alnum(symbol);
  if (!n || !s) return false;
  if (n === s || n.startsWith(s) || s.startsWith(n)) return true;
  const initials = words(name).map((w) => w[0]?.toUpperCase() ?? "").join("");
  if (initials === s) return true;
  if (s[0] !== n[0]) return false;
  let i = 0; for (const ch of n) if (ch === s[i]) i++;
  return i === s.length;
}

export function devBuyBucket(c: CoinRecord): string {
  if (c.devTokens0 <= 0) return "no dev buy";
  const sol = c.devSol0;
  if (!sol) return "dev buy (other quote)";
  return sol < 0.5 ? "< 0.5 SOL" : sol <= 2 ? "0.5–2 SOL" : sol <= 5 ? "2–5 SOL" : "> 5 SOL";
}

export interface Features {
  theme: string; script: string; spam: boolean; tickerMatch: boolean; knownTicker: boolean;
  // Hindsight (they count coins created AFTER this one, e.g. copycats of a coin that pumped): describe, but a launch rule can't use them.
  tickerReuse: string;   // how many other coins used the same ticker within ±60 min of this one
  trendRole: string;     // for reused tickers: the first coin with it in that window, or a follower
  deployerCoins: string; // how many coins this deployer launched in the dataset
  deployerRank: string;  // this deployer's first coin, or a later one
  // Known at launch (only coins created in the 60 min BEFORE this one; "history unknown" when the data doesn't cover that hour, e.g. a run's first hour).
  tickerBefore: string;   // coins with the same ticker in the previous 60 min
  deployerBefore: string; // coins this deployer launched in the previous 60 min
  devBuy: string; hourIst: string; hasUri: string;
  tool: string;           // launch tool, from the metadata URI's host (2026-12-02): j7m.io = Axiom (images on Axiom's CDN), ipfs.io = pump.fun's own upload
}

// Metadata hosts → the tool that launched the coin. Known at launch (it is the dev's choice of tool). Hosts not listed here are "other host".
const TOOLS: Record<string, string> = { "j7m.io": "Axiom (j7m.io)", "ipfs.io": "pump.fun site (ipfs.io)", "meta.uxento.io": "Uxento", "m.rapidlaunch.io": "RapidLaunch" };
export const toolOf = (uri?: string) => { if (uri === undefined) return "not recorded"; if (!uri) return "no URI";
  try { const h = new URL(uri).host; return TOOLS[h] ?? (/pinata|filebase|ipfs|turbo-gateway|arweave|irys/.test(h) ? "other IPFS/Arweave host" : "other host"); } catch { return "other host"; } };

/** Features for every coin; tickerReuse and deployer counts look at all coins passed in (all types, all runs). */
export function computeFeatures(coins: CoinRecord[]): Map<string, Features> {
  const byTicker = new Map<string, CoinRecord[]>(), byDeployer = new Map<string, CoinRecord[]>();
  for (const c of coins) {
    const t = alnum(c.symbol); if (t) byTicker.set(t, [...(byTicker.get(t) ?? []), c]);
    const d = c.deployer ?? c.creator; byDeployer.set(d, [...(byDeployer.get(d) ?? []), c]);
  }
  for (const l of [...byTicker.values(), ...byDeployer.values()]) l.sort((x, y) => x.t0 - y.t0);
  // The previous hour is covered when the data has a coin created 55–60 min earlier (runs have ~17 creates/min; between runs there are none).
  const t0s = coins.map((c) => c.t0).sort((x, y) => x - y);
  const covered = (t: number) => { let lo = 0, hi = t0s.length; while (lo < hi) { const m = (lo + hi) >> 1; if (t0s[m] < t - 3600) lo = m + 1; else hi = m; } return lo < t0s.length && t0s[lo] <= t - 3300; };
  const before = (l: CoinRecord[], c: CoinRecord) => l.filter((x) => x.t0 < c.t0 && x.t0 >= c.t0 - 3600).length;
  const out = new Map<string, Features>();
  for (const c of coins) {
    const t = alnum(c.symbol);
    const near = (byTicker.get(t) ?? []).filter((x) => Math.abs(x.t0 - c.t0) <= 3600);
    const others = near.length - 1;
    const dep = byDeployer.get(c.deployer ?? c.creator)!;
    const h = istHour(c.t0);
    out.set(c.mint, {
      theme: theme(c.name, c.symbol), script: script(c.name), spam: looksSpam(c.name, c.symbol), tickerMatch: tickerMatches(c.name, c.symbol),
      knownTicker: KNOWN_TICKERS.has(t),
      tickerReuse: others <= 0 ? "unique ticker" : others <= 4 ? "1–4 others" : "5+ others",
      trendRole: others <= 0 ? "unique ticker" : near[0].mint === c.mint ? "first with ticker" : "follower",
      deployerCoins: dep.length === 1 ? "1 coin" : dep.length <= 4 ? "2–4 coins" : "5+ coins",
      deployerRank: dep.length === 1 ? "only coin" : dep[0].mint === c.mint ? "deployer's first" : "deployer's later",
      tickerBefore: !covered(c.t0) ? "history unknown" : ((n) => n === 0 ? "new ticker" : n <= 4 ? "1–4 before" : "5+ before")(before(byTicker.get(t) ?? [], c)),
      deployerBefore: !covered(c.t0) ? "history unknown" : ((n) => n === 0 ? "none before" : n <= 3 ? "1–3 before" : "4+ before")(before(dep, c)),
      devBuy: devBuyBucket(c),
      hourIst: `${String(Math.floor(h / 4) * 4).padStart(2, "0")}–${String(Math.floor(h / 4) * 4 + 4).padStart(2, "0")} IST`,
      hasUri: c.uri === undefined ? "not recorded" : c.uri ? "has URI" : "no URI", tool: toolOf(c.uri),
    });
  }
  return out;
}
