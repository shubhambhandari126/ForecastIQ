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

  const { id: predictionId } = await params;

  const prediction = await prisma.prediction.findUnique({
    where: { id: predictionId },
  });

  if (!prediction) {
    return Response.json({ error: "Prediction not found" }, { status: 404 });
  }

  if (prediction.status !== "open") {
    return Response.json(
      { error: "Prediction is no longer open for forecasts" },
      { status: 400 }
    );
  }

  const { confidence, reasoning } = await request.json();

  if (confidence === undefined || confidence < 0 || confidence > 1) {
    return Response.json(
      { error: "Confidence must be between 0 and 1" },
      { status: 400 }
    );
  }

  // Upsert: one forecast per user per prediction
  const forecast = await prisma.forecast.upsert({
    where: {
      predictionId_userId: { predictionId, userId: user.id },
    },
    update: { confidence, reasoning: reasoning || null },
    create: {
      predictionId,
      userId: user.id,
      confidence,
      reasoning: reasoning || null,
    },
  });

  return Response.json({ forecast }, { status: 201 });
}
