import { register, setSessionCookie } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const { email, username, password } = await request.json();

    if (!email || !username || !password) {
      return Response.json(
        { error: "Email, username, and password are required" },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return Response.json(
        { error: "Password must be at least 8 characters" },
        { status: 400 }
      );
    }

    const { token, expires } = await register(email, username, password);

    const response = Response.json({ success: true }, { status: 201 });
    return setSessionCookie(response, token, expires);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Registration failed";
    return Response.json({ error: message }, { status: 400 });
  }
}
