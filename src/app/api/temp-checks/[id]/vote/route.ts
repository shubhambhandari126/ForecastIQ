import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getSession();
  if (!user) {
    return Response.json({ error: "Authentication required" }, { status: 401 });
  }

  const { id: tempCheckId } = await params;

  const tempCheck = await prisma.tempCheck.findUnique({
    where: { id: tempCheckId },
  });

  if (!tempCheck) {
    return Response.json({ error: "Temp check not found" }, { status: 404 });
  }

  if (new Date(tempCheck.expiresAt) < new Date()) {
    return Response.json({ error: "This temp check has expired" }, { status: 400 });
  }

  const { sentiment } = await request.json();

  if (!sentiment || sentiment < 1 || sentiment > 5 || !Number.isInteger(sentiment)) {
    return Response.json(
      { error: "Sentiment must be an integer between 1 and 5" },
      { status: 400 }
    );
  }

  const vote = await prisma.tempCheckVote.upsert({
    where: {
      tempCheckId_userId: { tempCheckId, userId: user.id },
    },
    update: { sentiment },
    create: { tempCheckId, userId: user.id, sentiment },
  });

  return Response.json({ vote }, { status: 201 });
}
