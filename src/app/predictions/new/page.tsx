"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const CATEGORIES = ["general", "crypto", "politics", "tech", "sports", "entertainment", "science", "business"];

export default function NewPredictionPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [confidence, setConfidence] = useState(70);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const form = new FormData(e.currentTarget);

    const res = await fetch("/api/predictions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: form.get("title"),
        description: form.get("description"),
        category: form.get("category"),
        authorConfidence: confidence / 100,
        resolutionDate: form.get("resolutionDate"),
      }),
    });

    const data = await res.json();
    setLoading(false);

    if (!res.ok) {
      setError(data.error);
      return;
    }

    router.push(`/predictions/${data.prediction.id}`);
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="mb-8 text-3xl font-bold text-zinc-900 dark:text-white">
        New Prediction
      </h1>

      {error && (
        <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label className="mb-1 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Prediction Question
          </label>
          <input
            name="title"
            type="text"
            required
            placeholder="Will Bitcoin hit $100k by December 2026?"
            className="w-full rounded-lg border border-zinc-300 px-4 py-3 text-zinc-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Description / Context (optional)
          </label>
          <textarea
            name="description"
            rows={4}
            placeholder="Provide context for your prediction..."
            className="w-full rounded-lg border border-zinc-300 px-4 py-3 text-zinc-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Category
            </label>
            <select
              name="category"
              className="w-full rounded-lg border border-zinc-300 px-4 py-3 text-zinc-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c.charAt(0).toUpperCase() + c.slice(1)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Resolution Date
            </label>
            <input
              name="resolutionDate"
              type="date"
              required
              min={new Date().toISOString().split("T")[0]}
              className="w-full rounded-lg border border-zinc-300 px-4 py-3 text-zinc-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
            />
          </div>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Your Confidence: {confidence}%
          </label>
          <input
            type="range"
            min={1}
            max={99}
            value={confidence}
            onChange={(e) => setConfidence(parseInt(e.target.value))}
            className="w-full accent-indigo-600"
          />
          <div className="mt-1 flex justify-between text-xs text-zinc-500">
            <span>Very Unlikely</span>
            <span>50/50</span>
            <span>Very Likely</span>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-indigo-600 py-3 font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {loading ? "Publishing..." : "Publish Prediction"}
        </button>
      </form>
    </div>
  );
}
