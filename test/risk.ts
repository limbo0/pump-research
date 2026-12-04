// Test of the risk replay (src/risk.ts), offline: real fixture sells reproduced exactly, and synthetic coins for the paths the fixture coins don't
// reach (a fired trigger, the worse of landing first or last in a slot, others' net below 0, the no-buyer loss, the bankroll). Run by `npm run check`.
import { readdirSync } from "node:fs";
import { readJson } from "../src/runs";
import { Curve, type CurveParamsSnap } from "../src/curve";
import type { EarlyCoin, EarlyFile, EarlyTrade } from "../src/early-core";
import { bankroll, devCreateBuy, othersNet, replay, replaySells, sellRace, txOverhead } from "../src/risk";
import type { LedgerCoin } from "../src/ledger-core";

let failed = 0;
const ok = (cond: boolean, what: string) => { console.log(`${cond ? "ok" : "FAIL"} ${what}`); if (!cond) failed++; };

// 1. Every dev sell of the fixture coins, priced from the rebuilt curve state, equals what it really returned (within float rounding of the state: lamports).
const params = new Map<string, CurveParamsSnap>();
for (const f of readdirSync("test/fixtures/runs")) { const rf = readJson<any>(`test/fixtures/runs/${f}`); if (rf?.coins) for (const c of rf.coins) params.set(c.mint, rf.params); }
const fx = readJson<EarlyFile>("test/fixtures/early/coins/plain-sample.json.gz").coins;
const sells = fx.flatMap((c) => (params.has(c.mint) ? replaySells(c, new Curve(params.get(c.mint)!)) : []));
const worst = sells.reduce((m, d) => { const e = d.predicted - d.actual; const a2 = e < 0n ? -e : e; return a2 > m ? a2 : m; }, 0n);
ok(sells.length >= 5 && worst <= 1000n, `fixture dev sells reproduced within 1,000 lamports (${sells.length} sells, largest error ${worst})`);

// 2. Synthetic coins on the first fixture run's parameters: the dev buys 4 SOL worth at create; others trade in later slots.
const P = params.get(fx[0].mint)!, curve = new Curve(P), D = curve.firstBuyTokens(4_000_000_000n), R0 = curve.r0;
const tr = (slot: number, user: string, buy: boolean, pts: number, sig = `${user}-${slot}-${buy}`): EarlyTrade =>
  ({ sig, slot, t: Math.floor((slot - 100) * 0.4), user, buy, sol: 0, tok: Math.round((pts / 100) * R0), fee: 0, cfee: 0, payer: user, signers: [user] });
const coin = (trades: EarlyTrade[]): EarlyCoin => ({ mint: "M", t0: 0, createSig: "C", createSlot: 100, createTime: 0, deployer: "dev", wallets: ["dev"], devSol0: 4, r0: R0,
  checkedAt: 0, calls: 0, curveSigs: 0, windowSigs: 0, fetchedTxs: 0, coveredSec: 15, trades: [
    { sig: "C", slot: 100, t: 0, user: "dev", buy: true, sol: 4_000_000_000, tok: Number(D), fee: 0, cfee: 0, payer: "dev", signers: ["dev"] }, ...trades], buyers: [] });
const none = new Set<string>();
ok(devCreateBuy(coin([]))?.cost === 4_000_000_000n && devCreateBuy({ ...coin([]), trades: [{ ...coin([]).trades[0], fee: 7, cfee: 3 }] })?.cost === 4_000_000_010n,
  "dev buy cost = SOL + fee + creator fee of the create tx's buy");

// No buyers: selling the bag back costs only the fees (between 0.5% and 3% of the buy).
const alone = replay(coin([]), curve, none, undefined, 3, 5)!;
const lossPct = -Number(alone.trade) / Number(alone.cost);
ok(!alone.fired && alone.others === 0n && lossPct > 0.005 && lossPct < 0.03, `no buyers: a small loss, only fees (${(100 * lossPct).toFixed(2)}%)`);
ok(alone.sellSlot === 100 + 13 + 3, "no trigger: the sell lands at sec/0.4 + k slots");

