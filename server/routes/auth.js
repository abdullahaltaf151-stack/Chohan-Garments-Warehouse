import { Router } from "express";
import {
  createSession,
  SESSION_COOKIE,
  SESSION_TTL_SECONDS,
  verifyCredentials,
  verifySession,
} from "../auth.js";

const router = Router();

router.post("/login", (request, response) => {
  const { username, password } = request.body ?? {};
  if (typeof username !== "string" || typeof password !== "string") {
    return response.status(400).json({ error: "Enter a username and password." });
  }
  if (!process.env.APP_SESSION_SECRET) {
    return response.status(503).json({ error: "Local sign-in is not configured." });
  }
  if (!verifyCredentials(username, password)) {
    return response.status(401).json({ error: "Incorrect username or password." });
  }

  response.cookie(SESSION_COOKIE, createSession(username), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_TTL_SECONDS * 1000,
    path: "/",
  });
  return response.json({ username });
});

router.post("/logout", (_request, response) => {
  response.clearCookie(SESSION_COOKIE, { httpOnly: true, sameSite: "lax", path: "/" });
  return response.json({ ok: true });
});

router.get("/session", (request, response) => {
  const session = verifySession(request.cookies[SESSION_COOKIE]);
  if (!session) return response.status(401).json({ error: "Not signed in." });
  return response.json(session);
});

export default router;
