import { NextResponse } from "next/server";
import { eventSchema, mayLoadOptional, parseConsentCookie } from "@pulsedesk/core";
import { prisma } from "@pulsedesk/db";

const hits = new Map<string, { count: number; reset: number }>();

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for") ?? "local";
  const now = Date.now();
  const bucket = hits.get(ip);
  if (!bucket || bucket.reset < now) hits.set(ip, { count: 1, reset: now + 60_000 });
  else if (bucket.count >= 30) return NextResponse.json({ error: "Rate limited" }, { status: 429 });
  else bucket.count += 1;

  const consent = parseConsentCookie(request.headers.get("cookie")?.split("; ").find((part) => part.startsWith("pd_consent="))?.split("=")[1]);
  if (!mayLoadOptional(consent, "analytics")) {
    return NextResponse.json({ error: "Analytics consent is required." }, { status: 403 });
  }
  const body = eventSchema.safeParse(await request.json());
  if (!body.success) return NextResponse.json({ error: "Invalid event", details: body.error.flatten() }, { status: 400 });
  await prisma.event.upsert({
    where: { eventId: body.data.eventId },
    update: {},
    create: {
      eventId: body.data.eventId,
      kind: body.data.kind,
      occurredAt: new Date(),
      creative: body.data.creative,
      channel: body.data.channel,
      consentState: body.data.consentState,
      anonymousCampaignCode: body.data.anonymousCampaignCode,
    },
  });
  return NextResponse.json({ ok: true });
}