// Fired: +5 pts at slot 101; at slot 104 one wallet buys +2 and another sells −4 in the same slot. Landing at 104 (k = 3): worse of first (+5) / last (+3).
const busy = coin([tr(101, "a", true, 5), tr(104, "b", true, 2), tr(104, "a", false, 4)]);
const n = othersNet(busy, none, 104);
ok(n.first === BigInt(Math.round(0.05 * R0)) && n.last === BigInt(Math.round(0.05 * R0) + Math.round(0.02 * R0) - Math.round(0.04 * R0)), "others' net before / through the landing slot");
const fired = replay(busy, curve, none, 101, 3, 5)!;
ok(fired.fired && fired.others === n.last, "the worse of landing first or last in the slot is used");
ok(fired.trade > 0n && fired.proceeds === curve.sell(Number(D + n.last) / R0, D).net, "proceeds = the exact curve sell of the bag on top of the others' net");
ok(othersNet(busy, new Set(["a"]), 104).last === BigInt(Math.round(0.02 * R0)) && replay(busy, curve, new Set(["a"]), 101, 3, 5)!.others === 0n,
  "linked wallets' trades are left out (then landing first in slot 104 sees nothing)");

// Others' net below 0 (tokens that reached them by transfer): counted as 0.
const neg = replay(coin([tr(102, "x", false, 2)]), curve, none, undefined, 3, 5)!;
ok(neg.negClamped && neg.others === 0n && neg.trade === alone.trade, "others' net below 0 is clamped to 0");
ok(replay({ ...busy, coveredSec: 1 }, curve, none, 101, 3, 5) === undefined, "a window that doesn't cover the sell gives no replay");

// Sell race: a wallet sells just before the dev in the same slot and buys after it (a sandwich).
const sw = coin([tr(103, "s", false, 1), { ...tr(103, "dev", false, 1) }, tr(103, "s", true, 1, "s-103-b2")]);
const race = sellRace(sw)!;
ok(race.ahead === 1 && race.sandwich, "a sell ahead in the same slot and a sandwich are found");

// Bankroll: a constant draw gives exact totals; seeded draws repeat.
const b = bankroll(() => 0.1, 10, 5, 100);
ok(Math.abs(b.median - 5) < 1e-9 && b.pLoss === 0 && b.dd95 === 0, "bankroll with a constant +10% per launch: 10 × 5 SOL → +5 SOL");
const draw = (rnd: () => number) => (rnd() < 0.5 ? -0.05 : 0.2);
ok(JSON.stringify(bankroll(draw, 20, 5)) === JSON.stringify(bankroll(draw, 20, 5)), "bankroll draws are seeded (reports repeat)");

// Where the overhead is paid: the dev's SOL change beyond its Pump trades, the tx fee left out (a router fee of 0.01 SOL on a 1 SOL sell).
const tx = (sig: string, buy: boolean, sol: number, chg: number, extra: Partial<LedgerCoin["txs"][number]> = {}): LedgerCoin["txs"][number] => ({ sig, slot: 1, time: 1, err: false,
  payer: "dev", fee: 5000, sol: { dev: chg }, tok: {}, otherMints: 0, programs: [], ev: [{ e: "trade", user: "dev", buy, sol, tok: 1, fee: 10, cfee: 5, ix: "" }], ...extra });
const lcx: LedgerCoin = { mint: "M", t0: 0, createSig: "C", deployer: "dev", wallets: ["dev"], accounts: [], checkedAt: 0, txs: [
  tx("C", true, 1e9, -(1e9 + 15) - 20_000_000 - 5000), tx("S", false, 1e9, 1e9 - 15 - 10_000_000 - 5000, { programs: ["router"] }),
  tx("X", false, 1e9, 0, { otherMints: 1 })] };
const o = txOverhead(lcx);
ok(o.length === 2 && o[0].kind === "create" && o[0].extra === -20_000_000 && o[1].kind === "sell" && o[1].extra === -10_000_000 && o[1].programs[0] === "router",
  "overhead per tx: create rent / router fee beyond the Pump trades, tx fee left out, mixed txs skipped");

if (failed) { console.log(`${failed} failed`); process.exit(1); }
