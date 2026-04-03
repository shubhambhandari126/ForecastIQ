/**
 * Humanity Protocol integration for Proof of Humanity verification.
 *
 * Uses the Humanity Protocol REST API to verify that users are real humans.
 * API docs: https://docs.humanity.org/
 *
 * For production: register at https://developers.humanity.org/
 * and set HUMANITY_API_KEY in your .env file.
 */

const HUMANITY_API_URL =
  process.env.HUMANITY_API_URL || "https://api.humanity.org";
const HUMANITY_API_KEY = process.env.HUMANITY_API_KEY || "";

export interface HumanityVerificationResult {
  isHuman: boolean;
  userId?: string;
  walletAddress?: string;
  timestamp?: string;
  error?: string;
}

/**
 * Verify a wallet address against the Humanity Protocol.
 * Returns whether the address belongs to a verified human.
 */
export async function verifyHumanity(
  walletAddress: string
): Promise<HumanityVerificationResult> {
  if (!HUMANITY_API_KEY) {
    // In development without API key, return a mock verification
    console.warn(
      "HUMANITY_API_KEY not set — using mock verification. Set it for production."
    );
    return {
      isHuman: true,
      walletAddress,
      userId: "mock-user",
      timestamp: new Date().toISOString(),
    };
  }

  try {
    const response = await fetch(
      `${HUMANITY_API_URL}/v1/human/verify?wallet_address=${encodeURIComponent(walletAddress)}`,
      {
        headers: {
          "X-HP-API-Key": HUMANITY_API_KEY,
          "Content-Type": "application/json",
        },
      }
    );

    if (!response.ok) {
      return {
        isHuman: false,
        error: `Humanity API returned ${response.status}`,
      };
    }

    const data = await response.json();

    return {
      isHuman: data.is_human === true,
      userId: data.user_id,
      walletAddress: data.wallet_address,
      timestamp: data.timestamp,
    };
  } catch (error) {
    return {
      isHuman: false,
      error:
        error instanceof Error ? error.message : "Verification request failed",
    };
  }
}

/**
 * Generate the Humanity Protocol OAuth authorization URL.
 * Used for "Sign in with Humanity" flow.
 */
export function getHumanityAuthUrl(state: string): string {
  const clientId = process.env.HUMANITY_CLIENT_ID || "";
  const redirectUri =
    process.env.HUMANITY_REDIRECT_URI ||
    "http://localhost:3000/api/humanity/verify";

  const params = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    redirect_uri: redirectUri,
    scope: "identity:read openid",
    state,
  });

  return `${HUMANITY_API_URL}/oauth/authorize?${params.toString()}`;
}
