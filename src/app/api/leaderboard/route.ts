import { prisma } from "@/lib/db";

const MIN_SETTLED = 5;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get("page") || "1");
  const limit = 50;

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where: { settledCount: { gte: MIN_SETTLED } },
      select: {
        id: true,
        username: true,
        displayName: true,
        oracleScore: true,
        totalPredictions: true,
        settledCount: true,
        humanityVerified: true,
      },
      orderBy: { oracleScore: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.user.count({ where: { settledCount: { gte: MIN_SETTLED } } }),
  ]);

  // Add rank
  const ranked = users.map((u, i) => ({
    ...u,
    rank: (page - 1) * limit + i + 1,
  }));

  return Response.json({ leaderboard: ranked, total, page, totalPages: Math.ceil(total / limit) });
}
