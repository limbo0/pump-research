// Early buyers: who bought a coin in its first seconds, and is each buyer linked to the deployer? On-chain facts only.
// Shared by early-buyers.ts (fetches over RPC) and early-report.ts (offline report). Pure: no RPC, no clock.
//
// Facts stored per coin: every Pump trade of the mint in the first --window-sec seconds (from the bonding curve's own transactions: user, SOL,
// tokens, slot, fee payer, signers), and for the biggest other buyers, who last sent them SOL before their buy (one hop back: the newest
// few transactions before it). Labels are derived from those facts in `labelBuyers`, never stored, so a better rule re-labels old data:
// - **in the create tx:** bought inside the deployer's create transaction (it signed with the deployer: a bundle by definition);
// - **signed or paid by a dev wallet:** a dev wallet (creator, deployer, the wallet that bought) signed or paid the buyer's transaction;
// - **funded by a dev wallet:** the newest SOL the buyer received before its buy came from a dev wallet;
// - **same funder as the deployer:** the buyer and the deployer were last funded by the same wallet;
// - **shares a funder with another early buyer:** same funder as another early buyer of this coin (could be one operator, or an exchange: not a link);
// - **no link found:** none of the above within one hop and the newest few transactions (NOT proof of independence);
// - **not checked:** a smaller buyer, beyond --max-buyers.
import { cpiEvents, pumpEvents, tradeNet } from "./ledger-core";

export interface EarlyTrade {
  sig: string; slot: number; t: number;  // t: seconds after the create tx (block times)
  idx?: number;                           // position in its block, when the RPC returns it
  user: string; buy: boolean; sol: number; tok: number; fee: number; cfee: number; // Pump TradeEvent (lamports, token base units)
  payer: string; signers: string[];       // the transaction's fee payer and signers
  account?: string;                       // the user's token account for this mint (from the tx's token balances)
}
export interface Funding {
  prior: number;                          // signatures of the wallet before its buy that were listed (capped by the fetcher)
  looked: number;                         // of those, transactions fetched to look for incoming SOL
  funder?: string; sol?: number; sig?: string; secBefore?: number; // the newest incoming SOL transfer found (sender signed and paid it)
}
export interface Outcome {                // a linked buyer's own trades of this mint (all of its token account's transactions)
  net: number;                            // Pump-logged net SOL (sells − buys, fees included; tx fees, tips and rent not included)
  buys: number; sells: number; txs: number;
  holds: number;                          // tokens in that account after its newest transaction
  moved: boolean;                         // its token balance changed without a Pump trade (a transfer)
  complete: boolean;                      // false: more transactions than the fetcher follows
  solIn?: number; solOut?: number;        // Pump-logged SOL into its buys / out of its sells (fees included), lamports (fetched from 2026-12-02)
  firstBuyAt?: number; firstSellAt?: number; lastSellAt?: number; // block times (unix s) of its first buy, first and last sell of this mint
}
/** The deployer wallet's own history before the create (2026-12-02): how used the wallet is and its age (a lower bound when `more`). Facts. */
export interface DeployerHistory {
  txs: number; ok: number;                // signatures before the create tx that were listed (all / successful), at most --history-pages × 1,000
  more: boolean;                          // the cap was reached: the wallet has more (older) transactions than counted
  oldest?: number;                        // block time (unix s) of the oldest listed signature: age ≥ createTime − oldest
  checkedAt: number;
}
export interface EarlyBuyer { wallet: string; funding?: Funding; outcome?: Outcome }
export interface EarlyCoin {
  mint: string; t0: number; createSig: string; createSlot: number; createTime: number;
  deployer: string; wallets: string[];    // dev wallets: devWallet, deployer, creator
  devSol0: number; r0: number;            // the real dev's buy (SOL, from the run file) and the curve's real token reserves at create
  checkedAt: number; calls: number;       // when fetched, and how many RPC requests it took
  curveSigs: number; windowSigs: number;  // signatures on the curve in all / successful ones in the window (many are bots' txs that succeed without trading)
  via?: "getTransactionsForAddress";      // fetched in one Helius call (curveSigs 0: not paged; windowSigs = the window's txs fetched)
  fetchedTxs: number; coveredSec: number;  // transactions fetched (the first --max-txs of the window), and the seconds after create they cover in full
  missingTxs?: number;                    // of those, how many the RPC couldn't return (their trades, if any, are missing)
  skip?: string;                          // why it wasn't fetched (e.g. too many curve transactions)
  trades: EarlyTrade[];                   // every Pump trade of this mint in the window (dev wallets included), in chain order
  deployerFunding?: Funding;
  deployerHistory?: DeployerHistory;
  buyers: EarlyBuyer[];                   // the checked buyers (largest SOL bought first)
}
export interface EarlyFile { version: 1; run: string; updatedAt: number; windowSec: number; coins: EarlyCoin[] }

