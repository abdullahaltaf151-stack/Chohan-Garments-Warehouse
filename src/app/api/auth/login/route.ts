import { NextRequest, NextResponse } from "next/server";
import { createSession, SESSION_COOKIE, SESSION_TTL_SECONDS, verifyCredentials } from "@/lib/auth";
import { readJsonObject } from "@/lib/api";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const body = await readJsonObject(request);
  if (!body || typeof body.username !== "string" || typeof body.password !== "string") {
    return NextResponse.json({ error: "Enter a username and password." }, { status: 400 });
  }
  if (body.username.length > 120 || body.password.length > 1024) {
    return NextResponse.json({ error: "Username or password is too long." }, { status: 400 });
  }
  if (!process.env.APP_SESSION_SECRET) {
    return NextResponse.json({ error: "Sign-in is not configured." }, { status: 503 });
  }
  if (!verifyCredentials(body.username, body.password)) {
    return NextResponse.json({ error: "Incorrect username or password." }, { status: 401 });
  }

  const response = NextResponse.json({ username: body.username });
  response.cookies.set(SESSION_COOKIE, createSession(body.username), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_TTL_SECONDS,
    path: "/",
  });
  return response;
}
