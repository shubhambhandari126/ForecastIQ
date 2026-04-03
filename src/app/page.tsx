export const dynamic = "force-dynamic";

import Link from "next/link";
import { prisma } from "@/lib/db";
import PredictionCard from "@/components/PredictionCard";
import TempCheckCard from "@/components/TempCheckCard";

export default async function Home() {
  const [recentPredictions, recentTempChecks, topUsers] = await Promise.all([
    prisma.prediction.findMany({
      where: { status: "open" },
      include: {
        author: {
          select: { id: true, username: true, displayName: true, oracleScore: true },
        },
        _count: { select: { forecasts: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 6,
    }),
    prisma.tempCheck.findMany({
      include: {
        author: {
          select: { id: true, username: true, displayName: true, oracleScore: true },
        },
        votes: { select: { sentiment: true } },
        _count: { select: { votes: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 4,
    }),
    prisma.user.findMany({
      where: { settledCount: { gte: 1 } },
      select: {
        id: true,
        username: true,
        oracleScore: true,
        settledCount: true,
        humanityVerified: true,
      },
      orderBy: { oracleScore: "desc" },
      take: 5,
    }),
  ]);

  const enrichedTempChecks = recentTempChecks.map((tc) => {
    const avgSentiment =
      tc.votes.length > 0
        ? tc.votes.reduce((sum, v) => sum + v.sentiment, 0) / tc.votes.length
        : null;
    const { votes: _votes, ...rest } = tc;
    return { ...rest, avgSentiment };
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      {/* Hero */}
      <div className="mb-12 text-center">
        <h1 className="mb-4 text-5xl font-bold tracking-tight text-zinc-900 dark:text-white">
          The Wisdom of Crowds,{" "}
          <span className="text-indigo-600 dark:text-indigo-400">Quantified</span>
        </h1>
        <p className="mx-auto max-w-2xl text-lg text-zinc-600 dark:text-zinc-400">
          Make predictions, build your Oracle Score, and prove you can see the future.
          Every forecast is a permanent receipt of your accuracy.
        </p>
        <div className="mt-6 flex items-center justify-center gap-4">
          <a
            href="/predictions/new"
            className="rounded-lg bg-indigo-600 px-5 py-2.5 font-medium text-white hover:bg-indigo-700"
          >
            Make a Prediction
          </a>
          <a
            href="/temp-checks/new"
            className="rounded-lg border border-zinc-300 px-5 py-2.5 font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            Start a Temp Check
          </a>
        </div>
      </div>

      <div className="grid gap-10 lg:grid-cols-3">
        {/* Predictions */}
        <div className="lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-bold text-zinc-900 dark:text-white">
              Open Predictions
            </h2>
            <a
              href="/predictions"
              className="text-sm font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
            >
              View All
            </a>
          </div>
          <div className="space-y-4">
            {recentPredictions.length > 0 ? (
              recentPredictions.map((p) => (
                <PredictionCard
                  key={p.id}
                  prediction={{
                    ...p,
                    resolutionDate: p.resolutionDate.toISOString(),
                    outcome: p.outcome,
                  }}
                />
              ))
            ) : (
              <div className="rounded-xl border border-dashed border-zinc-300 p-10 text-center dark:border-zinc-700">
                <p className="text-zinc-500">No predictions yet. Be the first to make one!</p>
              </div>
            )}
          </div>

          {/* Temp Checks */}
          <div className="mb-4 mt-10 flex items-center justify-between">
            <h2 className="text-xl font-bold text-zinc-900 dark:text-white">
              Latest Temp Checks
            </h2>
            <a
              href="/temp-checks"
              className="text-sm font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
            >
              View All
            </a>
          </div>
          <div className="space-y-4">
            {enrichedTempChecks.length > 0 ? (
              enrichedTempChecks.map((tc) => (
                <TempCheckCard
                  key={tc.id}
                  tempCheck={{
                    ...tc,
                    expiresAt: tc.expiresAt.toISOString(),
                  }}
                />
              ))
            ) : (
              <div className="rounded-xl border border-dashed border-zinc-300 p-10 text-center dark:border-zinc-700">
                <p className="text-zinc-500">No temp checks yet. Start gauging the crowd!</p>
              </div>
            )}
          </div>
        </div>

        {/* Sidebar: Leaderboard */}
        <div>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-bold text-zinc-900 dark:text-white">
              Top Oracles
            </h2>
            <a
              href="/leaderboard"
              className="text-sm font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
            >
              Full Board
            </a>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
            {topUsers.length > 0 ? (
              <div className="space-y-3">
                {topUsers.map((u, i) => (
                  <a
                    key={u.id}
                    href={`/profile/${u.id}`}
                    className="flex items-center justify-between rounded-lg p-2 transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300">
                        {i + 1}
                      </span>
                      <div>
                        <span className="font-medium text-zinc-900 dark:text-white">
                          {u.username}
                        </span>
                        {u.humanityVerified && (
                          <span className="ml-1 text-green-600" title="Humanity Verified">
                            &#10003;
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-indigo-600 dark:text-indigo-400">
                        {u.oracleScore}
                      </div>
                      <div className="text-xs text-zinc-500">
                        {u.settledCount} settled
                      </div>
                    </div>
                  </a>
                ))}
              </div>
            ) : (
              <p className="py-4 text-center text-sm text-zinc-500">
                No ranked oracles yet. Start forecasting!
              </p>
            )}
          </div>

          {/* How It Works */}
          <div className="mt-6 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
            <h3 className="mb-3 font-bold text-zinc-900 dark:text-white">How It Works</h3>
            <ol className="space-y-2 text-sm text-zinc-600 dark:text-zinc-400">
              <li className="flex gap-2">
                <span className="font-bold text-indigo-600">1.</span>
                Make predictions with a confidence level (0-100%)
              </li>
              <li className="flex gap-2">
                <span className="font-bold text-indigo-600">2.</span>
                Others forecast on your predictions too
              </li>
              <li className="flex gap-2">
                <span className="font-bold text-indigo-600">3.</span>
                After resolution, Brier Scores measure accuracy
              </li>
              <li className="flex gap-2">
                <span className="font-bold text-indigo-600">4.</span>
                Your Oracle IQ reflects your forecasting track record
              </li>
              <li className="flex gap-2">
                <span className="font-bold text-indigo-600">5.</span>
                Verify humanity to participate in settlement voting
              </li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
