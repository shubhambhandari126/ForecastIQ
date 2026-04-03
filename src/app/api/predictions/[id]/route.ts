import { prisma } from "@/lib/db";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const prediction = await prisma.prediction.findUnique({
    where: { id },
    include: {
      author: {
        select: {
          id: true,
          username: true,
          displayName: true,
          oracleScore: true,
          humanityVerified: true,
        },
      },
      forecasts: {
        include: {
          user: {
            select: { id: true, username: true, oracleScore: true },
          },
        },
        orderBy: { createdAt: "desc" },
      },
      settlementVotes: {
        include: {
          user: {
            select: { id: true, username: true, humanityVerified: true },
          },
        },
      },
      _count: { select: { forecasts: true, settlementVotes: true } },
    },
  });

  if (!prediction) {
    return Response.json({ error: "Prediction not found" }, { status: 404 });
  }

  // Calculate community consensus (average forecast)
  const avgConfidence =
    prediction.forecasts.length > 0
      ? prediction.forecasts.reduce((sum, f) => sum + f.confidence, 0) /
        prediction.forecasts.length
      : null;

  return Response.json({
    prediction,
    communityConsensus: avgConfidence,
  });
}
