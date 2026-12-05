// The real-dev ledger: on-chain facts about what each coin's own dev wallets did, and the launch outcome derived from them.
// Shared by ledger.ts (fetches transactions over RPC) and deployers.ts (offline report). Pure: no RPC, no clock.
//
// Facts only. Every number is read from a finalized transaction (its signature is kept, so anyone can check it on an explorer):
// lamport balances before/after, token balances before/after, and the Pump program's own events (TradeEvent, CreateEvent, CompleteEvent).
// Events are read from Pump's self-CPI event instructions (never truncated); the "Program data:" log lines are the fallback, since long
// logs (e.g. Mayhem coins) get cut at "Log truncated". Both give identical events where both exist (checked on 25 txs, 2026-11-30).
// Nothing is estimated. Where the facts don't settle the outcome, the launch gets a status that says so (open, moved, unresolved)
// instead of a guess.
import { BorshEventCoder } from "@coral-xyz/anchor";
import { pumpIdl } from "@pump-fun/pump-sdk";
import bs58 from "bs58";

export const WSOL = "So11111111111111111111111111111111111111112";
export const PUMP_PROGRAM = "6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P";
const EVENT_CPI_TAG = "e445a52e51cb9a1d"; // Anchor's self-CPI event instruction
/** Top-level programs that move tokens or SOL without trading: a token change of the mint in a tx that invokes only these is a transfer. */
const PLAIN_PROGRAMS = new Set([
  "11111111111111111111111111111111", "ComputeBudget111111111111111111111111111111", "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
  "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb", "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL", "MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr",
  "Memo1UhkJRfHyvLMcVucJwxXeuD728EqVDDwQDxFMNo",
]);

/** One Pump event about this mint, as logged by the Pump program (amounts in base units: lamports, token base units). */
export type LedgerEvent =
  | { e: "create"; user: string; creator: string }
  | { e: "trade"; user: string; buy: boolean; sol: number; tok: number; fee: number; cfee: number; ix: string; extra?: Record<string, number> }
  | { e: "complete"; user: string };

export interface LedgerTx {
  sig: string; slot: number; time: number;
  idx?: number;                         // position in its block (RPC `transactionIndex`), orders txs within a slot
  err: boolean;                         // failed tx: only its fee was charged; its logs' events are void
  payer: string; fee: number;           // fee payer and the base + priority fee it paid (lamports)
  sol: Record<string, number>;          // per dev wallet: lamport change + wrapped-SOL token change in this tx (only non-zero)
  tok: Record<string, [number, number]>; // per dev wallet: balance of this mint before → after (all its token accounts in the tx)
  otherMints: number;                   // other mints whose dev-wallet balance changed, or other-mint Pump trades by a dev wallet: the tx is "mixed"
  outsiders?: Record<string, number>;   // when the dev's token change isn't explained by its Pump trades: non-dev owners' token changes of this mint
  programs: string[];                   // top-level programs other than plain token/system ones
  truncated?: boolean;                  // Pump is in the tx, it has no event instructions and the log was cut ("Log truncated"): events may be missing
  closed?: number;                      // lamports held by accounts (not dev wallets) that this tx emptied to 0: closed accounts, whose rent went
                                        // back to someone (usually the dev: its token account, Pump's volume accumulator). Missing (unknown) in txs fetched before 2026-12-01
  ev: LedgerEvent[];                    // Pump events for this mint (any user)
}

export interface LedgerCoin {
  mint: string; t0: number; createSig: string;
  deployer: string;                     // signed the create (falls back to creator in older run files)
  wallets: string[];                    // dev wallets followed: devWallet, deployer, creator (unique)
  accounts: { owner: string; account: string; until?: string }[]; // their token accounts for this mint + the newest signature fetched
  skip?: string;                        // why this coin isn't followed (e.g. quoted in another token)
  checkedAt: number;                    // unix seconds of the last fetch
  // Failed txs that touched the dev accounts but weren't fetched: when one check finds more than FAILED_FETCH_MAX of them (bot traffic,
  // nearly all from other wallets). A failed tx changes only its payer's SOL (the fee), so `result` lacks the fees of any dev-paid ones among them.
  failedSkipped?: number;
  txs: LedgerTx[];                      // sorted by slot, then position in the block, then signature
}

/** At most this many new failed signatures per coin and check are fetched; more are counted in `failedSkipped` instead. */
export const FAILED_FETCH_MAX = 25;

export interface LedgerFile { version: 1; run: string; updatedAt: number; coins: LedgerCoin[] }

