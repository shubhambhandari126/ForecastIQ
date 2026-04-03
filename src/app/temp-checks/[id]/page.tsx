"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

const SENTIMENT_LABELS = ["", "Strongly Disagree", "Disagree", "Neutral", "Agree", "Strongly Agree"];

interface TempCheckData {
  id: string;
  question: string;
  description: string | null;
  category: string;
  expiresAt: string;
  author: { username: string };
  votes: { sentiment: number; user: { username: string } }[];
  _count: { votes: number };
}

export default function TempCheckDetailPage() {
  const params = useParams();
  const [tempCheck, setTempCheck] = useState<TempCheckData | null>(null);
  const [sentiment, setSentiment] = useState(3);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [user, setUser] = useState<{ id: string } | null>(null);

  useEffect(() => {
    // Fetch via the list endpoint and find by ID (no dedicated GET for single temp check)
    fetch(`/api/temp-checks`)
      .then((r) => r.json())
      .then((d) => {
        const tc = d.tempChecks?.find((t: TempCheckData) => t.id === params.id);
        if (tc) setTempCheck(tc);
      });

    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setUser(d.user))
      .catch(() => null);
  }, [params.id]);

  async function handleVote() {
    setError("");
    setLoading(true);

    const res = await fetch(`/api/temp-checks/${params.id}/vote`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sentiment }),
    });

    const data = await res.json();
    setLoading(false);

    if (!res.ok) {
      setError(data.error);
      return;
    }

    // Refresh
    const r = await fetch(`/api/temp-checks`);
    const d = await r.json();
    const tc = d.tempChecks?.find((t: TempCheckData) => t.id === params.id);
    if (tc) setTempCheck(tc);
  }

  if (!tempCheck) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="text-zinc-500">Loading...</div>
      </div>
    );
  }

  const isExpired = new Date(tempCheck.expiresAt) < new Date();

  // Build distribution
  const distribution = [0, 0, 0, 0, 0];
  const votes = tempCheck.votes || [];
  votes.forEach((v: { sentiment: number }) => {
    if (v.sentiment >= 1 && v.sentiment <= 5) distribution[v.sentiment - 1]++;
  });
  const maxCount = Math.max(...distribution, 1);

  const avgSentiment =
    votes.length > 0
      ? votes.reduce((sum: number, v: { sentiment: number }) => sum + v.sentiment, 0) / votes.length
      : null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      {error && (
        <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">
          {error}
        </div>
      )}

      <div className="mb-2 flex items-center gap-2">
        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700 dark:bg-amber-900 dark:text-amber-300">
          Temp Check
        </span>
        <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
          {tempCheck.category}
        </span>
        {isExpired && (
          <span className="rounded-full bg-zinc-200 px-2 py-0.5 text-xs text-zinc-500">
            Expired
          </span>
        )}
      </div>

      <h1 className="mb-3 text-3xl font-bold text-zinc-900 dark:text-white">
        {tempCheck.question}
      </h1>

      {tempCheck.description && (
        <p className="mb-4 text-zinc-600 dark:text-zinc-400">{tempCheck.description}</p>
      )}

      <p className="mb-8 text-sm text-zinc-500">
        by {tempCheck.author.username} &middot;{" "}
        {isExpired ? "Expired" : `Expires ${new Date(tempCheck.expiresAt).toLocaleDateString("en-US")}`} &middot;{" "}
        {tempCheck._count.votes} votes
      </p>

      {/* Sentiment Distribution */}
      <div className="mb-8 rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="mb-4 text-lg font-bold text-zinc-900 dark:text-white">
          Sentiment Distribution
        </h2>
        {avgSentiment && (
          <p className="mb-4 text-center text-2xl font-bold text-indigo-600 dark:text-indigo-400">
            {SENTIMENT_LABELS[Math.round(avgSentiment)]} ({avgSentiment.toFixed(1)}/5)
          </p>
        )}
        <div className="space-y-2">
          {SENTIMENT_LABELS.slice(1).map((label, i) => (
            <div key={i} className="flex items-center gap-3">
              <span className="w-40 text-right text-sm text-zinc-600 dark:text-zinc-400">
                {label}
              </span>
              <div className="flex-1">
                <div className="h-6 w-full overflow-hidden rounded bg-zinc-100 dark:bg-zinc-800">
                  <div
                    className="h-full rounded bg-indigo-500 transition-all"
                    style={{ width: `${(distribution[i] / maxCount) * 100}%` }}
                  />
                </div>
              </div>
              <span className="w-8 text-sm font-medium text-zinc-700 dark:text-zinc-300">
                {distribution[i]}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Vote */}
      {!isExpired && user && (
        <div className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="mb-4 text-lg font-bold text-zinc-900 dark:text-white">Cast Your Vote</h2>
          <div className="mb-4 flex justify-between gap-2">
            {[1, 2, 3, 4, 5].map((s) => (
              <button
                key={s}
                onClick={() => setSentiment(s)}
                className={`flex-1 rounded-lg py-3 text-center text-sm font-medium transition-colors ${
                  sentiment === s
                    ? "bg-indigo-600 text-white"
                    : "border border-zinc-300 text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-400"
                }`}
              >
                {s}
                <div className="mt-1 text-xs">{SENTIMENT_LABELS[s]}</div>
              </button>
            ))}
          </div>
          <button
            onClick={handleVote}
            disabled={loading}
            className="w-full rounded-lg bg-indigo-600 py-2.5 font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {loading ? "Voting..." : "Submit Vote"}
          </button>
        </div>
      )}
    </div>
  );
}
