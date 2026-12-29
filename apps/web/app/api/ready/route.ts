import { NextResponse } from "next/server";
import { validateRuntimeEnv } from "@pulsedesk/core";
import { prisma } from "@pulsedesk/db";

export async function GET() {
  const env = validateRuntimeEnv();
  if (env.errors.length) return NextResponse.json({ ok: false, errors: env.errors }, { status: 503 });
  await prisma.$queryRaw`SELECT 1`;
  return NextResponse.json({ ok: true, mode: env.mode });
}
