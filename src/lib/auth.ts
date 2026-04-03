import { prisma } from "./db";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { v4 as uuidv4 } from "uuid";

// Simple session-based auth using a cookie token.
// For production, replace with NextAuth or a proper JWT solution.

const SESSION_COOKIE = "forecast_session";
const sessions = new Map<string, { userId: string; expires: Date }>();

export async function register(
  email: string,
  username: string,
  password: string
) {
  const existing = await prisma.user.findFirst({
    where: { OR: [{ email }, { username }] },
  });

  if (existing) {
    throw new Error(
      existing.email === email
        ? "Email already registered"
        : "Username already taken"
    );
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const user = await prisma.user.create({
    data: { email, username, passwordHash },
  });

  return createSession(user.id);
}

export async function login(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw new Error("Invalid credentials");

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) throw new Error("Invalid credentials");

  return createSession(user.id);
}

function createSession(userId: string) {
  const token = uuidv4();
  const expires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
  sessions.set(token, { userId, expires });
  return { token, expires };
}

export async function getSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = sessions.get(token);
  if (!session) return null;
  if (session.expires < new Date()) {
    sessions.delete(token);
    return null;
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      email: true,
      username: true,
      displayName: true,
      humanityVerified: true,
      oracleScore: true,
      totalPredictions: true,
      settledCount: true,
    },
  });

  return user;
}

export function setSessionCookie(
  response: Response,
  token: string,
  expires: Date
): Response {
  const cookie = `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Expires=${expires.toUTCString()}`;
  response.headers.append("Set-Cookie", cookie);
  return response;
}

export { SESSION_COOKIE };
