// Address derivations (pure, no RPC).
import { address, getAddressEncoder, getProgramDerivedAddress } from "@solana/kit";

const ATA_PROGRAM = address("ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL");
const enc = getAddressEncoder();

/** Associated token account (seeds: owner, token program, mint), allowing off-curve owners like getAssociatedTokenAddressSync(…, true). */
export async function ataOf(owner: string, mint: string, tokenProgram: string): Promise<string> {
  const [pda] = await getProgramDerivedAddress({ programAddress: ATA_PROGRAM,
    seeds: [enc.encode(address(owner)), enc.encode(address(tokenProgram)), enc.encode(address(mint))] });
  return pda;
}