// ---------- parsing one transaction (from getTransaction, encoding "json") ----------
const coder = new BorshEventCoder(pumpIdl as any);
const str = (v: any) => (v?.toBase58 ? v.toBase58() : String(v));
const num = (v: any) => Number(v?.toString?.() ?? v ?? 0);

/** Decodes the Pump events in a log. */
export function pumpEvents(logs: string[]): { name: string; data: any }[] {
  const out: { name: string; data: any }[] = [];
  for (const l of logs) {
    if (!l.startsWith("Program data: ")) continue;
    try { const e = coder.decode(l.slice(14)); if (e) out.push(e as any); } catch { /* not a Pump event */ }
  }
  return out;
}

/** Decodes the Pump events a tx emitted as self-CPI instructions (inner instructions of the Pump program starting with Anchor's event tag). */
export function cpiEvents(tx: any, keys: string[]): { name: string; data: any }[] {
  const out: { name: string; data: any }[] = [];
  for (const g of tx.meta.innerInstructions ?? []) for (const ix of g.instructions ?? []) {
    if (keys[ix.programIdIndex] !== PUMP_PROGRAM) continue;
    const d = Buffer.from(bs58.decode(ix.data));
    if (d.subarray(0, 8).toString("hex") !== EVENT_CPI_TAG) continue;
    try { const e = coder.decode(d.subarray(8).toString("base64")); if (e) out.push(e as any); } catch { /* not a known event */ }
  }
  return out;
}

export function parseTx(tx: any, sig: string, mint: string, wallets: string[]): LedgerTx {
  const m = tx.transaction.message, meta = tx.meta;
  const keys: string[] = [...m.accountKeys, ...(meta.loadedAddresses?.writable ?? []), ...(meta.loadedAddresses?.readonly ?? [])];
  const W = new Set(wallets);
  const err = meta.err !== null && meta.err !== undefined;
  const sol: Record<string, number> = {};
  keys.forEach((k, i) => { if (W.has(k)) { const d = meta.postBalances[i] - meta.preBalances[i]; if (d) sol[k] = (sol[k] ?? 0) + d; } });

  // Token balances, by owner and mint (an account missing on one side holds 0 there: created or closed in this tx).
  // An account of another mint that a dev wallet opened or closed here also makes the tx mixed: its rent moved the wallet's SOL
  // (e.g. a wallet tool closing many empty accounts in one tx).
  const bal = new Map<string, [number, number]>(); // `${owner} ${mint}` → [pre, post]
  const sides = new Map<number, { owner: string; mint: string; n: number }>(); // account index → seen on 1 or 2 sides
  for (const [side, list] of [[0, meta.preTokenBalances ?? []], [1, meta.postTokenBalances ?? []]] as const)
    for (const b of list as any[]) {
      if (!b.owner) continue;
      const key = `${b.owner} ${b.mint}`, v = bal.get(key) ?? [0, 0];
      v[side] += Number(b.uiTokenAmount.amount); bal.set(key, v);
      const s = sides.get(b.accountIndex) ?? { owner: b.owner, mint: b.mint, n: 0 }; s.n++; sides.set(b.accountIndex, s);
    }
  const tok: Record<string, [number, number]> = {}, outsiders: Record<string, number> = {};
  let otherMints = 0;
  for (const [key, [pre, post]] of bal) {
    const [owner, mt] = key.split(" ");
    if (W.has(owner)) {
      if (mt === mint) tok[owner] = [pre, post];
      else if (mt === WSOL) { if (post !== pre) sol[owner] = (sol[owner] ?? 0) + post - pre; }
      else if (post !== pre) otherMints++;
    } else if (mt === mint && post !== pre) outsiders[owner] = post - pre;
  }
  for (const s of sides.values()) if (s.n === 1 && W.has(s.owner) && s.mint !== mint && s.mint !== WSOL) otherMints++;
  for (const k of Object.keys(sol)) if (!sol[k]) delete sol[k];

  const logs: string[] = meta.logMessages ?? [];
  // Only a tx that includes Pump can lose Pump events to a cut log (wallet cleanups closing hundreds of accounts get cut too).
  const cpi = cpiEvents(tx, keys), truncated = !cpi.length && keys.includes(PUMP_PROGRAM) && logs.some((l) => l.includes("Log truncated"));
  let closed = 0;
  keys.forEach((k, i) => { if (!W.has(k) && meta.preBalances[i] > 0 && meta.postBalances[i] === 0) closed += meta.preBalances[i]; });
  const ev: LedgerEvent[] = [];
  if (!err) for (const { name, data: d } of cpi.length ? cpi : pumpEvents(logs)) {
    const evMint = d.mint ? str(d.mint) : "";
    if (name === "TradeEvent" && evMint !== mint && W.has(str(d.user))) { otherMints++; continue; }
    if (evMint !== mint) continue;
    if (name === "CreateEvent") ev.push({ e: "create", user: str(d.user ?? d.creator), creator: str(d.creator) });
    else if (name === "CompleteEvent") ev.push({ e: "complete", user: str(d.user) });
    else if (name === "TradeEvent") {
      const extra: Record<string, number> = {};
      for (const f of ["cashback", "buyback_fee", "holder_rewards"]) if (num(d[f])) extra[f] = num(d[f]);
      ev.push({ e: "trade", user: str(d.user), buy: !!d.is_buy, sol: num(d.sol_amount), tok: num(d.token_amount), fee: num(d.fee),
        cfee: num(d.creator_fee), ix: String(d.ix_name ?? ""), ...(Object.keys(extra).length ? { extra } : {}) });
    }
  }
  const programs = [...new Set((m.instructions as any[]).map((i) => keys[i.programIdIndex]).filter((p) => !PLAIN_PROGRAMS.has(p)))].sort();
  // Outsiders matter only when the dev wallets' token change isn't explained by their own Pump trades (a transfer: who received or sent the tokens).
  const devTok = Object.values(tok).reduce((s, [pre, post]) => s + post - pre, 0);
  const traded = ev.reduce((s, e) => s + (e.e === "trade" && W.has(e.user) ? (e.buy ? e.tok : -e.tok) : 0), 0);
  return {
    sig, slot: tx.slot, time: tx.blockTime ?? 0, ...(typeof tx.transactionIndex === "number" ? { idx: tx.transactionIndex } : {}), err, payer: keys[0], fee: meta.fee, sol, tok, otherMints,
    ...(devTok !== traded && Object.keys(outsiders).length ? { outsiders } : {}), programs,
    ...(truncated ? { truncated: true } : {}), closed, ev,
  };
}

