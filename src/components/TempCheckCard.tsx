"use client";

import Link from "next/link";

const SENTIMENT_LABELS = ["", "Strongly Disagree", "Disagree", "Neutral", "Agree", "Strongly Agree"];

interface TempCheckCardProps {
  tempCheck: {
    id: string;
    question: string;
    category: string;
    expiresAt: string;
    author: { username: string };
    avgSentiment: number | null;
    _count: { votes: number };
  };
}

export default function TempCheckCard({ tempCheck }: TempCheckCardProps) {
  const isExpired = new Date(tempCheck.expiresAt) < new Date();
  const sentimentPercent = tempCheck.avgSentiment
    ? ((tempCheck.avgSentiment - 1) / 4) * 100
    : 50;

  const sentimentColor =
    sentimentPercent > 60
      ? "bg-green-500"
      : sentimentPercent < 40
        ? "bg-red-500"
        : "bg-yellow-500";

  return (
    <Link href={`/temp-checks/${tempCheck.id}`}>
      <div className="group rounded-xl border border-zinc-200 bg-white p-5 transition-all hover:border-indigo-300 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-indigo-700">
        <div className="mb-2 flex items-center gap-2">
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700 dark:bg-amber-900 dark:text-amber-300">
            Temp Check
          </span>
          {isExpired && (
            <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-500 dark:bg-zinc-800">
              Expired
            </span>
          )}
        </div>

        <h3 className="text-lg font-semibold text-zinc-900 group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-400">
          {tempCheck.question}
        </h3>

        {tempCheck.avgSentiment && (
          <div className="mt-3">
            <div className="mb-1 flex items-center justify-between text-xs text-zinc-500">
              <span>Disagree</span>
              <span className="font-medium">
                {SENTIMENT_LABELS[Math.round(tempCheck.avgSentiment)]}
              </span>
              <span>Agree</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-700">
              <div
                className={`h-full rounded-full transition-all ${sentimentColor}`}
                style={{ width: `${sentimentPercent}%` }}
              />
            </div>
          </div>
        )}

        <div className="mt-3 flex items-center justify-between text-sm text-zinc-500 dark:text-zinc-400">
          <span>by {tempCheck.author.username}</span>
          <div className="flex items-center gap-3">
            <span>{tempCheck._count.votes} votes</span>
            <span>
              {isExpired ? "Expired" : `Expires ${new Date(tempCheck.expiresAt).toLocaleDateString("en-US")}`}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
