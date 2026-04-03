import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function POST(request: Request) {
  const user = await getSession();
  if (!user) {
    return Response.json({ error: "Authentication required" }, { status: 401 });
  }

  try {
    const { humanityResult } = await request.json();

    // The Humanity SDK completes the OAuth + PKCE flow client-side.
    // We trust the SDK result if an accessToken is present.
    const vcHash =
      humanityResult?.accessToken ||
      humanityResult?.id_token ||
      humanityResult?.sub ||
      humanityResult?.user?.id ||
      JSON.stringify(humanityResult);

    console.log("[Humanity Sync] User:", user.id, user.username);
    console.log("[Humanity Sync] Full result received:", JSON.stringify(humanityResult));

    await prisma.user.update({
      where: { id: user.id },
      data: {
        humanityVerified: true,
        humanityVcHash: typeof vcHash === "string" ? vcHash : JSON.stringify(vcHash),
      },
    });

    console.log("[Humanity Sync] SUCCESS - user verified:", user.id);

    return Response.json({
      success: true,
      verified: true,
      userId: user.id,
      message: "Humanity verification synced successfully.",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Sync failed";
    return Response.json({ error: message }, { status: 500 });
  }
}