// ---------- the outcome of one launch, derived from its facts ----------
export type Status = "win" | "loss" | "open" | "moved" | "no trade" | "unresolved" | "skipped";

export interface Launch {
  mint: string; deployer: string; t0: number; status: Status; reason?: string;
  result: number;          // lamports: sum of the dev wallets' SOL changes attributable to this coin (see below); final only for win/loss
  buys: number; sells: number; solIn: number; solOut: number; // from the dev wallets' Pump TradeEvents (lamports, fees included)
  devBuySol: number;       // lamports the dev's buy(s) in the create tx paid in total (sol + fee + creator fee)
  firstSellAt: number | null; flatAt: number | null; // seconds after create: first dev sell; when the dev's balance reached 0
  balance: number;         // dev wallets' balance of this mint after the last fetched tx
  movedOut: number; movedIn: number; // tokens that left / reached the dev wallets without a Pump trade (transfers)
  otherSwaps: number;      // txs where the dev's balance changed through a non-Pump program (e.g. an AMM after migration)
  mixedTxs: number;        // txs that also moved other mints for the dev: only their Pump-event amounts are counted, not their fees
  createTxOtherBuyers: number; // other wallets that bought this coin inside the create transaction
  devCreatorFees: number;  // creator fees from the dev's own trades (lamports, to the creator's vault; not in `result`)
  failedSkipped: number;   // failed txs on the dev accounts not fetched (see LedgerCoin.failedSkipped)
  sweptOut: number;        // lamports left out of `result`: SOL moved in txs that touched the dev's token account without trading the mint (sweeps)
  txs: number; checkedAt: number;
}

/** Net SOL of a wallet's Pump trade as the event logs it: a buy pays sol + fee + creator fee, a sell receives sol − fee − creator fee. */
export const tradeNet = (t: Extract<LedgerEvent, { e: "trade" }>) => t.buy ? -(t.sol + t.fee + t.cfee) : t.sol - t.fee - t.cfee;

