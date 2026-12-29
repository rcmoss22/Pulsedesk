import { NextResponse } from "next/server";
import { prisma } from "@pulsedesk/db";

export async function GET() {
  await prisma.$queryRaw`SELECT 1`;
  return NextResponse.json({ ok: true, demo: process.env.DEMO_MODE !== "false" });
}
