import { NextResponse } from "next/server";
import { prisma } from "@pulsedesk/db";
import { COOKIE, createSession, verifyPassword } from "@/lib/session";

export async function POST(request: Request) {
  if (process.env.NODE_ENV === "production" || process.env.DEMO_MODE === "false") {
    return NextResponse.json({ error: "Demo sign-in is refused outside local demo mode." }, { status: 403 });
  }
  const form = await request.formData();
  const email = String(form.get("email") ?? "");
  const password = String(form.get("password") ?? "");
  const next = String(form.get("next") ?? "/studio");
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return NextResponse.redirect(new URL("/login?error=1", request.url), 303);
  }
  const token = await createSession(user.id);
  const response = NextResponse.redirect(new URL(next.startsWith("/") ? next : "/studio", request.url), 303);
  response.cookies.set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: false, path: "/", maxAge: 60 * 60 * 12 });
  return response;
}
