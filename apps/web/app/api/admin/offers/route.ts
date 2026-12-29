import { NextResponse } from "next/server";
import { can, validateDestination } from "@pulsedesk/core";
import { prisma } from "@pulsedesk/db";
import { currentUser } from "@/lib/session";

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user || !can(user.role, "change_links")) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await request.json() as {
    partnerName?: string;
    host?: string;
    destination?: string;
    disclosure?: string;
    region?: string;
  };
  if (!body.partnerName || !body.host || !body.destination || !body.disclosure) {
    return NextResponse.json({ error: "Offer fields are incomplete." }, { status: 400 });
  }
  const checked = validateDestination(body.destination, body.host);
  if (!checked.ok) return NextResponse.json({ error: checked.reason }, { status: 400 });
  const partner = await prisma.partner.create({ data: { name: body.partnerName, host: body.host } });
  const offer = await prisma.offer.create({
    data: {
      partnerId: partner.id,
      destination: checked.href,
      allowedHost: body.host,
      terms: "Owner-created offer. Approval is required before any public link is enabled.",
      region: body.region ?? "GB",
      startsAt: new Date(),
      endsAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      disclosure: body.disclosure,
      status: "draft",
    },
  });
  await prisma.auditEvent.create({
    data: { actor: user.email, action: "offer_create", subject: offer.id, beforeAfterRedacted: "draft" },
  });
  return NextResponse.json({ id: offer.id, status: offer.status });
}
