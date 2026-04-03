import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category");
  const status = searchParams.get("status") || "open";
  const page = parseInt(searchParams.get("page") || "1");
  const limit = 20;

  const where: Record<string, unknown> = {};
  if (status) where.status = status;
  if (category) where.category = category;

  const [predictions, total] = await Promise.all([
    prisma.prediction.findMany({
      where,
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
        _count: { select: { forecasts: true, settlementVotes: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.prediction.count({ where }),
  ]);

  return Response.json({ predictions, total, page, totalPages: Math.ceil(total / limit) });
}

export async function POST(request: Request) {
  const user = await getSession();
  if (!user) {
    return Response.json({ error: "Authentication required" }, { status: 401 });
  }

  try {
    const { title, description, category, authorConfidence, resolutionDate, settlementMethod } =
      await request.json();

    if (!title || authorConfidence === undefined || !resolutionDate) {
      return Response.json(
        { error: "Title, confidence, and resolution date are required" },
        { status: 400 }
      );
    }

    if (authorConfidence < 0 || authorConfidence > 1) {
      return Response.json(
        { error: "Confidence must be between 0 and 1" },
        { status: 400 }
      );
    }

    const prediction = await prisma.prediction.create({
      data: {
        title,
        description: description || null,
        category: category || "general",
        authorId: user.id,
        authorConfidence,
        resolutionDate: new Date(resolutionDate),
        settlementMethod: settlementMethod || "community",
      },
      include: {
        author: {
          select: { id: true, username: true, displayName: true, oracleScore: true },
        },
      },
    });

    // Auto-create the author's own forecast
    await prisma.forecast.create({
      data: {
        predictionId: prediction.id,
        userId: user.id,
        confidence: authorConfidence,
      },
    });

    await prisma.user.update({
      where: { id: user.id },
      data: { totalPredictions: { increment: 1 } },
    });

    return Response.json({ prediction }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create prediction";
    return Response.json({ error: message }, { status: 400 });
  }
}
