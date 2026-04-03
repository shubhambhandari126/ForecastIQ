"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { HumanityVerifiedBadge } from "@/components/HumanityVerify";

interface User {
  id: string;
  username: string;
  oracleScore: number;
  humanityVerified: boolean;
}

export default function Navbar() {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setUser(d.user))
      .catch(() => setUser(null));
  }, []);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    window.location.href = "/";
  }

  return (
    <nav className="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <div className="flex items-center gap-8">
          <Link href="/" className="text-xl font-bold tracking-tight text-zinc-900 dark:text-white">
            ForecastIQ
          </Link>
          <div className="hidden items-center gap-6 text-sm font-medium md:flex">
            <Link href="/predictions" className="text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white">
              Predictions
            </Link>
            <Link href="/temp-checks" className="text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white">
              Temp Checks
            </Link>
            <Link href="/leaderboard" className="text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white">
              Leaderboard
            </Link>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {user ? (
            <>
              <Link href={`/profile/${user.id}`} className="flex items-center gap-2 text-sm">
                <span className="font-medium text-zinc-900 dark:text-white">
                  {user.username}
                </span>
                <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300">
                  IQ {user.oracleScore}
                </span>
                {user.humanityVerified && <HumanityVerifiedBadge />}
              </Link>
              <button
                onClick={handleLogout}
                className="text-sm text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
              >
                Logout
              </button>
            </>
          ) : (
            <div className="flex items-center gap-3">
              <Link
                href="/auth/signin"
                className="text-sm font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
              >
                Sign In
              </Link>
              <Link
                href="/auth/register"
                className="rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700"
              >
                Register
              </Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
