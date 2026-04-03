import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { verifyOnChain } from "@/lib/humanity-onchain";

export async function POST(request: Request) {
  const user = await getSession();
  if (!user) {
    return Response.json({ error: "Authentication required" }, { status: 401 });
  }

  try {
    const { humanityResult } = await request.json();

    console.log("[Humanity Sync] User:", user.id, user.username);
    console.log("[Humanity Sync] Full result received:", JSON.stringify(humanityResult));

    // Step 1: Validate SDK-level verification passed
    if (!humanityResult?.palmVerified) {
      return Response.json(
        { error: "Palm verification not completed in Humanity Protocol." },
        { status: 400 }
      );
    }

    if (!humanityResult?.verifyResult?.verified) {
      return Response.json(
        { error: "Humanity SDK verification did not pass." },
        { status: 400 }
      );
    }

    // Step 2: Resolve the user's on-chain wallet address from Humanity API
    let walletAddress: string | null = null;
    const accessToken = humanityResult?.accessToken;

    if (accessToken) {
      try {
        const meRes = await fetch("https://api.humanity.org/v1/me", {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        if (meRes.ok) {
          const meData = await meRes.json();
          console.log("[Humanity Sync] /v1/me response:", JSON.stringify(meData));
          walletAddress =
            meData.wallet_address ||
            meData.walletAddress ||
            meData.address ||
            meData.data?.wallet_address ||
            meData.data?.walletAddress ||
            meData.data?.address ||
            null;
        }
      } catch (err) {
        console.warn("[Humanity Sync] Failed to fetch wallet from Humanity API:", err);
      }
    }

    // Fallback: try humanityUuid if it looks like an Ethereum address
    if (!walletAddress && humanityResult?.humanityUuid) {
      const uuid = humanityResult.humanityUuid;
      if (/^0x[a-fA-F0-9]{40}$/.test(uuid)) {
        walletAddress = uuid;
      }
    }

    // Fallback: try userId if it looks like an Ethereum address
    if (!walletAddress && humanityResult?.userId) {
      const uid = humanityResult.userId;
      if (/^0x[a-fA-F0-9]{40}$/.test(uid)) {
        walletAddress = uid;
      }
    }

    // Step 3: On-chain PoH verification (if wallet address available)
    let onChainVerified = false;
    let attestationUID: string | null = null;
    let expiresAt: Date | null = null;

    if (walletAddress) {
      console.log("[Humanity Sync] Attempting on-chain verification for:", walletAddress);
      const onChainResult = await verifyOnChain(walletAddress);
      onChainVerified = onChainResult.verified;
      attestationUID = onChainResult.attestationUID;
      expiresAt = onChainResult.expiresAt;
      console.log("[Humanity Sync] On-chain result:", JSON.stringify(onChainResult));
    } else {
      console.warn("[Humanity Sync] No wallet address found - skipping on-chain check");
    }

    // Step 4: Update database
    const vcHash =
      humanityResult?.accessToken ||
      JSON.stringify(humanityResult);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        humanityVerified: true,
        humanityVcHash: typeof vcHash === "string" ? vcHash : JSON.stringify(vcHash),
        humanityWallet: walletAddress,
        humanityAttestId: attestationUID,
        humanityExpiresAt: expiresAt,
      },
    });

    console.log("[Humanity Sync] SUCCESS - user verified:", user.id, {
      onChainVerified,
      walletAddress,
      attestationUID,
    });

    return Response.json({
      success: true,
      verified: true,
      userId: user.id,
      onChainVerified,
      walletAddress,
      attestationUID,
      message: onChainVerified
        ? "Humanity verification complete with on-chain PoH attestation."
        : walletAddress
          ? "SDK verified but on-chain attestation not found. Palm scan may still be propagating to chain."
          : "SDK verified. On-chain verification skipped (no wallet address resolved).",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Sync failed";
    console.error("[Humanity Sync] Error:", error);
    return Response.json({ error: message }, { status: 500 });
  }
}
