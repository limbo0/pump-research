// Decoding a Pump create from its transaction's "Program data:" logs (CreateEvent + the trades in the same tx). Shared by the collector and
// shadow mode, so both see a create the same way.
import { BorshEventCoder } from "@coral-xyz/anchor";
import { pumpIdl } from "@pump-fun/pump-sdk";

export const MINT_AUTHORITY = "TSLvdd1pWpHVjahSpsvCXUbgwsL3JAcvokwaKt1eokM"; // Pump mint_authority PDA: every create mentions it
const DEFAULT_PUBKEY = "11111111111111111111111111111111";
const NATIVE_MINT = "So11111111111111111111111111111111111111112";
const coder = new BorshEventCoder(pumpIdl as any);

/** The decoded Pump events of one transaction's logs (undecodable lines are null). */
export const decodeEvents = (logs: string[]) =>
  logs.filter((l) => l.startsWith("Program data: ")).map((l) => { try { return coder.decode(l.slice(14)); } catch { return null; } });
type Events = ReturnType<typeof decodeEvents>;

export interface CreateInfo {
  e: any; mint: string; creator: string; deployer: string; devWallet: string; buy: any; quote: string; solQuoted: boolean;
  r0: number; devTokens0: number; p0: number; devSol0: number; tokenProgram: string; curve: string;
  /** Other wallets buying this mint inside the create tx (a bundle). */
  coBuyers: string[];
}

/** Every CreateEvent in the events, with the dev's buy found among the same tx's trades. `R0` = Global's real token reserves (fallback). */
export function decodeCreates(events: Events, R0: number): CreateInfo[] {
  const out: CreateInfo[] = [];
  for (const ev of events) {
    if (ev?.name !== "CreateEvent") continue;
    const e: any = ev.data;
    const quote: string = e.quote_mint?.toBase58?.() ?? DEFAULT_PUBKEY;
    const solQuoted = quote === DEFAULT_PUBKEY || quote === NATIVE_MINT;
    // `deployer` signs the create. Usually it is the creator, but for holder-reward coins (and some other-quote coins) the creator is
    // another wallet and the deployer does the buy. The "dev" we follow is whichever of the two bought in the create tx.
    const mint: string = e.mint.toBase58(), creator: string = e.creator.toBase58(), deployer: string = e.user?.toBase58?.() ?? creator;
    const buys = events.filter((x) => x?.name === "TradeEvent" && (x.data as any).is_buy && (x.data as any).mint.toBase58() === mint).map((x) => x!.data as any);
    const buyBy = (w: string) => buys.find((b) => b.user.toBase58() === w);
    const buy: any = buyBy(creator) ?? (deployer !== creator ? buyBy(deployer) : undefined);
    const devWallet: string = buy ? buy.user.toBase58() : creator;
    // Each coin's own starting reserves (Mayhem coins can differ from Global); fall back to Global if the event lacks them.
    const r0 = Number(e.real_token_reserves?.toString() ?? 0) || R0;
    const devTokens0 = buy ? Number(buy.token_amount.toString()) : 0;
    out.push({
      e, mint, creator, deployer, devWallet, buy, quote, solQuoted, r0, devTokens0,
      p0: buy ? (r0 - Number(buy.real_token_reserves.toString())) / r0 : 0,
      devSol0: buy && solQuoted ? Number(buy.sol_amount.toString()) / 1e9 : 0,
      tokenProgram: e.token_program.toBase58(), curve: e.bonding_curve.toBase58(),
      coBuyers: [...new Set(buys.map((b) => b.user.toBase58() as string).filter((u) => u !== creator && u !== deployer))],
    });
  }
  return out;
}
