import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category");
  const page = parseInt(searchParams.get("page") || "1");
  const limit = 20;

  const where: Record<string, unknown> = {};
  if (category) where.category = category;

  const [tempChecks, total] = await Promise.all([
    prisma.tempCheck.findMany({
      where,
      include: {
        author: {
          select: { id: true, username: true, displayName: true, oracleScore: true },
        },
        votes: { select: { sentiment: true } },
        _count: { select: { votes: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.tempCheck.count({ where }),
  ]);

  // Enrich with average sentiment
  const enriched = tempChecks.map((tc) => {
    const avgSentiment =
      tc.votes.length > 0
        ? tc.votes.reduce((sum, v) => sum + v.sentiment, 0) / tc.votes.length
        : null;
    const { votes: _votes, ...rest } = tc;
    return { ...rest, avgSentiment };
  });

  return Response.json({ tempChecks: enriched, total, page, totalPages: Math.ceil(total / limit) });
}

export async function POST(request: Request) {
  const user = await getSession();
  if (!user) {
    return Response.json({ error: "Authentication required" }, { status: 401 });
  }

  const { question, description, category, expiresInHours } = await request.json();

  if (!question) {
    return Response.json({ error: "Question is required" }, { status: 400 });
  }

  const hours = expiresInHours || 48;
  const expiresAt = new Date(Date.now() + hours * 60 * 60 * 1000);

  const tempCheck = await prisma.tempCheck.create({
    data: {
      question,
      description: description || null,
      category: category || "general",
      authorId: user.id,
      expiresAt,
    },
    include: {
      author: {
        select: { id: true, username: true, displayName: true },
      },
    },
  });

  return Response.json({ tempCheck }, { status: 201 });
}
