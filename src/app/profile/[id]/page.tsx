"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { HumanityVerifyButton, HumanityVerifiedBadge } from "@/components/HumanityVerify";

interface UserProfile {
  id: string;
  username: string;
  displayName: string | null;
  humanityVerified: boolean;
  humanityWallet: string | null;
  humanityAttestId: string | null;
  humanityExpiresAt: string | null;
  oracleScore: number;
  totalPredictions: number;
  settledCount: number;
  createdAt: string;
  predictions: {
    id: string;
    title: string;
    status: string;
    authorConfidence: number;
    outcome: boolean | null;
    _count: { forecasts: number };
  }[];
  forecasts: {
    id: string;
    confidence: number;
    brierScore: number | null;
    prediction: { id: string; title: string; status: string; outcome: boolean | null };
  }[];
}

export default function ProfilePage() {
  const params = useParams();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [currentUser, setCurrentUser] = useState<{ id: string } | null>(null);

  useEffect(() => {
    fetch(`/api/users/${params.id}`)
      .then((r) => r.json())
      .then((d) => setProfile(d.user));

    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setCurrentUser(d.user))
      .catch(() => null);
  }, [params.id]);

  function refreshProfile() {
    fetch(`/api/users/${params.id}`)
      .then((r) => r.json())
      .then((d) => setProfile(d.user));
  }

  if (!profile) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="text-zinc-500">Loading...</div>
      </div>
    );
  }

  const isOwnProfile = currentUser?.id === profile.id;

  function scoreColor(score: number) {
    if (score >= 80) return "text-green-600";
    if (score >= 60) return "text-indigo-600";
    if (score >= 40) return "text-yellow-600";
    return "text-red-600";
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      {/* Header */}
      <div className="mb-8 flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold text-zinc-900 dark:text-white">
            {profile.displayName || profile.username}
            {profile.humanityVerified && (
              <span className="ml-2 inline-block align-middle">
                <HumanityVerifiedBadge />
              </span>
            )}
          </h1>
          <p className="text-zinc-500">@{profile.username}</p>
          <p className="mt-1 text-sm text-zinc-400">
            Member since {new Date(profile.createdAt).toLocaleDateString("en-US")}
          </p>
        </div>
        <div className="text-right">
          <div className={`text-4xl font-bold ${scoreColor(profile.oracleScore)}`}>
            {profile.oracleScore}
          </div>
          <div className="text-sm text-zinc-500">Oracle IQ</div>
        </div>
      </div>

      {/* Stats */}
      <div className="mb-8 grid grid-cols-3 gap-4">
        <div className="rounded-xl border border-zinc-200 bg-white p-4 text-center dark:border-zinc-800 dark:bg-zinc-900">
          <div className="text-2xl font-bold text-zinc-900 dark:text-white">
            {profile.totalPredictions}
          </div>
          <div className="text-sm text-zinc-500">Predictions</div>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4 text-center dark:border-zinc-800 dark:bg-zinc-900">
          <div className="text-2xl font-bold text-zinc-900 dark:text-white">
            {profile.settledCount}
          </div>
          <div className="text-sm text-zinc-500">Settled</div>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4 text-center dark:border-zinc-800 dark:bg-zinc-900">
          <div className="text-2xl font-bold text-zinc-900 dark:text-white">
            {profile.humanityVerified ? "Yes" : "No"}
          </div>
          <div className="text-sm text-zinc-500">Humanity Verified</div>
        </div>
      </div>

      {/* On-chain PoH Details */}
      {profile.humanityVerified && profile.humanityWallet && (
        <div className="mb-8 rounded-xl border border-green-200 bg-green-50 p-5 dark:border-green-800 dark:bg-green-900/20">
          <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-green-700 dark:text-green-400">
            On-Chain Proof of Humanity
          </h3>
          <div className="space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-zinc-600 dark:text-zinc-400">Wallet</span>
              <span className="font-mono text-xs text-zinc-900 dark:text-white">
                {profile.humanityWallet.slice(0, 6)}...{profile.humanityWallet.slice(-4)}
              </span>
            </div>
            {profile.humanityAttestId && (
              <div className="flex items-center justify-between">
                <span className="text-zinc-600 dark:text-zinc-400">Attestation ID</span>
                <span className="font-mono text-xs text-zinc-900 dark:text-white">
                  {profile.humanityAttestId.slice(0, 10)}...{profile.humanityAttestId.slice(-6)}
                </span>
              </div>
            )}
            {profile.humanityExpiresAt && (
              <div className="flex items-center justify-between">
                <span className="text-zinc-600 dark:text-zinc-400">Expires</span>
                <span className="text-zinc-900 dark:text-white">
                  {new Date(profile.humanityExpiresAt).toLocaleDateString("en-US")}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between">
              <span className="text-zinc-600 dark:text-zinc-400">Chain</span>
              <span className="text-zinc-900 dark:text-white">Humanity L1 (6985385)</span>
            </div>
          </div>
        </div>
      )}

      {/* Humanity Verification via SDK */}
      {isOwnProfile && !profile.humanityVerified && (
        <div className="mb-8">
          <HumanityVerifyButton userId={profile.id} onVerified={refreshProfile} />
        </div>
      )}

      {/* Predictions */}
      <div className="mb-8">
        <h2 className="mb-4 text-xl font-bold text-zinc-900 dark:text-white">
          Predictions ({profile.predictions.length})
        </h2>
        <div className="space-y-3">
          {profile.predictions.map((p) => (
            <Link
              key={p.id}
              href={`/predictions/${p.id}`}
              className="flex items-center justify-between rounded-lg border border-zinc-200 bg-white p-4 transition-colors hover:border-indigo-300 dark:border-zinc-800 dark:bg-zinc-900"
            >
              <div>
                <span className="font-medium text-zinc-900 dark:text-white">{p.title}</span>
                <span className="ml-2 text-xs text-zinc-500">
                  {p._count.forecasts} forecasts
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium text-indigo-600">
                  {Math.round(p.authorConfidence * 100)}%
                </span>
                {p.status !== "open" && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                      p.outcome
                        ? "bg-green-100 text-green-700"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {p.outcome ? "YES" : "NO"}
                  </span>
                )}
              </div>
            </Link>
          ))}
          {profile.predictions.length === 0 && (
            <p className="text-sm text-zinc-500">No predictions yet.</p>
          )}
        </div>
      </div>

      {/* Forecast History */}
      <div>
        <h2 className="mb-4 text-xl font-bold text-zinc-900 dark:text-white">
          Forecast History ({profile.forecasts.length})
        </h2>
        <div className="space-y-3">
          {profile.forecasts.map((f) => (
            <Link
              key={f.id}
              href={`/predictions/${f.prediction.id}`}
              className="flex items-center justify-between rounded-lg border border-zinc-200 bg-white p-4 transition-colors hover:border-indigo-300 dark:border-zinc-800 dark:bg-zinc-900"
            >
              <span className="font-medium text-zinc-900 dark:text-white">
                {f.prediction.title}
              </span>
              <div className="flex items-center gap-4 text-sm">
                <span className="font-medium text-indigo-600">
                  {Math.round(f.confidence * 100)}%
                </span>
                {f.brierScore !== null && (
                  <span className="text-zinc-500">
                    Brier: {f.brierScore.toFixed(3)}
                  </span>
                )}
                {f.prediction.status !== "open" && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                      f.prediction.outcome
                        ? "bg-green-100 text-green-700"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {f.prediction.outcome ? "YES" : "NO"}
                  </span>
                )}
              </div>
            </Link>
          ))}
          {profile.forecasts.length === 0 && (
            <p className="text-sm text-zinc-500">No forecasts yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}