const str = (v: any) => (v?.toBase58 ? v.toBase58() : String(v));
const num = (v: any) => Number(v?.toString?.() ?? v ?? 0);
const keysOf = (tx: any): string[] => [...tx.transaction.message.accountKeys, ...(tx.meta.loadedAddresses?.writable ?? []), ...(tx.meta.loadedAddresses?.readonly ?? [])];

/** The Pump trades of `mint` in one transaction (from getTransaction, encoding "json"). */
export function parseEarlyTx(tx: any, sig: string, mint: string, createTime: number): EarlyTrade[] {
  if (tx.meta.err !== null && tx.meta.err !== undefined) return [];
  const keys = keysOf(tx), signers = keys.slice(0, tx.transaction.message.header.numRequiredSignatures);
  const evs = cpiEvents(tx, keys);
  const out: EarlyTrade[] = [];
  for (const { name, data: d } of evs.length ? evs : pumpEvents(tx.meta.logMessages ?? [])) {
    if (name !== "TradeEvent" || str(d.mint) !== mint) continue;
    const user = str(d.user);
    const tb = [...(tx.meta.postTokenBalances ?? []), ...(tx.meta.preTokenBalances ?? [])].find((b: any) => b.owner === user && b.mint === mint);
    out.push({ sig, slot: tx.slot, t: (tx.blockTime ?? createTime) - createTime, ...(typeof tx.transactionIndex === "number" ? { idx: tx.transactionIndex } : {}),
      user, buy: !!d.is_buy, sol: num(d.sol_amount), tok: num(d.token_amount), fee: num(d.fee), cfee: num(d.creator_fee),
      payer: keys[0], signers, ...(tb ? { account: keys[tb.accountIndex] } : {}) });
  }
  return out;
}

/** Incoming SOL for `wallet` in a transaction: the signer whose lamports fell by at least what the wallet received. Null if none. */
export function fundingIn(tx: any, wallet: string): { funder: string; sol: number } | null {
  if (tx.meta.err !== null && tx.meta.err !== undefined) return null;
  const keys = keysOf(tx), i = keys.indexOf(wallet);
  if (i < 0) return null;
  const got = tx.meta.postBalances[i] - tx.meta.preBalances[i];
  if (got <= 0) return null;
  const nSig = tx.transaction.message.header.numRequiredSignatures;
  let best = -1;
  for (let j = 0; j < nSig; j++) if (keys[j] !== wallet && (best < 0 || tx.meta.postBalances[j] - tx.meta.preBalances[j] < tx.meta.postBalances[best] - tx.meta.preBalances[best])) best = j;
  if (best < 0 || tx.meta.postBalances[best] - tx.meta.preBalances[best] > -got) return null; // e.g. SOL from a swap or a program payout
  return { funder: keys[best], sol: got };
}

