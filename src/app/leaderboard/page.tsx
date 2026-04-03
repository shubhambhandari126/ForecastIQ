export const dynamic = "force-dynamic";

import Link from "next/link";
import { prisma } from "@/lib/db";

export default async function LeaderboardPage() {
  const users = await prisma.user.findMany({
    where: { settledCount: { gte: 1 } },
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
    take: 100,
  });

  function scoreColor(score: number) {
    if (score >= 80) return "text-green-600 dark:text-green-400";
    if (score >= 60) return "text-indigo-600 dark:text-indigo-400";
    if (score >= 40) return "text-yellow-600 dark:text-yellow-400";
    return "text-red-600 dark:text-red-400";
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="mb-2 text-3xl font-bold text-zinc-900 dark:text-white">
        Oracle Leaderboard
      </h1>
      <p className="mb-8 text-zinc-600 dark:text-zinc-400">
        Ranked by Oracle IQ score. Higher is better. Based on Brier Score accuracy across all settled predictions.
      </p>

      {users.length > 0 ? (
        <div className="overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800">
          <table className="w-full">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900">
                <th className="px-4 py-3 text-left text-sm font-semibold text-zinc-600 dark:text-zinc-400">
                  Rank
                </th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-zinc-600 dark:text-zinc-400">
                  Oracle
                </th>
                <th className="px-4 py-3 text-right text-sm font-semibold text-zinc-600 dark:text-zinc-400">
                  IQ Score
                </th>
                <th className="px-4 py-3 text-right text-sm font-semibold text-zinc-600 dark:text-zinc-400">
                  Predictions
                </th>
                <th className="px-4 py-3 text-right text-sm font-semibold text-zinc-600 dark:text-zinc-400">
                  Settled
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-zinc-950">
              {users.map((u, i) => (
                <tr
                  key={u.id}
                  className="border-b border-zinc-100 transition-colors hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900"
                >
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold ${
                        i < 3
                          ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300"
                          : "text-zinc-500"
                      }`}
                    >
                      {i + 1}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/profile/${u.id}`}
                      className="font-medium text-zinc-900 hover:text-indigo-600 dark:text-white dark:hover:text-indigo-400"
                    >
                      {u.displayName || u.username}
                      {u.humanityVerified && (
                        <span className="ml-1 text-green-600" title="Humanity Verified">
                          &#10003;
                        </span>
                      )}
                    </Link>
                    <span className="ml-2 text-xs text-zinc-500">@{u.username}</span>
                  </td>
                  <td className={`px-4 py-3 text-right text-lg font-bold ${scoreColor(u.oracleScore)}`}>
                    {u.oracleScore}
                  </td>
                  <td className="px-4 py-3 text-right text-zinc-600 dark:text-zinc-400">
                    {u.totalPredictions}
                  </td>
                  <td className="px-4 py-3 text-right text-zinc-600 dark:text-zinc-400">
                    {u.settledCount}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-zinc-300 p-10 text-center dark:border-zinc-700">
          <p className="text-lg text-zinc-500">No ranked oracles yet.</p>
          <p className="mt-2 text-sm text-zinc-400">
            Users need at least 1 settled prediction to appear on the leaderboard.
          </p>
        </div>
      )}
    </div>
  );
}
