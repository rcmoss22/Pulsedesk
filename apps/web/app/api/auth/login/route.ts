import { NextResponse } from "next/server";
import { isLocalDemo } from "@pulsedesk/core";
import { prisma } from "@pulsedesk/db";
import { COOKIE, createSession, hashPassword, verifyPassword } from "@/lib/session";
import { cookieSecure } from "@/lib/env";
import { rateLimit } from "@/lib/rate-limit";

const DEMO_EMAILS = new Set(["owner@pulsedesk.local", "editor@pulsedesk.local", "analyst@pulsedesk.local"]);

async function ensureOwnerAccount() {
  const email = process.env.OWNER_EMAIL;
  const password = process.env.OWNER_PASSWORD;
  if (!email || !password) return;
  const existing = await prisma.user.findUnique({ where: { email } });
  if (!existing) {
    await prisma.user.create({ data: { email, passwordHash: hashPassword(password), role: "owner" } });
  }
}

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!rateLimit(`login:${ip}`, 8, 15 * 60 * 1000)) {
    return NextResponse.json({ error: "Too many sign-in attempts." }, { status: 429 });
  }
  const form = await request.formData();
  const email = String(form.get("email") ?? "");
  const password = String(form.get("password") ?? "");
  const next = String(form.get("next") ?? "/studio");

  if (!isLocalDemo()) {
    if (DEMO_EMAILS.has(email)) {
      return NextResponse.json({ error: "Demo sign-in is refused outside local demo mode." }, { status: 403 });
    }
    await ensureOwnerAccount();
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return NextResponse.redirect(new URL("/login?error=1", process.env.APP_ORIGIN ?? request.url), 303);
  }
  const token = await createSession(user.id);
  const response = NextResponse.redirect(new URL(next.startsWith("/") ? next : "/studio", process.env.APP_ORIGIN ?? request.url), 303);
  response.cookies.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: cookieSecure(),
    path: "/",
    maxAge: 60 * 60 * 12,
  });
  return response;
}
