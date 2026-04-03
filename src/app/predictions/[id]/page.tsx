"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { HumanityProtectedContent } from "@/components/HumanityVerify";

interface Forecast {
  id: string;
  confidence: number;
  reasoning: string | null;
  brierScore: number | null;
  user: { id: string; username: string; oracleScore: number };
}

interface Prediction {
  id: string;
  title: string;
  description: string | null;
  category: string;
  authorConfidence: number;
  resolutionDate: string;
  status: string;
  outcome: boolean | null;
  createdAt: string;
  author: {
    id: string;
    username: string;
    oracleScore: number;
    humanityVerified: boolean;
  };
  forecasts: Forecast[];
  settlementVotes: {
    vote: boolean;
    user: { id: string; username: string; humanityVerified: boolean };
  }[];
  _count: { forecasts: number; settlementVotes: number };
}

export default function PredictionDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [prediction, setPrediction] = useState<Prediction | null>(null);
  const [consensus, setConsensus] = useState<number | null>(null);
  const [confidence, setConfidence] = useState(50);
  const [reasoning, setReasoning] = useState("");
  const [loading, setLoading] = useState(false);
  const [settleVote, setSettleVote] = useState<boolean | null>(null);
  const [error, setError] = useState("");
  const [user, setUser] = useState<{ id: string; humanityVerified: boolean } | null>(null);

  useEffect(() => {
    fetch(`/api/predictions/${params.id}`)
      .then((r) => r.json())
      .then((d) => {
        setPrediction(d.prediction);
        setConsensus(d.communityConsensus);
      });

    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setUser(d.user))
      .catch(() => null);
  }, [params.id]);

  async function handleForecast(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const res = await fetch(`/api/predictions/${params.id}/forecast`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confidence: confidence / 100, reasoning: reasoning || null }),
    });

    const data = await res.json();
    setLoading(false);

    if (!res.ok) {
      setError(data.error);
      return;
    }

    // Refresh
    const r = await fetch(`/api/predictions/${params.id}`);
    const d = await r.json();
    setPrediction(d.prediction);
    setConsensus(d.communityConsensus);
  }

  async function handleSettle() {
    if (settleVote === null) return;
    setError("");
    setLoading(true);

    const res = await fetch(`/api/predictions/${params.id}/settle`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ vote: settleVote }),
    });

    const data = await res.json();
    setLoading(false);

    if (!res.ok) {
      setError(data.error);
      return;
    }

    if (data.settled) {
      router.refresh();
    }

    // Refresh
    const r = await fetch(`/api/predictions/${params.id}`);
    const d = await r.json();
    setPrediction(d.prediction);
  }

  if (!prediction) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="text-zinc-500">Loading...</div>
      </div>
    );
  }

  const isOpen = prediction.status === "open";
  const isPastDue = new Date(prediction.resolutionDate) < new Date();
  const canSettle = isOpen && isPastDue;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      {error && (
        <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">
          {error}
        </div>
      )}

      {/* Header */}
      <div className="mb-8">
        <div className="mb-2 flex items-center gap-2">
          <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
            {prediction.category}
          </span>
          {!isOpen && (
            <span
              className={`rounded-full px-3 py-1 text-sm font-semibold ${
                prediction.outcome
                  ? "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300"
                  : "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300"
              }`}
            >
              Settled: {prediction.outcome ? "YES" : "NO"}
            </span>
          )}
          {canSettle && (
            <span className="rounded-full bg-yellow-100 px-3 py-1 text-sm font-semibold text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300">
              Awaiting Settlement
            </span>
          )}
        </div>

        <h1 className="mb-3 text-3xl font-bold text-zinc-900 dark:text-white">
          {prediction.title}
        </h1>

        {prediction.description && (
          <p className="mb-4 text-zinc-600 dark:text-zinc-400">
            {prediction.description}
          </p>
        )}

        <div className="flex items-center gap-4 text-sm text-zinc-500">
          <a href={`/profile/${prediction.author.id}`} className="hover:text-indigo-600">
            by {prediction.author.username} (IQ {prediction.author.oracleScore})
          </a>
          <span>
            Resolves {new Date(prediction.resolutionDate).toLocaleDateString("en-US")}
          </span>
          <span>{prediction._count.forecasts} forecasts</span>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          {/* Consensus */}
          <div className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="mb-4 text-lg font-bold text-zinc-900 dark:text-white">
              Community Consensus
            </h2>
            <div className="flex items-center gap-6">
              <div className="text-center">
                <div className="text-4xl font-bold text-indigo-600 dark:text-indigo-400">
                  {consensus !== null ? `${Math.round(consensus * 100)}%` : "---"}
                </div>
                <div className="text-xs text-zinc-500">community avg</div>
              </div>
              <div className="flex-1">
                <div className="h-4 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-700">
                  <div
                    className="h-full rounded-full bg-indigo-600 transition-all dark:bg-indigo-500"
                    style={{ width: `${consensus ? consensus * 100 : 0}%` }}
                  />
                </div>
                <div className="mt-1 flex justify-between text-xs text-zinc-500">
                  <span>NO (0%)</span>
                  <span>YES (100%)</span>
                </div>
              </div>
            </div>
          </div>

          {/* Forecast Form */}
          {isOpen && !isPastDue && user && (
            <div className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
              <h2 className="mb-4 text-lg font-bold text-zinc-900 dark:text-white">
                Your Forecast
              </h2>
              <form onSubmit={handleForecast} className="space-y-4">
                <div>
                  <label className="mb-2 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                    Confidence: {confidence}%
                  </label>
                  <input
                    type="range"
                    min={1}
                    max={99}
                    value={confidence}
                    onChange={(e) => setConfidence(parseInt(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>
                <div>
                  <textarea
                    value={reasoning}
                    onChange={(e) => setReasoning(e.target.value)}
                    placeholder="Why do you think this? (optional)"
                    rows={3}
                    className="w-full rounded-lg border border-zinc-300 px-4 py-2 text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="rounded-lg bg-indigo-600 px-6 py-2 font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {loading ? "Submitting..." : "Submit Forecast"}
                </button>
              </form>
            </div>
          )}

          {/* Settlement Panel */}
          {canSettle && user && (
            <div className="rounded-xl border-2 border-yellow-300 bg-yellow-50 p-6 dark:border-yellow-700 dark:bg-yellow-900/20">
              <h2 className="mb-2 text-lg font-bold text-zinc-900 dark:text-white">
                Settlement Voting
              </h2>
              <p className="mb-4 text-sm text-zinc-600 dark:text-zinc-400">
                The resolution date has passed. Humanity-verified users can vote on the outcome.
                Requires 5 votes with 67% supermajority to settle.
              </p>

              <HumanityProtectedContent
                fallback={
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-900/20 dark:text-amber-300">
                    <p className="font-medium">Humanity Verification Required</p>
                    <p className="mt-1">
                      You must verify your humanity to vote on settlements.{" "}
                      <a href={`/profile/${user.id}`} className="font-medium underline">
                        Verify now on your profile
                      </a>
                    </p>
                  </div>
                }
              >
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setSettleVote(true)}
                    className={`rounded-lg px-6 py-2 font-medium transition-colors ${
                      settleVote === true
                        ? "bg-green-600 text-white"
                        : "border border-green-300 text-green-700 hover:bg-green-50"
                    }`}
                  >
                    YES, it happened
                  </button>
                  <button
                    onClick={() => setSettleVote(false)}
                    className={`rounded-lg px-6 py-2 font-medium transition-colors ${
                      settleVote === false
                        ? "bg-red-600 text-white"
                        : "border border-red-300 text-red-700 hover:bg-red-50"
                    }`}
                  >
                    NO, it didn&apos;t
                  </button>
                  {settleVote !== null && (
                    <button
                      onClick={handleSettle}
                      disabled={loading}
                      className="rounded-lg bg-indigo-600 px-6 py-2 font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
                    >
                      {loading ? "Submitting..." : "Cast Vote"}
                    </button>
                  )}
                </div>
              </HumanityProtectedContent>

              <div className="mt-4 text-sm text-zinc-500">
                Current votes: {prediction._count.settlementVotes} / 5 quorum
              </div>
            </div>
          )}

          {/* Forecasts List */}
          <div>
            <h2 className="mb-4 text-lg font-bold text-zinc-900 dark:text-white">
              All Forecasts ({prediction.forecasts.length})
            </h2>
            <div className="space-y-3">
              {prediction.forecasts.map((f) => (
                <div
                  key={f.id}
                  className="flex items-center justify-between rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <div>
                    <a
                      href={`/profile/${f.user.id}`}
                      className="font-medium text-zinc-900 hover:text-indigo-600 dark:text-white"
                    >
                      {f.user.username}
                    </a>
                    <span className="ml-2 text-xs text-zinc-500">
                      IQ {f.user.oracleScore}
                    </span>
                    {f.reasoning && (
                      <p className="mt-1 text-sm text-zinc-500">{f.reasoning}</p>
                    )}
                  </div>
                  <div className="text-right">
                    <div className="text-xl font-bold text-indigo-600 dark:text-indigo-400">
                      {Math.round(f.confidence * 100)}%
                    </div>
                    {f.brierScore !== null && (
                      <div className="text-xs text-zinc-500">
                        Brier: {f.brierScore.toFixed(3)}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
            <h3 className="mb-3 font-bold text-zinc-900 dark:text-white">Prediction Info</h3>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-zinc-500">Status</dt>
                <dd className="font-medium text-zinc-900 dark:text-white">
                  {isOpen ? (isPastDue ? "Awaiting Settlement" : "Open") : "Settled"}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-zinc-500">Author Confidence</dt>
                <dd className="font-medium text-zinc-900 dark:text-white">
                  {Math.round(prediction.authorConfidence * 100)}%
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-zinc-500">Resolution Date</dt>
                <dd className="font-medium text-zinc-900 dark:text-white">
                  {new Date(prediction.resolutionDate).toLocaleDateString("en-US")}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-zinc-500">Created</dt>
                <dd className="font-medium text-zinc-900 dark:text-white">
                  {new Date(prediction.createdAt).toLocaleDateString("en-US")}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-zinc-500">Forecasts</dt>
                <dd className="font-medium text-zinc-900 dark:text-white">
                  {prediction._count.forecasts}
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
            <h3 className="mb-3 font-bold text-zinc-900 dark:text-white">Brier Score</h3>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              After settlement, each forecast is scored using the Brier Score formula:
            </p>
            <p className="mt-2 rounded bg-zinc-50 p-2 text-center font-mono text-sm dark:bg-zinc-800">
              BS = (forecast - outcome)&sup2;
            </p>
            <p className="mt-2 text-xs text-zinc-500">
              0 = perfect prediction, 1 = worst possible. Your Oracle IQ is calculated from your average Brier Score.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
