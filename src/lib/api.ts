import mongoose from "mongoose";
import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "./auth";

export function requireApiSession(request: NextRequest) {
  if (verifySession(request.cookies.get(SESSION_COOKIE)?.value)) return null;
  return NextResponse.json({ error: "Please sign in to continue." }, { status: 401 });
}

export async function readJsonObject(request: Request): Promise<Record<string, unknown> | null> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return null;
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) return null;
  return body as Record<string, unknown>;
}

export function apiError(error: unknown) {
  if (error instanceof mongoose.Error.ValidationError) {
    return NextResponse.json({
      error: Object.values(error.errors).map((item) => item.message).join(" "),
    }, { status: 400 });
  }

  if (typeof error === "object" && error !== null && "code" in error && error.code === 11000) {
    return NextResponse.json({ error: "A record with that value already exists." }, { status: 409 });
  }

  const errorName = error instanceof Error ? error.name : "Unknown error";
  const errorCode = typeof error === "object" && error !== null && "code" in error
    ? String(error.code)
    : "";
  console.error("API request failed:", errorName, errorCode);

  if (
    errorName.includes("ServerSelection")
    || errorName.includes("MongoNetwork")
    || errorCode === "ECONNREFUSED"
    || errorCode === "ENOTFOUND"
  ) {
    return NextResponse.json({ error: "The database is temporarily unavailable." }, { status: 503 });
  }

  return NextResponse.json({ error: "The request could not be completed." }, { status: 500 });
}
