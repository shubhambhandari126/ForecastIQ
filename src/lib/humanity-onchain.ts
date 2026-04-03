import { createPublicClient, http, defineChain, type Address } from "viem";

/**
 * Humanity Protocol On-Chain PoH Verification
 *
 * Calls the IVerificationOracle contract on Humanity's mainnet
 * to check if a user has a valid on-chain proof-of-humanity attestation.
 */

// Humanity Protocol Mainnet
const humanityMainnet = defineChain({
  id: 6985385,
  name: "Humanity",
  nativeCurrency: { name: "Humanity", symbol: "H", decimals: 18 },
  rpcUrls: {
    default: { http: ["https://humanity-mainnet.g.alchemy.com/public"] },
  },
  blockExplorers: {
    default: { name: "Humanity Explorer", url: "https://explorer.humanity.org" },
  },
});

// IVerificationOracle contract on Humanity mainnet
const VERIFICATION_ORACLE_ADDRESS = "0x8D71D8bD47860bd0381b272AE42162c3692c4F3a" as Address;

// ABI for the isUserVerified view function
const VERIFICATION_ORACLE_ABI = [
  {
    name: "isUserVerified",
    type: "function",
    stateMutability: "view",
    inputs: [
      { name: "user", type: "address" },
      { name: "requiredClaims", type: "string[]" },
      { name: "maxAge", type: "uint256" },
    ],
    outputs: [
      { name: "verified", type: "bool" },
      { name: "attestationUID", type: "bytes32" },
      { name: "expiresAt", type: "uint256" },
    ],
  },
] as const;

const client = createPublicClient({
  chain: humanityMainnet,
  transport: http(),
});

const MAX_VERIFICATION_AGE = BigInt(30 * 24 * 60 * 60); // 30 days in seconds
const REQUIRED_CLAIMS = ["humanity_identity"];

/**
 * Check if a wallet address has a valid on-chain PoH attestation.
 * This is a free read-only call — no gas required.
 */
export async function verifyOnChain(walletAddress: string): Promise<{
  verified: boolean;
  attestationUID: string | null;
  expiresAt: Date | null;
}> {
  try {
    const [verified, attestationUID, expiresAt] = await client.readContract({
      address: VERIFICATION_ORACLE_ADDRESS,
      abi: VERIFICATION_ORACLE_ABI,
      functionName: "isUserVerified",
      args: [walletAddress as Address, REQUIRED_CLAIMS, MAX_VERIFICATION_AGE],
    });

    console.log("[On-Chain PoH] Result for", walletAddress, ":", {
      verified,
      attestationUID,
      expiresAt: Number(expiresAt),
    });

    return {
      verified,
      attestationUID: verified ? attestationUID : null,
      expiresAt: verified ? new Date(Number(expiresAt) * 1000) : null,
    };
  } catch (err) {
    console.error("[On-Chain PoH] Error verifying", walletAddress, ":", err);
    return { verified: false, attestationUID: null, expiresAt: null };
  }
}