/** A linked buyer's trades of `mint`, from all transactions of its token account (sorted oldest first). */
export function outcomeOf(txs: any[], wallet: string, account: string, mint: string, complete: boolean): Outcome {
  let net = 0, buys = 0, sells = 0, holds = 0, moved = false, solIn = 0, solOut = 0;
  let firstBuyAt: number | undefined, firstSellAt: number | undefined, lastSellAt: number | undefined;
  for (const tx of txs) {
    if (tx.meta.err !== null && tx.meta.err !== undefined) continue;
    const keys = keysOf(tx), ai = keys.indexOf(account);
    const bal = (list: any[]) => Number(list?.find((b: any) => b.accountIndex === ai)?.uiTokenAmount.amount ?? 0);
    const pre = bal(tx.meta.preTokenBalances), post = bal(tx.meta.postTokenBalances);
    const evs = cpiEvents(tx, keys);
    let traded = 0;
    for (const { name, data: d } of evs.length ? evs : pumpEvents(tx.meta.logMessages ?? [])) {
      if (name !== "TradeEvent" || str(d.mint) !== mint || str(d.user) !== wallet) continue;
      const e = { buy: !!d.is_buy, sol: num(d.sol_amount), tok: num(d.token_amount), fee: num(d.fee), cfee: num(d.creator_fee) };
      const n = tradeNet({ e: "trade", user: wallet, ix: "", ...e }), at = tx.blockTime ?? undefined;
      net += n;
      if (e.buy) { buys++; traded += e.tok; solIn -= n; firstBuyAt ??= at; }
      else { sells++; traded -= e.tok; solOut += n; firstSellAt ??= at; lastSellAt = at ?? lastSellAt; }
    }
    if (ai >= 0 && post - pre !== traded) moved = true;
    if (ai >= 0) holds = post;
  }
  return { net, buys, sells, txs: txs.length, holds, moved, complete, solIn, solOut,
    ...(firstBuyAt !== undefined ? { firstBuyAt } : {}), ...(firstSellAt !== undefined ? { firstSellAt } : {}), ...(lastSellAt !== undefined ? { lastSellAt } : {}) };
}

export const LABELS = ["in the create tx", "signed or paid by a dev wallet", "funded by a dev wallet", "same funder as the deployer",
  "operator pattern (one exact dev buy)", "shares a funder with another early buyer", "no link found", "not checked"] as const;
export type Label = (typeof LABELS)[number];
/** The first five labels: facts tie the buyer to the deployer (or, for the operator pattern, to one operator's series of launches). */
export const LINKED = new Set<Label>(LABELS.slice(0, 5));

/** Exact dev buy of a coin as a key (0.01 SOL). */
export const amountKey = (devSol0: number) => devSol0.toFixed(2);
const isRound = (x: number) => x >= 0.995 && Math.abs(x - Math.round(x)) < 0.005;
/**
 * Wallets that buy early in one operator's series of launches (found 2026-12-02: 6–8 wallets each bought in the create's slot of all 59 coins with a
 * dev buy of exactly 3.46 SOL, from 59 different deployer wallets; funding more than one hop back, so no per-coin link). Rule, over all coins given:
 * a wallet bought (not a dev wallet) in ≥ `minCoins` coins, ≥ 80% of them share one exact, non-round dev buy (0.01 SOL), and it bought in ≥ 30% of all
 * coins with that amount. Round amounts (3.00, 5.00…) are left out: many unrelated deployers choose them, so a wallet that follows one is a bot's filter,
 * not an operator. Pass 2 adds wallets with ≥ 90% of their coins in such series (one operator, several amounts). Returns "<wallet> <amount key>": the label applies only to its coins at that amount. A pattern, not a per-coin fact: shown apart.
 */
export function operatorWallets(coins: EarlyCoin[], minCoins = 5): Set<string> {
  const byAmt = new Map<string, number>(), per = new Map<string, Map<string, number>>();
  for (const c of coins) {
    const k = amountKey(c.devSol0); byAmt.set(k, (byAmt.get(k) ?? 0) + 1);
    for (const [w, v] of othersBuying(c)) if (v.sol > 0) { const m = per.get(w) ?? new Map<string, number>(); m.set(k, (m.get(k) ?? 0) + 1); per.set(w, m); }
  }
  const out = new Set<string>();
  for (const [w, m] of per) {
    const total = [...m.values()].reduce((s, x) => s + x, 0); if (total < minCoins) continue;
    const [k, n] = [...m].sort((x, y) => y[1] - x[1] || (x[0] < y[0] ? -1 : 1))[0];
    if (!isRound(Number(k)) && n >= minCoins && n / total >= 0.8 && n / byAmt.get(k)! >= 0.3) out.add(`${w} ${k}`);
  }
  // Pass 2: one operator can run several series (the same wallets bought in both the 3.46 and the 3.49 SOL series, 2026-12-02). A wallet with
  // ≥ minCoins coins, ≥ 90% of them at amounts that pass 1 found to be operator series, is that operator's in all of those coins.
  const opAmts = new Set([...out].map((x) => x.slice(x.indexOf(" ") + 1)));
  for (const [w, m] of per) {
    const total = [...m.values()].reduce((s, x) => s + x, 0); if (total < minCoins) continue;
    const at = [...m].filter(([k]) => opAmts.has(k));
    if (at.reduce((s, [, x]) => s + x, 0) / total >= 0.9) for (const [k] of at) out.add(`${w} ${k}`);
  }
  return out;
}

