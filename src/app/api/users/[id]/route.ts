import { prisma } from "@/lib/db";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      username: true,
      displayName: true,
      humanityVerified: true,
      humanityWallet: true,
      humanityAttestId: true,
      humanityExpiresAt: true,
      oracleScore: true,
      totalPredictions: true,
      settledCount: true,
      createdAt: true,
      predictions: {
        select: {
          id: true,
          title: true,
          status: true,
          authorConfidence: true,
          resolutionDate: true,
          outcome: true,
          createdAt: true,
          _count: { select: { forecasts: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 20,
      },
      forecasts: {
        select: {
          id: true,
          confidence: true,
          brierScore: true,
          prediction: {
            select: { id: true, title: true, status: true, outcome: true },
          },
        },
        orderBy: { createdAt: "desc" },
        take: 20,
      },
    },
  });

  if (!user) {
    return Response.json({ error: "User not found" }, { status: 404 });
  }

  return Response.json({ user });
}
