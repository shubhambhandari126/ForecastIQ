import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { verifyOnChain } from "@/lib/humanity-onchain";

export async function POST(request: Request) {
  const user = await getSession();
  if (!user) {
    return Response.json({ error: "Authentication required" }, { status: 401 });
  }

  const { walletAddress } = await request.json();

  if (!walletAddress || !/^0x[a-fA-F0-9]{40}$/.test(walletAddress)) {
    return Response.json(
      { error: "Valid Ethereum wallet address is required" },
      { status: 400 }
    );
  }

  const result = await verifyOnChain(walletAddress);

  if (!result.verified) {
    return Response.json(
      {
        error:
          "No valid on-chain PoH attestation found for this wallet. " +
          "Please complete palm verification on the Humanity Protocol app first.",
      },
      { status: 400 }
    );
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      humanityVerified: true,
      humanityWallet: walletAddress,
      humanityAttestId: result.attestationUID,
      humanityExpiresAt: result.expiresAt,
    },
  });

  return Response.json({
    success: true,
    verified: true,
    walletAddress,
    attestationUID: result.attestationUID,
    expiresAt: result.expiresAt?.toISOString(),
    message: "On-chain PoH verification successful!",
  });
}
