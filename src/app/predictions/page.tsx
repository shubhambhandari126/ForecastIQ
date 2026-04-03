export const dynamic = "force-dynamic";

import Link from "next/link";
import { prisma } from "@/lib/db";
import PredictionCard from "@/components/PredictionCard";

export default async function PredictionsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; status?: string; page?: string }>;
}) {
  const { category, status = "open", page: pageStr } = await searchParams;
  const page = parseInt(pageStr || "1");
  const limit = 20;

  const where: Record<string, unknown> = {};
  if (status) where.status = status;
  if (category) where.category = category;

  const [predictions, total] = await Promise.all([
    prisma.prediction.findMany({
      where,
      include: {
        author: {
          select: { id: true, username: true, displayName: true, oracleScore: true },
        },
        _count: { select: { forecasts: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.prediction.count({ where }),
  ]);

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="mb-8 flex items-center justify-between">
        <h1 className="text-3xl font-bold text-zinc-900 dark:text-white">Predictions</h1>
        <Link
          href="/predictions/new"
          className="rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-700"
        >
          New Prediction
        </Link>
      </div>

      {/* Filters */}
      <div className="mb-6 flex gap-2">
        {["open", "settled_yes", "settled_no"].map((s) => (
          <Link
            key={s}
            href={`/predictions?status=${s}${category ? `&category=${category}` : ""}`}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
              status === s
                ? "bg-indigo-600 text-white"
                : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-400"
            }`}
          >
            {s === "open" ? "Open" : s === "settled_yes" ? "Resolved YES" : "Resolved NO"}
          </Link>
        ))}
      </div>

      <div className="space-y-4">
        {predictions.length > 0 ? (
          predictions.map((p) => (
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
            <p className="text-zinc-500">No predictions found.</p>
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div className="mt-8 flex justify-center gap-2">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <Link
              key={p}
              href={`/predictions?status=${status}&page=${p}`}
              className={`rounded-lg px-3 py-1 text-sm ${
                p === page
                  ? "bg-indigo-600 text-white"
                  : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-400"
              }`}
            >
              {p}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