/** Label every other wallet that bought in the window (dev wallets excluded). `operators`: from operatorWallets() over all coins (optional). */
export function labelBuyers(c: EarlyCoin, operators?: Set<string>): Map<string, Label> {
  const W = new Set(c.wallets), checked = new Map(c.buyers.map((b) => [b.wallet, b]));
  const funders = new Map<string, number>();
  for (const b of c.buyers) if (b.funding?.funder) funders.set(b.funding.funder, (funders.get(b.funding.funder) ?? 0) + 1);
  const out = new Map<string, Label>();
  for (const t of c.trades) {
    if (!t.buy || W.has(t.user) || out.has(t.user)) continue;
    const mine = c.trades.filter((x) => x.user === t.user), b = checked.get(t.user), f = b?.funding?.funder;
    out.set(t.user,
      mine.some((x) => x.sig === c.createSig) ? "in the create tx"
      : mine.some((x) => W.has(x.payer) || x.signers.some((s) => W.has(s))) ? "signed or paid by a dev wallet"
      : f && W.has(f) ? "funded by a dev wallet"
      : f && f === c.deployerFunding?.funder ? "same funder as the deployer"
      : operators?.has(`${t.user} ${amountKey(c.devSol0)}`) ? "operator pattern (one exact dev buy)"
      : f && (funders.get(f) ?? 0) > 1 ? "shares a funder with another early buyer"
      : b ? "no link found" : "not checked");
  }
  return out;
}

/** Other wallets' buying in the window: SOL into buys and net tokens, per wallet. */
export function othersBuying(c: EarlyCoin): Map<string, { sol: number; tok: number; first: EarlyTrade }> {
  const W = new Set(c.wallets), m = new Map<string, { sol: number; tok: number; first: EarlyTrade }>();
  for (const t of c.trades) {
    if (W.has(t.user)) continue;
    const v = m.get(t.user) ?? { sol: 0, tok: 0, first: t };
    if (t.buy) { v.sol += t.sol; v.tok += t.tok; } else v.tok -= t.tok;
    m.set(t.user, v);
  }
  return m;
}

/** Merges copies of a run's early-buyer file: per coin, the most recently checked copy wins. Sorted, so output is stable. */
export function mergeEarly(run: string, windowSec: number, ...files: (EarlyFile | null | undefined)[]): EarlyFile {
  const m = new Map<string, EarlyCoin>();
  for (const f of files) for (const c of f?.coins ?? []) { const o = m.get(c.mint); if (!o || c.checkedAt >= o.checkedAt) m.set(c.mint, c); }
  return { version: 1, run, updatedAt: Math.max(0, ...files.map((f) => f?.updatedAt ?? 0)), windowSec,
    coins: [...m.values()].sort((x, y) => (x.mint < y.mint ? -1 : 1)) };
}

// ---------- bots (npm run bots) ----------
/** One bot's trades of one coin: all transactions of its token account for that mint (facts). */
export interface BotPair { wallet: string; mint: string; account: string; checkedAt: number; outcome?: Outcome; skip?: string }
export interface BotFile { version: 1; updatedAt: number; pairs: BotPair[] }
/** Merges copies of the bot file: per (wallet, coin), the most recently checked copy wins. Sorted, so output is stable. */
export function mergeBots(...files: (BotFile | null | undefined)[]): BotFile {
  const m = new Map<string, BotPair>();
  for (const f of files) for (const p of f?.pairs ?? []) { const k = `${p.wallet} ${p.mint}`, o = m.get(k); if (!o || p.checkedAt >= o.checkedAt) m.set(k, p); }
  return { version: 1, updatedAt: Math.max(0, ...files.map((f) => f?.updatedAt ?? 0)),
    pairs: [...m.values()].sort((x, y) => (x.wallet < y.wallet ? -1 : x.wallet > y.wallet ? 1 : x.mint < y.mint ? -1 : 1)) };
}