export function summarize(c: LedgerCoin): Launch {
  const W = new Set(c.wallets);
  const L: Launch = { mint: c.mint, deployer: c.deployer, t0: c.t0, status: "no trade", result: 0, buys: 0, sells: 0, solIn: 0, solOut: 0, devBuySol: 0,
    firstSellAt: null, flatAt: null, balance: 0, movedOut: 0, movedIn: 0, otherSwaps: 0, mixedTxs: 0, createTxOtherBuyers: 0, devCreatorFees: 0,
    failedSkipped: c.failedSkipped ?? 0, sweptOut: 0, txs: c.txs.length, checkedAt: c.checkedAt };
  if (c.skip) return { ...L, status: "skipped", reason: c.skip };
  let unresolved = "", held = false;
  for (const t of c.txs) {
    const devTrades = t.ev.filter((e): e is Extract<LedgerEvent, { e: "trade" }> => e.e === "trade" && W.has(e.user));
    const tokDelta = Object.values(t.tok).reduce((s, [pre, post]) => s + post - pre, 0);
    const traded = devTrades.reduce((s, e) => s + (e.buy ? e.tok : -e.tok), 0);
    const unexplained = tokDelta - traded; // token change of the dev wallets not explained by their own Pump trades
    const mixed = t.otherMints > 0;
    // A cut log matters only if Pump may have run: txs with only token/system programs at the top level can't call it (ledgers fetched
    // before 2026-12-01 flag those cleanups too).
    if (t.truncated && !t.err && t.programs.length) unresolved ||= `log truncated in ${t.sig}`;
    if (unexplained) {
      if (t.programs.length) { L.otherSwaps++; if (mixed) unresolved ||= `non-Pump trade in a mixed tx ${t.sig}`; }
      else if (unexplained < 0) L.movedOut -= unexplained; else L.movedIn += unexplained;
    }
    // SOL: a tx that touched only this mint (for the dev wallets) counts in full: exact balance change, fees and tips included.
    // A mixed tx counts only the Pump-logged amounts of this mint's trades.
    // A tx without a dev trade of this mint and without a change of the dev's balance of it (2026-12-02 fix) is not a trade of this coin: e.g. a
    // wallet sweep that also closes the empty token account (−5.6 SOL to another wallet, +0.004 rent back). Only the rent of the accounts it closed
    // (minus the fee, if a dev wallet paid it) belongs to the coin. Txs fetched before 2026-12-01 don't record `closed`: their gain counts, any
    // outflow beyond the fee doesn't.
    const solSum = Object.values(t.sol).reduce((s, x) => s + x, 0);
    const devFee = W.has(t.payer) ? t.fee : 0;
    if (mixed) { L.mixedTxs++; L.result += devTrades.reduce((s, e) => s + tradeNet(e), 0); }
    // The create tx is never a sweep (2026-12-05 review): a create without a dev buy still pays the mint, curve and metadata rent.
    else if (!devTrades.length && !tokDelta && !t.err && t.sig !== c.createSig) { const part = (t.closed ?? Math.max(0, solSum + devFee)) - devFee; if (part !== solSum) L.sweptOut += part - solSum; L.result += part; }
    else L.result += solSum;
    for (const e of devTrades) {
      if (e.buy) { L.buys++; L.solIn += -tradeNet(e); } else { L.sells++; L.solOut += tradeNet(e); if (L.firstSellAt === null) L.firstSellAt = t.time - c.t0; }
      L.devCreatorFees += e.cfee;
    }
    if (t.sig === c.createSig) {
      L.devBuySol = devTrades.filter((e) => e.buy).reduce((s, e) => s - tradeNet(e), 0);
      L.createTxOtherBuyers = new Set(t.ev.filter((e) => e.e === "trade" && e.buy && !W.has(e.user)).map((e) => (e as any).user)).size;
    }
    L.balance += tokDelta;
    if (tokDelta) held = true;
    if (held && L.balance === 0 && L.flatAt === null) L.flatAt = t.time - c.t0;
    if (L.balance !== 0) L.flatAt = null; // bought back in later
  }
  if (unresolved) return { ...L, status: "unresolved", reason: unresolved };
  if (L.movedOut || L.movedIn) return { ...L, status: "moved", reason: `${L.movedOut} tokens out, ${L.movedIn} in by transfer` };
  if (!held) return { ...L, status: "no trade" };
  if (L.balance > 0) return { ...L, status: "open" };
  if (L.balance < 0) return { ...L, status: "unresolved", reason: "balance below 0: a token change was missed" };
  return { ...L, status: L.result > 0 ? "win" : "loss" };
}

/** Merges copies of a run's ledger (local, fetched, on the branch): per coin, the most recently checked copy wins. Sorted, so output is stable. */
export function mergeLedgers(run: string, ...files: (LedgerFile | null | undefined)[]): LedgerFile {
  const coins = new Map<string, LedgerCoin>();
  let updatedAt = 0;
  for (const lf of files) {
    if (!lf) continue;
    updatedAt = Math.max(updatedAt, lf.updatedAt);
    for (const c of lf.coins) { const o = coins.get(c.mint); if (!o || c.checkedAt > o.checkedAt) coins.set(c.mint, c); }
  }
  return { version: 1, run, updatedAt, coins: [...coins.values()].sort((x, y) => x.t0 - y.t0 || (x.mint < y.mint ? -1 : 1)) };
}
