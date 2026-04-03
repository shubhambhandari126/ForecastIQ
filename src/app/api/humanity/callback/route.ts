import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";

/**
 * OAuth callback route for the Humanity Protocol.
 * After user approves on Humanity's site, they're redirected here with a code.
 * We exchange the code for tokens and mark the user as humanity-verified.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const error = searchParams.get("error");

  // Log all callback params for debugging
  console.log("[Humanity Callback] Params:", Object.fromEntries(searchParams));

  if (error) {
    console.error("[Humanity Callback] OAuth error:", error);
    const url = new URL("/", request.url);
    url.searchParams.set("humanity_error", error);
    return NextResponse.redirect(url);
  }

  if (!code) {
    console.error("[Humanity Callback] No code received");
    const url = new URL("/", request.url);
    url.searchParams.set("humanity_error", "no_code");
    return NextResponse.redirect(url);
  }

  // Get current logged-in user
  const user = await getSession();
  if (!user) {
    console.error("[Humanity Callback] No session - user not logged in");
    const url = new URL("/auth/signin", request.url);
    url.searchParams.set("humanity_error", "not_logged_in");
    return NextResponse.redirect(url);
  }

  console.log("[Humanity Callback] User:", user.id, user.username);

  const apiUrl = process.env.HUMANITY_API_URL || "https://api.sandbox.humanity.org";
  const tokenUrl = `${apiUrl}/oauth/token`;
  const tokenBody = {
    grant_type: "authorization_code",
    code,
    client_id: process.env.HUMANITY_CLIENT_ID,
    client_secret: process.env.HUMANITY_CLIENT_SECRET,
    redirect_uri:
      process.env.NEXT_PUBLIC_HUMANITY_REDIRECT_URI ||
      "http://localhost:3000/api/humanity/callback",
  };

  console.log("[Humanity Callback] Token exchange URL:", tokenUrl);
  console.log("[Humanity Callback] Token body (no secret):", {
    ...tokenBody,
    client_secret: "***",
  });

  try {
    const tokenRes = await fetch(tokenUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(tokenBody),
    });

    const tokenData = await tokenRes.json();
    console.log("[Humanity Callback] Token response status:", tokenRes.status);
    console.log("[Humanity Callback] Token response:", JSON.stringify(tokenData).slice(0, 500));

    if (!tokenRes.ok) {
      console.error("[Humanity Callback] Token exchange failed:", tokenData);
      const url = new URL("/", request.url);
      url.searchParams.set(
        "humanity_error",
        tokenData.message || tokenData.error || "token_exchange_failed"
      );
      return NextResponse.redirect(url);
    }

    // Mark user as humanity verified
    await prisma.user.update({
      where: { id: user.id },
      data: {
        humanityVerified: true,
        humanityVcHash:
          tokenData.id_token || tokenData.access_token || code,
      },
    });

    console.log("[Humanity Callback] SUCCESS - user verified:", user.id);

    const url = new URL(`/profile/${user.id}`, request.url);
    url.searchParams.set("humanity_verified", "true");
    return NextResponse.redirect(url);
  } catch (err) {
    console.error("[Humanity Callback] Exception:", err);
    const url = new URL("/", request.url);
    url.searchParams.set("humanity_error", "server_error");
    return NextResponse.redirect(url);
  }
}
