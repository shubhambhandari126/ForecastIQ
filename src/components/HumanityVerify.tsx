"use client";

import { useState } from "react";
import {
  HumanityProvider,
  HumanityConnect,
  HumanityGate,
} from "@humanity-org/react-sdk";

const clientId = process.env.NEXT_PUBLIC_HUMANITY_CLIENT_ID || "";
const redirectUri =
  process.env.NEXT_PUBLIC_HUMANITY_REDIRECT_URI ||
  "http://localhost:3000/humanity/callback";

interface HumanityVerifyProps {
  userId: string;
  onVerified?: () => void;
}

export function HumanityVerifyButton({ userId, onVerified }: HumanityVerifyProps) {
  const [syncing, setSyncing] = useState(false);
  const [message, setMessage] = useState("");

  async function syncVerification(result: unknown) {
    setSyncing(true);
    setMessage("");

    try {
      const res = await fetch("/api/humanity/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, humanityResult: result }),
      });

      const data = await res.json();

      if (res.ok) {
        setMessage(
          "Humanity verification successful! You can now participate in settlement voting."
        );
        onVerified?.();
      } else {
        setMessage(data.error || "Failed to sync verification.");
      }
    } catch {
      setMessage("Failed to sync verification with server.");
    } finally {
      setSyncing(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border-2 border-indigo-200 bg-indigo-50 p-6 dark:border-indigo-800 dark:bg-indigo-900/20">
        <h2 className="mb-2 text-lg font-bold text-zinc-900 dark:text-white">
          Verify Your Humanity
        </h2>
        <p className="mb-4 text-sm text-zinc-600 dark:text-zinc-400">
          Prove you&apos;re a real human through the Humanity Protocol. This enables you
          to participate in settlement voting and builds trust in your Oracle Score.
        </p>

        {!clientId ? (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-900/20 dark:text-amber-300">
            <p className="font-medium">Humanity SDK not configured</p>
            <p className="mt-1">
              Set{" "}
              <code className="rounded bg-amber-100 px-1 dark:bg-amber-900">
                NEXT_PUBLIC_HUMANITY_CLIENT_ID
              </code>{" "}
              in your .env file.
            </p>
          </div>
        ) : syncing ? (
          <div className="flex items-center gap-2 text-sm text-indigo-600">
            <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
              />
            </svg>
            Verifying...
          </div>
        ) : (
          <HumanityProvider
            clientId={clientId}
            redirectUri={redirectUri}
            environment="production"
          >
            <HumanityConnect
              scopes={["openid", "identity:read"]}
              mode="redirect"
              onSuccess={(result) => syncVerification(result)}
            />
          </HumanityProvider>
        )}

        {message && (
          <p className="mt-3 text-sm font-medium text-indigo-700 dark:text-indigo-300">
            {message}
          </p>
        )}
      </div>
    </div>
  );
}

export function HumanityVerifiedBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-700 dark:bg-green-900 dark:text-green-300">
      <svg className="h-3 w-3" fill="currentColor" viewBox="0 0 20 20">
        <path
          fillRule="evenodd"
          d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
          clipRule="evenodd"
        />
      </svg>
      Humanity Verified
    </span>
  );
}

export function HumanityProtectedContent({
  children,
  fallback,
}: {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}) {
  const defaultFallback = (
    <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-900/20 dark:text-amber-300">
      <p className="font-medium">Humanity Verification Required</p>
      <p className="mt-1">
        You must verify your humanity through the Humanity Protocol to access this
        feature.
      </p>
    </div>
  );

  if (!clientId) {
    return <>{fallback || defaultFallback}</>;
  }

  return (
    <HumanityProvider
      clientId={clientId}
      redirectUri={redirectUri}
      environment="production"
    >
      <HumanityGate preset="is_human" fallback={fallback || defaultFallback}>
        {children}
      </HumanityGate>
    </HumanityProvider>
  );
}
