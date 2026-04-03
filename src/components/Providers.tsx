"use client";

import { HumanityProvider } from "@humanity-org/react-sdk";

const clientId = process.env.NEXT_PUBLIC_HUMANITY_CLIENT_ID;
const redirectUri =
  process.env.NEXT_PUBLIC_HUMANITY_REDIRECT_URI ||
  "http://localhost:3000/humanity/callback";

export default function Providers({ children }: { children: React.ReactNode }) {
  // Only wrap with HumanityProvider when clientId is configured.
  // Without credentials, the app runs normally — humanity features
  // degrade gracefully with a "configure SDK" message.
  if (!clientId) {
    return <>{children}</>;
  }

  return (
    <HumanityProvider
      clientId={clientId}
      redirectUri={redirectUri}
      environment="production"
    >
      {children}
    </HumanityProvider>
  );
}
