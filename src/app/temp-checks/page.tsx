export const dynamic = "force-dynamic";

import Link from "next/link";
import { prisma } from "@/lib/db";
import TempCheckCard from "@/components/TempCheckCard";

export default async function TempChecksPage() {
  const tempChecks = await prisma.tempCheck.findMany({
    include: {
      author: {
        select: { id: true, username: true, displayName: true, oracleScore: true },
      },
      votes: { select: { sentiment: true } },
      _count: { select: { votes: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  const enriched = tempChecks.map((tc) => {
    const avgSentiment =
      tc.votes.length > 0
        ? tc.votes.reduce((sum, v) => sum + v.sentiment, 0) / tc.votes.length
        : null;
    const { votes: _votes, ...rest } = tc;
    return { ...rest, avgSentiment };
  });

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="mb-8 flex items-center justify-between">
        <h1 className="text-3xl font-bold text-zinc-900 dark:text-white">Temp Checks</h1>
        <Link
          href="/temp-checks/new"
          className="rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-700"
        >
          New Temp Check
        </Link>
      </div>

      <p className="mb-6 text-zinc-600 dark:text-zinc-400">
        Gauge the crowd&apos;s sentiment on hot topics. Vote on a 1-5 scale from &quot;Strongly Disagree&quot; to &quot;Strongly Agree.&quot;
      </p>

      <div className="space-y-4">
        {enriched.length > 0 ? (
          enriched.map((tc) => (
            <TempCheckCard
              key={tc.id}
              tempCheck={{ ...tc, expiresAt: tc.expiresAt.toISOString() }}
            />
          ))
        ) : (
          <div className="rounded-xl border border-dashed border-zinc-300 p-10 text-center dark:border-zinc-700">
            <p className="text-zinc-500">No temp checks yet.</p>
          </div>
        )}
      </div>
    </div>
  );
}
