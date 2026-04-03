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
  const startedRef = useRef(false);

  useEffect(() => {
    if (!isAuthenticated || startedRef.current) return;
    startedRef.current = true;

    async function checkHumanity() {
      setStatus("verifying");
      try {
        // Verify the "is_human" preset via Humanity Protocol API
        // This checks if the user has completed real proof-of-humanity verification
        const result = await verify("is_human");
        console.log("[Humanity Callback] Verification result:", JSON.stringify(result));

        if (!result.verified) {
          setError(
            "Your Humanity account has not completed proof-of-humanity verification. " +
            "Please complete the verification process on the Humanity Protocol app first."
          );
          setStatus("error");
          return;
        }

        // Only sync if actually verified as human
        const res = await fetch("/api/humanity/sync", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            humanityResult: {
              accessToken,
              userId: user?.id,
              verified: true,
              verifyResult: result,
            },
          }),
        });
        const data = await res.json();

        if (data.error) {
          setError(data.error);
          setStatus("error");
        } else {
          setStatus("synced");
          window.location.href = `/profile/${data.userId}?humanity_verified=true`;
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : JSON.stringify(err);
        console.error("[Humanity Callback] Verification error:", msg, err);
        setError(
          "Failed to verify humanity status: " + msg +
          ". Please make sure you have completed the proof-of-humanity process on the Humanity Protocol app."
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
        <div className="text-green-600 font-medium">
          Verified! Redirecting to your profile...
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
