import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { verifyHumanity } from "@/lib/humanity";

export async function POST(request: Request) {
  const user = await getSession();
  if (!user) {
    return Response.json({ error: "Authentication required" }, { status: 401 });
  }

  const { walletAddress } = await request.json();

  if (!walletAddress) {
    return Response.json(
      { error: "Wallet address is required" },
      { status: 400 }
    );
  }

  const result = await verifyHumanity(walletAddress);

  if (!result.isHuman) {
    return Response.json(
      { error: result.error || "Humanity verification failed" },
      { status: 400 }
    );
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      humanityVerified: true,
      humanityVcHash: result.userId || walletAddress,
    },
  });

  return Response.json({
    success: true,
    verified: true,
    message: "Humanity verification successful! You can now participate in settlement voting.",
  });
}
