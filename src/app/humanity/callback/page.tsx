"use client";

import { useEffect, useRef, useState } from "react";
import {
  HumanityProvider,
  useHumanity,
} from "@humanity-org/react-sdk";

const clientId = process.env.NEXT_PUBLIC_HUMANITY_CLIENT_ID || "";
const redirectUri =
  process.env.NEXT_PUBLIC_HUMANITY_REDIRECT_URI ||
  "http://localhost:3000/humanity/callback";

function CallbackHandler() {
  const { isAuthenticated, isLoading, user, accessToken, verify } = useHumanity();
  const [status, setStatus] = useState<"idle" | "verifying" | "synced" | "error">("idle");
  const [error, setError] = useState("");
  const [syncResult, setSyncResult] = useState<{ onChainVerified?: boolean; message?: string } | null>(null);
  const startedRef = useRef(false);

  useEffect(() => {
    if (!isAuthenticated || startedRef.current) return;
    startedRef.current = true;

    async function checkHumanity() {
      setStatus("verifying");
      try {
        // Step 1: Check palmVerified from SDK user profile
        console.log("[Humanity Callback] User profile:", JSON.stringify(user));
        if (!user?.palmVerified) {
          setError(
            "Your Humanity account has not completed palm verification. " +
            "Please complete the palm scan in the Humanity Protocol app first, " +
            "then try again."
          );
          setStatus("error");
          return;
        }

        // Step 2: Verify "is_human" preset via Humanity API
        const result = await verify("is_human");
        console.log("[Humanity Callback] Verification result:", JSON.stringify(result));

        if (!result.verified) {
          setError(
            "Humanity API could not confirm your proof-of-humanity. " +
            "Please ensure you have completed verification on the Humanity Protocol app."
          );
          setStatus("error");
          return;
        }

        // Step 3: Send to backend for on-chain verification + DB update
        const res = await fetch("/api/humanity/sync", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            humanityResult: {
              accessToken,
              userId: user.id,
              palmVerified: user.palmVerified,
              humanityUuid: user.humanityUuid,
              email: user.email,
              verifyResult: result,
            },
          }),
        });
        const data = await res.json();

        if (data.error) {
          setError(data.error);
          setStatus("error");
        } else {
          setSyncResult(data);
          setStatus("synced");
          // Short delay to show on-chain result before redirect
          setTimeout(() => {
            window.location.href = `/profile/${data.userId}?humanity_verified=true&onchain=${data.onChainVerified}`;
          }, 2000);
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : JSON.stringify(err);
        console.error("[Humanity Callback] Verification error:", msg, err);
        setError(
          "Failed to verify humanity status: " + msg +
          ". Please complete palm verification on the Humanity Protocol app first."
        );
        setStatus("error");
      }
    }

    checkHumanity();
  }, [isAuthenticated, accessToken, user, verify]);

  if (isLoading || status === "verifying") {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="text-zinc-500">
          {status === "verifying" ? "Checking proof-of-humanity status..." : "Connecting to Humanity Protocol..."}
        </div>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="max-w-lg text-center">
          <p className="text-red-500 mb-4">{error}</p>
          <a href="/" className="text-indigo-600 hover:underline">
            Go back home
          </a>
        </div>
      </div>
    );
  }

  if (status === "synced") {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="text-center">
          <div className="text-green-600 font-medium text-lg">
            Humanity Verified!
          </div>
          {syncResult?.onChainVerified ? (
            <p className="mt-2 text-sm text-green-500">
              On-chain PoH attestation confirmed on Humanity L1
            </p>
          ) : (
            <p className="mt-2 text-sm text-zinc-500">
              {syncResult?.message || "Redirecting to your profile..."}
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <div className="text-zinc-500">Processing verification...</div>
    </div>
  );
}

export default function HumanityCallbackPage() {
  if (!clientId) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="text-red-500">Humanity SDK not configured.</div>
      </div>
    );
  }

  return (
    <HumanityProvider
      clientId={clientId}
      redirectUri={redirectUri}
      environment="production"
    >
      <CallbackHandler />
    </HumanityProvider>
  );
}
