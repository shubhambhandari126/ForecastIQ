import Link from "next/link";

const CATEGORY_COLORS: Record<string, string> = {
  crypto: "bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300",
  politics: "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300",
  tech: "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300",
  sports: "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300",
  entertainment: "bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300",
  general: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
};

interface PredictionCardProps {
  prediction: {
    id: string;
    title: string;
    category: string;
    authorConfidence: number;
    resolutionDate: string;
    status: string;
    outcome: boolean | null;
    author: { username: string; oracleScore: number };
    _count: { forecasts: number };
  };
}

export default function PredictionCard({ prediction }: PredictionCardProps) {
  const isOpen = prediction.status === "open";
  const isPastDue = new Date(prediction.resolutionDate) < new Date();
  const colorClass = CATEGORY_COLORS[prediction.category] || CATEGORY_COLORS.general;

  return (
    <Link href={`/predictions/${prediction.id}`}>
      <div className="group rounded-xl border border-zinc-200 bg-white p-5 transition-all hover:border-indigo-300 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-indigo-700">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1">
            <div className="mb-2 flex items-center gap-2">
              <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${colorClass}`}>
                {prediction.category}
              </span>
              {!isOpen && (
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                    prediction.outcome
                      ? "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300"
                      : "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300"
                  }`}
                >
                  {prediction.outcome ? "YES" : "NO"}
                </span>
              )}
              {isOpen && isPastDue && (
                <span className="rounded-full bg-yellow-100 px-2 py-0.5 text-xs font-semibold text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300">
                  Awaiting Settlement
                </span>
              )}
            </div>
            <h3 className="text-lg font-semibold text-zinc-900 group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-400">
              {prediction.title}
            </h3>
          </div>

          <div className="flex flex-col items-end text-right">
            <div className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">
              {Math.round(prediction.authorConfidence * 100)}%
            </div>
            <div className="text-xs text-zinc-500">author confidence</div>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between text-sm text-zinc-500 dark:text-zinc-400">
          <div className="flex items-center gap-4">
            <span>by {prediction.author.username}</span>
            <span className="text-xs">IQ {prediction.author.oracleScore}</span>
          </div>
          <div className="flex items-center gap-3">
            <span>{prediction._count.forecasts} forecasts</span>
            <span>
              {isOpen ? "Resolves" : "Resolved"}{" "}
              {new Date(prediction.resolutionDate).toLocaleDateString("en-US")}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
