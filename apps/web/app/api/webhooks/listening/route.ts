import { NextResponse } from "next/server";
import { verifyWebhook } from "@pulsedesk/core";
import { prisma } from "@pulsedesk/db";

const seen = new Set<string>();

export async function POST(request: Request) {
  const secret = process.env.WEBHOOK_SIGNING_SECRET;
  if (!secret) return NextResponse.json({ error: "Webhook secret is not configured." }, { status: 503 });
  if (process.env.NODE_ENV === "production" && process.env.DEMO_MODE !== "false") {
    return NextResponse.json({ error: "Unsigned or demo callbacks are refused in production." }, { status: 403 });
  }
  const body = await request.text();
  const timestamp = request.headers.get("x-pulsedesk-timestamp") ?? "";
  const signature = request.headers.get("x-pulsedesk-signature") ?? "";
  const replayId = request.headers.get("x-pulsedesk-id") ?? "";
  const checked = verifyWebhook({ secret, timestamp, body, signature, nowMs: Date.now(), seen, replayId });
  if (!checked.ok) return NextResponse.json({ error: checked.reason }, { status: 401 });
  await prisma.outbox.create({ data: { topic: "listening", payload: { replayId } } });
  return NextResponse.json({ ok: true });
}
